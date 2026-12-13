// Loads the extension into a throwaway headless Chrome (temporary profile, so
// your own browser is never touched), builds a messy multi-window setup with
// pinned tabs and tab groups, runs the merge, and checks the result.
//
//   node test/merge.test.mjs
//
// Needs Node 18+ and Chrome 126+. Set CHROME_PATH if Chrome isn't in the
// default macOS location, and EXT_PATH to test an unzipped build instead.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = process.env.EXT_PATH || resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ud = mkdtempSync(join(tmpdir(), 'merge-windows-test-'));

const chrome = spawn(CHROME, [
  '--headless', `--user-data-dir=${ud}`, '--remote-debugging-pipe',
  '--enable-unsafe-extension-debugging', '--no-first-run', '--no-default-browser-check',
  // Keep start-up quiet and deterministic: no keychain, sync, updates or
  // background network work racing the test.
  '--use-mock-keychain', '--password-store=basic', '--disable-sync',
  '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
  'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

let buf = '', nextId = 1;
const pending = new Map();
chrome.stdio[4].on('data', d => {
  buf += d.toString();
  let i;
  while ((i = buf.indexOf('\0')) >= 0) {
    const msg = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  }
});
const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
  const id = nextId++;
  const t = setTimeout(() => rej(new Error(method + ': timed out')), 15000);
  pending.set(id, m => { clearTimeout(t); m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); });
  chrome.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }) + '\0');
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

let failed = false;
const check = (ok, label) => { console.log((ok ? 'PASS ' : 'FAIL ') + label); if (!ok) failed = true; };

try {
  const { id: extId } = await send('Extensions.loadUnpacked', { path: EXT });
  console.log('extension loaded:', extId);

  let sw;
  for (let i = 0; i < 50 && !sw; i++) {
    const { targetInfos } = await send('Target.getTargets');
    sw = targetInfos.find(t => t.type === 'service_worker' && t.url.includes(extId));
    if (!sw) await sleep(100);
  }
  if (!sw) throw new Error('extension service worker not found');
  const { sessionId } = await send('Target.attachToTarget', { targetId: sw.targetId, flatten: true });
  const run = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };

  // Build: target window (2 tabs, 1 pinned) + 3 source windows with pinned tabs,
  // tab groups (one collapsed), loose tabs on both sides of a group.
  const setup = await run(`(async () => {
    const u = n => 'data:text/html,<title>' + n + '</title>' + n;
    const mk = async urls => chrome.windows.create({ url: urls.map(u), focused: false });
    const startup = await chrome.windows.getAll({});
    const T = await mk(['T1', 'T2']);
    for (const w of startup) await chrome.windows.remove(w.id);  // drop the launch window
    await chrome.tabs.update(T.tabs[0].id, { pinned: true });
    const A = await mk(['A1', 'A2', 'A3', 'A4', 'A5']);
    await chrome.tabs.update(A.tabs[0].id, { pinned: true });
    const gA = await chrome.tabs.group({ tabIds: [A.tabs[2].id, A.tabs[3].id], createProperties: { windowId: A.id } });
    await chrome.tabGroups.update(gA, { title: 'Research', color: 'green', collapsed: true });
    const B = await mk(['B1', 'B2', 'B3']);
    const gB = await chrome.tabs.group({ tabIds: [B.tabs[0].id, B.tabs[1].id], createProperties: { windowId: B.id } });
    await chrome.tabGroups.update(gB, { title: 'Shopping', color: 'red' });
    const C = await mk(['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8']);
    const ordered = async w => (await chrome.tabs.query({ windowId: w })).sort((a,b)=>a.index-b.index).map(t => t.id);
    const all = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
    return { T: T.id, gA, gB, ids: { T: await ordered(T.id), A: await ordered(A.id), B: await ordered(B.id), C: await ordered(C.id) },
             windowsBefore: all.length, tabsBefore: all.reduce((n, w) => n + w.tabs.length, 0) };
  })()`);
  console.log(`before: ${setup.windowsBefore} windows, ${setup.tabsBefore} tabs`);

  const moved = await run(`mergeInto(${setup.T})`);
  await run(`showResult(${moved})`);
  const badge = await run(`chrome.action.getBadgeText({})`);

  const after = await run(`(async () => {
    const ws = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
    const groups = await chrome.tabGroups.query({});
    return { ws: ws.map(w => ({ id: w.id, tabs: w.tabs.sort((a,b)=>a.index-b.index).map(t => ({ id: t.id, pinned: t.pinned, groupId: t.groupId })) })),
             groups: groups.map(g => ({ id: g.id, title: g.title, color: g.color, collapsed: g.collapsed, windowId: g.windowId })) };
  })()`);

  const { ids } = setup;
  const extraWindows = after.ws.filter(w => w.id !== setup.T && w.tabs.length > 0 && !(w.tabs.length === 1 && !Object.values(ids).flat().includes(w.tabs[0].id)));
  const tw = after.ws.find(w => w.id === setup.T);
  const order = tw.tabs.map(t => t.id);
  const expected = [ids.T[0], ids.A[0], ids.T[1], ...ids.A.slice(1), ...ids.B, ...ids.C];

  check(moved === 16, `moved count is 16 (5+3+8) (got ${moved})`);
  check(badge === '+16', `badge shows +16 (got ${badge})`);
  check(extraWindows.length === 0, 'no test tabs left in other windows');
  check(JSON.stringify(order) === JSON.stringify(expected), 'final tab order: pinned first, then each window in its own order');
  check(tw.tabs.filter(t => t.pinned).map(t => t.id).join() === [ids.T[0], ids.A[0]].join(), 'both pinned tabs still pinned');
  const g = title => after.groups.find(x => x.title === title);
  check(g('Research') && g('Research').windowId === setup.T && g('Research').color === 'green' && g('Research').collapsed, 'Research group kept name, colour, collapsed, in target window');
  check(g('Shopping') && g('Shopping').windowId === setup.T && g('Shopping').color === 'red', 'Shopping group kept name, colour, in target window');
  const inGroup = title => tw.tabs.filter(t => t.groupId === g(title)?.id).map(t => t.id).join();
  check(inGroup('Research') === [ids.A[2], ids.A[3]].join(), 'Research group has its 2 tabs');
  check(inGroup('Shopping') === [ids.B[0], ids.B[1]].join(), 'Shopping group has its 2 tabs');
  check(Object.values(ids).flat().every(id => order.includes(id)), 'same tab ids after merge (moved, not reopened)');
  console.log(`after: target window has ${tw.tabs.length} tabs`);
} catch (e) {
  console.log('ERROR', e.message); failed = true;
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(ud, { recursive: true, force: true });
  process.exit(failed ? 1 : 0);
}
