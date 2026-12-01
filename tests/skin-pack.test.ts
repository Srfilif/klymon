import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mergeOptions, removePackFromOptions } from '../apps/desktop/src/main/services/branding';
import { buildSkinPackArchive, installSkinPack, SKIN_PACK_ID, SKIN_PACK_NAME } from '../apps/desktop/src/main/services/skin-pack';

const logger = { info: vi.fn(), warn: vi.fn(), debug: vi.fn(), error: vi.fn() } as never;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

describe('skin pack', () => {
  const dirs: string[] = [];
  afterEach(async () => {
    await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });
  const tempDir = async (): Promise<string> => {
    const dir = await mkdtemp(join(tmpdir(), 'klymon-skin-'));
    dirs.push(dir);
    return dir;
  };

  it('overrides every default player skin, wide and slim', () => {
    const files = unzipSync(buildSkinPackArchive(PNG));
    const textures = Object.keys(files).filter((name) => name.endsWith('.png'));
    expect(textures).toHaveLength(18);
    expect(textures).toContain('assets/minecraft/textures/entity/player/wide/steve.png');
    expect(textures).toContain('assets/minecraft/textures/entity/player/slim/alex.png');
    expect(files['assets/minecraft/textures/entity/player/wide/steve.png']).toEqual(PNG);
    expect(JSON.parse(new TextDecoder().decode(files['pack.mcmeta']!)).pack.pack_format).toBeGreaterThan(0);
  });

  it('installs the pack and enables it, then removes both when the skin goes away', async () => {
    const gameDir = await tempDir();
    await installSkinPack(gameDir, PNG, logger);
    expect((await stat(join(gameDir, 'resourcepacks', SKIN_PACK_NAME))).size).toBeGreaterThan(0);
    expect(await readFile(join(gameDir, 'options.txt'), 'utf8')).toContain(SKIN_PACK_ID);

    await installSkinPack(gameDir, undefined, logger);
    expect(await readFile(join(gameDir, 'options.txt'), 'utf8')).toContain(SKIN_PACK_ID);

    await installSkinPack(gameDir, null, logger);
    await expect(stat(join(gameDir, 'resourcepacks', SKIN_PACK_NAME))).rejects.toThrow();
    expect(await readFile(join(gameDir, 'options.txt'), 'utf8')).not.toContain(SKIN_PACK_ID);
  });

  it('keeps other packs and settings when adding or removing a pack', () => {
    const before = 'lang:es_es\nresourcePacks:["vanilla","file/other.zip"]\nincompatibleResourcePacks:[]\n';
    const added = mergeOptions(before, SKIN_PACK_ID);
    expect(added).toContain('"file/other.zip"');
    expect(added).toContain(`"${SKIN_PACK_ID}"`);
    expect(added).toContain('lang:es_es');
    const removed = removePackFromOptions(added, SKIN_PACK_ID);
    expect(removed).toContain('"file/other.zip"');
    expect(removed).not.toContain(SKIN_PACK_ID);
  });
});
