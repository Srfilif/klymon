import { usePlatform } from '../lib/platform';
import { useI18n } from '../lib/i18n';
import { Spinner } from '../components/ui/misc';
import { AccountSkinsPage } from './AccountSkinsPage';
import { SkinsPage } from './SkinsPage';

/**
 * Without a Klymon account only local skins (and offline accounts) are available. Once signed in the
 * Klymon library is the only library: that is what makes skins follow the player to the web and other devices.
 */
export function SkinsEntry(): React.JSX.Element {
  const { t } = useI18n();
  const { signedIn, loading } = usePlatform();
  if (loading) return <Spinner label={t('common.loading')} />;
  return signedIn ? <AccountSkinsPage /> : <SkinsPage />;
}
