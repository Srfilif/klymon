import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** How long a mod heartbeat stays trustworthy without a refresh. */
export const HEARTBEAT_MAX_STALE_MS = 45_000;

/** Snapshot written by the mod to `<gameDir>/config/klymon-session.json`. */
export interface HeartbeatSnapshot {
  runId: string;
  updatedAtMs: number;
  totalInWorldSeconds: number;
}

export interface HeartbeatBaseline {
  runId: string;
  total: number;
}

export type SessionTimeSource = 'heartbeat' | 'wall-clock';

/**
 * Reads the mod heartbeat tolerantly: missing files, corrupt JSON, unknown
 * versions and invalid fields all yield null (the caller falls back to the
 * wall clock) instead of throwing into game flows.
 */
export function readHeartbeat(gameDir: string): HeartbeatSnapshot | null {
  try {
    const file = join(gameDir, 'config', 'klymon-session.json');
    if (!existsSync(file)) return null;
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    if (record['version'] !== 1) return null;
    const runId = record['runId'];
    const updatedAtMs = record['updatedAtMs'];
    const totalInWorldSeconds = record['totalInWorldSeconds'];
    if (typeof runId !== 'string' || runId.length === 0 || runId.length > 64) return null;
    if (typeof updatedAtMs !== 'number' || !Number.isFinite(updatedAtMs) || updatedAtMs <= 0) return null;
    if (typeof totalInWorldSeconds !== 'number' || !Number.isFinite(totalInWorldSeconds) || totalInWorldSeconds < 0) return null;
    return { runId, updatedAtMs, totalInWorldSeconds: Math.floor(totalInWorldSeconds) };
  } catch {
    return null;
  }
}

/**
 * Resolves the authoritative session elapsed time. A fresh heartbeat wins
 * (it only advances while the player is in a world); otherwise the wall
 * clock is used. The baseline pins the heartbeat counter to the session so
 * a new game run re-baselines instead of jumping backwards.
 */
export function resolveSessionElapsed(input: {
  nowMs: number;
  wallStartMs: number;
  heartbeat: HeartbeatSnapshot | null;
  baseline: HeartbeatBaseline | null;
  maxStaleMs?: number;
}): { elapsedSeconds: number; source: SessionTimeSource; baseline: HeartbeatBaseline | null } {
  const wallElapsed = Math.max(0, Math.floor((input.nowMs - input.wallStartMs) / 1000));
  const heartbeat = input.heartbeat;
  const maxStale = input.maxStaleMs ?? HEARTBEAT_MAX_STALE_MS;
  const fresh =
    heartbeat !== null && heartbeat.updatedAtMs <= input.nowMs + 2000 && input.nowMs - heartbeat.updatedAtMs <= maxStale;
  if (!fresh || !heartbeat) {
    return { elapsedSeconds: wallElapsed, source: 'wall-clock', baseline: input.baseline };
  }
  const baseline =
    input.baseline === null || input.baseline.runId !== heartbeat.runId
      ? { runId: heartbeat.runId, total: 0 }
      : input.baseline;
  return {
    elapsedSeconds: Math.max(0, heartbeat.totalInWorldSeconds - baseline.total),
    source: 'heartbeat',
    baseline,
  };
}
