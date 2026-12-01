import type { z } from 'zod';
import type {
  Account,
  ActivityEntry,
  ClientStatus,
  ContentProjectDetail,
  ContentProjectType,
  ContentSearchResult,
  ContentSource,
  ContentUpdate,
  ContentVersion,
  CosmeticModel,
  CrashDiagnosis,
  DailyStateModel,
  DownloadStatus,
  Instance,
  InstalledContent,
  JavaRuntime,
  JvmPreset,
  LaunchState,
  LedgerEntryModel,
  LiveSessionModel,
  LoaderType,
  OnboardingFunnelAction,
  LoaderVersionOption,
  LogLine,
  MemoryAdvice,
  MinecraftVersionSummary,
  MusicTrack,
  NewsItem,
  PlatformMinecraftLinkModel,
  PlatformSkinModel,
  PlatformSkinPage,
  PlatformAliasModel,
  PlatformSessionModel,
  PlatformSecurityModel,
  PlatformTwoFactorSetup,
  PlatformAddonPage,
  PlatformAddonDetailModel,
  PlatformDeviceModel,
  PlatformNotificationList,
  PlatformFriendsModel,
  PlatformAchievementModel,
  PlatformInventoryModel,
  PlatformCosmeticModel,
  PlatformProfileUpdate,
  PlatformWalletModel,
  PlatformProfileModel,
  PlatformStatusModel,
  Playlist,
  ProgressionProfileModel,
  QuestStateModel,
  RewardEvent,
  Settings,
  SkinRecord,
  SyncDocStatusModel,
  SyncProfileModel,
  SyncPullResultModel,
  SyncPushResultModel,
  SystemInfo,
  DiagnosticIssue,
  UpdateStatus,
  VersionInstallResult,
} from './models';
import type {
  zAccountId,
  zContentSearch,
  zCreateInstance,
  zExternalUrl,
  zInstanceId,
  zLoaderType,
  zMinecraftUsername,
  zMinecraftVersionId,
  zSettingsPatch,
  zUpdateInstance,
} from './schemas';

