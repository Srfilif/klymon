import { Cloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../lib/i18n';
import { usePlatform } from '../../lib/platform';
import { EmptyState, Spinner } from '../ui/misc';

/** Rule: shop, inventory, quests, wallet and profile only exist with a Klymon account (the server is the single source of truth). */
export function RequireKlymon({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { t } = useI18n();
  const { signedIn, loading } = usePlatform();
  if (loading) return <Spinner label={t('common.loading')} />;
  if (signedIn) return <>{children}</>;
  return (
    <EmptyState
      title={t('klymon.gate.title')}
      description={t('klymon.gate.hint')}
      action={
        <Link to="/platform" className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">
          <Cloud className="size-3.5" />
          {t('klymon.gate.action')}
        </Link>
      }
    />
  );
}
