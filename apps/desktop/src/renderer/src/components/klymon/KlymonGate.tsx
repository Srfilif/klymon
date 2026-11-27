import { Cloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../lib/i18n';
import { usePlatform } from '../../lib/platform';
import { Alert } from '../ui/misc';

/**
 * Soft upsell shown on Klymon pages (shop, quests) while signed out. Local
 * progression keeps working; the banner only points at the account benefits.
 */
export function KlymonGate(): React.JSX.Element | null {
  const { t } = useI18n();
  const { signedIn, loading } = usePlatform();
  if (loading || signedIn) return null;
  return (
    <Alert variant="info">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Cloud className="inline size-3.5" />
        <strong>{t('klymon.gate.title')}.</strong>
        <span className="text-muted-foreground">{t('klymon.gate.hint')}</span>
        <Link to="/platform" className="font-medium text-primary underline">
          {t('klymon.gate.action')}
        </Link>
      </span>
    </Alert>
  );
}
