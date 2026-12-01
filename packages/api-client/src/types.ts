/** Mirror of the API's public shapes (apps/api). Framework-agnostic. */

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  bio: string | null;
  banner: string | null;
  skinPose: SkinPose;
  displaySkinId: string | null;
  activeSkinId: string | null;
  profilePublic: boolean;
  showInventory: boolean;
  showStats: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

/** Pose of the Klymon skin on the profile. `static` is the plain front view. */
export const SKIN_POSES = ['static', 'idle', 'walk', 'run', 'fly'] as const;
export type SkinPose = (typeof SKIN_POSES)[number];

export const BANNER_PRESETS = ['aurora', 'cubes', 'nebula', 'forest', 'ember', 'ocean', 'mono'] as const;
export type BannerPreset = (typeof BANNER_PRESETS)[number];
export const MAX_ALIASES = 2;

/** Fields a player can change about how their profile looks and who can see it. */
export interface ProfileUpdate {
  bio?: string | null;
  banner?: BannerPreset | null;
  skinPose?: SkinPose;
  displaySkinId?: string | null;
  profilePublic?: boolean;
  showInventory?: boolean;
  showStats?: boolean;
}

export interface UserAlias {
  id: string;
  alias: string;
  createdAt: string;
}

export interface TwoFactorStatus {
  enabled: boolean;
  setupPending: boolean;
  recoveryCodesLeft: number;
}

export interface SecurityOverview {
  email: string;
  emailVerified: boolean;
  pendingEmail: string | null;
  twoFactor: TwoFactorStatus;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
  sessionId: string;
  expiresAt: string;
}

export type SkinModel = 'classic' | 'slim';
export type SkinVisibility = 'private' | 'public';

export interface Skin {
  id: string;
  name: string;
  model: SkinModel;
  visibility: SkinVisibility;
  owner: { id: string; username: string };
  /** Accounts currently wearing it. */
  uses: number;
  mine: boolean;
  /** True when it is the signed-in user's active skin. */
  active: boolean;
  createdAt: string;
}

export interface SkinPage {
  items: Skin[];
  total: number;
}

export interface SkinUpload {
  name: string;
  model?: SkinModel;
  visibility?: SkinVisibility;
  texture: string;
}

export type SkinUpdate = Partial<Pick<Skin, 'name' | 'model' | 'visibility'>>;

export interface CommunityQuery {
  search?: string;
  model?: SkinModel;
  sort?: 'recent' | 'popular';
  limit?: number;
  offset?: number;
}

export interface ProgressionText {
  es: string;
  en: string;
}

export interface ProgressionQuest {
  id: string;
  kind: string;
  metric: string;
  name: ProgressionText;
  description: ProgressionText;
  target: number;
  points: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  cosmeticId?: string;
}

export interface ProgressionCosmetic {
  id: string;
  slot: string;
  rarity: string;
  name: ProgressionText;
  description: ProgressionText;
  price: number;
  minLevel: number;
  owned: boolean;
  equipped: boolean;
  lockedReason: string | null;
}

/** Stats, quests and shop state as the launcher last reported them. Display only: never verified. */
export interface ProgressionSnapshot {
  version: 1;
  reportedAt: string;
  profile: {
    level: number;
    intoLevel: number;
    neededForLevel: number;
    balance: number;
    lifetimePoints: number;
    spentPoints: number;
    playSeconds: number;
    sessions: number;
    daysUsed: number;
    streakCount: number;
    title: ProgressionText | null;
    rankPrefix: string;
  };
  quests: { daily: ProgressionQuest[]; weekly: ProgressionQuest[]; achievements: ProgressionQuest[] };
  daily?: { canClaim: boolean; claimed: boolean; streak: number; nextReward: number };
  titles?: { owned: Array<{ id: string; text: ProgressionText; color: string }>; activeId: string | null };
  shop: { catalog: ProgressionCosmetic[]; loadout: Record<string, string | null> };
}

export interface StoredProgression {
  snapshot: ProgressionSnapshot | null;
  /** When the platform received it. */
  updatedAt: string | null;
  /** Quest ids whose claim was requested from the web and waits for the launcher. */
  pendingClaims: string[];
  /** Title the web asked for that the launcher has not applied yet ('-' = remove). */
  titleRequest?: string | null;
}

export interface QuestClaimRequest {
  id: string;
  questId: string;
  createdAt: string;
}

