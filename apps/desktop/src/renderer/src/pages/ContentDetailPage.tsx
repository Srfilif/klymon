import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  Download,
  ExternalLink,
  FileDown,
  Heart,
  Images,
  Info,
  ListOrdered,
  Scale,
  Tag,
} from 'lucide-react';
import type { ContentProjectType, ContentSource, ContentVersion } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { cn, formatBytes, formatCount, formatDate } from '../lib/utils';
import { Alert, EmptyState, Spinner } from '../components/ui/misc';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Markdown } from '../components/content/Markdown';

const KINDS: ContentProjectType[] = ['mod', 'modpack', 'resourcepack', 'shader', 'datapack'];
const SOURCES: ContentSource[] = ['modrinth', 'curseforge'];

const LIST_ROUTE: Record<ContentProjectType, string> = {
  mod: '/mods',
  modpack: '/modpacks',
  resourcepack: '/resourcepacks',
  shader: '/shaders',
  datapack: '/mods',
};

const INSTALLED_KIND: Record<ContentProjectType, 'mod' | 'resourcepack' | 'shader' | 'modpack'> = {
  mod: 'mod',
  modpack: 'modpack',
  resourcepack: 'resourcepack',
  shader: 'shader',
  datapack: 'mod',
};

export function ContentDetailPage(): React.JSX.Element {
  const params = useParams();
  const kind = params.kind as ContentProjectType;
  const source = params.source as ContentSource;
  const projectId = params.projectId ?? '';

  if (!KINDS.includes(kind) || !SOURCES.includes(source) || projectId.length === 0) {
    return <Navigate to="/mods" replace />;
  }
  return <Detail kind={kind} source={source} projectId={projectId} />;
}

