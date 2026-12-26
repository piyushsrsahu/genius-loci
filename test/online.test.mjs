// node test/online.test.mjs : the online version against a stand-in for claude.ai. Two devices share one save, go offline, start over, and take on a new version of the page
import http from 'node:http';
import { open } from './chrome.mjs';
let bad = 0; const want = (name, ok, got) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'NO '} ${name}${ok ? '' : ': ' + JSON.stringify(got)}`); };

// the store both devices talk to
const store = new Map(); let writes = 0;
const server = http.createServer((q, r) => {
  r.setHeader('access-control-allow-origin', '*'); r.setHeader('access-control-allow-headers', '*'); r.setHeader('access-control-allow-methods', '*');
  if (q.method === 'OPTIONS') return r.end();
  if (q.method === 'GET') return r.end(JSON.stringify(store.get(q.url) ?? null));
  let b = ''; q.on('data', d => (b += d)); q.on('end', () => { store.set(q.url, JSON.parse(b)); writes++; r.end('1'); });
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));
const URL_ = `http://127.0.0.1:${server.address().port}`;
const mock = (hot = 'null', none = '') => `{ ${none === 'db' ? 'Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new Error("no storage here"); };' : ''} let cache = null, snap; const S = (d, c) => ({ exists: d != null, data: () => Object.freeze(d), metadata: { fromCache: c } });
  const db = { doc: p => ({ async get() { if (globalThis.OFF) return S(cache, true); await new Promise(r => setTimeout(r, 30)); const d = await (await fetch('${URL_}/' + p)).json(); cache = d; return S(d, false); }, async set(d) { if (globalThis.OFF) throw new Error('offline'); await fetch('${URL_}/' + p, { method: 'PUT', body: JSON.stringify(d) }); cache = d; } }) };
  const H = ${hot}; globalThis.claude = { hot: { snapshot: f => (globalThis.shot = f), ready: f => setTimeout(() => f(H || {}), 20) }, use: async n => ('${none}'.includes(n) ? null : '${none}' === 'never' ? new Promise(() => {}) : { db, user: { id: async () => 'me' } }[n] || null) }; }`;

