import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { DevicePreview } from '@klymon/api-client';
import { formatDateTime } from '../../core/format';
import { useSession } from '../../core/session';
import { useAction } from '../../core/useAction';
import { Alert, Button, Field, PageHeader, Section } from '../../ui';

/** Target of the API's `verificationUri` (/devices): approve or deny a code shown by the launcher or game client. */
export function LinkDevicePage(): React.JSX.Element {
  const { client } = useSession();
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase());
  const [preview, setPreview] = useState<DevicePreview | null>(null);
  const [result, setResult] = useState<'approved' | 'denied' | null>(null);
  const lookup = useAction();
  const decide = useAction();

  const clean = code.trim().toUpperCase();

  return (
    <div className="stack">
      <PageHeader title="Vincular dispositivo" description="Introduce el código que muestra el launcher o el cliente del juego." />
      <Section title="Código">
        {result ? (
          <Alert tone={result === 'approved' ? 'ok' : 'info'} title={result === 'approved' ? 'Dispositivo vinculado' : 'Solicitud rechazada'}>
            {result === 'approved' ? 'Ya puedes volver a la aplicación.' : 'No se ha concedido acceso.'}
          </Alert>
        ) : (
          <form
            className="row"
            onSubmit={(event) => {
              event.preventDefault();
              setPreview(null);
              void lookup.run(async () => setPreview(await client.previewDeviceCode(clean)));
            }}
          >
            <Field label="Código del dispositivo" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setPreview(null); }} maxLength={16} autoComplete="off" />
            <Button type="submit" loading={lookup.busy} disabled={clean.length < 4}>Comprobar</Button>
          </form>
        )}
        {lookup.error ? <Alert tone="danger">{lookup.error}</Alert> : null}
      </Section>
      {preview && !result ? (
        <Section title="Confirmar">
          <p>
            <strong>{preview.clientName ?? 'Aplicación desconocida'}</strong> pide acceso a tu cuenta. Caduca el {formatDateTime(preview.expiresAt)}. Aprueba solo si lo has iniciado tú.
          </p>
          {decide.error ? <Alert tone="danger">{decide.error}</Alert> : null}
          <div className="row">
            <Button variant="primary" loading={decide.busy} onClick={() => void decide.run(async () => { await client.approveDeviceCode(clean); setResult('approved'); })}>Aprobar</Button>
            <Button variant="danger" disabled={decide.busy} onClick={() => void decide.run(async () => { await client.denyDeviceCode(clean); setResult('denied'); })}>Rechazar</Button>
          </div>
        </Section>
      ) : null}
    </div>
  );
}
