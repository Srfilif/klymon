import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider, useI18n } from './lib/i18n';
import { AppProvider, useApp } from './lib/app-context';
import { PlatformProvider } from './lib/platform';
import { MusicProvider } from './lib/music-context';
import { Shell } from './components/layout/Shell';
import { Spinner } from './components/ui/misc';
import { RequireKlymon } from './components/klymon/RequireKlymon';
import { HomePage } from './pages/HomePage';
import { PlayPage } from './pages/PlayPage';
import { ProfilePage } from './pages/ProfilePage';
import { ShopPage } from './pages/ShopPage';
import { InventoryPage } from './pages/InventoryPage';
import { AddonsPage } from './pages/AddonsPage';
import { SocialPage } from './pages/SocialPage';
import { WalletPage } from './pages/WalletPage';
import { QuestsPage } from './pages/QuestsPage';
import { VersionsPage } from './pages/VersionsPage';
import { InstancesPage } from './pages/InstancesPage';
import { ModsPage, ModpacksPage, ResourcePacksPage, ShadersPage } from './pages/ContentPages';
import { ContentDetailPage } from './pages/ContentDetailPage';
import { AccountsPage } from './pages/AccountsPage';
import { SkinsEntry } from './pages/SkinsEntry';
import { MusicPage } from './pages/MusicPage';
import { NewsPage } from './pages/NewsPage';
import { PlatformPage } from './pages/PlatformPage';
import { SettingsPage } from './pages/SettingsPage';
import { OnboardingPage } from './pages/OnboardingPage';

function Gate(): React.JSX.Element {
  const { ready, settings } = useApp();
  const { t } = useI18n();

  if (!ready) {
    return (
      <div className="grid h-full place-items-center">
        <Spinner label={t('common.loading')} />
      </div>
    );
  }

  if (settings && !settings.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<HomePage />} />
          <Route path="play" element={<PlayPage />} />
          <Route path="profile" element={<RequireKlymon><ProfilePage /></RequireKlymon>} />
          <Route path="shop" element={<RequireKlymon><ShopPage /></RequireKlymon>} />
          <Route path="quests" element={<RequireKlymon><QuestsPage /></RequireKlymon>} />
          <Route path="inventory" element={<RequireKlymon><InventoryPage /></RequireKlymon>} />
          <Route path="wallet" element={<RequireKlymon><WalletPage /></RequireKlymon>} />
          <Route path="social" element={<RequireKlymon><SocialPage /></RequireKlymon>} />
          <Route path="addons" element={<AddonsPage />} />
          <Route path="versions" element={<VersionsPage />} />
          <Route path="instances" element={<InstancesPage />} />
          <Route path="mods" element={<ModsPage />} />
          <Route path="modpacks" element={<ModpacksPage />} />
          <Route path="resourcepacks" element={<ResourcePacksPage />} />
          <Route path="shaders" element={<ShadersPage />} />
          <Route path="content/:kind/:source/:projectId" element={<ContentDetailPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="skins" element={<SkinsEntry />} />
          <Route path="music" element={<MusicPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="platform" element={<PlatformPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export function App(): React.JSX.Element {
  return (
    <I18nProvider>
      <AppProvider>
        <PlatformProvider>
          <MusicProvider>
            <Gate />
          </MusicProvider>
        </PlatformProvider>
      </AppProvider>
    </I18nProvider>
  );
}