const pages = [];
async function device(o = {}) {
  const p = await open({ w: 1280, h: 800, gl: false, url: 'about:blank' }); pages.push(p);
  const { identifier } = await p.send('Page.addScriptToEvaluateOnNewDocument', { source: mock(o.hot, o.none) });
  if (o.block) { await p.send('Network.enable'); await p.send('Network.setBlockedURLs', { urls: o.block }); }
  p.renew = async hot => { await p.send('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: mock(hot, o.none) }); await p.go(p.home); await p.ready(); };
  p.ready = () => p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 8; GL.S.set.sound = 0; GL.S.set.music = 0; return 1`);
  p.has = () => p.eval(`return Object.keys(GL.S.rooms).filter(i => GL.S.rooms[i].n).sort().join()`);
  p.learn = id => p.eval(`GL.S.calling = GL.S.calling || 'oracle'; GL.grade('${id}', true, {}); return 1`);
  p.back = () => p.eval(`document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 400)); return 1`);
  await p.go(p.home); if (!o.block) await p.ready();
  return p;
}
const cloud = () => { const d = store.get('/data/users/me/save'); return d ? Object.keys(JSON.parse(d.json).rooms).sort().join() : ''; };
const until = async (f, ms = 7000) => { for (let t = 0; t < ms; t += 50) { if (await f()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };

async function devices() {
  const a = await device(); await a.sleep(500);
  want('a new player writes nothing until something is learned', writes === 0, writes);
  await a.learn('db/keys'); want('the first room is saved online', await until(() => cloud() === 'db/keys'), cloud());
  const b = await device(); want('the second device knows it too', await until(async () => await b.has() === 'db/keys'), await b.has());
  await b.learn('al/rbdelete'); await until(() => cloud() === 'al/rbdelete,db/keys'); await a.back(); want('and the first one learns from the second', await a.has() === 'al/rbdelete,db/keys', await a.has());
  await a.eval('globalThis.OFF = 1; return 1'); await a.learn('da/kmeans'); await b.learn('ma/stokes'); await until(() => cloud() === 'al/rbdelete,db/keys,ma/stokes'); await a.back(); await a.sleep(4300);
  want('an offline device never writes over newer work', cloud() === 'al/rbdelete,db/keys,ma/stokes', cloud());
  await a.eval(`globalThis.OFF = 0; dispatchEvent(new Event('online')); return 1`); want('back online, nothing is lost', await until(() => cloud() === 'al/rbdelete,da/kmeans,db/keys,ma/stokes') && await a.has() === cloud(), [cloud(), await a.has()]);
  await b.back(); const n = writes; await a.back(); await b.back(); await a.back(); want('two devices at rest stay quiet', writes - n < 2, writes - n);
  await a.eval('GL.wipeSave(); return 1'); await until(() => cloud() === ''); await b.back(); want('starting over reaches every device', await b.has() === '' && cloud() === '', [await b.has(), cloud()]);
  const errs = (await Promise.all([a, b].map(async p => [...p.logs, ...await p.eval('GL.errors')]))).flat(); want('no errors on either device', !errs.length, errs.slice(0, 4));
}
async function versions() { // in a browser that keeps nothing, so only the handover can save the day
  const p = await device({ none: 'db' }), id = await p.eval(`return GL.pyqs.al.find(q => q.m === 7).id`);
  await p.eval(`GL.S.calling = 'oracle'; GL.go('question', { id: '${id}' }, { cut: true }); await GL.wait(300); [...document.querySelectorAll('.seg button')].find(b => b.dataset.v === 'write').click(); const t = document.querySelector('textarea.answer'); t.value = 'Half an answer about trees'; t.dispatchEvent(new Event('input')); return 1`);
  const shot = await p.eval('return JSON.stringify(shot())');
  await p.renew(shot); await p.sleep(300);
  want('a new version comes back to the same question with the half-written answer', await p.eval(`return GL.at().id === 'question' && (document.querySelector('textarea.answer') || {}).value === 'Half an answer about trees'`), await p.eval(`return [GL.at(), GL.S.drafts]`));
  await p.eval(`[...document.querySelectorAll('.deskfoot button')].find(b => /paper/.test(b.textContent)).click(); await GL.wait(300); document.querySelector('.pt.check').click(); [...document.querySelectorAll('.deskfoot button')].find(b => /Add up/.test(b.textContent)).click(); return 1`);
  want('a marked answer is no draft any more', await until(() => p.eval(`return !Object.keys(GL.S.drafts).length`)), await p.eval('return GL.S.drafts'));
  await p.eval(`GL.S.seen.table = 1; const r = GL.S.run.live = GL.newRun({ calling: 'oracle', tier: 'dusk', wings: GL.wingIds, seed: 3 }); GL.startDoor(r, { r: ['lens'] }); r.score = 42; GL.go('run', {}, { cut: true }); return 1`); await p.sleep(400);
  const night = await p.eval('return JSON.stringify(shot())'); await p.renew(night); want('a night goes on where it was', await until(() => p.eval(`return GL.at().id === 'run' && GL.S.run.live && GL.S.run.live.score === 42 && document.querySelectorAll('.hand .card').length > 3`)), await p.eval('return GL.at()'));
  await p.eval(`GL.go('blitz', {}, { cut: true }); return 1`); await p.sleep(200); await p.renew(await p.eval('return JSON.stringify(shot())')); want('a Blitz round starts from the title instead', await p.eval(`return GL.at().id`) === 'title', await p.eval('return GL.at()'));
  want('no errors across versions', !p.logs.length && !(await p.eval('GL.errors')).length, [...p.logs, ...await p.eval('GL.errors')].slice(0, 4));
}
async function trouble() {
  const p = await device({ none: 'never' }); want('the game starts even if claude.ai never answers', await p.eval(`return GL.at().id`) === 'title', 0);
  const f = await device({ block: ['*fonts.googleapis.com*'] }), t = Date.now(); await f.ready(); want('it starts at once without the web fonts', await f.eval(`return GL.at().id`) === 'title' && Date.now() - t < 5000, Date.now() - t);
  const q = await device({ block: ['*data/al3.js*'] }); want('a missing file is said plainly', await until(() => q.eval(`return /did not load/.test(document.querySelector('#stage').textContent)`), 9000), await q.eval(`return document.querySelector('#stage').textContent.slice(0, 90)`));
  if (process.env.SHOTS) await q.shot(`${process.env.SHOTS}/missing.jpg`);
  await q.send('Network.setBlockedURLs', { urls: [] }); await q.eval(`document.querySelector('.loading button').click(); return 1`); await q.sleep(600); want('and trying again works', await until(() => q.eval(`return !!globalThis.GL && !!GL.at && GL.at()?.id === 'title'`).catch(() => false)), 0);
}
await Promise.all([devices(), versions(), trouble()].map(p => p.catch(e => want('ran to the end', false, e.stack.split('\n').slice(0, 4)))));
await Promise.all(pages.map(p => p.close())); server.close();
console.log(bad ? `${bad} to look at` : 'online saving, new versions and bad connections all behave');
process.exit(bad ? 1 : 0);
