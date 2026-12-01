import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { PlatformSecurityModel, PlatformTwoFactorSetup } from '@klymon/shared-types';
import { errorMessage, invoke, useAsync } from '../../lib/api';
import { useApp } from '../../lib/app-context';
import { useI18n } from '../../lib/i18n';
import { usePlatform } from '../../lib/platform';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Dialog } from '../ui/dialog';
import { Field, Input } from '../ui/input';
import { Alert, Spinner } from '../ui/misc';
import { PasswordField } from './PasswordField';

type Dialogs = null | 'disable-2fa' | 'recovery' | 'email' | 'disable-account' | 'delete-account';

function Qr({ value }: { value: string }): React.JSX.Element {
  const svg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [value]);
  // Markup generated locally by qrcode-generator from the otpauth URL.
  return <div className="size-44 rounded-md bg-white p-1" role="img" aria-label="QR" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Email, two-factor, recovery codes and account closure: same API operations as the web security page. */
export function SecurityCard(): React.JSX.Element {
  const { t } = useI18n();
  const { toast } = useApp();
  const platform = usePlatform();
  const sec = useAsync<PlatformSecurityModel>(() => invoke('platform:security'), []);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [setup, setSetup] = useState<PlatformTwoFactorSetup | null>(null);
  const [enableCode, setEnableCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [confirmName, setConfirmName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const closeDialog = (): void => {
    setDialog(null);
    setPassword('');
    setCode('');
    setEmail('');
    setConfirmName('');
    setFormError(null);
  };

  /** Runs a mutation; failures stay visible inside the open dialog, successes toast. */
  const run = async (task: () => Promise<unknown>, okMessage?: string, inDialog = false): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setFormError(null);
    try {
      await task();
      if (okMessage) toast(okMessage, 'success');
      return true;
    } catch (error) {
      if (inDialog) setFormError(errorMessage(error));
      else toast(errorMessage(error), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (sec.loading && !sec.data) return <Spinner label={t('common.loading')} />;
  if (sec.error && !sec.data) return <Alert variant="warning">{sec.error}</Alert>;
  const data = sec.data;
  if (!data) return <></>;
  const tf = data.twoFactor;
  const needsCode = tf.enabled;
  const username = platform.profile?.username ?? platform.status?.username ?? '';

  const confirmDialog = async (): Promise<void> => {
    const second = needsCode ? { code: code.trim() } : {};
    let ok = false;
    if (dialog === 'disable-2fa') ok = await run(() => invoke('platform:2fa-disable', { password, code: code.trim() }), t('security.twoFactorOff'), true);
    else if (dialog === 'recovery')
      ok = await run(async () => setCodes((await invoke('platform:recovery-codes', { password, code: code.trim() })).recoveryCodes), undefined, true);
    else if (dialog === 'email') ok = await run(() => invoke('platform:email-change', { newEmail: email.trim(), password, ...second }), t('security.emailSent'), true);
    else if (dialog === 'disable-account' || dialog === 'delete-account') {
      const call = dialog === 'disable-account' ? () => invoke('platform:account-disable', { password, ...second }) : () => invoke('platform:account-delete', { password, confirmUsername: confirmName, ...second });
      ok = await run(call, undefined, true);
      if (ok) {
        await platform.logout().catch(() => undefined);
      }
    }
    if (ok) {
      closeDialog();
      sec.reload();
    }
  };

  const ready =
    password.length > 0 &&
    (dialog === 'email' ? email.includes('@') : true) &&
    (dialog === 'disable-2fa' || dialog === 'recovery' ? code.trim().length >= 6 : true) &&
    (needsCode && (dialog === 'email' || dialog === 'disable-account' || dialog === 'delete-account') ? code.trim().length >= 6 : true) &&
    (dialog === 'delete-account' ? confirmName === username : true);

  const titles: Record<Exclude<Dialogs, null>, string> = {
    'disable-2fa': t('security.disableTwoFactor'),
    recovery: t('security.newCodes'),
    email: t('security.changeEmail'),
    'disable-account': t('security.disableAccount'),
    'delete-account': t('security.deleteAccount'),
  };
  const destructive = dialog === 'disable-account' || dialog === 'delete-account' || dialog === 'disable-2fa';
  const askCode = dialog === 'disable-2fa' || dialog === 'recovery' || (needsCode && dialog !== null);

  return (
    <Card>
      <CardContent className="space-y-5">
        <h3 className="font-medium">{t('security.title')}</h3>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="flex-1">{data.email}</span>
          {data.emailVerified ? <Badge variant="success">{t('security.verified')}</Badge> : <Badge variant="warning">{t('security.unverified')}</Badge>}
          {!data.emailVerified ? (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => void run(() => invoke('platform:email-verify-request'), t('security.emailSent'))}>
              {t('security.sendVerification')}
            </Button>
          ) : null}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => setDialog('email')}>{t('security.changeEmail')}</Button>
        </div>
        {data.pendingEmail ? (
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex-1">{t('security.pendingEmail', { email: data.pendingEmail })}</span>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(() => invoke('platform:email-change-cancel'), undefined).then(() => sec.reload())}>
              {t('security.cancel')}
            </Button>
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h4 className="flex-1 text-sm font-medium text-muted-foreground">{t('security.twoFactor')}</h4>
            {tf.enabled ? <Badge variant="success">{t('security.on')}</Badge> : <Badge variant="muted">{t('security.off')}</Badge>}
          </div>
          {!tf.enabled && !setup ? (
            <Button size="sm" disabled={busy} onClick={() => void run(async () => { setSetup(await invoke('platform:2fa-setup')); setEnableCode(''); })}>
              {tf.setupPending ? t('security.resume') : t('security.enable')}
            </Button>
          ) : null}
          {setup ? (
            <div className="flex flex-wrap gap-4">
              <Qr value={setup.otpauthUrl} />
              <div className="min-w-56 flex-1 space-y-2">
                <p className="text-xs text-muted-foreground">{t('security.scan')}</p>
                <code className="block break-all rounded bg-muted px-2 py-1 text-xs">{setup.secret}</code>
                <Field label={t('security.sixDigits')}>
                  <Input value={enableCode} onChange={(e) => setEnableCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} />
                </Field>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busy || enableCode.replace(/\s/g, '').length !== 6}
                    onClick={() =>
                      void run(async () => {
                        setCodes((await invoke('platform:2fa-enable', { code: enableCode.replace(/\s/g, '') })).recoveryCodes);
                        setSetup(null);
                        sec.reload();
                      })
                    }
                  >
                    {t('security.enable')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSetup(null)}>{t('security.cancel')}</Button>
                </div>
              </div>
            </div>
          ) : null}
          {tf.enabled ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex-1">{t('security.codesLeft', { n: tf.recoveryCodesLeft })}</span>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => setDialog('recovery')}>{t('security.newCodes')}</Button>
              <Button size="sm" variant="destructive" disabled={busy} onClick={() => setDialog('disable-2fa')}>{t('security.disableTwoFactor')}</Button>
            </div>
          ) : null}
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <h4 className="text-sm font-medium text-destructive">{t('security.danger')}</h4>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => setDialog('disable-account')}>{t('security.disableAccount')}</Button>
            <Button size="sm" variant="destructive" disabled={busy} onClick={() => setDialog('delete-account')}>{t('security.deleteAccount')}</Button>
          </div>
        </div>
      </CardContent>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => (open ? undefined : closeDialog())}
        title={dialog ? titles[dialog] : ''}
        description={dialog === 'delete-account' ? t('security.deleteWarning') : undefined}
        footer={
          <Button variant={destructive ? 'destructive' : 'default'} disabled={busy || !ready} onClick={() => void confirmDialog()}>
            {dialog ? titles[dialog] : ''}
          </Button>
        }
      >
        <div className="space-y-3">
          {formError ? <Alert variant="error">{formError}</Alert> : null}
          {dialog === 'email' ? (
            <Field label={t('security.newEmail')}>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
          ) : null}
          <Field label={t('sessions.currentPassword')}>
            <PasswordField value={password} onChange={setPassword} autoComplete="current-password" disabled={busy} />
          </Field>
          {askCode ? (
            <Field label={t('security.liveCode')}>
              <Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" />
            </Field>
          ) : null}
          {dialog === 'delete-account' ? (
            <Field label={t('security.typeUsername', { name: username })}>
              <Input value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" />
            </Field>
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={codes !== null}
        onOpenChange={(open) => (open ? undefined : setCodes(null))}
        title={t('security.saveCodes')}
        description={t('security.saveCodesHint')}
        footer={<Button onClick={() => setCodes(null)}>{t('security.done')}</Button>}
      >
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm">
          {codes?.map((c) => <li key={c}><code>{c}</code></li>)}
        </ul>
        <Button size="sm" variant="secondary" onClick={() => void navigator.clipboard.writeText((codes ?? []).join('\n')).then(() => toast(t('security.copied'), 'success'), () => toast(t('security.copyFailed'), 'error'))}>
          {t('security.copy')}
        </Button>
      </Dialog>
    </Card>
  );
}
