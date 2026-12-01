import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BANNER_PRESETS, MAX_ALIASES, type BannerPreset, type MinecraftAccount, type UserAlias } from '@klymon/api-client';
import { Trash2 } from 'lucide-react';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Button, EmptyState, Field, SkinImage, BANNERS, cx } from '../../ui';

export function BannerPicker({ value, onChange }: { value: string | null; onChange: (next: BannerPreset) => void }): React.JSX.Element {
  return (
    <fieldset className="picker">
      <legend>Banner</legend>
      <div className="banner-grid">
        {BANNER_PRESETS.map((preset) => (
          <label key={preset} className={cx('banner-option', (value ?? 'aurora') === preset && 'is-selected')}>
            <input type="radio" name="banner" value={preset} checked={(value ?? 'aurora') === preset} onChange={() => onChange(preset)} />
            <span className="banner-swatch" style={{ background: BANNERS[preset].background }} />
            <span>{BANNERS[preset].label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SkinPicker({ accounts, value, onChange }: { accounts: MinecraftAccount[]; value: string | null; onChange: (next: string | null) => void }): React.JSX.Element {
  if (accounts.length === 0) {
    return (
      <fieldset className="picker">
        <legend>Skin del perfil</legend>
        <EmptyState title="Aún no hay cuentas de Minecraft vinculadas" action={<Link className="button small primary" to="/minecraft">Vincular cuenta</Link>}>
          Vincula una cuenta para mostrar su skin en tu perfil.
        </EmptyState>
      </fieldset>
    );
  }
  const options: Array<{ id: string | null; name: string; uuid: string | null }> = [{ id: null, name: 'Ninguna', uuid: null }, ...accounts.map((account) => ({ id: account.id, name: account.username, uuid: account.uuid }))];
  return (
    <fieldset className="picker">
      <legend>Skin del perfil</legend>
      <div className="skin-grid">
        {options.map((option) => (
          <label key={option.id ?? 'none'} className={cx('skin-option', value === option.id && 'is-selected')}>
            <input type="radio" name="skin" checked={value === option.id} onChange={() => onChange(option.id)} />
            <SkinImage uuid={option.uuid} name={option.name} variant="head" size={56} />
            <span>{option.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AliasManager({ aliases, onChanged }: { aliases: UserAlias[]; onChanged: () => Promise<void> }): React.JSX.Element {
  const { client } = useSession();
  const { notify } = useToast();
  const action = useAction();
  const [alias, setAlias] = useState('');
  const full = aliases.length >= MAX_ALIASES;

  const add = (): void => {
    void action.run(async () => {
      await client.addAlias(alias.trim());
      setAlias('');
      await onChanged();
      notify('Alias añadido.');
    });
  };

  const remove = (id: string): void => {
    void action.run(async () => {
      await client.removeAlias(id);
      await onChanged();
    });
  };

  return (
    <div className="stack-sm">
      <p className="muted">Nombres alternativos con los que otros te encuentran ({aliases.length}/{MAX_ALIASES}). Abren tu mismo perfil.</p>
      {aliases.length > 0 ? (
        <ul className="list">
          {aliases.map((item) => (
            <li key={item.id} className="list-item">
              <div className="list-main"><strong>{item.alias}</strong></div>
              <Button size="sm" variant="ghost" aria-label={`Quitar alias ${item.alias}`} onClick={() => remove(item.id)} disabled={action.busy}>
                <Trash2 size={16} aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {!full ? (
        <form className="inline-form" onSubmit={(event) => { event.preventDefault(); add(); }}>
          <Field label="Nuevo alias" value={alias} onChange={(event) => setAlias(event.target.value)} maxLength={20} placeholder="mi_alias" hint="3 a 20 letras, números o _" />
          <Button type="submit" variant="primary" loading={action.busy} disabled={alias.trim().length < 3}>Añadir</Button>
        </form>
      ) : (
        <p className="muted">Has alcanzado el máximo. Quita uno para añadir otro.</p>
      )}
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
    </div>
  );
}
