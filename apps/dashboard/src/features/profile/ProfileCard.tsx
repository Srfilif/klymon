import type { ReactNode } from 'react';
import { formatDate, formatDuration, labelFor, RARITY_LABEL, SLOT_LABEL } from '../../core/format';
import { BannerArt, Badge, CosmeticArt, KlymonName, McKindBadge, SkinImage } from '../../ui';
import type { SkinPose } from '@klymon/api-client';
import { SkinStage } from '../skins/SkinStage';

export interface ProfileCardData {
  username: string;
  bio: string | null;
  banner: string | null;
  createdAt: string;
  /** The Minecraft player shown on the profile (in-game name, not the Klymon username). */
  skin: { uuid: string; username: string; kind?: string } | null;
  /** Pose of the Klymon skin. */
  pose?: SkinPose;
  /** Klymon library skin; wins over the Minecraft account skin when present. */
  klymonSkin?: { id: string; name: string; model: 'classic' | 'slim' } | null;
  aliases?: string[];
  badges?: ReactNode;
  stats?: { cosmeticsOwned: number; addonsPublished: number; minecraftLinked: number; level?: number | null; playSeconds?: number | null } | null;
  inventory?: { equipped: Record<string, string>; items: Array<{ id: string; name: string; slot: string; rarity: string }> } | null;
}

/** The public face of an account. Used for the live preview while editing and for the shared profile page. */
export function ProfileCard({ data, footer }: { data: ProfileCardData; footer?: ReactNode }): React.JSX.Element {
  const equipped = data.inventory ? data.inventory.items.filter((item) => data.inventory?.equipped[item.slot] === item.id) : [];
  return (
    <article className="profile-card">
      <BannerArt preset={data.banner} className="profile-banner" />
      <div className="profile-body">
        <div className="profile-skin">
          {data.klymonSkin ? (
            <SkinStage skinId={data.klymonSkin.id} model={data.klymonSkin.model} pose={data.pose ?? 'idle'} label={`Skin ${data.klymonSkin.name}`} />
          ) : (
            <SkinImage uuid={data.skin?.uuid ?? null} name={data.skin?.username ?? data.username} size={112} />
          )}
        </div>
        <div className="profile-main">
          <h2 className="profile-name"><KlymonName name={data.username} /></h2>
          {data.skin ? <p className="muted profile-player">Jugador: <strong>{data.skin.username}</strong> <McKindBadge kind={data.skin.kind} /></p> : null}
          {data.aliases && data.aliases.length > 0 ? <p className="muted">También conocido como {data.aliases.join(', ')}</p> : null}
          <p className="profile-bio">{data.bio || <span className="muted">Sin biografía todavía.</span>}</p>
          <div className="profile-meta">
            <Badge>Miembro desde {formatDate(data.createdAt)}</Badge>
            {data.klymonSkin ? <Badge tone="info">Skin: {data.klymonSkin.name}</Badge> : data.skin ? <Badge tone="info">Skin de {data.skin.username}</Badge> : null}
            {data.badges}
          </div>
        </div>
      </div>

      {data.stats ? (
        <dl className="profile-stats">
          <div><dt>Cosméticos</dt><dd>{data.stats.cosmeticsOwned}</dd></div>
          <div><dt>Addons</dt><dd>{data.stats.addonsPublished}</dd></div>
          <div><dt>Cuentas MC</dt><dd>{data.stats.minecraftLinked}</dd></div>
          {data.stats.level ? <div><dt>Nivel</dt><dd>{data.stats.level}</dd></div> : null}
          {data.stats.playSeconds ? <div><dt>Jugado</dt><dd>{formatDuration(data.stats.playSeconds)}</dd></div> : null}
        </dl>
      ) : null}

      {data.inventory ? (
        <div className="profile-inventory">
          <h3 className="subhead">Inventario ({data.inventory.items.length})</h3>
          {data.inventory.items.length === 0 ? <p className="muted">Aún no tiene cosméticos.</p> : null}
          <ul className="chip-grid">
            {data.inventory.items.map((item) => (
              <li key={item.id} className="chip" title={`${labelFor(SLOT_LABEL, item.slot)} · ${labelFor(RARITY_LABEL, item.rarity)}`}>
                <CosmeticArt rarity={item.rarity} slot={item.slot} />
                <span>{item.name}</span>
                {equipped.some((entry) => entry.id === item.id) ? <Badge tone="ok">Equipado</Badge> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {footer}
    </article>
  );
}
