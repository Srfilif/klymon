import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import type { TwoFactorSetup, TwoFactorStatus } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Badge, Button, ConfirmDialog, Field, Modal, Section } from '../../ui';

interface TwoFactorSectionProps {
  status: TwoFactorStatus;
  onChanged: () => Promise<void>;
}

function QrCode({ value }: { value: string }): React.JSX.Element {
  const svg = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [value]);
  // The markup is produced locally by qrcode-generator from our own otpauth URL.
  return <div className="qr" role="img" aria-label="Código QR para tu app de autenticación" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }): React.JSX.Element {
  const [saved, setSaved] = useState(false);
  const { notify } = useToast();
  const text = codes.join('\n');

  const copy = (): void => {
    void navigator.clipboard.writeText(text).then(() => notify('Códigos copiados.'), () => notify('No se pudo copiar.', 'error'));
  };
  const download = (): void => {
    const url = URL.createObjectURL(new Blob([`Códigos de recuperación de Klymon\n\n${text}\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'klymon-codigos-de-recuperacion.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal title="Guarda tus códigos de recuperación" description="Cada código sirve una sola vez si pierdes tu app de autenticación. No volverán a mostrarse." onClose={() => undefined}>
      <ul className="recovery-codes">
        {codes.map((code) => (
          <li key={code}><code>{code}</code></li>
        ))}
      </ul>
      <div className="form-actions">
        <Button size="sm" onClick={copy}>Copiar</Button>
        <Button size="sm" onClick={download}>Descargar .txt</Button>
      </div>
      <label className="check">
        <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} /> Los he guardado en un lugar seguro
      </label>
      <div className="modal-actions">
        <Button variant="primary" disabled={!saved} onClick={onDone}>Listo</Button>
      </div>
    </Modal>
  );
}

export function TwoFactorSection({ status, onChanged }: TwoFactorSectionProps): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const { notify } = useToast();
  const setupAction = useAction();
  const enableAction = useAction();
  const manageAction = useAction();
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [dialog, setDialog] = useState<'disable' | 'regenerate' | null>(null);
  const [password, setPassword] = useState('');
  const [liveCode, setLiveCode] = useState('');

  const closeDialog = (): void => {
    setDialog(null);
    setPassword('');
    setLiveCode('');
    manageAction.clearError();
  };

  const begin = (): void => {
    void setupAction.run(async () => {
      setSetup(await client.twoFactorSetup());
      setCode('');
    });
  };

  const enable = (): void => {
    void enableAction.run(async () => {
      const result = await client.twoFactorEnable(code.trim());
      setSetup(null);
      setRecoveryCodes(result.recoveryCodes);
      await Promise.all([onChanged(), refreshUser()]);
    });
  };

  const confirmManage = (): void => {
    void manageAction.run(async () => {
      if (dialog === 'disable') {
        await client.twoFactorDisable({ password, code: liveCode.trim() });
        notify('Verificación en dos pasos desactivada.');
        closeDialog();
        await Promise.all([onChanged(), refreshUser()]);
      } else {
        const result = await client.regenerateRecoveryCodes({ password, code: liveCode.trim() });
        closeDialog();
        setRecoveryCodes(result.recoveryCodes);
        await onChanged();
      }
    });
  };

  return (
    <Section
      id="two-factor"
      title="Verificación en dos pasos"
      description="Pide un código de tu app de autenticación (Google Authenticator, Authy, 1Password…) al iniciar sesión."
      actions={status.enabled ? <Badge tone="ok">Activada</Badge> : <Badge tone="neutral">Desactivada</Badge>}
    >
      {!status.enabled && !setup ? (
        <div className="row">
          <p className="muted">Protege tu cuenta aunque alguien conozca tu contraseña.</p>
          <Button variant="primary" onClick={begin} loading={setupAction.busy}>{status.setupPending ? 'Reanudar configuración' : 'Activar'}</Button>
        </div>
      ) : null}
      {setupAction.error ? <Alert tone="danger">{setupAction.error}</Alert> : null}

      {setup ? (
        <div className="twofa-setup">
          <QrCode value={setup.otpauthUrl} />
          <div className="stack-sm">
            <p><strong>1.</strong> Escanea el código QR con tu app de autenticación.</p>
            <p className="muted">¿No puedes escanearlo? Introduce esta clave manualmente:</p>
            <code className="secret">{setup.secret}</code>
            <form className="form" onSubmit={(event) => { event.preventDefault(); enable(); }}>
              <Field label="2. Código de 6 dígitos" value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
              {enableAction.error ? <Alert tone="danger">{enableAction.error}</Alert> : null}
              <div className="form-actions">
                <Button type="submit" variant="primary" loading={enableAction.busy} disabled={code.replace(/\s/g, '').length !== 6}>Activar</Button>
                <Button onClick={() => setSetup(null)}>Cancelar</Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {status.enabled ? (
        <div className="row">
          <div>
            <strong>{status.recoveryCodesLeft} códigos de recuperación disponibles</strong>
            {status.recoveryCodesLeft <= 3 ? <div className="row-meta"><Badge tone="warn">Quedan pocos: genera nuevos</Badge></div> : null}
          </div>
          <div className="row-actions">
            <Button size="sm" onClick={() => setDialog('regenerate')}>Generar códigos nuevos</Button>
            <Button size="sm" variant="danger" onClick={() => setDialog('disable')}>Desactivar</Button>
          </div>
        </div>
      ) : null}

      {dialog ? (
        <ConfirmDialog
          title={dialog === 'disable' ? 'Desactivar verificación en dos pasos' : 'Generar códigos nuevos'}
          description={dialog === 'disable' ? 'Tu cuenta quedará protegida solo por la contraseña.' : 'Los códigos anteriores dejarán de funcionar.'}
          confirmLabel={dialog === 'disable' ? 'Desactivar' : 'Generar'}
          danger={dialog === 'disable'}
          busy={manageAction.busy}
          error={manageAction.error}
          canConfirm={password.length > 0 && liveCode.trim().length >= 6}
          onConfirm={confirmManage}
          onClose={closeDialog}
        >
          <Field label="Contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          <Field label="Código de tu app (o de recuperación)" value={liveCode} onChange={(event) => setLiveCode(event.target.value)} autoComplete="one-time-code" required />
        </ConfirmDialog>
      ) : null}

      {recoveryCodes ? <RecoveryCodes codes={recoveryCodes} onDone={() => setRecoveryCodes(null)} /> : null}
    </Section>
  );
}
