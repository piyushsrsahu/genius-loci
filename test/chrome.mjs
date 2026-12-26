// A tiny driver for the installed Chrome, over the DevTools protocol. No packages needed.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BIN = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const root = path.join(import.meta.dirname, '..');

// However a test ends (an error, Ctrl-C, a time limit), its hidden browsers end with it.
const running = new Map(), nap = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const clear = dir => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* still being written */ } return !fs.existsSync(dir); };
process.on('exit', () => {
  for (const proc of running.keys()) proc.kill('SIGKILL');
  for (const dir of running.values()) for (let i = 0, gone = 0; i < 25 && gone < 3; i++) { gone = clear(dir) ? gone + 1 : 0; nap(100); } // Chrome may write a last file after the first try
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));

export async function open({ w = 1280, h = 800, dpr = 1, touch = false, url, gl = true, seed } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gl-chrome-'));
  const proc = spawn(BIN, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    '--allow-file-access-from-files', gl ? '--use-angle=metal' : '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  running.set(proc, dir);
  const ws = await new Promise((res, rej) => {
    let s = '';
    proc.stderr.on('data', d => { s += d; const m = /ws:\/\/[^\s]+/.exec(s); if (m) res(m[0]); });
    setTimeout(() => rej(new Error('Chrome did not start: ' + s)), 45000);
  });
  const port = new URL(ws).port;
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const sock = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(r => (sock.onopen = r));
  let id = 0;
  const wait = new Map(), logs = [];
  sock.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { const p = wait.get(d.id); wait.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
    else if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    else if (d.method === 'Runtime.consoleAPICalled' && /error|warning/.test(d.params.type)) logs.push(d.params.type + ' ' + d.params.args.map(a => a.value ?? a.description).join(' '));
    else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/ERR_FILE_NOT_FOUND/.test(d.params.entry.text)) logs.push('log ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
  };
  sock.onclose = () => { for (const p of wait.values()) p.rej(new Error('Chrome closed before it answered')); wait.clear(); };
  const send = (method, params = {}) => new Promise((res, rej) => { wait.set(++id, { res, rej }); sock.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const size = (w, h, dpr = 1, touch = false) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch }).then(() => send('Emulation.setTouchEmulationEnabled', { enabled: touch }));
  await size(w, h, dpr, touch);
  const page = {
    send, logs, size,
    async eval(code) {
      const r = await send('Runtime.evaluate', { expression: `(async()=>{${/^\s*return|;|\n/.test(code) ? code : 'return ' + code}})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async shot(file, clip) { const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, ...(clip ? { clip: { scale: 1, ...clip } } : {}) }); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); return file; },
    async click(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    async tap(sel) { const p = await page.eval(`const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; e.scrollIntoView({block:'nearest'}); const b=e.getBoundingClientRect(); return [b.left+b.width/2,b.top+b.height/2]`); if (!p) throw new Error('nothing matches ' + sel); await page.click(...p); },
    async key(key) { const code = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, ' ': 32 }[key] || key.toUpperCase().charCodeAt(0); const o = { key, windowsVirtualKeyCode: code, ...(key.length === 1 || key === 'Enter' ? { text: key === 'Enter' ? '\r' : key } : {}) }; await send('Input.dispatchKeyEvent', { type: 'keyDown', ...o }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...o }); },
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async go(u) { await send('Page.navigate', { url: u }); await page.sleep(300); for (let i = 0; i < (u.startsWith("about:") ? 1 : 100); i++) { if (await page.eval('document.readyState==="complete"&&!!globalThis.GL').catch(() => false)) break; await page.sleep(100); } },
    async close() { try { await send('Browser.close'); } catch { /* already gone */ } proc.kill(); for (let i = 0, gone = 0; i < 25 && gone < 3; i++) { await page.sleep(100); gone = clear(dir) ? gone + 1 : 0; } running.delete(proc); },
  };
  page.home = 'file://' + root.split('/').map(encodeURIComponent).join('/') + '/index.html';
  await page.go(url || page.home);
  return page;
}
