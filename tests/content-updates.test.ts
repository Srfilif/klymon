import { afterEach, describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { mkdtempSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { openDatabase, ContentRepository, type DatabaseHandle } from '@klymon/database';
import { LauncherLogger, type LauncherPaths } from '@klymon/core';
import type { DownloadManager } from '@klymon/download-manager';
import type { ContentVersion } from '@klymon/shared-types';
import { ContentManager } from '@klymon/mod-manager';

let handle: DatabaseHandle | null = null;

afterEach(() => {
  handle?.close();
  handle = null;
});

function version(id: string): ContentVersion {
  return {
    id,
    projectId: 'proj-p',
    name: `P ${id}`,
    versionNumber: id,
    gameVersions: ['1.21.1'],
    loaders: ['fabric'],
    downloadUrl: `https://cdn.example.com/${id}.jar`,
    fileName: `${id}.jar`,
    fileSize: 10,
    hashes: {},
    dependencies: [],
    releaseType: 'release',
    publishedAt: '2026-01-01T00:00:00Z',
    projectUrl: 'https://modrinth.com/mod/p',
    iconUrl: null,
  };
}

async function harness() {
  const root = mkdtempSync(join(tmpdir(), 'klymon-pins-'));
  handle = await openDatabase(join(root, 'launcher.db'));
  const db = handle.db;
  const logger = new LauncherLogger({ level: 'silent' });
  const content = new ContentRepository(db);
  const gameDir = join(root, 'game');
  const downloads = {
    downloadBatch: async (_batchId: string, batch: Array<{ url: string; destination: string }>) => {
      for (const task of batch) {
        await mkdir(dirname(task.destination), { recursive: true });
        await writeFile(task.destination, `dummy:${task.url}`);
      }
      return { files: batch.length, bytes: 0, skipped: 0 };
    },
  } as unknown as DownloadManager;
  const manager = new ContentManager({
    paths: { tempDir: join(root, 'temp'), backupsDir: join(root, 'backups') } as LauncherPaths,
    downloads,
    content,
    logger,
    resolveInstance: async (instanceId: string) => ({
      instanceId,
      gameDir,
      mcVersion: '1.21.1',
      loaderType: 'fabric',
      loaderVersion: '0.20.1',
    }),
    provisionInstance: async () => ({ instanceId: 'x', gameDir }),
    curseforgeApiKey: () => null,
    clients: {
      modrinth: {
        versions: async () => [version('W'), version('V')],
        version: async (id: string) => version(id),
      } as never,
    },
  });
  return { manager, content, gameDir };
}

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'row-1',
    instanceId: 'i1',
    kind: 'mod',
    fileName: 'V.jar',
    path: '/tmp/V.jar',
    projectId: 'proj-p',
    versionId: 'V',
    title: 'P',
    versionNumber: 'V',
    iconUrl: null,
    enabled: true,
    sizeBytes: 10,
    installedAt: new Date().toISOString(),
    sha1: null,
    sourceUrl: null,
    ...overrides,
  } as Parameters<ContentRepository['insert']>[0];
}

describe('content updates', () => {
  it('reports newer versions, skips pinned and up-to-date rows', async () => {
    const { manager, content } = await harness();
    content.insert(row({ id: 'old', versionId: 'V' }));
    content.insert(row({ id: 'pinned', projectId: 'proj-q', versionId: 'V', pinned: true }));
    content.insert(row({ id: 'current', projectId: 'proj-r', versionId: 'W' }));
    const updates = await manager.checkUpdates('i1');
    expect(updates.map((u) => u.id)).toEqual(['old']);
  });

  it('update replaces the row with the latest version', async () => {
    const { manager, content } = await harness();
    content.insert(row({ id: 'old', versionId: 'V' }));
    await manager.update('old');
    expect(content.findById('old')?.versionId).toBe('W');
  });

  it('refuses to update a pinned row', async () => {
    const { manager, content } = await harness();
    content.insert(row({ id: 'p', pinned: true }));
    await expect(manager.update('p')).rejects.toThrow(/pinned/);
  });
});
