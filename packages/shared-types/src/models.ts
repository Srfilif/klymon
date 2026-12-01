/** Domain models shared by the main process and the renderer (types only). */

export type LoaderType = 'vanilla' | 'fabric' | 'quilt' | 'legacy-fabric' | 'forge' | 'neoforge' | 'optifine';

export interface LoaderVersionOption {
  version: string;
  stable: boolean;
  recommended: boolean;
}

export type VersionType = 'release' | 'snapshot' | 'old_beta' | 'old_alpha';

export type LauncherErrorCode =
  | 'NOT_FOUND'
  | 'INVALID_INPUT'
  | 'NETWORK'
  | 'UNSUPPORTED'
  | 'INTERNAL'
  | 'FORBIDDEN'
  | 'INTEGRITY'
  | 'AUTH_REQUIRED'
  | 'AUTH_FAILED'
  | 'JAVA_MISSING'
  | 'INSTALL_FAILED'
  | 'LAUNCH_FAILED'
  | 'CANCELLED';

export interface Settings {
  language: 'es' | 'en';
  theme: 'dark' | 'light';
  accentColor: string;
  backgroundImage: string | null;
  dataDirectory: string;
  defaultGameDirectory: string | null;
  /** What the launcher window does while Minecraft is running. */
  launcherOnGameStart: 'keep' | 'minimize' | 'hide';
  showLogConsole: boolean;
  maxConcurrentDownloads: number;
  defaultMemoryMb: number;
  autoUpdateJava: boolean;
  enableBetaUpdates: boolean;
  updateFeedUrl: string;
  curseforgeApiKey: string;
  musicDirectory: string | null;
  musicEnabled: boolean;
  musicVolume: number;
  onboardingCompleted: boolean;
  reducedMotion: boolean;
  fontScale: number;
  clientInstanceId: string | null;
  platformApiUrl: string;
  /** Web dashboard (security, 2FA, account deletion). */
  platformWebUrl: string;
  syncProfileId: string | null;
}

/** Steps in the first-run wizard. Shared by the renderer flow and the funnel tracker. */
export const ONBOARDING_TOTAL_STEPS = 6;

export type OnboardingFunnelAction = 'step' | 'finished' | 'skipped';

export interface PlatformStatusModel {
  signedIn: boolean;
  username: string | null;
  userId: string | null;
  apiUrl: string;
  persisted: boolean;
}

/** Full Klymon account profile (GET /v1/users/me). Null when signed out. */
export interface PlatformProfileModel {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  bio: string | null;
  banner: string | null;
  displaySkinId: string | null;
  profilePublic: boolean;
  showInventory: boolean;
  showStats: boolean;
  createdAt: string;
}

/** Profile fields the launcher can change (security settings live only in the web dashboard). */
export interface PlatformProfileUpdate {
  bio?: string | null;
  banner?: string | null;
  displaySkinId?: string | null;
  profilePublic?: boolean;
  showInventory?: boolean;
  showStats?: boolean;
}

export interface PlatformAliasModel {
  id: string;
  alias: string;
  createdAt: string;
}

export interface PlatformSecurityModel {
  email: string;
  emailVerified: boolean;
  pendingEmail: string | null;
  twoFactor: { enabled: boolean; setupPending: boolean; recoveryCodesLeft: number };
}

export interface PlatformTwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

export interface PlatformAddonModel {
  id: string;
  name: string;
  summary: string;
  author: string;
  latestVersion: string | null;
  updatedAt: string;
}

export interface PlatformAddonPage {
  total: number;
  addons: PlatformAddonModel[];
}

export interface PlatformAddonDetailModel extends PlatformAddonModel {
  description: string | null;
  versions: Array<{
    id: string;
    version: string;
    mcVersions: string[];
    loaders: string[];
    changelog: string | null;
    signerFingerprint: string | null;
    capabilities: string[];
    createdAt: string;
  }>;
}

