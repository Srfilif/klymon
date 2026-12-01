import { useEffect, useState } from 'react';
import type { SkinRecord } from '@klymon/shared-types';
import { errorMessage, invoke } from '../../lib/api';
import { useApp } from '../../lib/app-context';
import { useI18n } from '../../lib/i18n';
import { usePlatform } from '../../lib/platform';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

const key = (username: string): string => `klymon.localSkinsImport.${username}`;

function decided(username: string): boolean {
  try {
    return window.localStorage.getItem(key(username)) !== null;
  } catch {
    return false;
  }
}

function remember(username: string, value: 'done' | 'skipped'): void {
  try {
    window.localStorage.setItem(key(username), value);
  } catch {
    // Not persisted: the question is simply asked again next time.
  }
}

/**
 * After signing in with local skins on this computer, the player decides once whether to bring them into
 * the Klymon account (private). The local files are left untouched either way; signed in, only the account
 * library is used.
 */
export function LocalSkinsImportDialog(): React.JSX.Element | null {
  const { t } = useI18n();
  const { toast } = useApp();
  const { signedIn, status } = usePlatform();
  const username = status?.username ?? null;
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn || !username || decided(username)) {
      setCount(0);
      return;
    }
    let cancelled = false;
    invoke('skins:list').then(
      (skins: SkinRecord[]) => !cancelled && setCount(skins.length),
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [signedIn, username]);

  if (!signedIn || !username || count === 0) return null;

  const close = (value: 'done' | 'skipped'): void => {
    remember(username, value);
    setCount(0);
  };

  const importNow = async (): Promise<void> => {
    setBusy(true);
    try {
      const result = await invoke('platform:skins-import-local');
      toast(t('skins.importLocalDone', { ok: result.imported, failed: result.failed }), result.failed > 0 ? 'error' : 'success');
      close('done');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close('skipped');
      }}
      title={t('skins.importLocalTitle')}
      description={t('skins.importLocalBody', { count })}
      footer={
        <>
          <Button variant="ghost" onClick={() => close('skipped')} disabled={busy}>
            {t('skins.importLocalNo')}
          </Button>
          <Button onClick={() => void importNow()} loading={busy}>
            {t('skins.importLocalYes')}
          </Button>
        </>
      }
    >
      <p className="text-xs text-muted-foreground">{t('skins.importLocalHint')}</p>
    </Dialog>
  );
}