function Detail({ kind, source, projectId }: { kind: ContentProjectType; source: ContentSource; projectId: string }): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { instances, activeInstance, toast, refreshInstances } = useApp();
  const [tab, setTab] = useState('description');
  const [instanceId, setInstanceId] = useState<string>(activeInstance?.id ?? '');
  const [filterVersion, setFilterVersion] = useState('');
  const [filterLoader, setFilterLoader] = useState('all');
  const [installing, setInstalling] = useState<string | null>(null);

  const detail = useAsync(
    () => invoke('content:project', { source, projectId, projectType: kind }),
    [source, projectId, kind],
  );
  const versions = useAsync<ContentVersion[]>(
    () => invoke('content:versions', { source, projectId }),
    [source, projectId],
  );
  const installed = useAsync(
    () =>
      instanceId && kind !== 'modpack'
        ? invoke('content:installed', { instanceId, kind: INSTALLED_KIND[kind] })
        : Promise.resolve([]),
    [instanceId, kind],
  );

  const project = detail.data;
  const installedRow = useMemo(
    () => (installed.data ?? []).find((row) => row.projectId === project?.id || row.projectId === project?.slug),
    [installed.data, project?.id, project?.slug],
  );

  const filtered = useMemo(() => {
    const query = filterVersion.trim().toLowerCase();
    return (versions.data ?? []).filter((version) => {
      if (filterLoader !== 'all' && !version.loaders.some((loader) => loader.toLowerCase().includes(filterLoader))) return false;
      if (query && !version.gameVersions.some((game) => game.toLowerCase().includes(query))) return false;
      return true;
    });
  }, [versions.data, filterLoader, filterVersion]);

  const loaders = useMemo(() => {
    const set = new Set<string>();
    for (const version of versions.data ?? []) for (const loader of version.loaders) set.add(loader);
    return [...set].sort();
  }, [versions.data]);

  const install = async (versionId: string | null): Promise<void> => {
    if (!project) return;
    if (kind !== 'modpack' && !instanceId) {
      toast(t('content.detail.noInstance'), 'error');
      return;
    }
    setInstalling(versionId ?? 'latest');
    try {
      if (kind === 'modpack') {
        const result = await invoke('content:install-modpack', {
          source,
          projectId: project.id,
          versionId,
          name: project.title.slice(0, 48),
        });
        toast(`✓ ${result.name} (${result.files})`, 'success');
        await refreshInstances();
      } else {
        await invoke('content:install', { instanceId, source, projectId: project.id, versionId, kind });
        toast(`✓ ${project.title}`, 'success');
        installed.reload();
      }
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setInstalling(null);
    }
  };

  const openDependency = async (dependencyProjectId: string): Promise<void> => {
    try {
      // Dependencies rarely carry their kind: discover it before navigating so
      // the detail page installs with the right type.
      const dependency = await invoke('content:project', { source, projectId: dependencyProjectId, projectType: kind });
      navigate(`/content/${dependency.projectType}/${source}/${dependency.id}`);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  if (detail.loading) return <Spinner label={t('common.loading')} />;
  if (detail.error || !project) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink kind={kind} />
        <Alert variant="error">{detail.error ?? t('error.NOT_FOUND')}</Alert>
      </div>
    );
  }

  const externalLinks = [
    { label: source === 'modrinth' ? 'Modrinth' : 'CurseForge', url: project.projectUrl },
    { label: 'Issues', url: project.issuesUrl },
    { label: 'Source', url: project.sourceUrl },
    { label: 'Wiki', url: project.wikiUrl },
    { label: 'Discord', url: project.discordUrl },
  ].filter((entry): entry is { label: string; url: string } => Boolean(entry.url));

  return (
    <div className="flex flex-col gap-5">
      <BackLink kind={kind} />

      <Card className="overflow-hidden border-primary/20">
        <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" aria-hidden />
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-4 sm:flex-row">
            {project.iconUrl ? (
              <img src={project.iconUrl} alt="" className="size-20 shrink-0 rounded-xl border border-border/60 object-cover" />
            ) : (
              <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-muted">
                <Boxes className="size-8 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight">{project.title}</h1>
                <Badge variant="muted">{source === 'modrinth' ? 'Modrinth' : 'CurseForge'}</Badge>
                {installedRow ? <Badge variant="success">{t('content.detail.installed')}</Badge> : null}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('content.by')} {project.author}
              </p>
              <p className="mt-1.5 text-[13px]">{project.description}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Download className="size-3.5" /> {formatCount(project.downloads)}
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="size-3.5" /> {formatCount(project.follows)} {t('content.detail.follows').toLowerCase()}
                </span>
                <span className="flex items-center gap-1">
                  <CalendarDays className="size-3.5" /> {t('content.detail.updated')} {formatDate(project.updatedAt)}
                </span>
                <span className="flex items-center gap-1">
                  <Scale className="size-3.5" /> {project.license}
                </span>
              </div>
              {project.categories.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.categories.slice(0, 8).map((category) => (
                    <Badge key={category} variant="outline" className="flex items-center gap-1">
                      <Tag className="size-3" /> {category}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
            {kind === 'modpack' ? (
              <Alert variant="info" className="flex-1">
                {t('content.modpacksNote')}
              </Alert>
            ) : (
              <div className="min-w-52 flex-1">
                <Select
                  aria-label={t('content.detail.selectInstance')}
                  value={instanceId}
                  placeholder={t('content.detail.selectInstance')}
                  options={instances.map((instance) => ({ value: instance.id, label: `${instance.name} · ${instance.mcVersion}` }))}
                  onValueChange={setInstanceId}
                />
              </div>
            )}
            <Button loading={installing === 'latest'} disabled={versions.loading || (kind !== 'modpack' && !instanceId)} onClick={() => void install(null)}>
              <FileDown className="size-4" /> {t('content.detail.installLatest')}
            </Button>
            <Button variant="outline" onClick={() => void invoke('app:open-external', { url: project.projectUrl })}>
              <ExternalLink className="size-4" /> {t('content.detail.openOriginal')}
            </Button>
          </div>
          {installedRow ? (
            <p className="text-[11px] text-success">
              {t('content.detail.installedIn')} · {installedRow.versionNumber ?? installedRow.fileName}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="description" className="flex items-center gap-1.5">
            <Info className="size-3.5" /> {t('content.detail.description')}
          </TabsTrigger>
          <TabsTrigger value="versions" className="flex items-center gap-1.5">
            <ListOrdered className="size-3.5" /> {t('content.detail.versions')} · {(versions.data ?? []).length}
          </TabsTrigger>
          <TabsTrigger value="gallery" className="flex items-center gap-1.5">
            <Images className="size-3.5" /> {t('content.detail.gallery')} · {project.gallery.length}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="description" className="mt-4">
          <Card>
            <CardContent className="p-5">
              {project.clientSide || project.serverSide ? (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {project.clientSide ? <Badge variant="outline">{t('content.detail.client')}: {project.clientSide}</Badge> : null}
                  {project.serverSide ? <Badge variant="outline">{t('content.detail.server')}: {project.serverSide}</Badge> : null}
                </div>
              ) : null}
              {project.body.trim().length > 0 ? (
                project.bodyFormat === 'markdown' ? (
                  <Markdown text={project.body} />
                ) : (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{project.body}</p>
                )
              ) : (
                <p className="text-xs text-muted-foreground">{t('content.detail.noDescription')}</p>
              )}
              {externalLinks.length > 0 ? (
                <div className="mt-4 border-t border-border/60 pt-3">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('content.detail.links')}</p>
                  <div className="flex flex-wrap gap-2">
                    {externalLinks.map((entry) => (
                      <Button key={entry.label} variant="outline" size="sm" onClick={() => void invoke('app:open-external', { url: entry.url })}>
                        <ExternalLink className="size-3" /> {entry.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="versions" className="mt-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <div className="min-w-48 flex-1">
                <Input value={filterVersion} onChange={(event) => setFilterVersion(event.target.value)} placeholder={t('content.detail.filterVersion')} />
              </div>
              <Select
                aria-label={t('content.detail.allLoaders')}
                value={filterLoader}
                className="w-44"
                options={[{ value: 'all', label: t('content.detail.allLoaders') }, ...loaders.map((loader) => ({ value: loader, label: loader }))]}
                onValueChange={setFilterLoader}
              />
            </div>
            {versions.loading ? <Spinner label={t('common.loading')} /> : null}
            {versions.error ? <Alert variant="error">{versions.error}</Alert> : null}
            {!versions.loading && filtered.length === 0 ? <EmptyState title={t('content.detail.noVersions')} /> : null}
            <div className="flex flex-col gap-2">
              {filtered.map((version) => (
                <VersionRow
                  key={version.id}
                  version={version}
                  kind={kind}
                  installed={installedRow?.versionId === version.id}
                  installing={installing === version.id}
                  canInstall={kind === 'modpack' || instanceId !== ''}
                  onInstall={() => void install(version.id)}
                  onOpenDependency={(dependencyProjectId) => void openDependency(dependencyProjectId)}
                />
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="gallery" className="mt-4">
          {project.gallery.length === 0 ? (
            <EmptyState title={t('content.detail.noGallery')} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {project.gallery.map((image) => (
                <button
                  key={image.url}
                  type="button"
                  onClick={() => void invoke('app:open-external', { url: image.url })}
                  className="focus-ring group overflow-hidden rounded-lg border border-border/60 bg-surface-raised/40 text-left"
                  title={image.title ?? image.url}
                >
                  <img src={image.url} alt={image.title ?? ''} loading="lazy" className="aspect-video w-full object-cover transition-transform group-hover:scale-[1.02]" />
                  {image.title || image.description ? (
                    <p className="truncate px-3 py-2 text-[11px] text-muted-foreground">{image.title ?? image.description}</p>
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BackLink({ kind }: { kind: ContentProjectType }): React.JSX.Element {
  const { t } = useI18n();
  return (
    <Link to={LIST_ROUTE[kind]} className="focus-ring inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" /> {t('content.detail.back')}
    </Link>
  );
}

function VersionRow({
  version,
  kind,
  installed,
  installing,
  canInstall,
  onInstall,
  onOpenDependency,
}: {
  version: ContentVersion;
  kind: ContentProjectType;
  installed: boolean;
  installing: boolean;
  canInstall: boolean;
  onInstall: () => void;
  onOpenDependency: (projectId: string) => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{version.versionNumber}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {formatDate(version.publishedAt)} · {formatBytes(version.fileSize)} · {version.fileName}
            </p>
          </div>
          <Badge variant={version.releaseType === 'release' ? 'success' : version.releaseType === 'beta' ? 'warning' : 'muted'}>
            {version.releaseType}
          </Badge>
          {installed ? <Badge variant="outline">{t('content.detail.installed')}</Badge> : null}
          {version.blocked ? (
            <Button variant="outline" size="sm" disabled title={version.blockedReason ?? t('content.blocked')}>
              {t('content.blocked')}
            </Button>
          ) : (
            <Button size="sm" loading={installing} disabled={!canInstall} onClick={onInstall}>
              <Download className="size-3.5" /> {t('common.install')}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {version.gameVersions.slice(0, 6).map((game) => (
            <Badge key={game} variant="muted">{game}</Badge>
          ))}
          {version.gameVersions.length > 6 ? <Badge variant="muted">+{version.gameVersions.length - 6}</Badge> : null}
          {version.loaders.map((loader) => (
            <Badge key={loader} variant="outline">{loader}</Badge>
          ))}
        </div>
        {version.dependencies.length > 0 ? (
          <div>
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              className="focus-ring text-[11px] text-primary underline-offset-2 hover:underline"
            >
              {t('content.detail.dependencies')} · {version.dependencies.length}
            </button>
            {expanded ? (
              <ul className={cn('mt-1.5 flex flex-col gap-1', kind === 'modpack' && 'opacity-90')}>
                {version.dependencies.map((dependency, index) => (
                  <li key={`${dependency.projectId}-${index}`} className="flex items-center gap-2 text-[11px]">
                    <Badge variant={dependency.type === 'required' ? 'destructive' : dependency.type === 'optional' ? 'warning' : 'muted'}>
                      {dependency.type === 'required'
                        ? t('content.detail.dep.required')
                        : dependency.type === 'optional'
                          ? t('content.detail.dep.optional')
                          : t('content.detail.dep.incompatible')}
                    </Badge>
                    {dependency.projectId ? (
                      <button
                        type="button"
                        onClick={() => onOpenDependency(dependency.projectId as string)}
                        className="focus-ring truncate font-mono text-primary underline-offset-2 hover:underline"
                        title={dependency.projectId}
                      >
                        {dependency.name ?? dependency.projectId}
                      </button>
                    ) : (
                      <span className="truncate text-muted-foreground">{dependency.name ?? '—'}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