export interface PlatformSessionModel {
  id: string;
  userAgent: string | null;
  ip: string | null;
  clientSession: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface PlatformDeviceModel {
  id: string;
  userAgent: string | null;
  ip: string | null;
  lastSeenAt: string;
  revoked: boolean;
  activeSessions: number;
}

export interface PlatformNotificationModel {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  createdAt: string;
}

export interface PlatformNotificationList {
  unread: number;
  items: PlatformNotificationModel[];
}

export interface PlatformFriendsModel {
  friends: Array<{ id: string; username: string; since: string }>;
  incoming: Array<{ id: string; username: string; createdAt: string }>;
  outgoing: Array<{ id: string; username: string; createdAt: string }>;
}

export interface PlatformAchievementModel {
  id: string;
  name: string;
  description: string;
  unlockedAt: string | null;
}

export interface PlatformWalletEntryModel {
  id: string;
  amount: number;
  type: string;
  reason: string | null;
  /** Machine key (e.g. `cosmetic:<id>`, `welcome`) used to localise the label. */
  reference: string | null;
  balanceAfter: number;
  createdAt: string;
}

export interface PlatformWalletModel {
  balance: number;
  entries: PlatformWalletEntryModel[];
}

/** Cosmetic of the Klymon account catalog (bought with the account wallet). */
export interface PlatformCosmeticModel {
  id: string;
  name: string;
  slot: string;
  rarity: string;
  price: number;
  description: string | null;
}

export interface PlatformInventoryModel {
  owned: Array<PlatformCosmeticModel & { source: string; acquiredAt: string }>;
  equipped: Record<string, string>;
}

/** A skin in the Klymon platform library (own or from the community). */
export interface PlatformSkinModel {
  id: string;
  name: string;
  model: 'classic' | 'slim';
  visibility: 'private' | 'public';
  owner: { id: string; username: string };
  uses: number;
  mine: boolean;
  active: boolean;
  createdAt: string;
}

export interface PlatformSkinPage {
  items: PlatformSkinModel[];
  total: number;
}

export interface PlatformMinecraftLinkModel {
  id: string;
  uuid: string;
  username: string;
  kind: 'microsoft' | 'offline' | 'manual';
  verified: boolean;
  createdAt: string;
}

export interface SyncProfileModel {
  id: string;
  name: string;
  documentCount: number;
}

export interface SyncDocStatusModel {
  namespace: string;
  baseVersion: number | null;
  dirty: boolean;
  queued: boolean;
  conflict: { version: number; updatedBy: string | null } | null;
  lkgVersion: number | null;
}

export type SyncPushState = 'pushed' | 'queued' | 'conflict' | 'skipped' | 'adopted';

export interface SyncPushResultModel {
  namespace: string;
  status: SyncPushState;
  version: number | null;
  reason: string | null;
}

export type SyncPullState = 'up-to-date' | 'fast-forwarded' | 'dirty' | 'conflict' | 'skipped';

export interface SyncPullResultModel {
  namespace: string;
  status: SyncPullState;
  applied: boolean;
  reason: string | null;
}

export type AccountType = 'microsoft' | 'offline';

export interface Account {
  id: string;
  type: AccountType;
  name: string;
  uuid: string;
  skinUrl: string | null;
  capeUrl: string | null;
  localSkinPath: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  active: boolean;
  sessionValid: boolean;
}

export interface Instance {
  id: string;
  name: string;
  description: string;
  mcVersion: string;
  loaderType: LoaderType;
  loaderVersion: string | null;
  launchVersionId: string;
  directory: string;
  gameDir: string;
  javaPath: string | null;
  minMemoryMb: number;
  maxMemoryMb: number;
  jvmArgs: string[];
  gameArgs: string[];
  accountId: string | null;
  iconPath: string | null;
  createdAt: string;
  updatedAt: string;
  lastPlayedAt: string | null;
  playTimeSeconds: number;
  installed: boolean;
}

export interface MinecraftVersionSummary {
  id: string;
  type: VersionType;
  releaseTime: string;
  url: string;
  sha1: string;
  javaMajor: number;
  installed: boolean;
}

export interface VersionInstallResult {
  versionId: string;
  mcVersion: string;
  loaderType: LoaderType;
  loaderVersion: string | null;
  totalBytes: number;
  files: number;
  durationMs: number;
}

export type LaunchPhase =
  | 'idle'
  | 'validating'
  | 'installing'
  | 'checking-java'
  | 'preparing'
  | 'starting'
  | 'running'
  | 'exited'
  | 'failed';

export interface LaunchState {
  instanceId: string | null;
  phase: LaunchPhase;
  message: string;
  progress: number;
  pid: number | null;
  exitCode: number | null;
  startedAt: string | null;
}

export interface JavaRuntime {
  path: string;
  version: string;
  major: number;
  vendor: string;
  arch: string;
  source: string;
}

export interface JvmPreset {
  name: string;
  description: string;
  args: string[];
}

export interface MemoryAdvice {
  totalMemoryMb: number;
  recommendedMb: number;
  minimumMb: number;
  maximumMb: number;
  profile: 'low' | 'balanced' | 'high';
}

export interface SystemInfo {
  platform: string;
  arch: string;
  release: string;
  cpuModel: string;
  cpuCores: number;
  totalMemoryMb: number;
  freeMemoryMb: number;
  gpus: string[];
  javaRuntimes: JavaRuntime[];
  dataDirectory: string;
  versions: Record<string, string>;
}

export interface DiagnosticIssue {
  id: string;
  severity: 'info' | 'warning' | 'error';
  title: string;
  description: string;
  solution: string;
  instanceId: string | null;
}

export type ContentSource = 'modrinth' | 'curseforge';

export type ContentProjectType = 'mod' | 'resourcepack' | 'shader' | 'modpack' | 'datapack';

export type ContentKind = 'mod' | 'resourcepack' | 'shader' | 'modpack' | 'datapack';

export interface ContentProject {
  source: ContentSource;
  id: string;
  slug: string | null;
  title: string;
  description: string;
  author: string;
  iconUrl: string | null;
  downloads: number;
  follows: number;
  categories: string[];
  license: string;
  projectUrl: string;
  updatedAt: string;
  projectType: ContentProjectType;
}

export interface ContentDependency {
  projectId: string | null;
  versionId: string | null;
  type: string;
  name: string | null;
}

export interface ContentVersion {
  id: string;
  projectId: string;
  name: string;
  versionNumber: string;
  gameVersions: string[];
  loaders: string[];
  /** Null when the author disabled third-party downloads (CurseForge). */
  downloadUrl: string | null;
  /** True when `downloadUrl` is null by author choice (install shows `blockedReason`). */
  blocked?: boolean;
  blockedReason?: string | null;
  fileName: string;
  fileSize: number;
  hashes: Record<string, string>;
  dependencies: ContentDependency[];
  releaseType: 'release' | 'beta' | 'alpha';
  publishedAt: string;
  projectUrl: string;
  iconUrl: string | null;
}

export interface ContentSearchResult {
  hits: ContentProject[];
  totalHits: number;
  offset: number;
  limit: number;
}

export interface ContentGalleryImage {
  url: string;
  title: string | null;
  description: string | null;
}

/** Full project detail for the marketplace detail page. */
export interface ContentProjectDetail extends ContentProject {
  /** Long description: markdown (Modrinth) or plain text (CurseForge, tags stripped). */
  body: string;
  bodyFormat: 'markdown' | 'text';
  gallery: ContentGalleryImage[];
  issuesUrl: string | null;
  sourceUrl: string | null;
  wikiUrl: string | null;
  discordUrl: string | null;
  /** Modrinth environment support; null when the source does not report it. */
  clientSide: string | null;
  serverSide: string | null;
}

export interface InstalledContent {
  id: string;
  instanceId: string;
  kind: string;
  fileName: string;
  path: string;
  projectId: string | null;
  versionId: string | null;
  title: string;
  versionNumber: string | null;
  iconUrl: string | null;
  enabled: boolean;
  sizeBytes: number;
  installedAt: string;
  sha1: string | null;
  sourceUrl?: string | null;
  /** When true, reinstalling without an explicit version keeps `versionId`. */
  pinned: boolean;
}

export interface ContentUpdate {
  id: string;
  projectId: string;
  title: string;
  currentVersion: string | null;
  newVersion: string;
}

export interface DownloadStatus {
  id: string;
  label: string;
  totalFiles: number;
  completedFiles: number;
  totalBytes: number;
  receivedBytes: number;
  bytesPerSecond: number;
  currentFile: string;
  state: 'queued' | 'running' | 'completed' | 'cancelled' | 'failed';
  error?: string;
}

export interface SkinRecord {
  id: string;
  accountId: string | null;
  name: string;
  filePath: string;
  variant: 'classic' | 'slim';
  isActive: boolean;
  createdAt: string;
}

export interface SkinValidation {
  valid: boolean;
  width: number;
  height: number;
  variant: 'classic' | 'slim';
  error?: string | null;
}

export interface MusicTrack {
  id: string;
  path: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
}

export interface Playlist {
  id: string;
  name: string;
  createdAt: string;
  trackIds: string[];
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  publishedAt: string;
  category: 'launcher' | 'minecraft';
  url: string | null;
}

export type UpdateState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'
  | 'disabled';

export interface UpdateStatus {
  state: UpdateState;
  version: string | null;
  progress: number;
  message: string;
}

export interface ActivityEntry {
  id: string;
  kind: string;
  instanceId: string | null;
  message: string;
  detail: string | null;
  createdAt: string;
}

export interface LogLine {
  level: 'trace' | 'debug' | 'info' | 'warn' | 'error';
  time: number;
  scope: string;
  message: string;
}

export interface ClientStatus {
  name: string;
  mcVersion: string;
  loaderType: LoaderType;
  instanceId: string | null;
  installed: boolean;
  phase: 'idle' | 'installing' | 'ready' | 'error';
  message: string;
  progress: number;
  modsExpected: number;
  modsInstalled: number;
  clientMenu: boolean;
  error: string | null;
}

export type CrashHintId =
  | 'memory'
  | 'args'
  | 'java'
  | 'mods'
  | 'client-menu'
  | 'graphics'
  | 'repair'
  | 'permissions'
  | 'unknown';

export interface CrashHint {
  id: CrashHintId;
  /** Raw log evidence, shown verbatim under the translated hint. */
  evidence: string;
}

export interface CrashDiagnosis {
  instanceId: string;
  instanceName: string;
  exitCode: number | null;
  found: boolean;
  source: 'crash-report' | 'latest-log' | null;
  headline: string;
  exception: string | null;
  cause: string | null;
  reportPath: string | null;
  logPath: string | null;
  excerpt: string;
  hints: CrashHint[];
  mcVersion: string;
  loaderType: LoaderType;
  memoryMb: number;
  occurredAt: string;
}

export type CosmeticRarityModel = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type CosmeticSlotModel =
  | 'cape'
  | 'wings'
  | 'hat'
  | 'particles'
  | 'aura'
  | 'trail'
  | 'pet'
  | 'emote'
  | 'entrance'
  | 'profile';
export type QuestKindModel = 'daily' | 'weekly' | 'achievement';

export interface CosmeticVisualModel {
  kind: 'procedural' | 'texture';
  colors: string[];
  particle?: string;
  shape?: string;
  baseItem?: string;
}

export interface CosmeticModel {
  id: string;
  slot: CosmeticSlotModel;
  rarity: CosmeticRarityModel;
  name: { es: string; en: string };
  description: { es: string; en: string };
  price: number;
  minLevel: number;
  questUnlock?: string;
  visual: CosmeticVisualModel;
  addedIn: string;
  owned: boolean;
  equipped: boolean;
  lockedReason: string | null;
}

export interface IdentityModel {
  rankId: string;
  rankPrefix: string;
  rankColor: string;
  ownedRankIds: string[];
  titleId: string | null;
  titleText: { es: string; en: string } | null;
  titleColor: string | null;
  ownedTitleIds: string[];
  displayName: string;
}

export interface LevelProgressModel {
  level: number;
  lifetimePoints: number;
  intoLevel: number;
  neededForLevel: number;
  fraction: number;
}

export interface ProgressionProfileModel {
  balance: number;
  lifetimePoints: number;
  spentPoints: number;
  level: LevelProgressModel;
  playSeconds: number;
  sessions: number;
  daysUsed: number;
  streakCount: number;
  firstSeenAt: string;
  identity: IdentityModel;
  loadout: Record<string, string | null>;
  inventoryCount: number;
  integrityOk: boolean;
  /** Local-only disclaimer: never verified, never transferable. */
  localOnly: true;
}

export interface LedgerEntryModel {
  id: string;
  createdAt: string;
  source: string;
  delta: number;
  balanceAfter: number;
  detail: string | null;
}

export interface QuestStateModel {
  id: string;
  kind: QuestKindModel;
  metric: string;
  target: number;
  points: number;
  cosmeticId?: string;
  name: { es: string; en: string };
  description: { es: string; en: string };
  windowKey: string;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyStateModel {
  dayKey: string;
  claimed: boolean;
  streak: number;
  nextReward: number;
  canClaim: boolean;
}

export interface RewardEvent {
  kind: 'points' | 'level-up' | 'quest' | 'daily' | 'cosmetic';
  title: string;
  detail: string;
  points: number;
  level: number | null;
}

export interface LiveSessionModel {
  running: boolean;
  instanceId: string | null;
  instanceName: string | null;
  elapsedSeconds: number;
  source: 'heartbeat' | 'wall-clock' | 'none';
}