/** Every channel the renderer may invoke. The preload enforces this same list. */
export const IPC_CHANNELS = [
  'app:info',
  'app:open-external',
  'app:show-in-folder',
  'app:pick-directory',
  'app:pick-file',
  'app:asset-url',
  'app:import-background',
  'app:music-url',
  'app:restart',
  'app:reset',
  'app:copy',
  'settings:get',
  'settings:update',
  'accounts:list',
  'accounts:begin-microsoft',
  'accounts:await-microsoft',
  'accounts:create-offline',
  'accounts:remove',
  'accounts:set-active',
  'accounts:refresh',
  'accounts:skin-preview',
  'versions:list',
  'versions:installed',
  'versions:install',
  'versions:delete',
  'versions:repair',
  'instances:list',
  'instances:create',
  'instances:update',
  'instances:delete',
  'instances:duplicate',
  'instances:export',
  'instances:import',
  'instances:backup',
  'instances:backups',
  'instances:restore-backup',
  'instances:install',
  'instances:launch',
  'instances:kill',
  'instances:open-folder',
  'instances:java',
  'crash:diagnose',
  'crash:open',
  'client:status',
  'client:install',
  'client:launch',
  'loaders:versions',
  'loaders:install',
  'content:search',
  'content:project',
  'content:versions',
  'content:install',
  'content:installed',
  'content:remove',
  'content:toggle',
  'content:pin',
  'content:check-updates',
  'content:update',
  'content:import-file',
  'content:install-modpack',
  'content:export-mrpack',
  'java:detect',
  'java:install',
  'java:required',
  'java:pick',
  'system:info',
  'system:memory-advice',
  'system:diagnostics',
  'system:clean-cache',
  'system:java-presets',
  'skins:list',
  'skins:import',
  'skins:import-player',
  'skins:update',
  'skins:delete',
  'skins:apply-local',
  'skins:upload-microsoft',
  'skins:reset-microsoft',
  'news:list',
  'update:check',
  'update:download',
  'update:install',
  'update:status',
  'activity:list',
  'onboarding:event',
  'servers:list',
  'servers:add',
  'servers:remove',
  'music:scan',
  'music:tracks',
  'music:playlists',
  'music:create-playlist',
  'music:delete-playlist',
  'music:set-playlist-tracks',
  'music:read-file',
  'logs:tail',
  'logs:open-game-log',
  'logs:read-game-log',
  'downloads:status',
  'progression:profile',
  'progression:ledger',
  'progression:catalog',
  'progression:buy',
  'progression:equip',
  'progression:unequip',
  'progression:quests',
  'progression:claim-quest',
  'progression:daily',
  'progression:claim-daily',
  'progression:set-title',
  'progression:session',
  'platform:status',
  'platform:login',
  'platform:register',
  'platform:logout',
  'platform:me',
  'platform:update-profile',
  'platform:minecraft',
  'platform:link-minecraft',
  'platform:unlink-minecraft',
  'platform:skins-mine',
  'platform:skins-community',
  'platform:skin-upload',
  'platform:skin-update',
  'platform:skin-delete',
  'platform:skin-use',
  'platform:skin-download',
  'platform:skin-import-file',
  'platform:skin-import-player',
  'platform:skin-apply-microsoft',
  'platform:skins-import-local',
  'platform:skin-texture',
  'platform:wallet',
  'platform:catalog',
  'platform:inventory',
  'platform:purchase',
  'platform:claim',
  'platform:equip',
  'platform:aliases',
  'platform:alias-add',
  'platform:alias-remove',
  'platform:addons',
  'platform:addon-detail',
  'platform:security',
  'platform:2fa-setup',
  'platform:2fa-enable',
  'platform:2fa-disable',
  'platform:recovery-codes',
  'platform:email-change',
  'platform:email-change-cancel',
  'platform:email-verify-request',
  'platform:account-disable',
  'platform:account-delete',
  'platform:sessions',
  'platform:session-revoke',
  'platform:devices',
  'platform:device-revoke',
  'platform:change-password',
  'platform:notifications',
  'platform:notification-read',
  'platform:notifications-read-all',
  'platform:notification-delete',
  'platform:friends',
  'platform:friend-request',
  'platform:friend-accept',
  'platform:friend-remove',
  'platform:achievements',
  'sync:status',
  'sync:profiles',
  'sync:select-profile',
  'sync:push',
  'sync:pull',
  'sync:resolve',
  'sync:revert',
] as const;

export type IpcChannel = (typeof IPC_CHANNELS)[number];

export interface DeviceCodeInfo {
  flowId: string;
  userCode: string;
  verificationUri: string;
  expiresInSec: number;
  message: string;
}

export interface SkinPreview {
  skinUrl: string | null;
  capeUrl: string | null;
  variant: 'classic' | 'slim';
  isLocal: boolean;
}

export interface InstalledVersionRecord {
  versionId: string;
  mcVersion: string;
  loaderType: LoaderType;
  loaderVersion: string | null;
  installedAt: string;
}

export interface ServerRecord {
  id: string;
  name: string;
  address: string;
  instanceId: string | null;
  createdAt: string;
}

export interface BackupRecord {
  id: string;
  instanceId: string;
  label: string;
  path: string;
  sizeBytes: number;
  createdAt: string;
}

export interface JavaRequirementStatus {
  component: string;
  major: number;
  available: boolean;
  path: string | null;
}

export type DataChangedScope =
  | 'settings'
  | 'accounts'
  | 'versions'
  | 'instances'
  | 'content'
  | 'skins'
  | 'servers'
  | 'progression';

