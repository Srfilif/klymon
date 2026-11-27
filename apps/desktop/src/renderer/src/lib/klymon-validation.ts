/** Client-side validation for the Klymon account forms. Mirrors the API zod rules. */

export const KLYMON_USERNAME_RE = /^(?!me$)[A-Za-z0-9_]{3,20}$/;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidKlymonUsername(value: string): boolean {
  return KLYMON_USERNAME_RE.test(value.trim());
}

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim()) && value.trim().length <= 320;
}

export function isValidPassword(value: string): boolean {
  return value.length >= 8 && value.length <= 128;
}

/** 0-4 strength score for the meter (length, variety, digits, symbols). */
export function passwordScore(password: string): 0 | 1 | 2 | 3 | 4 {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (password.length < 8) return 0;
  return Math.min(4, Math.max(1, score - 1)) as 0 | 1 | 2 | 3 | 4;
}
