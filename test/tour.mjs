// node test/tour.mjs <folder> [d|m] [name,name] : a picture of every screen, at laptop (d) or phone (m) size
import { open } from './chrome.mjs';
const [, , dir, z = 'd', names] = process.argv, only = names && names.split(',');
const VIEWS = {
  title: [`GL.go('title', { stay: true }, C)`, 1300], oath: [`GL.go('oath', {}, C)`], home: [`GL.go('home', {}, C)`, 1500], night: [`GL.go('night', {}, C)`],
  wings: [`GL.go('wings', {}, C)`], wing: [`GL.go('wing', { wing: 'db' }, C)`], peek: [`GL.go('wing', { wing: 'db' }, C); await GL.wait(200); GL.peek('db/deadlock')`], peekma: [`GL.go('wing', { wing: 'ma' }, C); await GL.wait(200); GL.peek('ma/cayley')`],
  codex: [`GL.go('codex', {}, C); await GL.wait(300); const i = document.querySelector('.find'); i.value = 'deadlock'; i.dispatchEvent(new Event('input'))`], lamps: [`GL.go('lamps', {}, C)`],
  glance: [`delete GL.S.rooms['al/kmp']; GL.go('drill', { ids: ['al/kmp'], title: 'Learn' }, C)`], drill: [`GL.S.rooms['ma/rank'] = { s: 5, d: Date.now(), n: 2, m: 0, lv: 2, up: '' }; GL.go('drill', { ids: ['ma/rank', 'ma/rank'], title: 'Rank' }, C)`], drillmiss: [`GL.nowSpark && GL.nowSpark.flub()`],
  drillend: [`GL.speed = 60; GL.go('drill', { ids: ['ma/rank', 'db/deadlock', 'ai/astar'], title: 'Practice' }, C); for (let i = 0; i < 900 && !document.querySelector('.drill .tallys'); i++) { const g = document.querySelector('.glance .btn.main'); if (g) g.click(); else if (GL.nowSpark && !GL.nowSpark.over) i % 3 ? GL.nowSpark.solve() : GL.nowSpark.flub(); else { const b = document.querySelector('.spark .foot .btn.main'); if (b) b.click(); } await new Promise(r => setTimeout(r, 12)); } GL.speed = 1`],
  you: [`GL.go('you', {}, C)`], settings: [`GL.go('home', {}, C); await GL.wait(300); GL.settings()`], trials: [`GL.go('trials', { wing: 'db' }, C)`],
  question: [`GL.go('question', { id: 'db:7' }, C); await GL.wait(300); [...document.querySelectorAll('.traypt')].slice(0, 4).forEach(b => b.click())`], marked: [`[...document.querySelectorAll('.btn')].find(b => /Hand it in/.test(b.textContent)).click()`, 3600], write: [`GL.go('question', { id: 'ma:9' }, C); await GL.wait(300); [...document.querySelectorAll('.seg button')][1].click()`],
  paper: [`GL.S.paper = null; GL.go('trials', { wing: 'ai' }, C); await GL.wait(300); [...document.querySelectorAll('.btn')].find(b => /^Sit /.test(b.textContent)).click(); await GL.wait(900); const P = GL.S.paper; P.ids.slice(0, 5).forEach((id, i) => (P.done[id] = i % 3)); GL.go('paper', {}, C)`],
  paperq: [`document.querySelectorAll('.qrow:not([disabled])')[1].click()`], result: [`const P = GL.S.paper; P.ids.forEach((id, i) => { if (i % 4) P.done[id] = GL.pyqs.ai[+id.split(':')[1]].m * 0.75; }); GL.go('paper', {}, C); await GL.wait(300); [...document.querySelectorAll('.btn')].find(b => /^Hand in the paper/.test(b.textContent)).click()`, 1300],
  tuti: [`GL.go('home', {}, C); await GL.wait(300); GL.ask('db/deadlock'); await GL.wait(300); document.querySelectorAll('.tuti .chip')[0].click()`], blitz: [`GL.go('blitz', {}, C); await GL.wait(1900)`, 500], blitzmiss: [`GL.nowSpark && GL.nowSpark.flub()`, 500], blitzend: [`GL.speed = 60; for (let i = 0; i < 400 && !document.querySelector('.blitz .tallys'); i++) { if (GL.nowSpark && !GL.nowSpark.over) GL.nowSpark.flub(); await new Promise(r => setTimeout(r, 20)); } GL.speed = 1`],
  chambers: [`GL.go('chambers', {}, C)`], chamber: [`GL.go('chamber', { id: GL.chambers[2].id }, C)`], level: [`GL.go('level', { id: GL.chambers[2].id, i: 0 }, C)`],
};
const p = await open(z === 'd' ? { w: 1280, h: 800 } : { w: 390, h: 844, dpr: 2, touch: true });
await p.eval(`await GL.loaded; const r = GL.rng(4); for (const id of GL.roomIds) if (r.chance(0.5)) GL.S.rooms[id] = { s: 4 + r.f() * 20, d: Date.now() - r.f() * 6e8, n: 3, m: 1, lv: r.int(1, 5), up: '' }; GL.S.calling = 'oracle'; Object.assign(GL.S.stat, { right: 412, wrong: 120, best: 17, bridges: { a: 1, b: 1, c: 1 } }); GL.S.lenses = Object.fromEntries(Object.keys(GL.LENS).slice(0, 19).map(k => [k, 1])); GL.S.trials['db:0'] = { m: 2, got: 2, best: 2, n: 1, d: 1 }; GL.S.trials['db:8'] = { m: 7, got: 3, best: 3, n: 1, d: 1 }; GL.S.papers = [{ w: 'db', t: 'x', s: 51.5, of: 70, d: 1 }, { w: 'db', t: 'x', s: 58, of: 70, d: 2 }]; GL.S.seals = { db2: 1 }; GL.chambers.forEach((c, i) => { GL.S.chambers[c.id] = Object.fromEntries(c.levels.slice(0, i % 5).map((l, k) => [k, 1 + (k + i) % 3])); }); GL.mode = '${z === 'm' ? 'touch' : 'mouse'}'; return 1`);
let bad = 0;
for (const [name, [code, ms = 800]] of Object.entries(VIEWS)) {
  if (only && !only.includes(name)) continue;
  try { await p.eval(`const C = { cut: true }; ${code}; return 1`); } catch (e) { bad++; console.log(name, 'THREW', e.message.slice(0, 200)); }
  await p.sleep(ms); await p.shot(`${dir}/${z}-${name}.jpg`);
  const o = await p.eval(`const s = GL.$('.modal .sheet') || GL.$('.screen'); return s ? [s.scrollWidth - s.clientWidth, document.documentElement.scrollWidth - innerWidth] : [9, 9]`); if (o[0] > 1 || o[1] > 1) { bad++; console.log(name, 'is too wide', o); }
}
const errs = [...p.logs, ...await p.eval('GL.errors')]; console.log(z, errs.join('\n') || 'no errors', bad ? `${bad} to look at` : ''); await p.close();
process.exit(bad ? 1 : 0);