/** Request/response types per channel; requests mirror the zod IPC schemas. */
export interface IpcContract {
  'app:info': { req: void; res: { name: string; version: string; platform: string; arch: string; dataDirectory: string; isPackaged: boolean } };
  'app:open-external': { req: { url: z.infer<typeof zExternalUrl> }; res: void };
  'app:show-in-folder': { req: { path: string }; res: void };
  'app:pick-directory': { req: { title?: string }; res: string | null };
  'app:pick-file': { req: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }; res: string | null };
  'app:asset-url': { req: { path: string }; res: string };
  'app:import-background': { req: void; res: string | null };
  'app:music-url': { req: { path: string }; res: string };
  'app:restart': { req: void; res: void };
  'app:reset': { req: { preferences: boolean; accounts: boolean; items: boolean; instances: boolean }; res: void };
  'app:copy': { req: { text: string }; res: void };
  'settings:get': { req: void; res: Settings };
  'settings:update': { req: z.infer<typeof zSettingsPatch>; res: Settings };
  'accounts:list': { req: void; res: Account[] };
  'accounts:begin-microsoft': { req: void; res: DeviceCodeInfo };
  'accounts:await-microsoft': { req: { flowId: string }; res: Account };
  'accounts:create-offline': { req: { name: z.infer<typeof zMinecraftUsername> }; res: Account };
  'accounts:remove': { req: { id: z.infer<typeof zAccountId> }; res: void };
  'accounts:set-active': { req: { id: z.infer<typeof zAccountId> }; res: Account[] };
  'accounts:refresh': { req: { id: z.infer<typeof zAccountId> }; res: Account };
  'accounts:skin-preview': { req: { id: z.infer<typeof zAccountId> }; res: SkinPreview };
  'versions:list': { req: { includeSnapshots?: boolean; includeOld?: boolean; search?: string }; res: MinecraftVersionSummary[] };
  'versions:installed': { req: void; res: InstalledVersionRecord[] };
  'versions:install': { req: { mcVersion: z.infer<typeof zMinecraftVersionId>; loaderType?: z.infer<typeof zLoaderType>; loaderVersion?: string | null }; res: VersionInstallResult };
  'versions:delete': { req: { versionId: z.infer<typeof zMinecraftVersionId> }; res: void };
  'versions:repair': { req: { mcVersion: z.infer<typeof zMinecraftVersionId> }; res: VersionInstallResult };
  'instances:list': { req: void; res: Instance[] };
  'instances:create': { req: z.infer<typeof zCreateInstance>; res: Instance };
  'instances:update': { req: { id: z.infer<typeof zInstanceId>; patch: z.infer<typeof zUpdateInstance> }; res: Instance };
  'instances:delete': { req: { id: z.infer<typeof zInstanceId>; deleteFiles: boolean }; res: void };
  'instances:duplicate': { req: { id: z.infer<typeof zInstanceId>; name: string }; res: Instance };
  'instances:export': { req: { id: z.infer<typeof zInstanceId> }; res: string };
  'instances:import': { req: void; res: Instance | null };
  'instances:backup': { req: { id: z.infer<typeof zInstanceId>; label?: string }; res: BackupRecord };
  'instances:backups': { req: { id: z.infer<typeof zInstanceId> }; res: BackupRecord[] };
  'instances:restore-backup': { req: { backupId: string }; res: void };
  'instances:install': { req: { id: z.infer<typeof zInstanceId> }; res: VersionInstallResult };
  'instances:launch': { req: { id: z.infer<typeof zInstanceId> }; res: { pid: number } };
  'instances:kill': { req: void; res: void };
  'instances:open-folder': { req: { id: z.infer<typeof zInstanceId> }; res: void };
  'instances:java': { req: { id: z.infer<typeof zInstanceId> }; res: { java: JavaRuntime | null; requiredMajor: number | null } };
  'crash:diagnose': { req: { instanceId: z.infer<typeof zInstanceId> }; res: CrashDiagnosis };
  'crash:open': { req: { instanceId: z.infer<typeof zInstanceId>; target: 'logs' | 'report' }; res: void };
  'client:status': { req: void; res: ClientStatus };
  'client:install': { req: { mcVersion?: string }; res: ClientStatus };
  'client:launch': { req: void; res: { pid: number } };
  'loaders:versions': { req: { loaderType: z.infer<typeof zLoaderType>; mcVersion: z.infer<typeof zMinecraftVersionId> }; res: LoaderVersionOption[] };
  'loaders:install': { req: { instanceId: z.infer<typeof zInstanceId>; loaderType: z.infer<typeof zLoaderType>; loaderVersion?: string | null }; res: VersionInstallResult };
  'content:search': { req: z.infer<typeof zContentSearch>; res: ContentSearchResult };
  'content:project': { req: { source: ContentSource; projectId: string; projectType: ContentProjectType }; res: ContentProjectDetail };
  'content:versions': { req: { source: ContentSource; projectId: string; gameVersion?: string | null; loader?: LoaderType | null }; res: ContentVersion[] };
  'content:install': { req: { instanceId: z.infer<typeof zInstanceId>; source: ContentSource; projectId: string; versionId?: string | null; kind: ContentProjectType }; res: void };
  'content:installed': { req: { instanceId: z.infer<typeof zInstanceId>; kind?: 'mod' | 'resourcepack' | 'shader' | 'modpack' }; res: InstalledContent[] };
  'content:remove': { req: { id: string }; res: void };
  'content:toggle': { req: { id: string; enabled: boolean }; res: InstalledContent };
  'content:pin': { req: { id: string; pinned: boolean }; res: InstalledContent };
  'content:check-updates': { req: { instanceId: z.infer<typeof zInstanceId> }; res: ContentUpdate[] };
  'content:update': { req: { id: string }; res: void };
  'content:import-file': { req: { instanceId: z.infer<typeof zInstanceId>; kind: 'mod' | 'resourcepack' | 'shader' }; res: InstalledContent | null };
  'content:install-modpack': { req: { source: ContentSource; projectId: string; versionId?: string | null; name?: string }; res: { instanceId: string; name: string; files: number; skipped: number } };
  'content:export-mrpack': { req: { instanceId: z.infer<typeof zInstanceId> }; res: string };
  'java:detect': { req: void; res: JavaRuntime[] };
  'java:install': { req: { major: number }; res: JavaRuntime };
  'java:required': { req: { mcVersion: z.infer<typeof zMinecraftVersionId> }; res: JavaRequirementStatus };
  'java:pick': { req: void; res: JavaRuntime | null };
  'system:info': { req: void; res: SystemInfo };
  'system:memory-advice': { req: void; res: MemoryAdvice };
  'system:diagnostics': { req: { instanceId?: string | null }; res: DiagnosticIssue[] };
  'system:clean-cache': { req: void; res: { freedBytes: number } };
  'system:java-presets': { req: void; res: JvmPreset[] };
  'skins:list': { req: void; res: SkinRecord[] };
  'skins:import': { req: { accountId: z.infer<typeof zAccountId> | null; variant?: 'classic' | 'slim' }; res: SkinRecord | null };
  'skins:import-player': { req: { username: string; accountId: z.infer<typeof zAccountId> | null }; res: SkinRecord };
  'skins:update': { req: { skinId: string; name?: string; variant?: 'classic' | 'slim' }; res: SkinRecord };
  'skins:delete': { req: { skinId: string }; res: void };
  'skins:apply-local': { req: { skinId: string; accountId: z.infer<typeof zAccountId> }; res: Account };
  'skins:upload-microsoft': { req: { skinId: string; accountId: z.infer<typeof zAccountId>; variant: 'classic' | 'slim' }; res: Account };
  'skins:reset-microsoft': { req: { accountId: z.infer<typeof zAccountId> }; res: Account };
  'news:list': { req: void; res: NewsItem[] };
  'update:check': { req: void; res: UpdateStatus };
  'update:download': { req: void; res: UpdateStatus };
  'update:install': { req: void; res: void };
  'update:status': { req: void; res: UpdateStatus };
  'activity:list': { req: { limit?: number }; res: ActivityEntry[] };
  'onboarding:event': { req: { step: number; action: OnboardingFunnelAction }; res: void };
  'servers:list': { req: void; res: ServerRecord[] };
  'servers:add': { req: { name: string; address: string; instanceId?: string | null }; res: ServerRecord };
  'servers:remove': { req: { id: string }; res: void };
  'music:scan': { req: void; res: MusicTrack[] };
  'music:tracks': { req: void; res: MusicTrack[] };
  'music:playlists': { req: void; res: Playlist[] };
  'music:create-playlist': { req: { name: string }; res: Playlist };
  'music:delete-playlist': { req: { id: string }; res: void };
  'music:set-playlist-tracks': { req: { id: string; trackIds: string[] }; res: Playlist };
  'music:read-file': { req: { path: string }; res: string };
  'logs:tail': { req: { limit?: number }; res: LogLine[] };
  'logs:open-game-log': { req: { instanceId: z.infer<typeof zInstanceId> }; res: string | null };
  'logs:read-game-log': { req: { instanceId: z.infer<typeof zInstanceId> }; res: string };
  'downloads:status': { req: void; res: import('./models').DownloadStatus[] };
  'progression:profile': { req: void; res: ProgressionProfileModel };
  'progression:ledger': { req: { limit?: number }; res: LedgerEntryModel[] };
  'progression:catalog': { req: void; res: CosmeticModel[] };
  'progression:buy': { req: { id: string }; res: { profile: ProgressionProfileModel; cosmetic: CosmeticModel } };
  'progression:equip': { req: { id: string }; res: ProgressionProfileModel };
  'progression:unequip': { req: { slot: string }; res: ProgressionProfileModel };
  'progression:quests': { req: void; res: { daily: QuestStateModel[]; weekly: QuestStateModel[]; achievements: QuestStateModel[] } };
  'progression:claim-quest': { req: { id: string }; res: { profile: ProgressionProfileModel; quest: QuestStateModel } };
  'progression:daily': { req: void; res: DailyStateModel };
  'progression:claim-daily': { req: void; res: { profile: ProgressionProfileModel; daily: DailyStateModel } };
  'progression:set-title': { req: { titleId: string | null }; res: ProgressionProfileModel };
  'progression:session': { req: void; res: LiveSessionModel };
  'platform:status': { req: void; res: PlatformStatusModel };
  'platform:login': { req: { identifier: string; password: string; totpCode?: string }; res: { username: string } };
  'platform:register': { req: { username: string; email: string; password: string }; res: { username: string } };
  'platform:logout': { req: void; res: void };
  'platform:me': { req: void; res: PlatformProfileModel | null };
  'platform:update-profile': { req: PlatformProfileUpdate; res: PlatformProfileModel };
  'platform:minecraft': { req: void; res: PlatformMinecraftLinkModel[] };
  'platform:link-minecraft': { req: { accountId: string }; res: PlatformMinecraftLinkModel };
  'platform:unlink-minecraft': { req: { id: string }; res: void };
  'platform:skins-mine': { req: void; res: PlatformSkinModel[] };
  'platform:skins-community': { req: { search?: string; model?: 'classic' | 'slim'; sort?: 'recent' | 'popular'; offset?: number }; res: PlatformSkinPage };
  'platform:skin-upload': { req: { skinId: string; visibility: 'private' | 'public' }; res: PlatformSkinModel };
  'platform:skin-update': { req: { id: string; name?: string; visibility?: 'private' | 'public' }; res: PlatformSkinModel };
  'platform:skin-delete': { req: { id: string }; res: void };
  /** Makes the Klymon-linked account that matches the launcher account wear a library skin (the skin lives on the server). */
  'platform:skin-use': { req: { id: string | null; accountId: string | null }; res: { activeSkinId: string | null; applied: SkinRecord | null } };
  /** Picks a PNG and uploads it straight to the Klymon library (no local copy). Null when cancelled. */
  'platform:skin-import-file': { req: { visibility: 'private' | 'public' }; res: PlatformSkinModel | null };
  /** Takes a player's skin from Mojang and uploads it straight to the Klymon library. */
  'platform:skin-import-player': { req: { username: string; visibility: 'private' | 'public' }; res: PlatformSkinModel };
  /** Applies a library skin to a Microsoft launcher account (uploads it to Mojang). */
  'platform:skin-apply-microsoft': { req: { id: string; accountId: string }; res: void };
  /** One-time: uploads the skins of the local library to the Klymon account (private). */
  'platform:skins-import-local': { req: void; res: { imported: number; failed: number } };
  'platform:skin-download': { req: { id: string; accountId: string | null }; res: SkinRecord };
  /** PNG as a data: URL, for previews (private skins need the session token). */
  'platform:skin-texture': { req: { id: string }; res: string };
  'platform:wallet': { req: void; res: PlatformWalletModel };
  'platform:catalog': { req: void; res: PlatformCosmeticModel[] };
  'platform:inventory': { req: void; res: PlatformInventoryModel };
  'platform:purchase': { req: { id: string }; res: { owned: boolean; balanceAfter: number } };
  'platform:claim': { req: { id: string }; res: { owned: boolean } };
  'platform:equip': { req: { slot: string; id: string | null }; res: Record<string, string> };
  'platform:aliases': { req: void; res: PlatformAliasModel[] };
  'platform:alias-add': { req: { alias: string }; res: PlatformAliasModel };
  'platform:alias-remove': { req: { id: string }; res: void };
  'platform:addons': { req: { search?: string; offset?: number }; res: PlatformAddonPage };
  'platform:addon-detail': { req: { id: string }; res: PlatformAddonDetailModel };
  'platform:security': { req: void; res: PlatformSecurityModel };
  'platform:2fa-setup': { req: void; res: PlatformTwoFactorSetup };
  'platform:2fa-enable': { req: { code: string }; res: { recoveryCodes: string[] } };
  'platform:2fa-disable': { req: { password: string; code: string }; res: void };
  'platform:recovery-codes': { req: { password: string; code: string }; res: { recoveryCodes: string[] } };
  'platform:email-change': { req: { newEmail: string; password: string; code?: string }; res: void };
  'platform:email-change-cancel': { req: void; res: void };
  'platform:email-verify-request': { req: void; res: { alreadyVerified: boolean } };
  'platform:account-disable': { req: { password: string; code?: string }; res: void };
  'platform:account-delete': { req: { password: string; code?: string; confirmUsername: string }; res: void };
  'platform:sessions': { req: void; res: PlatformSessionModel[] };
  'platform:session-revoke': { req: { id: string }; res: void };
  'platform:devices': { req: void; res: PlatformDeviceModel[] };
  'platform:device-revoke': { req: { id: string }; res: void };
  'platform:change-password': { req: { currentPassword: string; newPassword: string }; res: void };
  'platform:notifications': { req: void; res: PlatformNotificationList };
  'platform:notification-read': { req: { id: string }; res: void };
  'platform:notifications-read-all': { req: void; res: { updated: number } };
  'platform:notification-delete': { req: { id: string }; res: void };
  'platform:friends': { req: void; res: PlatformFriendsModel };
  'platform:friend-request': { req: { username: string }; res: { id: string; status: 'pending' | 'accepted' } };
  'platform:friend-accept': { req: { id: string }; res: { id: string; status: 'accepted' } };
  'platform:friend-remove': { req: { id: string }; res: void };
  'platform:achievements': { req: void; res: PlatformAchievementModel[] };
  'sync:status': { req: void; res: SyncDocStatusModel[] };
  'sync:profiles': { req: void; res: SyncProfileModel[] };
  'sync:select-profile': { req: { profileId: string | null }; res: Settings };
  'sync:push': { req: { namespace: string }; res: SyncPushResultModel };
  'sync:pull': { req: void; res: SyncPullResultModel[] };
  'sync:resolve': { req: { namespace: string; keep: 'mine' | 'theirs' }; res: SyncPushResultModel };
  'sync:revert': { req: { namespace: string }; res: { namespace: string; reverted: boolean } };
}

export interface InstallProgressEvent {
  stage: string;
  message: string;
  completed: number;
  total: number;
}

export interface IpcEventMap {
  'log:line': LogLine;
  'install:progress': InstallProgressEvent;
  'download:progress': DownloadStatus;
  'game:state': LaunchState;
  'update:status': UpdateStatus;
  'game:log': { instanceId: string; line: string };
  'game:crash': CrashDiagnosis;
  'launch:state': LaunchState;
  'client:progress': ClientStatus;
  'data:changed': { scope: DataChangedScope };
  'auth:device-code': DeviceCodeInfo;
  'progression:reward': RewardEvent;
}

export type IpcEventName = keyof IpcEventMap;

export interface KlymonBridge {
  invoke: <K extends IpcChannel>(channel: K, payload?: IpcContract[K]['req']) => Promise<IpcContract[K]['res']>;
  on: <K extends IpcEventName>(event: K, listener: (payload: IpcEventMap[K]) => void) => () => void;
  versions: { electron: string; chrome: string; node: string };
  platform: NodeJS.Platform;
}
