import { describe, expect, it } from 'vitest';
import { walletEntryLabel } from '../packages/api-client/src/wallet-labels';

const e = (type: string, reason: string | null, reference: string | null = null) => ({ type, reason, reference });

describe('walletEntryLabel', () => {
  it('translates machine reasons in both languages', () => {
    expect(walletEntryLabel(e('earn', 'playtime'), 'es')).toBe('Tiempo jugado');
    expect(walletEntryLabel(e('earn', 'playtime'), 'en')).toBe('Play time');
    expect(walletEntryLabel(e('earn', 'daily'), 'es')).toBe('Recompensa diaria');
    expect(walletEntryLabel(e('earn', 'quest:ach-pioneer'), 'en')).toBe('Quest reward');
    expect(walletEntryLabel(e('grant', 'Welcome gift', 'welcome'), 'es')).toBe('Regalo de bienvenida');
    expect(walletEntryLabel(e('spend', 'Purchased Klymon Sparks', 'cosmetic:particles-klymon-sparks'), 'es')).toBe('Compra: Klymon Sparks');
    expect(walletEntryLabel(e('spend', 'Purchased Klymon Sparks', 'cosmetic:x'), 'en')).toBe('Purchase: Klymon Sparks');
  });

  it('keeps admin text and falls back safely', () => {
    expect(walletEntryLabel(e('adjust', 'Compensación por error'), 'es')).toBe('Compensación por error');
    expect(walletEntryLabel(e('adjust', null), 'en')).toBe('Team adjustment');
    expect(walletEntryLabel(e('earn', null), 'es')).toBe('Movimiento');
  });
});
