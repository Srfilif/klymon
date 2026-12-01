import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { PlatformSkinsService } from '../apps/desktop/src/main/services/platform-skins';

/** Minimal 64x64 PNG header/trailer that passes the structural checks (pixels are never decoded). */
function fakePng(width = 64, height = 64): Buffer {
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write('IHDR', 4, 'ascii');
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr.writeUInt8(8, 16);
  ihdr.writeUInt8(6, 17);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr, Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])]);
}

function build(client: Record<string, unknown>, signedIn = true) {
  const skins = {
    list: vi.fn(() => [{ id: 'local-1', name: 'Mi skin', variant: 'slim', filePath: '' }]),
    store: vi.fn(async (_buffer: Buffer, meta: { name: string; variant: string }) => ({ id: 'saved', ...meta })),
    applyLocal: vi.fn((id: string) => ({ id, isActive: true })),
  };
  const platform = { getClient: () => client, status: () => ({ signedIn }) };
  const logger = { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() };
  return { service: new PlatformSkinsService({ platform: platform as never, skins: skins as never, logger: logger as never, accountUuid: (id: string) => (id === 'acc-1' ? 'UUID-1' : null) }), skins, logger };
}

describe('PlatformSkinsService', () => {
  it('uploads a local skin with its name, arm model and chosen visibility', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'klymon-pskin-'));
    try {
      const file = join(dir, 'skin.png');
      await writeFile(file, fakePng());
      const client = { uploadSkin: vi.fn(async (input: unknown) => ({ id: 'p1', ...(input as object) })) };
      const { service, skins } = build(client);
      skins.list.mockReturnValue([{ id: 'local-1', name: 'Mi skin', variant: 'slim', filePath: file }]);
      await service.upload('local-1', 'public');
      expect(client.uploadSkin).toHaveBeenCalledWith(expect.objectContaining({ name: 'Mi skin', model: 'slim', visibility: 'public', texture: fakePng().toString('base64') }));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('refuses to upload files the platform would reject', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'klymon-pskin-'));
    try {
      const file = join(dir, 'big.png');
      await writeFile(file, fakePng(128, 128));
      const client = { uploadSkin: vi.fn() };
      const { service, skins } = build(client);
      skins.list.mockReturnValue([{ id: 'local-1', name: 'Big', variant: 'classic', filePath: file }]);
      await expect(service.upload('local-1', 'private')).rejects.toThrow(/64x64/);
      expect(client.uploadSkin).not.toHaveBeenCalled();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('wears a library skin on the Klymon-linked account without keeping any local copy', async () => {
    const client = {
      useSkin: vi.fn(async (id: string | null) => ({ activeSkinId: id, accountId: 'link-1' })),
      minecraftAccounts: vi.fn(async () => [{ id: 'link-1', uuid: 'uuid-1', skinId: null }]),
    };
    const { service, skins } = build(client);
    const result = await service.use('p1', 'acc-1');
    // Skins belong to game accounts: worn on the Klymon-linked account matching the launcher account (by UUID).
    expect(client.useSkin).toHaveBeenCalledWith('p1', 'link-1');
    expect(skins.store).not.toHaveBeenCalled();
    expect(skins.applyLocal).not.toHaveBeenCalled();
    expect(result).toEqual({ activeSkinId: 'p1', applied: null });
    // An account that is not linked cannot wear skins yet.
    await expect(service.use('p1', 'acc-unlinked')).rejects.toThrow(/not linked/);
  });

  it('uploads every local skin once signed in, counting the ones that fail instead of aborting', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'klymon-pskin-'));
    try {
      const good = join(dir, 'good.png');
      const bad = join(dir, 'bad.png');
      await writeFile(good, fakePng());
      await writeFile(bad, fakePng(128, 128));
      const client = { uploadSkin: vi.fn(async (input: unknown) => ({ id: 'p1', ...(input as object) })) };
      const { service, skins, logger } = build(client);
      skins.list.mockReturnValue([
        { id: 'a', name: 'Good', variant: 'classic', filePath: good },
        { id: 'b', name: 'Bad', variant: 'classic', filePath: bad },
      ]);
      await expect(service.importAllLocal()).resolves.toEqual({ imported: 1, failed: 1 });
      expect(client.uploadSkin).toHaveBeenCalledWith(expect.objectContaining({ name: 'Good', visibility: 'private' }));
      expect(logger.warn).toHaveBeenCalled();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('reports the active account texture as unknown, none or bytes so launch never wipes a skin by accident', async () => {
    const links = (skinId: string | null) => vi.fn(async () => [{ id: 'link-1', uuid: 'uuid-1', skinId }]);
    expect(await build({}, false).service.activeTexture('uuid-1')).toBeUndefined();

    // Account not linked to the Klymon account: unknown, keep whatever is installed.
    expect(await build({ minecraftAccounts: links('p1') }).service.activeTexture('other')).toBeUndefined();

    expect(await build({ minecraftAccounts: links(null) }).service.activeTexture('UUID-1')).toBeNull();

    const offline = build({ minecraftAccounts: vi.fn(async () => { throw new Error('offline'); }) });
    expect(await offline.service.activeTexture('uuid-1')).toBeUndefined();
    expect(offline.logger.warn).toHaveBeenCalled();

    const png = fakePng();
    const worn = build({ minecraftAccounts: links('p1'), skinTexture: vi.fn(async () => new Blob([new Uint8Array(png)])) });
    expect(await worn.service.activeTexture('uuid-1')).toEqual(png);
  });
});
