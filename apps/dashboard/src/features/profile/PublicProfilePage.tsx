import { Link, useParams } from 'react-router-dom';
import { BrandLockup } from '../../../../../packages/web-theme/KlymonLogo';
import { useSession } from '../../core/session';
import { useApiResource } from '../../core/useApiResource';
import { Alert, EmptyState, Loading } from '../../ui';
import { ProfileCard } from './ProfileCard';

/** Public profile, reachable without signing in: `#/u/<username or alias>`. */
export function PublicProfilePage(): React.JSX.Element {
  const { identifier = '' } = useParams();
  const { user } = useSession();
  const profile = useApiResource((client) => client.publicProfile(identifier));
  const missing = profile.error !== null && profile.data === null;

  return (
    <div className="public-page">
      <header className="public-top">
        <Link to="/" aria-label="Klymon"><BrandLockup size={32} /></Link>
        <Link className="button small" to={user ? '/' : '/login'}>{user ? 'Mi cuenta' : 'Iniciar sesión'}</Link>
      </header>
      <main className="public-main">
        {profile.loading && !profile.data ? <Loading label="Cargando perfil…" /> : null}
        {missing ? (
          <EmptyState title="Perfil no disponible">Este perfil no existe o su dueño lo ha hecho privado.</EmptyState>
        ) : null}
        {profile.data ? (
          <ProfileCard
            data={{
              username: profile.data.username,
              bio: profile.data.bio,
              banner: profile.data.banner,
              createdAt: profile.data.createdAt,
              skin: profile.data.displaySkin,
              klymonSkin: profile.data.klymonSkin,
              pose: profile.data.skinPose,
              stats: profile.data.stats,
              inventory: profile.data.inventory,
            }}
          />
        ) : null}
        {profile.error && profile.data ? <Alert tone="danger">{profile.error}</Alert> : null}
      </main>
    </div>
  );
}
