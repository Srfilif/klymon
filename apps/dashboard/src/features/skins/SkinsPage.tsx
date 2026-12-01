import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Skin, SkinModel } from '@klymon/api-client';
import { Globe, Lock, Upload } from 'lucide-react';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { useApiResource } from '../../core/useApiResource';
import { Alert, Badge, Button, ConfirmDialog, EmptyState, Field, Loading, PageHeader, SelectField, cx } from '../../ui';
import { forgetSkinTexture, SkinPreview } from './SkinPreview';
import { UploadSkinDialog } from './UploadSkinDialog';

type Tab = 'mine' | 'community';

interface SkinCardProps {
  skin: Skin;
  busy: boolean;
  onUse: (skin: Skin) => void;
  onToggleVisibility?: (skin: Skin) => void;
  onDelete?: (skin: Skin) => void;
}

function SkinCard({ skin, busy, onUse, onToggleVisibility, onDelete }: SkinCardProps): React.JSX.Element {
  return (
    <li className={cx('skin-card', skin.active && 'is-active')}>
      <div className="skin-stage">
        <SkinPreview skinId={skin.id} model={skin.model} scale={7} label={`Skin ${skin.name}`} />
      </div>
      <div className="skin-meta">
        <h3>{skin.name}</h3>
        <p className="muted">
          por <Link to={`/u/${skin.owner.username}`}>{skin.owner.username}</Link> · {skin.uses} {skin.uses === 1 ? 'jugador la usa' : 'jugadores la usan'}
        </p>
        <div className="row-meta">
          <Badge>{skin.model === 'slim' ? 'Brazos finos' : 'Clásica'}</Badge>
          {skin.mine ? (
            skin.visibility === 'public' ? <Badge tone="info"><Globe size={11} aria-hidden="true" /> Pública</Badge> : <Badge tone="warn"><Lock size={11} aria-hidden="true" /> Privada</Badge>
          ) : null}
          {skin.active ? <Badge tone="ok">En uso</Badge> : null}
        </div>
      </div>
      <div className="skin-actions">
        <Button size="sm" variant={skin.active ? 'default' : 'primary'} onClick={() => onUse(skin)} disabled={busy}>
          {skin.active ? 'Quitar' : 'Usar'}
        </Button>
        {onToggleVisibility ? (
          <Button size="sm" onClick={() => onToggleVisibility(skin)} disabled={busy}>
            {skin.visibility === 'public' ? 'Hacer privada' : 'Publicar'}
          </Button>
        ) : null}
        {onDelete ? (
          <Button size="sm" variant="danger" onClick={() => onDelete(skin)} disabled={busy}>
            Eliminar
          </Button>
        ) : null}
      </div>
    </li>
  );
}

