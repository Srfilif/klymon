import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { walletEntryLabel } from '@klymon/api-client';
import type { PlatformWalletModel } from '@klymon/shared-types';
import { invoke, useAsync } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { usePlatform } from '../lib/platform';
import { formatDate } from '../lib/utils';
import { KlymonGate } from '../components/klymon/KlymonGate';
import { Card, CardContent } from '../components/ui/card';
import { Alert, EmptyState, PageHeader, Spinner } from '../components/ui/misc';

/** Klymon account wallet (same balance and history as the web dashboard). */
export function WalletPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const { signedIn } = usePlatform();
  const wallet = useAsync<PlatformWalletModel>(() => (signedIn ? invoke('platform:wallet') : Promise.reject(new Error(''))), [signedIn]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('kacct.walletTitle')} subtitle={t('kacct.walletSubtitle')} />
      <KlymonGate />
      {wallet.loading ? <Spinner label={t('common.loading')} /> : null}
      {signedIn && wallet.error ? <Alert variant="warning">{wallet.error}</Alert> : null}
      {wallet.data ? (
        <>
          <Card>
            <CardContent className="flex items-baseline gap-2 p-5">
              <span className="text-3xl font-black tabular-nums">{wallet.data.balance}</span>
              <span className="text-sm text-muted-foreground">{t('prog.points')}</span>
            </CardContent>
          </Card>
          {wallet.data.entries.length === 0 ? <EmptyState title={t('kacct.walletEmpty')} /> : null}
          <ul className="space-y-1.5">
            {wallet.data.entries.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
                {entry.amount >= 0 ? <ArrowUpRight className="size-4 text-success" /> : <ArrowDownRight className="size-4 text-destructive" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{walletEntryLabel(entry, language)}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(entry.createdAt)}</p>
                </div>
                <span className={entry.amount >= 0 ? 'font-bold text-success' : 'font-bold text-destructive'}>
                  {entry.amount >= 0 ? '+' : ''}
                  {entry.amount}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
