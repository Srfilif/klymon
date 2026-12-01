import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerPreset, ProfileUpdate, SkinPose } from '@klymon/api-client';
import { Copy } from 'lucide-react';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { useApiResource } from '../../core/useApiResource';
import { Alert, Badge, Button, Loading, PageHeader, Section, SelectField, SwitchRow, TextAreaField } from '../../ui';
import { LauncherStats } from '../progress/LauncherStats';
import { useProgression } from '../progress/useProgression';
import { ProfileCard } from './ProfileCard';
import { AliasManager, BannerPicker, SkinPicker } from './ProfileEditors';

interface Draft {
  skinPose: SkinPose;
  bio: string;
  banner: BannerPreset | null;
  displaySkinId: string | null;
  profilePublic: boolean;
  showInventory: boolean;
  showStats: boolean;
}

export function ProfilePage(): React.JSX.Element {
  const { client, user, refreshUser } = useSession();
  const { notify } = useToast();
  const accounts = useApiResource((api) => api.minecraftAccounts());
  const aliases = useApiResource((api) => api.aliases());
  const progression = useProgression();
  const inventory = useApiResource((api) => api.inventory());
  const addons = useApiResource((api) => api.myAddons());
  const skins = useApiResource((api) => api.mySkins());
  const save = useAction();

  const saved = useMemo<Draft | null>(
    () =>
      user
        ? {
            skinPose: user.skinPose ?? 'idle',
            bio: user.bio ?? '',
            banner: (user.banner as BannerPreset | null) ?? null,
            displaySkinId: user.displaySkinId,
            profilePublic: user.profilePublic,
            showInventory: user.showInventory,
            showStats: user.showStats,
          }
        : null,
    [user],
  );
  const [draft, setDraft] = useState<Draft | null>(saved);
  useEffect(() => setDraft(saved), [saved]);

  if (!user || !draft || !saved) return <Loading />;

  const patch = (changes: Partial<Draft>): void => setDraft({ ...draft, ...changes });
  const dirty = (Object.keys(draft) as Array<keyof Draft>).some((key) => draft[key] !== saved[key]);
  const skinAccount = (accounts.data ?? []).find((account) => account.id === draft.displaySkinId) ?? null;
  const shareUrl = `${window.location.origin}${window.location.pathname}#/u/${user.username}`;

  const submit = (): void => {
    const update: ProfileUpdate = {};
    if (draft.bio !== saved.bio) update.bio = draft.bio.trim() === '' ? null : draft.bio.trim();
    if (draft.banner !== saved.banner) update.banner = draft.banner;
    if (draft.skinPose !== saved.skinPose) update.skinPose = draft.skinPose;
    if (draft.displaySkinId !== saved.displaySkinId) update.displaySkinId = draft.displaySkinId;
    if (draft.profilePublic !== saved.profilePublic) update.profilePublic = draft.profilePublic;
    if (draft.showInventory !== saved.showInventory) update.showInventory = draft.showInventory;
    if (draft.showStats !== saved.showStats) update.showStats = draft.showStats;
    void save.run(async () => {
      await client.updateProfile(update);
      await refreshUser();
      notify('Perfil actualizado.');
    });
  };

  const copyLink = (): void => {
    void navigator.clipboard.writeText(shareUrl).then(() => notify('Enlace copiado.'), () => notify('No se pudo copiar el enlace.', 'error'));
  };

  const ownedItems = inventory.data?.owned ?? [];
  const activeSkin = (skins.data ?? []).find((skin) => skin.active) ?? null;
  // Mirrors what visitors see: a private skin is never shown on the public profile.
  const publicActiveSkin = activeSkin && activeSkin.visibility === 'public' ? activeSkin : null;

  return (
    <div className="stack">
      <PageHeader
        title="Perfil"
        description="Cómo te ven los demás jugadores y qué compartes."
        actions={
          <>
            <Button onClick={copyLink} size="sm"><Copy size={14} aria-hidden="true" /> Copiar enlace</Button>
            <Button variant="primary" onClick={submit} loading={save.busy} disabled={!dirty}>Guardar cambios</Button>
          </>
        }
      />
      {save.error ? <Alert tone="danger">{save.error}</Alert> : null}
      {dirty ? <Alert tone="info">Tienes cambios sin guardar. La vista previa ya los refleja.</Alert> : null}

      <div className="profile-layout">
        <div className="stack">
          {progression.data ? <LauncherStats stored={progression.data} /> : null}
          <Section id="appearance" title="Apariencia" description="Banner, skin y biografía.">
            <BannerPicker value={draft.banner} onChange={(banner) => patch({ banner })} />
            <SkinPicker accounts={accounts.data ?? []} value={draft.displaySkinId} onChange={(displaySkinId) => patch({ displaySkinId })} />
            <SelectField label="Pose de tu skin" value={draft.skinPose} onChange={(event) => patch({ skinPose: event.target.value as SkinPose })}>
              <option value="idle">Respirando</option>
              <option value="static">Quieto, de frente</option>
              <option value="walk">Caminando</option>
              <option value="run">Corriendo</option>
              <option value="fly">Volando</option>
            </SelectField>
            <TextAreaField label="Biografía" value={draft.bio} onChange={(event) => patch({ bio: event.target.value })} maxLength={280} rows={3} hint={`${draft.bio.length}/280`} />
          </Section>

          {!publicActiveSkin && skinAccount && skinAccount.kind !== 'microsoft' ? (
            <Alert tone="warn" title="Tu skin no se puede mostrar aquí">
              {skinAccount.username} es una cuenta {skinAccount.kind === 'offline' ? 'Offline' : 'manual'}: Minecraft no publica su skin, así que el perfil mostraría la skin por defecto. Sube tu skin a la Biblioteca Klymon, hazla pública y úsala para que se vea.
            </Alert>
          ) : null}

          {activeSkin ? (
            <Alert tone={publicActiveSkin ? 'info' : 'warn'} title={`Skin Klymon en uso: ${activeSkin.name}`} action={<Link className="button small" to="/skins">Gestionar</Link>}>
              {publicActiveSkin ? 'Se muestra en tu perfil público en lugar de la skin de Minecraft.' : 'Es privada: tu perfil público muestra la skin de tu cuenta de Minecraft, no esta.'}
            </Alert>
          ) : null}

          <Section id="privacy" title="Privacidad" description="Decide qué ve cualquiera que abra tu enlace.">
            <SwitchRow label="Perfil público" description="Si lo desactivas, tu perfil no se puede abrir con tu nombre ni con tus alias." checked={draft.profilePublic} onChange={(profilePublic) => patch({ profilePublic })} />
            <SwitchRow label="Mostrar mi inventario" description="Lista tus cosméticos y lo que llevas equipado." checked={draft.showInventory} onChange={(showInventory) => patch({ showInventory })} disabled={!draft.profilePublic} />
            <SwitchRow label="Mostrar mis estadísticas" description="Cosméticos, addons publicados y cuentas vinculadas." checked={draft.showStats} onChange={(showStats) => patch({ showStats })} disabled={!draft.profilePublic} />
          </Section>

          <Section id="aliases" title="Alias" description="Hasta 2 nombres alternativos.">
            <AliasManager aliases={aliases.data ?? []} onChanged={aliases.reload} />
          </Section>
        </div>

        <aside className="profile-preview" aria-label="Vista previa del perfil">
          <p className="nav-title">Vista previa</p>
          <ProfileCard
            data={{
              username: user.username,
              bio: draft.bio.trim() || null,
              banner: draft.banner,
              createdAt: user.createdAt,
              skin: skinAccount ? { uuid: skinAccount.uuid, username: skinAccount.username, kind: skinAccount.kind } : null,
              pose: draft.skinPose,
              klymonSkin: publicActiveSkin ? { id: publicActiveSkin.id, name: publicActiveSkin.name, model: publicActiveSkin.model } : null,
              aliases: (aliases.data ?? []).map((item) => item.alias),
              badges: draft.profilePublic ? <Badge tone="ok">Público</Badge> : <Badge tone="warn">Privado</Badge>,
              stats: draft.profilePublic && draft.showStats ? { cosmeticsOwned: ownedItems.length, addonsPublished: (addons.data ?? []).length, minecraftLinked: (accounts.data ?? []).length } : null,
              inventory:
                draft.profilePublic && draft.showInventory
                  ? { equipped: inventory.data?.equipped ?? {}, items: ownedItems.map((item) => ({ id: item.id, name: item.name, slot: item.slot, rarity: item.rarity })) }
                  : null,
            }}
          />
          <p className="muted">
            Tu enlace: <a href={shareUrl}>{shareUrl}</a>
          </p>
        </aside>
      </div>
    </div>
  );
}
