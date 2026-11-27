import { fetchJson, LauncherError, USER_AGENT } from '@klymon/core';
import type { ContentProject, ContentProjectDetail, ContentProjectType, ContentSearchResult, ContentVersion } from '@klymon/shared-types';

const CURSEFORGE_BASE = 'https://api.curseforge.com/v1';
const MINECRAFT_GAME_ID = 432;
const CLASS_IDS: Record<string, number> = {
  mod: 6,
  modpack: 4471,
  resourcepack: 12,
  shader: 6552,
  datapack: 6,
};
const LOADER_IDS: Record<string, number> = {
  forge: 1,
  fabric: 4,
  quilt: 5,
  neoforge: 6,
};

export interface ContentSearchQuery {
  query: string;
  projectType: ContentProjectType;
  gameVersion?: string | null;
  loader?: string | null;
  limit?: number;
  offset?: number;
  sort?: 'relevance' | 'downloads' | 'updated' | 'newest';
}

export interface ContentVersionQuery {
  gameVersion?: string | null;
  loader?: string | null;
}

interface CurseForgeMod {
  id: number;
  slug: string;
  name: string;
  summary: string;
  authors?: Array<{ name?: string }>;
  logo?: { thumbnailUrl?: string; url?: string };
  downloadCount: number;
  categories?: Array<{ name: string }>;
  links?: { websiteUrl?: string; wikiUrl?: string | null; issuesUrl?: string | null; sourceUrl?: string | null };
  dateModified: string;
  screenshots?: Array<{ url?: string; title?: string; description?: string; thumbnailUrl?: string }>;
}

/**
 * CurseForge descriptions are raw HTML. The renderer never gets markup from
 * here: tags are stripped to plain text so the detail page needs no sanitizer.
 */
export function curseForgeHtmlToText(html: string): string {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(br|p|div|li|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 60_000);
}

interface CurseForgeFile {
  id: number;
  displayName: string;
  downloadUrl: string | null;
  fileName: string;
  fileLength: number;
  fileDate: string;
  gameVersions: string[];
  modLoaders?: Array<{ id: string }>;
  releaseType: number;
  hashes?: Array<{ algo: number; value: string }>;
  dependencies?: Array<{ modId: number; relationType: number }>;
}

export class CurseForgeClient {
  constructor(private readonly apiKey: string | null) {}

  ensureKey(): string {
    if (!this.apiKey) {
      throw new LauncherError('FORBIDDEN', 'CurseForge requires an API key. Add one in Settings → Integrations to enable CurseForge search and downloads.');
    }
    return this.apiKey;
  }

  headers(): Record<string, string> {
    return { 'x-api-key': this.ensureKey(), 'User-Agent': USER_AGENT, Accept: 'application/json' };
  }

  async search(query: ContentSearchQuery): Promise<ContentSearchResult> {
    const params = new URLSearchParams({
      gameId: String(MINECRAFT_GAME_ID),
      classId: String(CLASS_IDS[query.projectType] ?? 6),
      searchFilter: query.query,
      sortField: query.sort === 'downloads' ? '6' : query.sort === 'updated' ? '3' : '1',
      sortOrder: 'desc',
      index: String(query.offset ?? 0),
      pageSize: String(query.limit ?? 20),
    });
    if (query.gameVersion) params.set('gameVersion', query.gameVersion);
    if (query.loader) {
      const loaderId = LOADER_IDS[query.loader];
      if (loaderId) params.set('modLoaderType', String(loaderId));
    }
    const response = await fetchJson<{ data?: CurseForgeMod[]; pagination?: { totalCount?: number } }>(
      `${CURSEFORGE_BASE}/mods/search?${params.toString()}`,
      { headers: this.headers(), timeoutMs: 20_000 },
    );
    return {
      hits: (response.data ?? []).map((mod) => this.mapMod(mod, query.projectType)),
      totalHits: response.pagination?.totalCount ?? 0,
      offset: query.offset ?? 0,
      limit: query.limit ?? 20,
    };
  }

  async project(id: string): Promise<ContentProject> {
    const response = await fetchJson<{ data: CurseForgeMod }>(`${CURSEFORGE_BASE}/mods/${encodeURIComponent(id)}`, {
      headers: this.headers(),
      timeoutMs: 20_000,
    });
    return this.mapMod(response.data, 'mod');
  }

