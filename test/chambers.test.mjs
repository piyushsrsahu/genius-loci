// node test/chambers.test.mjs [id] : opens every chamber level in Chrome, lets each one solve itself, and reports what broke
import { open } from './chrome.mjs';
const only = process.argv[2], shots = process.env.SHOTS, phone = process.env.PHONE;
let bad = 0, list = null;
// three browsers share the work
async function worker(k) {
const p = await open(phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1280, h: 800 });
await p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 6; GL.S.calling = Object.keys(GL.CALL)[0]; GL.S.set.sound = 0; GL.S.set.music = 0; return 1`);
const every = await p.eval('GL.chambers.map(c => ({ id: c.id, n: c.levels.length }))');
list = list || every.filter(c => !only || only.split(',').includes(c.id));
for (let c; (c = list.shift());) {
  const out = [];
  for (let i = 0; i < c.n; i++) {
    await p.eval(`GL.speed = 6; document.querySelectorAll('.modal').forEach(m => m.remove()); GL.go('level', { id: '${c.id}', i: ${i} }, { cut: true }); return 1`);
    await p.sleep(140);
    if (shots && (i === 0 || i === c.n - 1 || process.env.ALL)) await p.shot(`${shots}/c-${phone ? 'm-' : ''}${c.id}-${i + 1}.jpg`);
    let r;
    try { r = await p.eval(`const a = GL.nowLevel; if (!a) return 'no level'; const wide = document.querySelector('.screen').scrollWidth - innerWidth; const s = GL.chambers.find(c => c.id === '${c.id}').test; if (s) await s(a); else if (a.solve) await a.solve(); else return 'no solver'; await new Promise(r => setTimeout(r, 60)); for (let k = 0; k < 60 && !a.over; k++) await new Promise(r => setTimeout(r, 100)); const n = document.querySelectorAll('.fin .stars .on').length; return (a.over ? n + '*' : 'NOT SOLVED') + (wide > 1 ? ' wide+' + wide : '')`); } catch (e) { r = 'THREW ' + e.message.split('\n').slice(0, 2).join(' '); }
    if (!/^3\*$/.test(r)) bad++;
    out.push(r);
  }
  if (shots) await p.shot(`${shots}/c-${phone ? 'm-' : ''}${c.id}-end.jpg`);
  console.log(c.id.padEnd(12), out.join('  '));
}
const errs = [...p.logs, ...await p.eval('GL.errors')];
if (errs.length) { bad++; console.log(errs.slice(0, 8).join('\n')); }
await p.close();
}
await Promise.all([0, 1, 2].slice(0, only ? only.split(',').length : 3).map(worker));
console.log(bad ? `${bad} to look at` : 'every level solves itself with three stars');
process.exit(bad ? 1 : 0);
