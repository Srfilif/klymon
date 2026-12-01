import { walletEntryLabel, type WalletLang } from '@klymon/api-client';

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const numberFormat = new Intl.NumberFormat('es');

export const formatDate = (iso: string): string => dateFormat.format(new Date(iso));
export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));
export const formatPoints = (value: number): string => `${numberFormat.format(value)} pts`;

/** "hace 3 min", "hace 2 d". Falls back to the date after a month. */
export function formatRelative(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return 'hace un momento';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return days < 31 ? `hace ${days} d` : formatDate(iso);
}

/** Short device label from a user agent: "Chrome en Windows". */
export function describeAgent(userAgent: string | null): string {
  if (!userAgent) return 'Dispositivo desconocido';
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /Firefox\//.test(userAgent) ? 'Firefox' : /Chrome\//.test(userAgent) ? 'Chrome' : /Safari\//.test(userAgent) ? 'Safari' : /Electron|Klymon/i.test(userAgent) ? 'Klymon Launcher' : 'Navegador';
  const os = /Windows/.test(userAgent) ? 'Windows' : /Mac OS/.test(userAgent) ? 'macOS' : /Android/.test(userAgent) ? 'Android' : /iPhone|iPad/.test(userAgent) ? 'iOS' : /Linux/.test(userAgent) ? 'Linux' : '';
  return os ? `${browser} en ${os}` : browser;
}

export const RARITY_LABEL: Record<string, string> = {
  common: 'Común',
  uncommon: 'Poco común',
  rare: 'Raro',
  epic: 'Épico',
  legendary: 'Legendario',
};

export const SLOT_LABEL: Record<string, string> = {
  cape: 'Capa',
  hat: 'Sombrero',
  wings: 'Alas',
  aura: 'Aura',
  trail: 'Estela',
  pet: 'Mascota',
  emote: 'Emote',
  badge: 'Insignia',
  particles: 'Partículas',
  entrance: 'Entrada',
  profile: 'Perfil',
};

export const labelFor = (map: Record<string, string>, key: string): string => map[key] ?? key.charAt(0).toUpperCase() + key.slice(1);

/** "2 h 05 min", "35 min". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

/** Browser language narrowed to what the dashboard texts support. */
export const uiLanguage = (): WalletLang => (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('en') ? 'en' : 'es');

/** Wallet movement text in the player's language (the server stores machine reasons). */
export const walletLabel = (entry: { type: string; reason: string | null; reference: string | null }): string => walletEntryLabel(entry, uiLanguage());