export interface Session {
  id: string;
  userAgent: string | null;
  ip: string | null;
  /** True for sessions minted for the launcher or the game client. */
  clientSession: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface Device {
  id: string;
  userAgent: string | null;
  ip: string | null;
  lastSeenAt: string;
  revoked: boolean;
  activeSessions: number;
}

/** How a Minecraft player signs in: premium, a launcher offline profile, or typed by hand on the web. */
export type MinecraftAccountKind = 'microsoft' | 'offline' | 'manual';

export interface MinecraftAccount {
  id: string;
  uuid: string;
  /** The in-game Minecraft name. Not the Klymon account username. */
  username: string;
  kind: MinecraftAccountKind;
  /** Klymon library skin this game account wears. */
  skinId?: string | null;
  verified: boolean;
  createdAt: string;
}

export interface PlaySessionReport {
  id: string;
  accountUuid: string;
  accountName: string;
  accountKind: MinecraftAccountKind;
  instance: string;
  startedAt: string;
  seconds: number;
}

export interface PlayAccountSummary {
  accountUuid: string;
  /** In-game Minecraft name (not the Klymon username). */
  accountName: string;
  accountKind: MinecraftAccountKind;
  sessions: number;
  totalSeconds: number;
  lastPlayedAt: string | null;
}

export interface PlayOverview {
  accounts: PlayAccountSummary[];
  recent: Array<Omit<PlaySessionReport, 'id'> & { id: string }>;
}

export interface WalletBalance {
  /** Everything ever credited; drives the level. */
  lifetime?: number;
  balance: number;
}

export interface WalletEntry {
  id: string;
  amount: number;
  type: 'earn' | 'spend' | 'adjust';
  reason: string | null;
  reference: string | null;
  balanceAfter: number;
  createdAt: string;
}

export interface PublicProfile {
  id: string;
  username: string;
  bio: string | null;
  createdAt: string;
  minecraftAccounts: Array<{ username: string; kind: MinecraftAccountKind; verified: boolean }>;
  banner: string | null;
  skinPose: SkinPose;
  displaySkin: { uuid: string; username: string; kind: MinecraftAccountKind } | null;
  /** Klymon library skin worn by the owner (only when it is public). */
  klymonSkin: { id: string; name: string; model: SkinModel } | null;
  /** Null unless the owner chose to show it. */
  stats: { memberSince: string; cosmeticsOwned: number; addonsPublished: number; minecraftLinked: number; level: number | null; playSeconds: number | null } | null;
  inventory: { equipped: Record<string, string>; items: Array<{ id: string; name: string; slot: string; rarity: string }> } | null;
}

export interface Cosmetic {
  id: string;
  name: string;
  slot: string;
  rarity: string;
  price: number;
  active?: boolean;
  /** Set when only an achievement grants it: never claimable. */
  questUnlock?: string | null;
  minLevel?: number;
  description: string | null;
  createdAt: string;
}

export interface OwnedCosmetic extends Cosmetic {
  source: string;
  acquiredAt: string;
}

export interface Inventory {
  owned: OwnedCosmetic[];
  equipped: Record<string, string>;
}

export interface AddonDependency {
  slug: string;
  versionRange: string;
}

export interface AddonVersion {
  id: string;
  version: string;
  mcVersions: string[];
  loaders: string[];
  dependencies: AddonDependency[];
  downloadUrl: string;
  sha256: string;
  fileSize: number;
  changelog: string | null;
  signature: string | null;
  signerFingerprint: string | null;
  capabilities: string[];
  createdAt: string;
}

export interface PublisherKey {
  fingerprint: string;
  name: string;
  publicKey: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface AddonListItem {
  id: string;
  name: string;
  summary: string;
  author: string;
  visibility: string;
  latestVersion: string | null;
  updatedAt: string;
}

export interface AddonDetail extends AddonListItem {
  description: string | null;
  createdAt: string;
  versions: AddonVersion[];
}

export interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  role: string;
  createdAt: string;
}

export interface AdminStats {
  users: number;
  verifiedUsers: number;
  activeSessions: number;
  devices: number;
  minecraftLinks: number;
  walletsTotalBalance: number;
  transactions: number;
}

export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
  path?: string;
  timestamp?: string;
}

/** True when a login failed only because the account needs its two-factor code. */
export function isTwoFactorRequired(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.statusCode === 401 &&
    typeof error.details === 'object' &&
    error.details !== null &&
    (error.details as { reason?: unknown }).reason === 'two_factor_required'
  );
}

export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string;
  /** Opt-in server payload (sync 409s carry `{server}` here). */
  readonly details: unknown;

  constructor(statusCode: number, code: string, message: string, details: unknown = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export interface SyncProfile {
  id: string;
  name: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SyncDocument {
  namespace: string;
  version: number;
  content: Record<string, unknown>;
  updatedBy: string | null;
  updatedAt: string;
}

export interface SyncVersion {
  version: number;
  updatedBy: string | null;
  createdAt: string;
}

export interface SyncVersionDetail extends SyncVersion {
  content: Record<string, unknown>;
}

export interface SyncConflictDetails {
  server: SyncDocument | null;
}

export interface HandoffCode {
  code: string;
  expiresAt: string;
}

export interface DeviceCodeResponse {
  deviceCode: string;
  userCode: string;
  verificationUri: string;
  expiresIn: number;
  interval: number;
}

export interface DeviceTokenPending {
  status: 'pending';
  interval: number;
}

export interface DevicePreview {
  clientName: string | null;
  expiresAt: string;
}

// ── Social ────────────────────────────────────────────────────────────────

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationList {
  unread: number;
  items: NotificationItem[];
}

export interface FriendsOverview {
  friends: Array<{ id: string; username: string; since: string }>;
  incoming: Array<{ id: string; username: string; createdAt: string }>;
  outgoing: Array<{ id: string; username: string; createdAt: string }>;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: string | null;
}
