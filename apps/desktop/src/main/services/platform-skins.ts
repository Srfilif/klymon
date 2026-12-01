import { readFile } from 'node:fs/promises';
import { invalidInput, notFound, type LauncherLogger } from '@klymon/core';
import { validateSkinPng, type SkinManager, type SkinRecord } from '@klymon/skin-manager';
import type { PlatformSkinModel, PlatformSkinPage } from '@klymon/shared-types';
import { mapPlatformError, type PlatformAuthService } from './platform';

/** Mirrors the API limit (32 KB). */
const MAX_PLATFORM_SKIN_BYTES = 32 * 1024;

export interface PlatformSkinsDeps {
  platform: PlatformAuthService;
  skins: SkinManager;
  logger: LauncherLogger;
  /** UUID of a launcher account, to match it with its Klymon-linked Minecraft account. */
  accountUuid?: (launcherAccountId: string) => string | null;
}

/**
 * Bridge between the launcher's local skin library and the Klymon platform
 * library: upload a local skin (private or public), browse the community,
 * wear a platform skin on the account and pull it into the local library.
 */
export class PlatformSkinsService {
  constructor(private readonly deps: PlatformSkinsDeps) {}

  private get client() {
    return this.deps.platform.getClient();
  }

  private async call<T>(task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      throw mapPlatformError(error);
    }
  }

  mine(): Promise<PlatformSkinModel[]> {
    return this.call(() => this.client.mySkins());
  }

  community(query: { search?: string; model?: 'classic' | 'slim'; sort?: 'recent' | 'popular'; offset?: number }): Promise<PlatformSkinPage> {
    return this.call(() => this.client.communitySkins({ ...query, limit: 12 }));
  }

  async upload(localSkinId: string, visibility: 'private' | 'public'): Promise<PlatformSkinModel> {
    const record = this.deps.skins.list().find((skin) => skin.id === localSkinId);
    if (!record) throw notFound('Skin not found.');
    const buffer = await readFile(record.filePath);
    if (buffer.length > MAX_PLATFORM_SKIN_BYTES) throw invalidInput('The platform accepts skins up to 32 KB. Re-export this one with less metadata.');
    const validation = validateSkinPng(buffer);
    if (!validation.valid) throw invalidInput(validation.error ?? 'Invalid skin file.');
    return this.call(() => this.client.uploadSkin({ name: record.name.slice(0, 40), model: record.variant, visibility, texture: buffer.toString('base64') }));
  }

  update(id: string, patch: { name?: string; visibility?: 'private' | 'public' }): Promise<PlatformSkinModel> {
    return this.call(() => this.client.updateSkin(id, patch));
  }

  remove(id: string): Promise<void> {
    return this.call(() => this.client.deleteSkin(id));
  }

  private async textureBuffer(id: string): Promise<Buffer> {
    const blob = await this.call(() => this.client.skinTexture(id));
    return Buffer.from(await blob.arrayBuffer());
  }

  async textureDataUrl(id: string): Promise<string> {
    return `data:image/png;base64,${(await this.textureBuffer(id)).toString('base64')}`;
  }

  /** Copies a platform skin into the local library (and keeps its name and arm model). */
  async download(id: string, accountId: string | null): Promise<SkinRecord> {
    const meta = await this.call(() => this.client.getSkin(id));
    const buffer = await this.textureBuffer(id);
    return this.deps.skins.store(buffer, { accountId, name: meta.name, variant: meta.model });
  }

  /** The Klymon-linked Minecraft account id for a launcher account (matched by UUID), if linked. */
  private async linkedAccountId(launcherAccountId: string): Promise<string | undefined> {
    const uuid = this.deps.accountUuid?.(launcherAccountId);
    if (!uuid) return undefined;
    const links = await this.call(() => this.client.minecraftAccounts());
    return links.find((link) => link.uuid.toLowerCase() === uuid.toLowerCase())?.id;
  }

  /** Uploads a skin file straight to the account library. The local library is only a staging step and is emptied again. */
  async importFromFile(file: string, visibility: 'private' | 'public'): Promise<PlatformSkinModel> {
    const record = await this.deps.skins.importSkin(file, null, {});
    try {
      return await this.upload(record.id, visibility);
    } finally {
      await this.deps.skins.deleteSkin(record.id).catch(() => undefined);
    }
  }

  /** Takes a player's skin from Mojang and uploads it to the account library (no local copy left behind). */
  async importFromPlayer(username: string, visibility: 'private' | 'public'): Promise<PlatformSkinModel> {
    const record = await this.deps.skins.importFromPlayer(username, null);
    try {
      return await this.upload(record.id, visibility);
    } finally {
      await this.deps.skins.deleteSkin(record.id).catch(() => undefined);
    }
  }

  /** Applies a library skin to a Microsoft launcher account by uploading it to Mojang. */
  async applyToMojang(id: string, accountId: string): Promise<void> {
    const meta = await this.call(() => this.client.getSkin(id));
    const buffer = await this.textureBuffer(id);
    const temp = await this.deps.skins.store(buffer, { accountId: null, name: meta.name, variant: meta.model });
    try {
      await this.deps.skins.uploadToMojang(temp.id, accountId, meta.model);
    } finally {
      await this.deps.skins.deleteSkin(temp.id).catch(() => undefined);
    }
  }

  /** One-time import of the local library into the account (private). A skin that cannot be uploaded is counted, not fatal. */
  async importAllLocal(): Promise<{ imported: number; failed: number }> {
    let imported = 0;
    let failed = 0;
    for (const record of this.deps.skins.list()) {
      try {
        await this.upload(record.id, 'private');
        imported += 1;
      } catch (error) {
        failed += 1;
        this.deps.logger.warn('platform', `Local skin ${record.name} was not imported: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return { imported, failed };
  }

  /** Makes the Klymon-linked account matching the launcher account wear a library skin. Skins live on the server: no local copy. */
  async use(id: string | null, accountId: string | null): Promise<{ activeSkinId: string | null; applied: SkinRecord | null }> {
    const linkedId = accountId ? await this.linkedAccountId(accountId) : undefined;
    if (accountId && !linkedId) throw invalidInput('That game account is not linked to your Klymon account yet.');
    const result = await this.call(() => this.client.useSkin(id, linkedId));
    return { activeSkinId: result.activeSkinId, applied: null };
  }

  /**
   * PNG of the skin worn on the Klymon account.
   * null = signed in without a skin; undefined = unknown (signed out or offline), so callers keep whatever they have.
   */
  async activeTexture(launcherAccountUuid?: string | null): Promise<Buffer | null | undefined> {
    if (!this.deps.platform.status().signedIn) return undefined;
    try {
      const links = await this.client.minecraftAccounts();
      const mine = launcherAccountUuid ? links.find((link) => link.uuid.toLowerCase() === launcherAccountUuid.toLowerCase()) : undefined;
      if (!mine) return undefined;
      if (!mine.skinId) return null;
      return await this.textureBuffer(mine.skinId);
    } catch (error) {
      this.deps.logger.warn('platform', `Could not read the active Klymon skin: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }
  }
}
