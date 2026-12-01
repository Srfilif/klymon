import { useApp } from '../lib/app-context';
import { useI18n } from '../lib/i18n';
import { PlatformSkins } from '../components/PlatformSkins';
import { Alert, PageHeader } from '../components/ui/misc';

/** Signed in, skins live in the Klymon account. The active game account wears one; there is no local library here. */
export function AccountSkinsPage(): React.JSX.Element {
  const { t } = useI18n();
  const { activeAccount } = useApp();
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('skins.title')} subtitle={t('skins.accountSubtitle')} />
      {activeAccount ? (
        <Alert variant="info">{t('skins.activeAccountHint', { name: activeAccount.name })}</Alert>
      ) : (
        <Alert variant="warning">{t('skins.noAccount')}</Alert>
      )}
      <PlatformSkins account={activeAccount ? { id: activeAccount.id, type: activeAccount.type === 'microsoft' ? 'microsoft' : 'offline' } : null} />
    </div>
  );
}
