import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Download, Terminal, Users, X } from 'lucide-react';
import { useApp } from '../../lib/app-context';
import { useI18n } from '../../lib/i18n';
import { usePlatform } from '../../lib/platform';
import { useProgressionProfile } from '../../lib/progression';
import { cn, formatSpeed, shortUuid } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress, Spinner } from '../ui/misc';
import { ConsoleDrawer } from './ConsoleDrawer';
import { CrashDialog } from './CrashDialog';
import { MusicMiniPlayer } from './MusicMiniPlayer';
import { SidebarNav } from './SidebarNav';

export function Shell(): React.JSX.Element {
  const { t } = useI18n();
  const { settings, activeAccount, launch, downloads, toasts, dismissToast, instances } = useApp();
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);

  const activeDownloads = useMemo(() => downloads.filter((entry) => entry.state === 'running' || entry.state === 'queued'), [downloads]);
  const runningInstance = instances.find((instance) => instance.id === launch.instanceId);

  return (
    <div className="relative flex h-full flex-col">
      {settings?.backgroundImage ? (
        <div className="app-background-image" style={{ backgroundImage: `url(${settings.backgroundImage})` }} aria-hidden />
      ) : null}
      <div className="relative z-10 flex min-h-0 flex-1">
        <aside className="flex w-[236px] shrink-0 flex-col gap-4 border-r border-border/70 bg-surface/70 px-3 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-2.5 px-2">
            <div className="grid size-9 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-base font-black text-white shadow-lg shadow-primary/30">
              K
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">Klymon</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Launcher</p>
            </div>
          </div>

          <NavLink
            to="/accounts"
            className="focus-ring flex items-center gap-2.5 rounded-md border border-border/60 bg-surface-raised/60 px-2.5 py-2 hover:border-primary/40"
          >
            {activeAccount ? (
              <>
                <div className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary/20 text-xs font-bold uppercase text-primary">
                  {activeAccount.name.slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{activeAccount.name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {activeAccount.type === 'microsoft' ? t('accounts.premium') : `${t('accounts.offline')} · ${shortUuid(activeAccount.uuid)}`}
                  </p>
                </div>
                <span className={cn('size-1.5 rounded-full', activeAccount.sessionValid ? 'bg-success' : 'bg-warning')} />
              </>
            ) : (
              <>
                <div className="grid size-8 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                  <Users className="size-4" />
                </div>
                <p className="text-xs text-muted-foreground">{t('accounts.empty')}</p>
              </>
            )}
          </NavLink>

          <SidebarNav />

          <button
            type="button"
            onClick={() => setConsoleOpen(true)}
            className="focus-ring flex items-center justify-between rounded-md border border-border/60 bg-surface-raised/50 px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <span className="flex items-center gap-2">
              <Terminal className="size-3.5" />
              {t('nav.console')}
            </span>
            <Badge variant={launch.phase === 'running' ? 'success' : 'muted'}>{launch.phase}</Badge>
          </button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-surface/40 px-5 backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-3">
              {launch.phase !== 'idle' ? (
                <div className="flex min-w-0 items-center gap-2 rounded-md border border-border/70 bg-surface-raised/70 px-2.5 py-1">
                  <span
                    className={cn(
                      'size-1.5 rounded-full',
                      launch.phase === 'running' ? 'bg-success' : launch.phase === 'failed' ? 'bg-destructive' : 'bg-primary',
                    )}
                  />
                  <p className="max-w-[380px] truncate text-[11px] text-muted-foreground">
                    {runningInstance ? `${runningInstance.name} — ` : ''}
                    {launch.message || launch.phase}
                  </p>
                  {launch.phase !== 'running' && launch.phase !== 'failed' && launch.phase !== 'exited' ? (
                    <div className="w-24">
                      <Progress value={launch.progress} />
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {settings?.showLogConsole ? t('home.ready') : 'Klymon Launcher'}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <KlymonAccountChip />
              <BalanceChip />
              <Button variant="ghost" size="icon" onClick={() => setDownloadsOpen((value) => !value)} aria-label={t('downloads.title')}>
                <Download className={cn('size-4', activeDownloads.length > 0 && 'text-primary')} />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setConsoleOpen(true)} aria-label={t('console.title')}>
                <Terminal className="size-4" />
              </Button>
            </div>
          </header>

          {downloadsOpen ? <DownloadsOverlay onClose={() => setDownloadsOpen(false)} /> : null}

          <main className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-24">
              <Outlet />
            </div>
          </main>

          <MusicMiniPlayer />
        </div>
      </div>

      <ConsoleDrawer open={consoleOpen} onOpenChange={setConsoleOpen} />
      <CrashDialog />

      <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-80 flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2 rounded-md border px-3 py-2 text-xs shadow-xl backdrop-blur',
              toast.variant === 'error'
                ? 'border-destructive/40 bg-destructive/15 text-destructive'
                : toast.variant === 'success'
                  ? 'border-success/40 bg-success/15 text-success'
                  : 'border-border bg-surface-raised/95 text-foreground',
            )}
          >
            <p className="flex-1">{toast.message}</p>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label={t('common.close')}>
              <X className="size-3.5 opacity-70" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function DownloadsOverlay({ onClose }: { onClose: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const { downloads } = useApp();

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const active = downloads.filter((entry) => entry.state === 'running' || entry.state === 'queued').length;

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-label={t('downloads.title')}>
      <button type="button" aria-label={t('common.close')} onClick={onClose} className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-[2px]" />
      <div className="absolute right-4 top-16 w-[min(430px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        <div className="h-0.5 bg-gradient-to-r from-primary via-accent to-primary" aria-hidden />
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            {t('downloads.title')}
            {active > 0 ? <Badge variant="success">{active}</Badge> : null}
          </p>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={t('common.close')}>
            <X className="size-4" />
          </Button>
        </div>
        <div className="max-h-[55vh] overflow-y-auto px-4 pb-4">
          {downloads.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">{t('console.empty')}</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {downloads
                .slice(-6)
                .reverse()
                .map((entry) => {
                  const fraction =
                    entry.totalBytes > 0 ? entry.receivedBytes / entry.totalBytes : entry.completedFiles / Math.max(entry.totalFiles, 1);
                  return (
                    <div key={entry.id} className="rounded-lg border border-border/60 bg-surface-raised/50 p-3">
                      <div className="flex items-center gap-2">
                        {entry.state === 'running' ? (
                          <span className="relative flex size-2 shrink-0">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                            <span className="relative inline-flex size-2 rounded-full bg-primary" />
                          </span>
                        ) : (
                          <DownloadStateDot state={entry.state} />
                        )}
                        <p className="min-w-0 flex-1 truncate text-xs font-medium">{entry.label}</p>
                        <span className="shrink-0 text-[11px] font-semibold text-primary">{Math.round(fraction * 100)}%</span>
                      </div>
                      <div className="mt-2">
                        <Progress value={fraction} />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                        <span>
                          {entry.state === 'running' ? `${formatSpeed(entry.bytesPerSecond)} · ` : ''}
                          {entry.completedFiles}/{entry.totalFiles} {t('downloads.files')}
                        </span>
                        <DownloadStateBadge state={entry.state} />
                      </div>
                      {entry.error ? <p className="mt-1 truncate text-[10px] text-destructive">{entry.error}</p> : null}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DownloadStateDot({ state }: { state: string }): React.JSX.Element {
  const color =
    state === 'completed' ? 'bg-success' : state === 'failed' ? 'bg-destructive' : state === 'cancelled' ? 'bg-warning' : 'bg-muted-foreground';
  return <span className={cn('size-2 shrink-0 rounded-full', color)} />;
}

function DownloadStateBadge({ state }: { state: string }): React.JSX.Element {
  const { t } = useI18n();
  if (state === 'completed') return <Badge variant="success">{t('downloads.complete')}</Badge>;
  if (state === 'failed') return <Badge variant="destructive">{t('common.error')}</Badge>;
  if (state === 'cancelled') return <Badge variant="warning">{t('downloads.cancel')}</Badge>;
  if (state === 'queued') return <Badge variant="muted">{state}</Badge>;
  return <Badge variant="outline">{state}</Badge>;
}

function KlymonAccountChip(): React.JSX.Element {
  const { t } = useI18n();
  const { signedIn, profile, status } = usePlatform();
  const name = profile?.username ?? status?.username;
  return (
    <NavLink
      to={signedIn ? '/profile' : '/platform'}
      className="focus-ring hidden items-center gap-1.5 rounded-md border border-border/60 bg-surface-raised/50 px-2.5 py-1.5 text-[11px] text-muted-foreground hover:text-foreground sm:flex"
      title={signedIn ? `@${name}` : t('platform.login')}
    >
      <span className={cn('size-1.5 rounded-full', signedIn ? 'bg-success' : 'bg-warning')} />
      <span className="max-w-28 truncate font-semibold">{signedIn ? `@${name}` : t('platform.login')}</span>
    </NavLink>
  );
}

function BalanceChip(): React.JSX.Element | null {
  const { t } = useI18n();
  const profile = useProgressionProfile();
  if (!profile.data) return null;
  return (
    <NavLink
      to="/profile"
      className="focus-ring hidden items-center gap-1.5 rounded-md border border-border/60 bg-surface-raised/50 px-2.5 py-1.5 text-[11px] text-muted-foreground hover:text-foreground sm:flex"
      title={t('prog.balance')}
    >
      <span className="font-bold text-warning">{profile.data.balance}</span>
      <span>{t('prog.points')}</span>
      <span className="text-muted-foreground/60">·</span>
      <span>
        {t('prog.level')} {profile.data.level.level}
      </span>
    </NavLink>
  );
}

export function LaunchOverlayFallback(): React.JSX.Element {
  return (
    <div className="grid h-full place-items-center">
      <Spinner label="…" />
    </div>
  );
}
