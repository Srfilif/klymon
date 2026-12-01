import type { PlatformSecurityModel, PlatformTwoFactorSetup, PlatformAddonDetailModel, PlatformAddonPage, PlatformDeviceModel, PlatformSessionModel, PlatformAchievementModel, PlatformFriendsModel, PlatformNotificationList, PlatformAliasModel, PlatformCosmeticModel, PlatformInventoryModel, PlatformWalletModel } from '@klymon/shared-types';
import { mapPlatformError, type PlatformAuthService } from './platform';

/**
 * Klymon account features that live both in the launcher and in the web
 * dashboard: wallet, shop, inventory, aliases, social, sessions/devices and password
 * change. 2FA, email change and account deletion still open the web dashboard.
 */
export class PlatformAccountService {
  constructor(private readonly platform: Pick<PlatformAuthService, 'getClient'>) {}

  private async call<T>(task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      throw mapPlatformError(error);
    }
  }

  wallet(): Promise<PlatformWalletModel> {
    return this.call(async () => {
      const client = this.platform.getClient();
      const [balance, entries] = await Promise.all([client.wallet(), client.transactions(100)]);
      return { balance: balance.balance, entries };
    });
  }

  catalog(): Promise<PlatformCosmeticModel[]> {
    return this.call(() => this.platform.getClient().catalog());
  }

  inventory(): Promise<PlatformInventoryModel> {
    return this.call(() => this.platform.getClient().inventory());
  }

  purchase(id: string): Promise<{ owned: boolean; balanceAfter: number }> {
    return this.call(() => this.platform.getClient().purchase(id));
  }

  claim(id: string): Promise<{ owned: boolean }> {
    return this.call(() => this.platform.getClient().claim(id));
  }

  equip(slot: string, id: string | null): Promise<Record<string, string>> {
    return this.call(() => this.platform.getClient().equip(slot, id));
  }

  aliases(): Promise<PlatformAliasModel[]> {
    return this.call(() => this.platform.getClient().aliases());
  }

  addAlias(alias: string): Promise<PlatformAliasModel> {
    return this.call(() => this.platform.getClient().addAlias(alias));
  }

  removeAlias(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().removeAlias(id));
  }

  notifications(): Promise<PlatformNotificationList> {
    return this.call(() => this.platform.getClient().notifications(50));
  }

  markNotificationRead(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().markNotificationRead(id));
  }

  markAllNotificationsRead(): Promise<{ updated: number }> {
    return this.call(() => this.platform.getClient().markAllNotificationsRead());
  }

  deleteNotification(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().deleteNotification(id));
  }

  friends(): Promise<PlatformFriendsModel> {
    return this.call(() => this.platform.getClient().friends());
  }

  requestFriend(username: string): Promise<{ id: string; status: 'pending' | 'accepted' }> {
    return this.call(() => this.platform.getClient().requestFriend(username));
  }

  acceptFriend(id: string): Promise<{ id: string; status: 'accepted' }> {
    return this.call(() => this.platform.getClient().acceptFriend(id));
  }

  removeFriend(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().removeFriend(id));
  }

  achievements(): Promise<PlatformAchievementModel[]> {
    return this.call(() => this.platform.getClient().achievements());
  }

  sessions(): Promise<PlatformSessionModel[]> {
    return this.call(() => this.platform.getClient().sessions());
  }

  revokeSession(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().revokeSession(id));
  }

  devices(): Promise<PlatformDeviceModel[]> {
    return this.call(() => this.platform.getClient().devices());
  }

  revokeDevice(id: string): Promise<void> {
    return this.call(() => this.platform.getClient().revokeDevice(id));
  }

  changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return this.call(() => this.platform.getClient().changePassword(currentPassword, newPassword));
  }

  addons(query: { search?: string; offset?: number }): Promise<PlatformAddonPage> {
    return this.call(() => this.platform.getClient().browseAddons({ limit: 24, ...query }));
  }

  async addonDetail(id: string): Promise<PlatformAddonDetailModel> {
    return this.call(async () => {
      const client = this.platform.getClient();
      const [detail, versions] = await Promise.all([client.addonDetail(id), client.addonVersions(id)]);
      return { ...detail, versions };
    });
  }

  security(): Promise<PlatformSecurityModel> {
    return this.call(() => this.platform.getClient().securityOverview());
  }

  twoFactorSetup(): Promise<PlatformTwoFactorSetup> {
    return this.call(() => this.platform.getClient().twoFactorSetup());
  }

  twoFactorEnable(code: string): Promise<{ recoveryCodes: string[] }> {
    return this.call(() => this.platform.getClient().twoFactorEnable(code));
  }

  twoFactorDisable(input: { password: string; code: string }): Promise<void> {
    return this.call(() => this.platform.getClient().twoFactorDisable(input));
  }

  regenerateRecoveryCodes(input: { password: string; code: string }): Promise<{ recoveryCodes: string[] }> {
    return this.call(() => this.platform.getClient().regenerateRecoveryCodes(input));
  }

  async changeEmail(input: { newEmail: string; password: string; code?: string }): Promise<void> {
    await this.call(() => this.platform.getClient().changeEmail(input));
  }

  cancelEmailChange(): Promise<void> {
    return this.call(() => this.platform.getClient().cancelEmailChange());
  }

  async requestEmailVerification(): Promise<{ alreadyVerified: boolean }> {
    const { alreadyVerified } = await this.call(() => this.platform.getClient().requestEmailVerification());
    return { alreadyVerified };
  }

  disableAccount(input: { password: string; code?: string }): Promise<void> {
    return this.call(() => this.platform.getClient().disableAccount(input));
  }

  deleteAccount(input: { password: string; code?: string; confirmUsername: string }): Promise<void> {
    return this.call(() => this.platform.getClient().deleteAccount(input));
  }
}
