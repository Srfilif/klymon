/** Same curve as packages/progression (50 * L * (L-1) lifetime points to reach level L). */
export function levelForPoints(lifetimePoints: number): number {
  const total = Math.max(0, Math.floor(lifetimePoints));
  return Math.max(1, Math.min(Math.floor((1 + Math.sqrt(1 + total / 12.5)) / 2), 999));
}
