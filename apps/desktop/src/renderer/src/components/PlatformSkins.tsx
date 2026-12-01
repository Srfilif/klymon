import { useEffect, useState } from 'react';
import { Globe, Lock, Shirt, Trash2, Upload, UserRoundSearch } from 'lucide-react';
import type { PlatformSkinModel } from '@klymon/shared-types';
import { invoke, errorMessage, useAsync } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { usePlatform } from '../lib/platform';
import { Alert, EmptyState } from './ui/misc';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { SkinPreview2D } from './SkinPreview2D';

type Tab = 'mine' | 'community';

const textures = new Map<string, Promise<string>>();

/** Data URL of a platform skin, cached for the session (private skins need the signed-in main process). */
function useTexture(id: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    let pending = textures.get(id);
    if (!pending) {
      pending = invoke('platform:skin-texture', { id });
      pending.catch(() => textures.delete(id));
      textures.set(id, pending);
    }
    pending.then((value) => !cancelled && setUrl(value), () => undefined);
    return () => {
      cancelled = true;
    };
  }, [id]);
  return url;
}

function SkinTile({ skin, busy, onUse, onMojang, onVisibility, onDelete }: {
  skin: PlatformSkinModel;
  busy: boolean;
  onUse: () => void;
  /** Only for Microsoft accounts: upload this skin to Minecraft. */
  onMojang?: () => void;
  onVisibility?: () => void;
  onDelete?: () => void;
}): React.JSX.Element {
  const { t } = useI18n();
  const url = useTexture(skin.id);
  return (
    <Card className={skin.active ? 'border-success/60' : undefined}>
      <CardContent className="flex flex-col gap-3 p-3">
        <div className="grid place-items-center rounded-md bg-surface-raised/60 py-2">
          <SkinPreview2D skinUrl={url} variant={skin.model} maxHeight={150} label={skin.name} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{skin.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {skin.owner.username} · {t('kskins.uses', { count: skin.uses })}
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {skin.mine ? (
              <Badge variant={skin.visibility === 'public' ? 'default' : 'warning'}>
                {skin.visibility === 'public' ? <Globe className="mr-1 size-3" /> : <Lock className="mr-1 size-3" />}
                {skin.visibility === 'public' ? t('kskins.public') : t('kskins.private')}
              </Badge>
            ) : null}
            {skin.active ? <Badge variant="success">{t('kskins.inUse')}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant={skin.active ? 'outline' : 'default'} disabled={busy} onClick={onUse}>
            <Shirt className="size-3.5" /> {skin.active ? t('kskins.remove') : t('kskins.use')}
          </Button>
          {onMojang ? (
            <Button size="sm" variant="outline" disabled={busy} onClick={onMojang} title={t('kskins.applyMojangHint')}>
              {t('kskins.applyMojang')}
            </Button>
          ) : null}
          {onVisibility ? (
            <Button size="sm" variant="outline" disabled={busy} onClick={onVisibility}>
              {skin.visibility === 'public' ? t('kskins.makePrivate') : t('kskins.publish')}
            </Button>
          ) : null}
          {onDelete ? (
            <Button size="sm" variant="ghost" disabled={busy} onClick={onDelete} aria-label={t('common.delete')}>
              <Trash2 className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * The Klymon skin library, the only library once signed in: your uploads and the community explorer.
 * Skins are worn by the active game account (server side); nothing is kept in a local library.
 */
export function PlatformSkins({ account }: { account: { id: string; type: 'microsoft' | 'offline' } | null }): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const { status } = usePlatform();
  const [tab, setTab] = useState<Tab>('mine');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [uploadPublic, setUploadPublic] = useState(false);
  const [player, setPlayer] = useState('');
  const signedIn = status?.signedIn ?? false;
  const accountId = account?.id ?? null;

  const mine = useAsync<PlatformSkinModel[]>(() => (signedIn ? invoke('platform:skins-mine') : Promise.resolve([])), [signedIn]);
  const community = useAsync(() => (signedIn ? invoke('platform:skins-community', { search: search.trim() || undefined }) : Promise.resolve({ items: [], total: 0 })), [signedIn, search]);

  const run = async (task: () => Promise<void>, done: string): Promise<void> => {
    setBusy(true);
    try {
      await task();
      toast(done, 'success');
      mine.reload();
      community.reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!signedIn) {
    return (
      <Alert variant="info" title={t('kskins.title')}>
        {t('kskins.signIn')}
      </Alert>
    );
  }

  const visibility = uploadPublic ? 'public' : 'private';
  const use = (skin: PlatformSkinModel): Promise<void> =>
    run(async () => {
      await invoke('platform:skin-use', { id: skin.active ? null : skin.id, accountId });
    }, skin.active ? t('kskins.removed') : t('kskins.used'));

  const items = tab === 'mine' ? mine.data ?? [] : community.data?.items ?? [];

  return (
    <section className="flex flex-col gap-3" aria-labelledby="kskins-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="kskins-title" className="text-base font-semibold">{t('kskins.title')}</h2>
          <p className="text-xs text-muted-foreground">{t('kskins.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setUploadPublic((value) => !value)} aria-pressed={uploadPublic}>
            {uploadPublic ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />} {uploadPublic ? t('kskins.public') : t('kskins.private')}
          </Button>
          <Button size="sm" loading={busy} onClick={() => void run(async () => { await invoke('platform:skin-import-file', { visibility }); }, t('kskins.uploaded'))}>
            <Upload className="size-3.5" /> {t('kskins.importFile')}
          </Button>
          <Input className="h-8 w-40" value={player} onChange={(event) => setPlayer(event.target.value)} placeholder={t('kskins.playerName')} aria-label={t('kskins.playerName')} />
          <Button size="sm" variant="outline" loading={busy} disabled={player.trim().length < 3} onClick={() => void run(async () => { await invoke('platform:skin-import-player', { username: player.trim(), visibility }); setPlayer(''); }, t('kskins.uploaded'))}>
            <UserRoundSearch className="size-3.5" /> {t('kskins.importPlayer')}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['mine', 'community'] as const).map((value) => (
          <Button key={value} size="sm" variant={tab === value ? 'default' : 'outline'} onClick={() => setTab(value)}>
            {value === 'mine' ? t('kskins.tabMine') : t('kskins.tabCommunity')}
          </Button>
        ))}
        {tab === 'community' ? <Input className="h-8 w-56" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('kskins.search')} /> : null}
      </div>

      {(tab === 'mine' ? mine.error : community.error) ? <Alert variant="error">{tab === 'mine' ? mine.error : community.error}</Alert> : null}
      {items.length === 0 && !mine.loading && !community.loading ? <EmptyState title={tab === 'mine' ? t('kskins.emptyMine') : t('kskins.emptyCommunity')} /> : null}

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((skin) => (
          <li key={skin.id}>
            <SkinTile
              skin={skin}
              busy={busy}
              onUse={() => void use(skin)}
              onMojang={account?.type === 'microsoft' && accountId ? () => void run(async () => { await invoke('platform:skin-apply-microsoft', { id: skin.id, accountId }); }, t('kskins.appliedMojang')) : undefined}
              onVisibility={skin.mine ? () => void run(async () => { await invoke('platform:skin-update', { id: skin.id, visibility: skin.visibility === 'public' ? 'private' : 'public' }); }, t('kskins.updated')) : undefined}
              onDelete={skin.mine ? () => void run(async () => { await invoke('platform:skin-delete', { id: skin.id }); textures.delete(skin.id); }, t('kskins.deleted')) : undefined}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
