import { useState } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Boxes, Coins, Gamepad2, LayoutDashboard, LogOut, Menu, ShieldCheck, Shirt, ShoppingBag, Trophy, UserRound, Cloud, Puzzle, Users, X, type LucideIcon } from 'lucide-react';
import { BrandLockup } from '../../../../packages/web-theme/KlymonLogo';
import { useSession } from '../core/session';
import { useApiResource } from '../core/useApiResource';
import { formatPoints } from '../core/format';
import { cx, Loading, SkinImage } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV: ReadonlyArray<{ title: string; items: readonly NavItem[] }> = [
  { title: 'General', items: [{ to: '/', label: 'Resumen', icon: LayoutDashboard }] },
  {
    title: 'Cuenta',
    items: [
      { to: '/profile', label: 'Perfil', icon: UserRound },
      { to: '/security', label: 'Seguridad', icon: ShieldCheck },
    ],
  },
  {
    title: 'Juego',
    items: [
      { to: '/shop', label: 'Tienda', icon: ShoppingBag },
      { to: '/skins', label: 'Skins', icon: Shirt },
      { to: '/quests', label: 'Misiones', icon: Trophy },
      { to: '/inventory', label: 'Inventario', icon: Boxes },
      { to: '/wallet', label: 'Monedero', icon: Coins },
      { to: '/minecraft', label: 'Minecraft', icon: Gamepad2 },
    ],
  },
  {
    title: 'Comunidad',
    items: [
      { to: '/addons', label: 'Addons', icon: Puzzle },
      { to: '/sync', label: 'Nube', icon: Cloud },
      { to: '/social', label: 'Social', icon: Users },
    ],
  },
];

/** Redirects to the login screen unless a session is active. */
export function RequireAuth(): React.JSX.Element {
  const { user, loading } = useSession();
  if (loading) return <Loading label="Cargando sesión…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function Shell(): React.JSX.Element {
  const { user, logout } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const balance = useApiResource((client) => client.wallet());

  const signOut = async (): Promise<void> => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="shell">
      <aside className={cx('sidebar', open && 'is-open')}>
        <div className="sidebar-top">
          <BrandLockup tag="Cuenta" />
          <button type="button" className="icon-button menu-toggle" aria-label={open ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <nav aria-label="Cuenta" className="sidebar-nav" onClick={() => setOpen(false)}>
          {NAV.map((group) => (
            <div key={group.title} className="nav-group">
              <p className="nav-title">{group.title}</p>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} end={to === '/'}>
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-user">
          <NavLink to="/profile" className="user-chip" aria-label="Ir a tu perfil">
            <SkinImage uuid={null} name={user?.username ?? '?'} variant="head" size={36} />
            <span>
              <strong>@{user?.username}</strong>
              <small>{balance.data ? formatPoints(balance.data.balance) : '…'}</small>
            </span>
          </NavLink>
          <button type="button" className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => void signOut()}>
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

