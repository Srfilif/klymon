import { useState } from 'react';
import type { PlatformDeviceModel, PlatformSessionModel } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../../lib/api';
import { useApp } from '../../lib/app-context';
import { useI18n } from '../../lib/i18n';
import { formatDate } from '../../lib/utils';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Field } from '../ui/input';
import { Alert, EmptyState, Spinner } from '../ui/misc';
import { PasswordField } from './PasswordField';

/** Active sessions, devices and password change: same API operations as the web security page. */
export function SessionsCard(): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const sessions = useAsync<PlatformSessionModel[]>(() => invoke('platform:sessions'), []);
  const devices = useAsync<PlatformDeviceModel[]>(() => invoke('platform:devices'), []);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');

  const run = async (task: () => Promise<unknown>, okMessage: string, reload: () => void): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      toast(okMessage, 'success');
      reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-5">
        <h3 className="font-medium">{t('sessions.title')}</h3>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">{t('sessions.sessions')}</h4>
          {sessions.loading && !sessions.data ? <Spinner label={t('common.loading')} /> : null}
          {sessions.error && !sessions.data ? <Alert variant="warning">{sessions.error}</Alert> : null}
          {sessions.data?.length === 0 ? <EmptyState title={t('sessions.empty')} /> : null}
          <ul className="space-y-1.5">
            {sessions.data?.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{s.userAgent ?? '—'}</p>
                  <p className="text-[11px] text-muted-foreground">{[s.ip, formatDate(s.createdAt)].filter(Boolean).join(' · ')}</p>
                </div>
                {s.clientSession ? <Badge variant="muted">{t('sessions.launcher')}</Badge> : null}
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:session-revoke', { id: s.id }), t('sessions.revoked'), sessions.reload)}>
                  {t('sessions.revoke')}
                </Button>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">{t('sessions.devices')}</h4>
          {devices.loading && !devices.data ? <Spinner label={t('common.loading')} /> : null}
          {devices.error && !devices.data ? <Alert variant="warning">{devices.error}</Alert> : null}
          <ul className="space-y-1.5">
            {devices.data?.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{d.userAgent ?? '—'}</p>
                  <p className="text-[11px] text-muted-foreground">{[d.ip, formatDate(d.lastSeenAt)].filter(Boolean).join(' · ')}</p>
                </div>
                {d.revoked ? <Badge variant="destructive">{t('sessions.deviceRevoked')}</Badge> : <Badge variant="muted">{t('sessions.deviceActive', { n: d.activeSessions })}</Badge>}
                {!d.revoked ? (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:device-revoke', { id: d.id }), t('sessions.revoked'), () => { devices.reload(); sessions.reload(); })}>
                    {t('sessions.revoke')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>

        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              async () => {
                await invoke('platform:change-password', { currentPassword: current, newPassword: next });
                setCurrent('');
                setNext('');
              },
              t('sessions.passwordChanged'),
              sessions.reload,
            );
          }}
        >
          <h4 className="text-sm font-medium text-muted-foreground">{t('sessions.password')}</h4>
          <Field label={t('sessions.currentPassword')}>
            <PasswordField value={current} onChange={setCurrent} autoComplete="current-password" disabled={busy} />
          </Field>
          <Field label={t('sessions.newPassword')}>
            <PasswordField value={next} onChange={setNext} autoComplete="new-password" disabled={busy} />
          </Field>
          <Button type="submit" size="sm" disabled={busy || !current || next.length < 8}>
            {t('sessions.password')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
