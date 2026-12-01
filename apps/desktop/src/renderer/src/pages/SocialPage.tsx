import { useState } from 'react';
import type { PlatformAchievementModel, PlatformFriendsModel, PlatformNotificationList } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { usePlatform } from '../lib/platform';
import { formatDate } from '../lib/utils';
import { KlymonGate } from '../components/klymon/KlymonGate';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Alert, EmptyState, PageHeader, Section, Spinner } from '../components/ui/misc';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';

/** Notifications, friends and achievements: same API and operations as the web dashboard. */
export function SocialPage(): React.JSX.Element {
  const { t } = useI18n();
  const { signedIn } = usePlatform();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('social.title')} subtitle={t('social.subtitle')} />
      <KlymonGate />
      {signedIn ? (
        <Tabs defaultValue="notifications">
          <TabsList>
            <TabsTrigger value="notifications">{t('social.notifications')}</TabsTrigger>
            <TabsTrigger value="friends">{t('social.friends')}</TabsTrigger>
            <TabsTrigger value="achievements">{t('social.achievements')}</TabsTrigger>
          </TabsList>
          <TabsContent value="notifications"><Notifications /></TabsContent>
          <TabsContent value="friends"><Friends /></TabsContent>
          <TabsContent value="achievements"><Achievements /></TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}

/** Runs one mutation, reports failures as a toast and reloads the list on success. */
function useMutation(reload: () => void): { busy: boolean; run: (task: () => Promise<unknown>, okMessage?: string) => Promise<void> } {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const run = async (task: () => Promise<unknown>, okMessage?: string): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      if (okMessage) toast(okMessage, 'success');
      reload();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

function Notifications(): React.JSX.Element {
  const { t } = useI18n();
  const list = useAsync<PlatformNotificationList>(() => invoke('platform:notifications'), []);
  const { busy, run } = useMutation(list.reload);
  if (list.loading && !list.data) return <Spinner label={t('common.loading')} />;
  if (list.error && !list.data) return <Alert variant="warning">{list.error}</Alert>;
  const { items, unread } = list.data ?? { items: [], unread: 0 };
  return (
    <Section title={unread ? `${t('social.notifications')} (${unread})` : t('social.notifications')}>
      {unread > 0 ? (
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => invoke('platform:notifications-read-all'))}>
          {t('social.markAllRead')}
        </Button>
      ) : null}
      {items.length === 0 ? <EmptyState title={t('social.notificationsEmpty')} /> : null}
      <ul className="space-y-1.5">
        {items.map((n) => (
          <li key={n.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{n.title}</p>
              {n.body ? <p className="truncate text-xs text-muted-foreground">{n.body}</p> : null}
              <p className="text-[11px] text-muted-foreground">{formatDate(n.createdAt)}</p>
            </div>
            {!n.read ? <Badge>{t('social.new')}</Badge> : null}
            {!n.read ? (
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => invoke('platform:notification-read', { id: n.id }))}>
                {t('social.markRead')}
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:notification-delete', { id: n.id }))}>
              {t('social.delete')}
            </Button>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Friends(): React.JSX.Element {
  const { t } = useI18n();
  const overview = useAsync<PlatformFriendsModel>(() => invoke('platform:friends'), []);
  const { busy, run } = useMutation(overview.reload);
  const [username, setUsername] = useState('');
  if (overview.loading && !overview.data) return <Spinner label={t('common.loading')} />;
  if (overview.error && !overview.data) return <Alert variant="warning">{overview.error}</Alert>;
  const { friends, incoming, outgoing } = overview.data ?? { friends: [], incoming: [], outgoing: [] };
  return (
    <div className="flex flex-col gap-4">
      <Section title={t('social.addFriend')}>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const name = username.trim();
            if (name.length >= 3) void run(async () => { await invoke('platform:friend-request', { username: name }); setUsername(''); }, t('social.requestSent'));
          }}
        >
          <Input value={username} maxLength={20} placeholder={t('social.username')} onChange={(e) => setUsername(e.target.value)} />
          <Button type="submit" disabled={busy || username.trim().length < 3}>{t('social.sendRequest')}</Button>
        </form>
      </Section>
      {incoming.length > 0 ? (
        <Section title={t('social.incoming')}>
          <ul className="space-y-1.5">
            {incoming.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
                <span className="flex-1 font-medium">{r.username}</span>
                <Button size="sm" disabled={busy} onClick={() => void run(() => invoke('platform:friend-accept', { id: r.id }), t('social.accepted'))}>{t('social.accept')}</Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:friend-remove', { id: r.id }))}>{t('social.decline')}</Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {outgoing.length > 0 ? (
        <Section title={t('social.outgoing')}>
          <ul className="space-y-1.5">
            {outgoing.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
                <span className="flex-1 font-medium">{r.username}</span>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:friend-remove', { id: r.id }))}>{t('social.cancel')}</Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title={`${t('social.friends')} (${friends.length})`}>
        {friends.length === 0 ? <EmptyState title={t('social.friendsEmpty')} /> : null}
        <ul className="space-y-1.5">
          {friends.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{f.username}</p>
                <p className="text-[11px] text-muted-foreground">{formatDate(f.since)}</p>
              </div>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:friend-remove', { id: f.id }))}>{t('social.remove')}</Button>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function Achievements(): React.JSX.Element {
  const { t } = useI18n();
  const list = useAsync<PlatformAchievementModel[]>(() => invoke('platform:achievements'), []);
  if (list.loading && !list.data) return <Spinner label={t('common.loading')} />;
  if (list.error && !list.data) return <Alert variant="warning">{list.error}</Alert>;
  const items = list.data ?? [];
  const done = items.filter((a) => a.unlockedAt).length;
  return (
    <Section title={`${t('social.achievements')} (${done}/${items.length})`}>
      <ul className="space-y-1.5">
        {items.map((a) => (
          <li key={a.id} className="flex items-center gap-3 rounded-md border border-border/60 px-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{a.name}</p>
              <p className="text-xs text-muted-foreground">{a.description}</p>
            </div>
            {a.unlockedAt ? <Badge variant="success">{formatDate(a.unlockedAt)}</Badge> : <Badge variant="muted">{t('social.locked')}</Badge>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
