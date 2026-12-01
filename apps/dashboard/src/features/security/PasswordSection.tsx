import { useState } from 'react';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Button, Field, Section } from '../../ui';

export function PasswordSection(): React.JSX.Element {
  const { client } = useSession();
  const { notify } = useToast();
  const action = useAction();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  const mismatch = confirm.length > 0 && next !== confirm;
  const tooShort = next.length > 0 && next.length < 8;
  const valid = current.length > 0 && next.length >= 8 && next === confirm;

  const submit = (): void => {
    void action.run(async () => {
      await client.changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      notify('Contraseña actualizada. Las demás sesiones se han cerrado.');
    });
  };

  return (
    <Section id="password" title="Contraseña" description="Al cambiarla se cierran las sesiones de los demás dispositivos.">
      <form className="form" onSubmit={(event) => { event.preventDefault(); if (valid) submit(); }}>
        <Field label="Contraseña actual" type="password" value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" required />
        <Field label="Nueva contraseña" type="password" value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" error={tooShort ? 'Mínimo 8 caracteres.' : null} hint="Mínimo 8 caracteres." required />
        <Field label="Repite la nueva contraseña" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" error={mismatch ? 'Las contraseñas no coinciden.' : null} required />
        {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
        <div className="form-actions">
          <Button type="submit" variant="primary" loading={action.busy} disabled={!valid}>
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </Section>
  );
}
