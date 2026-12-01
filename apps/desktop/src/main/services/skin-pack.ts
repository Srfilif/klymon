import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ensureDir, type LauncherLogger } from '@klymon/core';
import { strToU8, zipSync } from 'fflate';
import { BRANDING_PACK_FORMAT, mergeOptions, removePackFromOptions } from './branding';

/**
 * "Klymon Skin" resource pack: replaces Minecraft's built-in default player
 * skins with the skin worn on the Klymon account. Offline accounts have no
 * Mojang skin, so the game falls back to one of these defaults (picked from the
 * UUID); overriding all of them shows the Klymon skin in game without any mod
 * hook. Premium accounts keep their Mojang skin.
 */
export const SKIN_PACK_NAME = 'klymon-skin.zip';
export const SKIN_PACK_ID = `file/${SKIN_PACK_NAME}`;

const DEFAULT_SKINS = ['alex', 'ari', 'efe', 'kai', 'makena', 'noor', 'steve', 'sunny', 'zuri'] as const;

export function buildSkinPackArchive(png: Uint8Array): Uint8Array {
  const files: Record<string, Uint8Array> = {
    'pack.mcmeta': strToU8(JSON.stringify({ pack: { pack_format: BRANDING_PACK_FORMAT, description: '§bKlymon§r — tu skin de la cuenta Klymon' } }, null, 2)),
  };
  for (const folder of ['wide', 'slim']) {
    for (const name of DEFAULT_SKINS) files[`assets/minecraft/textures/entity/player/${folder}/${name}.png`] = png;
  }
  return zipSync(files, { level: 6, mtime: new Date('2026-01-01T00:00:00Z') });
}

async function writeAtomic(path: string, data: string | Uint8Array): Promise<void> {
  const temp = `${path}.${randomUUID()}.tmp`;
  await writeFile(temp, data);
  await rename(temp, path);
}

/** Installs (png) or removes (null) the skin pack and keeps `options.txt` in step. Undefined leaves everything alone. */
export async function installSkinPack(gameDir: string, png: Uint8Array | null | undefined, logger: LauncherLogger): Promise<void> {
  if (png === undefined) return;
  const folder = join(gameDir, 'resourcepacks');
  const packPath = join(folder, SKIN_PACK_NAME);
  const optionsPath = join(gameDir, 'options.txt');
  const options = await readFile(optionsPath, 'utf8').catch(() => null);

  if (png === null) {
    await rm(packPath, { force: true });
    if (options !== null) {
      const cleaned = removePackFromOptions(options, SKIN_PACK_ID);
      if (cleaned !== options) await writeAtomic(optionsPath, cleaned);
    }
    return;
  }

  await ensureDir(folder);
  await writeAtomic(packPath, buildSkinPackArchive(png));
  const merged = mergeOptions(options, SKIN_PACK_ID);
  if (merged !== options) await writeAtomic(optionsPath, merged);
  logger.info('skins', 'Applied the Klymon account skin as the in-game default skin.');
}
