export type WalletLang = 'es' | 'en';

export interface WalletEntryLike {
  type: string;
  reason: string | null;
  reference: string | null;
}

const SOURCES: Record<string, Record<WalletLang, string>> = {
  playtime: { es: 'Tiempo jugado', en: 'Play time' },
  'first-session': { es: 'Primera sesión del día', en: 'First session of the day' },
  'session-complete': { es: 'Sesión completada', en: 'Session completed' },
  daily: { es: 'Recompensa diaria', en: 'Daily reward' },
};

const TEXT = {
  quest: { es: 'Recompensa de misión', en: 'Quest reward' },
  welcome: { es: 'Regalo de bienvenida', en: 'Welcome gift' },
  purchase: { es: 'Compra', en: 'Purchase' },
  adjust: { es: 'Ajuste del equipo', en: 'Team adjustment' },
  other: { es: 'Movimiento', en: 'Movement' },
} satisfies Record<string, Record<WalletLang, string>>;

/**
 * Human text for a wallet entry. The server stores machine-readable reasons
 * (`playtime`, `daily`, `quest:<id>`…) and clients translate them here, so
 * the launcher and the web show the same words in the player's language.
 */
export function walletEntryLabel(entry: WalletEntryLike, lang: WalletLang): string {
  const reason = entry.reason ?? '';
  if (SOURCES[reason]) return SOURCES[reason][lang];
  if (reason.startsWith('quest:')) return TEXT.quest[lang];
  if (entry.reference === 'welcome') return TEXT.welcome[lang];
  if (entry.reference?.startsWith('cosmetic:')) {
    const name = reason.replace(/^Purchased\s+/, '');
    return name ? `${TEXT.purchase[lang]}: ${name}` : TEXT.purchase[lang];
  }
  if (entry.type === 'adjust') return reason || TEXT.adjust[lang];
  return reason || TEXT.other[lang];
}
