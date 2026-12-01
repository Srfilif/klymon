import { Navigate, Route, Routes } from 'react-router-dom';
import { SessionProvider } from './core/session';
import { ToastProvider } from './core/toast';
import { AddonsPage } from './features/addons/AddonsPage';
import { LoginPage, RegisterPage } from './features/auth/AuthPages';
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './features/auth/RecoveryPages';
import { LinkDevicePage } from './features/devices/LinkDevicePage';
import { InventoryPage } from './features/inventory/InventoryPage';
import { MinecraftPage } from './features/minecraft/MinecraftPage';
import { OverviewPage } from './features/overview/OverviewPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { PublicProfilePage } from './features/profile/PublicProfilePage';
import { SecurityPage } from './features/security/SecurityPage';
import { QuestsPage } from './features/progress/QuestsPage';
import { SkinsPage } from './features/skins/SkinsPage';
import { SocialPage } from './features/social/SocialPage';
import { ShopPage } from './features/shop/ShopPage';
import { SyncPage } from './features/sync/SyncPage';
import { WalletPage } from './features/wallet/WalletPage';
import { RequireAuth, Shell } from './layout/Shell';

export function App(): React.JSX.Element {
  return (
    <SessionProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/u/:identifier" element={<PublicProfilePage />} />
          <Route element={<RequireAuth />}>
            <Route element={<Shell />}>
              <Route index element={<OverviewPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="security" element={<SecurityPage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="skins" element={<SkinsPage />} />
              <Route path="quests" element={<QuestsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="minecraft" element={<MinecraftPage />} />
              <Route path="addons" element={<AddonsPage />} />
              <Route path="sync" element={<SyncPage />} />
              <Route path="social" element={<SocialPage />} />
              {/* verificationUri from the device-code API points here. */}
              <Route path="devices" element={<LinkDevicePage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </SessionProvider>
  );
}
