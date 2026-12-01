import { useEffect, useState } from 'react';
import type { PlatformAddonDetailModel, PlatformAddonModel, PlatformAddonPage } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { formatDate } from '../lib/utils';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Alert, EmptyState, PageHeader, Spinner } from '../components/ui/misc';

/** Read-only marketplace browser. Publishing needs signing keys and stays in the web dashboard. */
export function AddonsPage(): React.JSX.Element {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('addons.title')} subtitle={t('addons.subtitle')} />
      {selected ? <Detail id={selected} onBack={() => setSelected(null)} /> : <Browse onOpen={setSelected} />}
    </div>
  );
}

function Browse({ onOpen }: { onOpen: (id: string) => void }): React.JSX.Element {
  const { t } = useI18n();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<PlatformAddonModel[]>([]);
  const [offset, setOffset] = useState(0);
  const page = useAsync<PlatformAddonPage>(() => invoke('platform:addons', { search: search || undefined, offset }), [search, offset]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setOffset(0);
      setItems([]);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  useEffect(() => {
    if (page.data) setItems((current) => (offset === 0 ? page.data!.addons : [...current, ...page.data!.addons]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.data]);

  const total = page.data?.total ?? 0;
  return (
    <>
      <Input value={input} placeholder={t('addons.search')} maxLength={80} onChange={(e) => setInput(e.target.value)} />
      {page.error ? <Alert variant="warning">{page.error}</Alert> : null}
      {page.loading && items.length === 0 ? <Spinner label={t('common.loading')} /> : null}
      {!page.loading && !page.error && items.length === 0 ? <EmptyState title={t('addons.empty')} /> : null}
      <ul className="space-y-1.5">
        {items.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => onOpen(a.id)} className="focus-ring flex w-full items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-left text-sm hover:bg-muted">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.name}</p>
                <p className="truncate text-xs text-muted-foreground">{a.summary}</p>
                <p className="text-[11px] text-muted-foreground">{a.author} · {formatDate(a.updatedAt)}</p>
              </div>
              {a.latestVersion ? <Badge variant="muted">{a.latestVersion}</Badge> : null}
            </button>
          </li>
        ))}
      </ul>
      {items.length < total ? (
        <Button variant="secondary" disabled={page.loading} onClick={() => setOffset(items.length)}>
          {t('addons.loadMore')}
        </Button>
      ) : null}
    </>
  );
}

function Detail({ id, onBack }: { id: string; onBack: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const detail = useAsync<PlatformAddonDetailModel>(() => invoke('platform:addon-detail', { id }), [id]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button size="sm" variant="ghost" onClick={onBack}>{t('addons.back')}</Button>
      </div>
      {detail.loading ? <Spinner label={t('common.loading')} /> : null}
      {detail.error ? <Alert variant="warning">{detail.error}</Alert> : null}
      {detail.data ? (
        <>
          <div>
            <h2 className="text-xl font-bold">{detail.data.name}</h2>
            <p className="text-sm text-muted-foreground">{detail.data.author}</p>
            <p className="mt-2 text-sm">{detail.data.summary}</p>
            {detail.data.description ? <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{detail.data.description}</p> : null}
          </div>
          <h3 className="font-medium">{t('addons.versions')}</h3>
          {detail.data.versions.length === 0 ? <EmptyState title={t('addons.noVersions')} /> : null}
          <ul className="space-y-1.5">
            {detail.data.versions.map((v) => (
              <li key={v.id} className="rounded-md border border-border/60 px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <strong>{v.version}</strong>
                  {v.signerFingerprint ? <Badge variant="success">{t('addons.signed')}</Badge> : <Badge variant="warning">{t('addons.unsigned')}</Badge>}
                  <span className="ml-auto text-[11px] text-muted-foreground">{formatDate(v.createdAt)}</span>
                </div>
                <p className="text-xs text-muted-foreground">{[v.mcVersions.join(', '), v.loaders.join(', ')].filter(Boolean).join(' · ')}</p>
                {v.changelog ? <p className="mt-1 whitespace-pre-wrap text-xs">{v.changelog}</p> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