  async projectDetail(id: string, projectType: ContentProjectType = 'mod'): Promise<ContentProjectDetail> {
    const response = await fetchJson<{ data: CurseForgeMod }>(`${CURSEFORGE_BASE}/mods/${encodeURIComponent(id)}`, {
      headers: this.headers(),
      timeoutMs: 20_000,
    });
    const mod = response.data;
    const base = this.mapMod(mod, projectType);
    let body = '';
    try {
      const description = await fetchJson<{ data?: string }>(`${CURSEFORGE_BASE}/mods/${encodeURIComponent(id)}/description`, {
        headers: this.headers(),
        timeoutMs: 20_000,
      });
      if (typeof description.data === 'string') body = curseForgeHtmlToText(description.data);
    } catch {
      // The page still works with the summary when the description fails.
    }
    return {
      ...base,
      body,
      bodyFormat: 'text',
      gallery: (mod.screenshots ?? [])
        .map((shot) => ({ url: shot.url ?? shot.thumbnailUrl ?? '', title: shot.title ?? null, description: shot.description ?? null }))
        .filter((shot) => shot.url.startsWith('https://'))
        .slice(0, 24),
      issuesUrl: mod.links?.issuesUrl ?? null,
      sourceUrl: mod.links?.sourceUrl ?? null,
      wikiUrl: mod.links?.wikiUrl ?? null,
      discordUrl: null,
      clientSide: null,
      serverSide: null,
    };
  }

  async versions(projectId: string, options: ContentVersionQuery = {}): Promise<ContentVersion[]> {
    const params = new URLSearchParams({ pageSize: '50' });
    if (options.gameVersion) params.set('gameVersion', options.gameVersion);
    if (options.loader) {
      const loaderId = LOADER_IDS[options.loader];
      if (loaderId) params.set('modLoaderType', String(loaderId));
    }
    const response = await fetchJson<{ data?: CurseForgeFile[] }>(
      `${CURSEFORGE_BASE}/mods/${encodeURIComponent(projectId)}/files?${params.toString()}`,
      { headers: this.headers(), timeoutMs: 20_000 },
    );
    return (response.data ?? []).map((file) => this.mapFile(file, projectId));
  }

  async version(projectId: string, fileId: string): Promise<ContentVersion> {
    const response = await fetchJson<{ data: CurseForgeFile }>(
      `${CURSEFORGE_BASE}/mods/${encodeURIComponent(projectId)}/files/${encodeURIComponent(fileId)}`,
      { headers: this.headers(), timeoutMs: 20_000 },
    );
    return this.mapFile(response.data, projectId);
  }

  mapMod(mod: CurseForgeMod, projectType: ContentProjectType): ContentProject {
    return {
      source: 'curseforge',
      id: String(mod.id),
      slug: mod.slug,
      title: mod.name,
      description: mod.summary,
      author: mod.authors?.[0]?.name ?? 'Unknown',
      iconUrl: mod.logo?.thumbnailUrl ?? mod.logo?.url ?? null,
      downloads: mod.downloadCount,
      follows: 0,
      categories: (mod.categories ?? []).map((category) => category.name),
      license: 'See project page',
      projectUrl: mod.links?.websiteUrl ?? `https://www.curseforge.com/minecraft/mc-mods/${mod.slug}`,
      updatedAt: mod.dateModified,
      projectType,
    };
  }

  mapFile(file: CurseForgeFile, projectId: string): ContentVersion {
    // Author-blocked files are marked, never thrown: one blocked file must not
    // kill the whole versions list. Install paths refuse them explicitly.
    const blocked = !file.downloadUrl;
    const dependencies = (file.dependencies ?? []).map((dependency) => ({
      projectId: String(dependency.modId),
      versionId: null,
      type: dependency.relationType === 3 ? 'incompatible' : dependency.relationType === 2 ? 'optional' : 'required',
      name: null,
    }));
    const sha1 = file.hashes?.find((hash) => hash.algo === 1)?.value;
    return {
      id: String(file.id),
      projectId,
      name: file.displayName,
      versionNumber: file.displayName,
      gameVersions: file.gameVersions.filter((version) => !version.includes('Java')),
      loaders: (file.modLoaders ?? []).map((loader) => loader.id.replace(/-\d+$/, '')),
      downloadUrl: file.downloadUrl ?? null,
      blocked,
      blockedReason: blocked
        ? `The author of "${file.displayName}" disabled third-party downloads. Download it from CurseForge and import the file manually.`
        : null,
      fileName: file.fileName,
      fileSize: file.fileLength,
      hashes: sha1 ? { sha1 } : {},
      dependencies,
      releaseType: file.releaseType === 2 ? 'beta' : file.releaseType === 3 ? 'alpha' : 'release',
      publishedAt: file.fileDate,
      projectUrl: `https://www.curseforge.com/projects/${projectId}`,
      iconUrl: null,
    };
  }
}
