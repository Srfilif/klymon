import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronsUpDown, Plus, Users } from 'lucide-react';
import { errorMessage, invoke } from '../../lib/api';
import { useApp } from '../../lib/app-context';
import { useI18n } from '../../lib/i18n';
import { cn, shortUuid } from '../../lib/utils';

/** The active game account under the logo. Clicking it lists every account to switch to, plus "add account". */
export function AccountSwitcher(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { accounts, activeAccount, refreshAccounts, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent): void => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const kindLabel = (account: { type: string; uuid: string }): string =>
    account.type === 'microsoft' ? t('accounts.premium') : `${t('accounts.offline')} · ${shortUuid(account.uuid)}`;

  const choose = async (id: string): Promise<void> => {
    if (id === activeAccount?.id) {
      setOpen(false);
      return;
    }
    setBusy(id);
    try {
      await invoke('accounts:set-active', { id });
      await refreshAccounts();
      setOpen(false);
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="focus-ring flex w-full items-center gap-2.5 rounded-md border border-border/60 bg-surface-raised/60 px-2.5 py-2 text-left hover:border-primary/40"
      >
        {activeAccount ? (
          <>
            <div className="grid size-8 shrink-0 place-items-center rounded-sm bg-primary/20 text-xs font-bold uppercase text-primary">{activeAccount.name.slice(0, 2)}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{activeAccount.name}</p>
              <p className="truncate text-[10px] text-muted-foreground">{kindLabel(activeAccount)}</p>
            </div>
            <span className={cn('size-1.5 rounded-full', activeAccount.sessionValid ? 'bg-success' : 'bg-warning')} />
          </>
        ) : (
          <>
            <div className="grid size-8 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
              <Users className="size-4" />
            </div>
            <p className="min-w-0 flex-1 text-xs text-muted-foreground">{t('accounts.empty')}</p>
          </>
        )}
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>

      {open ? (
        <div role="menu" className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-border bg-surface shadow-xl">
          <p className="px-2.5 pb-1 pt-2 text-[10px] uppercase tracking-wider text-muted-foreground">{t('accounts.switch')}</p>
          <ul className="max-h-56 overflow-y-auto">
            {accounts.map((account) => (
              <li key={account.id}>
                <button
                  type="button"
                  role="menuitem"
                  disabled={busy !== null}
                  onClick={() => void choose(account.id)}
                  className="focus-ring flex w-full items-center gap-2 px-2.5 py-1.5 text-left hover:bg-muted/60"
                >
                  <div className="grid size-6 shrink-0 place-items-center rounded-sm bg-primary/20 text-[10px] font-bold uppercase text-primary">{account.name.slice(0, 2)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium">{account.name}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{kindLabel(account)}</p>
                  </div>
                  {account.id === activeAccount?.id ? <Check className="size-3.5 text-primary" /> : null}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigate('/accounts');
            }}
            className="focus-ring flex w-full items-center gap-2 border-t border-border/60 px-2.5 py-2 text-xs font-medium text-primary hover:bg-muted/60"
          >
            <Plus className="size-3.5" /> {t('accounts.addAccount')}
          </button>
        </div>
      ) : null}
    </div>
  );
}
