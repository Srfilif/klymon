import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACCOUNT_FEATURES, KlymonClient } from '@klymon/api-client';

const ROOT = join(__dirname, '..');

function sources(dir: string): string {
  let out = '';
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'out' || name === 'dist') continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out += sources(path);
    else if (/\.(ts|tsx)$/.test(name) && !/\.(test|spec)\./.test(name)) out += readFileSync(path, 'utf8');
  }
  return out;
}

const code = {
  web: sources(join(ROOT, 'apps/dashboard/src')) + sources(join(ROOT, 'apps/landing/src')),
  desktop: sources(join(ROOT, 'apps/desktop/src')),
};
const INFRA = new Set(["signedIn", "setTokens", "request", "doRefresh"]);
const uses = (platform: 'web' | 'desktop', method: string) => new RegExp(`\\.${method}\\(`).test(code[platform]);

describe('account feature parity', () => {
  const clientMethods = Object.getOwnPropertyNames(KlymonClient.prototype).filter((m) => m !== "constructor" && !INFRA.has(m) && !m.startsWith('admin'));

  it('registry only lists real client methods', () => {
    for (const f of ACCOUNT_FEATURES) for (const m of f.methods) expect(clientMethods, `${f.id}.${m}`).toContain(m);
  });

  it('every non-admin client method belongs to a feature', () => {
    const listed = new Set(ACCOUNT_FEATURES.flatMap((f) => f.methods));
    expect(clientMethods.filter((m) => !listed.has(m))).toEqual([]);
  });

  for (const platform of ['web', 'desktop'] as const) {
    it(`declared ${platform} status matches the code`, () => {
      for (const f of ACCOUNT_FEATURES) {
        const status = f[platform];
        if (status === 'n/a') continue;
        const used = f.methods.filter((m) => uses(platform, m)).length;
        const actual = used === 0 ? 'missing' : used === f.methods.length ? 'complete' : 'partial';
        expect(actual, `${f.id} on ${platform} (${used}/${f.methods.length} methods used)`).toBe(status);
      }
    });
  }
});
