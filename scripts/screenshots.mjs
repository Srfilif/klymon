#!/usr/bin/env node
// Captures README screenshots from the built desktop app over CDP.
// Usage: node scripts/screenshots.mjs [route ...]   (default: a curated set)
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = join(root, 'docs', 'screenshots');
await mkdir(out, { recursive: true });
const port = 9334;
const userData = await mkdtemp(join(tmpdir(), 'klymon-shot-'));
const child = spawn(join(root, 'node_modules', 'electron', 'dist', 'electron.exe'), ['.', `--user-data-dir=${userData}`, `--remote-debugging-port=${port}`], {
  cwd: join(root, 'apps', 'desktop'), stdio: 'ignore',
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let page;
for (let i = 0; i < 80 && !page; i++) {
  try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page' && t.url.startsWith('app://')); } catch {}
  if (!page) await sleep(500);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); pend.get(m.id)?.(m); pend.delete(m.id); });
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = (expression) => send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await sleep(3000);
const first = process.argv.slice(2).includes('onboarding');
const shots = process.argv.slice(2).length ? process.argv.slice(2) : ['onboarding'];
if (!first) { await ev(`[...document.querySelectorAll('button')].find(b=>/Omitir|Skip/.test(b.textContent))?.click()`); await sleep(2000); }
const inv = (ch, a) => ev(`window.klymon.invoke(${JSON.stringify(ch)}, ${JSON.stringify(a)}).then(v=>JSON.stringify(v)).catch(e=>String(e))`);
if (process.env.SEED) {
  const acc = (await inv('accounts:create-offline', { name: 'Klymon_Dev' })).result?.result?.value;
  const accId = JSON.parse(acc)?.id ?? null;
  for (const [name, mc, loader] of [['Klymon Client', '1.21.1', 'fabric'], ['Survival 1.20.4', '1.20.4', 'fabric'], ['Vanilla Latest', '1.21.1', 'vanilla']])
    console.log(name, (await inv('instances:create', { name, mcVersion: mc, loaderType: loader, accountId: accId })).result?.result?.value?.slice(0, 80));
  console.log('skin', (await inv('skins:import-player', { username: 'jeb_', accountId: null })).result?.result?.value?.slice(0, 80));
  await sleep(2000);
}
for (const name of shots) {
  if (name !== 'onboarding') { await ev(`location.hash='#/${name}'`); await sleep(2500); }
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(out, `${name.replace(/\//g, '-')}.png`), Buffer.from(r.result.data, 'base64'));
  console.log('saved', name);
}
child.kill(); process.exit(0);