export function SkinsPage(): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const { notify } = useToast();
  const [tab, setTab] = useState<Tab>('mine');
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Skin | null>(null);
  const mine = useApiResource((api) => api.mySkins());
  const accounts = useApiResource((api) => api.minecraftAccounts());
  const [accountId, setAccountId] = useState('');
  const action = useAction();

  // Community explorer state.
  const [search, setSearch] = useState('');
  const [model, setModel] = useState<'' | SkinModel>('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [offset, setOffset] = useState(0);
  const PAGE = 12;
  const community = useApiResource((api) => api.communitySkins({ search: search.trim() || undefined, model: model || undefined, sort, limit: PAGE, offset }));
  const { reload: reloadCommunity } = community;

  useEffect(() => {
    if (tab !== 'community') return undefined;
    const timer = window.setTimeout(() => void reloadCommunity(), 250);
    return () => window.clearTimeout(timer);
  }, [tab, search, model, sort, offset, reloadCommunity]);

  const refreshAll = useCallback(async (): Promise<void> => {
    await Promise.all([mine.reload(), community.reload(), refreshUser()]);
  }, [mine, community, refreshUser]);

  const linked = accounts.data ?? [];
  // Skins belong to a game account: the selected one (default: the first linked).
  const account = linked.find((entry) => entry.id === accountId) ?? linked[0] ?? null;
  const wearing = (skin: Skin): Skin => ({ ...skin, active: account?.skinId === skin.id });

  const use = (skin: Skin): void => {
    void action.run(async () => {
      await client.useSkin(skin.active ? null : skin.id, account?.id);
      await Promise.all([refreshAll(), accounts.reload()]);
      notify(skin.active ? `Skin retirada de ${account?.username ?? 'tu cuenta'}.` : `${account?.username ?? 'Tu cuenta'} ahora usa «${skin.name}».`);
    });
  };

  const toggleVisibility = (skin: Skin): void => {
    void action.run(async () => {
      const next = skin.visibility === 'public' ? 'private' : 'public';
      await client.updateSkin(skin.id, { visibility: next });
      forgetSkinTexture(skin.id);
      await refreshAll();
      notify(next === 'public' ? 'Skin publicada en la comunidad.' : 'Skin ahora privada.');
    });
  };

  const confirmDelete = (): void => {
    if (!deleting) return;
    void action.run(async () => {
      await client.deleteSkin(deleting.id);
      forgetSkinTexture(deleting.id);
      setDeleting(null);
      await refreshAll();
      notify('Skin eliminada.');
    });
  };

  const items = mine.data ?? [];
  const page = community.data;

  return (
    <div className="stack">
      <PageHeader
        title="Skins"
        description="Tu biblioteca y el explorador de la comunidad. Cada skin se usa en una cuenta de Minecraft concreta."
        actions={<Button variant="primary" onClick={() => setUploading(true)}><Upload size={16} aria-hidden="true" /> Subir skin</Button>}
      />
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}

      {linked.length === 0 && accounts.data ? (
        <Alert tone="warn" title="Vincula una cuenta de Minecraft" action={<Link className="button small" to="/minecraft">Vincular</Link>}>
          Las skins se usan en una cuenta de juego. Desde el launcher tus cuentas se vinculan solas al iniciar sesión.
        </Alert>
      ) : (
        <SelectField label="Usar skins en la cuenta" value={account?.id ?? ''} onChange={(event) => setAccountId(event.target.value)}>
          {linked.map((entry) => <option key={entry.id} value={entry.id}>{entry.username} · {entry.kind === 'microsoft' ? 'Microsoft' : entry.kind === 'offline' ? 'Offline' : 'Manual'}</option>)}
        </SelectField>
      )}

      <div className="tabs" role="tablist" aria-label="Skins">
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={cx('tab', tab === 'mine' && 'is-active')} onClick={() => setTab('mine')}>Mis skins ({items.length})</button>
        <button type="button" role="tab" aria-selected={tab === 'community'} className={cx('tab', tab === 'community' && 'is-active')} onClick={() => setTab('community')}>Comunidad</button>
      </div>

      {tab === 'mine' ? (
        <>
          {mine.loading && !mine.data ? <Loading /> : null}
          {mine.error ? <Alert tone="danger">{mine.error}</Alert> : null}
          {mine.data && items.length === 0 ? (
            <EmptyState title="Aún no has subido skins" action={<Button variant="primary" onClick={() => setUploading(true)}>Subir mi primera skin</Button>}>
              Sube un PNG de 64x64. Será privada hasta que decidas publicarla.
            </EmptyState>
          ) : null}
          <ul className="skin-grid-cards">
            {items.map((skin) => (
              <SkinCard key={skin.id} skin={wearing(skin)} busy={action.busy} onUse={use} onToggleVisibility={toggleVisibility} onDelete={setDeleting} />
            ))}
          </ul>
        </>
      ) : (
        <>
          <div className="filters filters-skins">
            <Field label="Buscar" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setOffset(0); }} placeholder="Nombre de skin o de jugador" />
            <SelectField label="Modelo" value={model} onChange={(event) => { setModel(event.target.value as '' | SkinModel); setOffset(0); }}>
              <option value="">Todos</option>
              <option value="classic">Clásico</option>
              <option value="slim">Fino</option>
            </SelectField>
            <SelectField label="Orden" value={sort} onChange={(event) => { setSort(event.target.value as 'recent' | 'popular'); setOffset(0); }}>
              <option value="recent">Más recientes</option>
              <option value="popular">Más usadas</option>
            </SelectField>
          </div>
          {community.loading && !page ? <Loading /> : null}
          {community.error ? <Alert tone="danger">{community.error}</Alert> : null}
          {page && page.items.length === 0 ? <EmptyState title="Sin resultados">Nadie ha publicado skins con esos filtros todavía.</EmptyState> : null}
          <ul className="skin-grid-cards">
            {(page?.items ?? []).map((skin) => (
              <SkinCard key={skin.id} skin={wearing(skin)} busy={action.busy} onUse={use} />
            ))}
          </ul>
          {page && page.total > PAGE ? (
            <div className="pager">
              <Button size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Anterior</Button>
              <span className="muted">{offset + 1}–{Math.min(offset + PAGE, page.total)} de {page.total}</span>
              <Button size="sm" disabled={offset + PAGE >= page.total} onClick={() => setOffset(offset + PAGE)}>Siguiente</Button>
            </div>
          ) : null}
        </>
      )}

      {uploading ? <UploadSkinDialog onClose={() => setUploading(false)} onCreated={() => { setUploading(false); setTab('mine'); void refreshAll(); }} /> : null}
      {deleting ? (
        <ConfirmDialog
          title={`Eliminar «${deleting.name}»`}
          description="Se borra de tu biblioteca y de la comunidad. Quien la estuviera usando perderá esa skin."
          confirmLabel="Eliminar"
          danger
          busy={action.busy}
          error={action.error}
          onConfirm={confirmDelete}
          onClose={() => { setDeleting(null); action.clearError(); }}
        />
      ) : null}
    </div>
  );
}
