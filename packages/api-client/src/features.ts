/**
 * Account feature registry: single list of what the Klymon account offers and
 * which client (web dashboard / desktop launcher) exposes it. Documentation
 * and a CI guard only (tests/account-parity.test.ts); authorization stays in the API.
 *
 * status: complete = every listed method is used by that platform;
 *         partial  = some are; missing = none; n/a = platform-specific by design (see `note`).
 */
export type PlatformStatus = 'complete' | 'partial' | 'missing' | 'n/a';

export interface AccountFeature {
  id: string;
  name: string;
  /** KlymonClient method names that make up the feature. */
  methods: readonly string[];
  web: PlatformStatus;
  desktop: PlatformStatus;
  note?: string;
}

export const ACCOUNT_FEATURES: readonly AccountFeature[] = [
  { id: 'auth', name: 'Sign in / register', methods: ['register', 'login', 'logout', 'me'], web: 'complete', desktop: 'complete' },
  { id: 'profile', name: 'Profile', methods: ['myProfile', 'updateProfile', 'publicProfile'], web: 'partial', desktop: 'partial' },
  { id: 'aliases', name: 'Aliases', methods: ['aliases', 'addAlias', 'removeAlias'], web: 'complete', desktop: 'complete' },
  { id: 'minecraft', name: 'Minecraft links', methods: ['minecraftAccounts', 'linkMinecraft', 'unlinkMinecraft', 'syncMinecraft'], web: 'partial', desktop: 'partial' },
  {
    id: 'skins',
    name: 'Skins',
    methods: ['uploadSkin', 'getSkin', 'mySkins', 'communitySkins', 'updateSkin', 'deleteSkin', 'useSkin', 'skinTexture'],
    web: 'partial',
    desktop: 'complete',
  },
  {
    id: 'play-history',
    name: 'Play history per Minecraft account',
    methods: ['reportPlaySessions', 'playSessions'],
    web: 'partial',
    desktop: 'partial',
    note: 'By design: the launcher reports sessions (it is the only place gameplay is observed); the web shows the history.',
  },
  { id: 'wallet', name: 'Wallet & transactions', methods: ['wallet', 'transactions'], web: 'complete', desktop: 'complete' },
  { id: 'inventory', name: 'Inventory, shop & equip', methods: ['catalog', 'inventory', 'purchase', 'claim', 'equip'], web: 'complete', desktop: 'complete' },
  {
    id: 'quests',
    name: 'Quests & progression',
    methods: ['progression', 'requestQuestClaim', 'pendingQuestClaims', 'ackQuestClaim', 'publishProgression', 'requestTitle', 'reportAwards'],
    web: 'partial',
    desktop: 'partial',
    note: 'By design: the launcher measures gameplay and reports progress, awards (server caps them) and acks claims; the web requests claims and titles.',
  },
  {
    id: 'security',
    name: 'Security (password, email, 2FA, recovery, danger zone)',
    methods: [
      'securityOverview',
      'changePassword',
      'changeEmail',
      'cancelEmailChange',
      'twoFactorSetup',
      'twoFactorEnable',
      'twoFactorDisable',
      'regenerateRecoveryCodes',
      'disableAccount',
      'deleteAccount',
      'requestEmailVerification',
    ],
    web: 'complete',
    desktop: 'complete',
  },
  {
    id: 'account-recovery',
    name: 'Email-link flows (verify email, reset password)',
    methods: ['verifyEmail', 'requestPasswordReset', 'resetPassword'],
    web: 'complete',
    desktop: 'n/a',
    note: 'The emailed link opens the web; the launcher links to it ("forgot password").',
  },
  { id: 'sessions', name: 'Sessions & devices', methods: ['sessions', 'revokeSession', 'devices', 'revokeDevice'], web: 'complete', desktop: 'complete' },
  {
    id: 'device-link',
    name: 'Device link / handoff',
    methods: ['createHandoff', 'startDeviceFlow', 'pollDeviceToken', 'previewDeviceCode', 'approveDeviceCode', 'denyDeviceCode'],
    web: 'partial',
    desktop: 'partial',
    note: 'Launcher starts the flow, the browser approves it.',
  },
  {
    id: 'addons',
    name: 'Marketplace browsing',
    methods: ['browseAddons', 'addonDetail', 'addonVersions'],
    web: 'partial',
    desktop: 'complete',
  },
  {
    id: 'addon-publishing',
    name: 'Addon publishing & signing keys',
    methods: ['myAddons', 'createAddon', 'updateAddon', 'publishAddonVersion', 'myAddonKeys', 'registerAddonKey', 'revokeAddonKey'],
    web: 'partial',
    desktop: 'n/a',
    note: 'Publishing needs offline signing keys and file upload: web only.',
  },
  {
    id: 'sync',
    name: 'Cloud sync',
    methods: ['listSyncProfiles', 'createSyncProfile', 'renameSyncProfile', 'deleteSyncProfile', 'listSyncDocuments', 'pushSyncDocument', 'listSyncVersions', 'getSyncVersion', 'restoreSyncVersion'],
    web: 'partial',
    desktop: 'partial',
  },
  {
    id: 'notifications',
    name: 'Notifications',
    methods: ['notifications', 'markNotificationRead', 'markAllNotificationsRead', 'deleteNotification'],
    web: 'complete',
    desktop: 'complete',
  },
  { id: 'friends', name: 'Friends', methods: ['friends', 'requestFriend', 'acceptFriend', 'removeFriend'], web: 'complete', desktop: 'complete' },
  { id: 'achievements', name: 'Achievements', methods: ['achievements'], web: 'complete', desktop: 'complete' },
];
