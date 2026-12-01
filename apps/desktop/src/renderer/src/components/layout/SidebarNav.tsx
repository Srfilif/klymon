import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Boxes,
  Coins,
  ChevronDown,
  Cloud,
  LayoutDashboard,
  Layers,
  Music,
  Newspaper,
  Package,
  Palette,
  Play,
  Puzzle,
  Settings as SettingsIcon,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { useI18n, type TranslationKey } from '../../lib/i18n';
import { cn } from '../../lib/utils';

interface NavItem {
  to: string;
  labelKey: TranslationKey;
  icon: typeof Play;
}

interface NavGroup {
  id: string;
  labelKey: TranslationKey;
  icon: typeof Play;
  items: readonly NavItem[];
}

type NavEntry = ({ kind: 'item' } & NavItem) | ({ kind: 'group' } & NavGroup);

const item = (to: string, labelKey: TranslationKey, icon: typeof Play): NavEntry => ({ kind: 'item', to, labelKey, icon });

const NAV: readonly NavEntry[] = [
  item('/', 'nav.home', LayoutDashboard),
  item('/play', 'nav.play', Play),
  {
    kind: 'group',
    id: 'klymon',
    labelKey: 'nav.group.klymon',
    icon: Cloud,
    items: [
      { to: '/profile', labelKey: 'nav.profile', icon: User },
      { to: '/shop', labelKey: 'nav.shop', icon: ShoppingBag },
      { to: '/inventory', labelKey: 'nav.inventory', icon: Boxes },
      { to: '/quests', labelKey: 'nav.quests', icon: Trophy },
      { to: '/wallet', labelKey: 'nav.wallet', icon: Coins },
      { to: '/social', labelKey: 'nav.social', icon: Users },
      { to: '/addons', labelKey: 'nav.addons', icon: Puzzle },
      { to: '/platform', labelKey: 'nav.platform', icon: Cloud },
    ],
  },
  {
    kind: 'group',
    id: 'instance',
    labelKey: 'nav.group.instance',
    icon: Boxes,
    items: [
      { to: '/instances', labelKey: 'nav.instances', icon: Boxes },
      { to: '/versions', labelKey: 'nav.versions', icon: Layers },
      { to: '/mods', labelKey: 'nav.mods', icon: Puzzle },
      { to: '/modpacks', labelKey: 'nav.modpacks', icon: Package },
      { to: '/resourcepacks', labelKey: 'nav.resourcepacks', icon: Palette },
      { to: '/shaders', labelKey: 'nav.shaders', icon: Sparkles },
    ],
  },
  {
    kind: 'group',
    id: 'player',
    labelKey: 'nav.group.player',
    icon: Users,
    items: [
      { to: '/accounts', labelKey: 'nav.accounts', icon: Users },
      { to: '/skins', labelKey: 'nav.skins', icon: Shirt },
      { to: '/music', labelKey: 'nav.music', icon: Music },
    ],
  },
  item('/news', 'nav.news', Newspaper),
  item('/settings', 'nav.settings', SettingsIcon),
];

const STORAGE_KEY = 'klymon.nav.open';

function loadOpen(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

function saveOpen(open: Record<string, boolean>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(open));
  } catch {
    // Storage unavailable: the menu still works, it just forgets its state.
  }
}

const linkClass = ({ isActive }: { isActive: boolean }): string =>
  cn(
    'focus-ring flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
    isActive && 'bg-primary/15 text-foreground shadow-inner',
  );

function NavItemLink({ entry, nested = false }: { entry: NavItem; nested?: boolean }): React.JSX.Element {
  const { t } = useI18n();
  const Icon = entry.icon;
  return (
    <NavLink to={entry.to} end={entry.to === '/'} className={(state) => cn(linkClass(state), nested && 'pl-4')}>
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{t(entry.labelKey)}</span>
    </NavLink>
  );
}

function NavGroupSection({ group, open, onToggle }: { group: NavGroup; open: boolean; onToggle: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const Icon = group.icon;
  const panelId = `nav-group-${group.id}`;
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="focus-ring flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <Icon className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">{t(group.labelKey)}</span>
        <ChevronDown className={cn('size-3.5 transition-transform', open ? 'rotate-0' : '-rotate-90')} />
      </button>
      {open ? (
        <div id={panelId} className="ml-3 flex flex-col gap-0.5 border-l border-border/60 pl-1">
          {group.items.map((entry) => (
            <NavItemLink key={entry.to} entry={entry} nested />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function SidebarNav(): React.JSX.Element {
  const { pathname } = useLocation();
  const [open, setOpen] = useState<Record<string, boolean>>(loadOpen);

  // A group holding the current route is always expanded so the active item stays visible.
  const isOpen = (group: NavGroup): boolean =>
    group.items.some((entry) => pathname === entry.to || pathname.startsWith(`${entry.to}/`)) || (open[group.id] ?? true);

  const toggle = (group: NavGroup): void => {
    const next = { ...open, [group.id]: !isOpen(group) };
    setOpen(next);
    saveOpen(next);
  };

  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1" aria-label="Main">
      {NAV.map((entry) =>
        entry.kind === 'item' ? (
          <NavItemLink key={entry.to} entry={entry} />
        ) : (
          <NavGroupSection key={entry.id} group={entry} open={isOpen(entry)} onToggle={() => toggle(entry)} />
        ),
      )}
    </nav>
  );
}
