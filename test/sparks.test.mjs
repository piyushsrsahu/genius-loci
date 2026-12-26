// node test/sparks.test.mjs [id,id] : makes every generated spark many times, checks the text and the answers, then plays each one right and wrong
// PHONE=1 for a small screen, SHOTS=dir for pictures, N=how many of each
import { open } from './chrome.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null, shots = process.env.SHOTS, phone = process.env.PHONE, N = +(process.env.N || 60);
let bad = 0, list = null;
const say = (id, what) => { bad++; console.log(id.padEnd(14), what); };

const CHECK = `
  const bad = [], had = new Set(), add = (v, m, p) => { const t = 'v' + v + ' ' + m, key = v + m.replace(/[^a-z ]/gi, '').slice(0, 14); if (!had.has(key)) had.add(key), bad.push(t + (p ? '   <<' + String(p.q).slice(0, 260) + '>>' : '')); };
  const g = GL.gens[id], val = s => { const t = String(s).replace(/\\$/g, '').replace(/\\\\[,; ]/g, ''), m = /^(-?)\\\\frac\\{(-?\\d+)\\}\\{(\\d+)\\}$/.exec(t); return m ? (m[1] ? -1 : 1) * m[2] / m[3] : /^-?[\\d.]+$/.test(t) ? +t : null; };
  let yes = 0, judged = 0, slow = 0; const seen = {};
  for (const v of g.v || [1, 2, 3]) { seen[v] = new Set(); for (let i = 0; i < N; i++) {
    const room = g.rooms[i % g.rooms.length], r = GL.rng(id + v + i); let p; const t0 = performance.now();
    try { p = g.gen(r, v, room); } catch (e) { add(v, 'THROWS ' + e.message + ' ' + (e.stack || '').split('\\n')[1]); break; }
    slow = Math.max(slow, performance.now() - t0); if (!p) { add(v, 'gave nothing'); break; }
    if (g.play) { seen[v].add(JSON.stringify(p).slice(0, 400)); continue; }
    const text = [p.q, p.y, p.tip, p.slip, p.code, ...(p.x || []), ...(p.k === 'pick' ? [p.a] : []), ...(p.k === 'order' ? p.a : []), ...(p.l || [])].filter(x => x != null).map(String); let pic = ''; try { pic = p.draw ? p.draw({ sel: [], end: false, tap() {}, cls: () => '', num: () => '' }).outerHTML : p.fig ? p.fig().outerHTML : ''; } catch (e) { add(v, 'picture fails: ' + e.message, p); } if (/NaN|undefined/.test(pic)) add(v, 'odd picture: ' + /.{60}(NaN|undefined).{20}/.exec(pic)?.[0], p); seen[v].add(text[0] + p.a + p.path + p.code + p.l + pic);
    for (const t of text) { if (/undefined|NaN|Infinity|\\[object|\\bnull\\b|\\+ -|- -|\\+ \\+|--|\\$\\$|\\( |\\(\\)|\\{\\}/.test(t.replace(/\\{\\}\\^/g, '')) && t !== p.code) add(v, 'odd text: ' + t.slice(0, 200)); let html = ''; try { html = GL.rich(t); } catch (e) { add(v, 'formula fails: ' + e.message.slice(0, 220)); } if (t !== p.code && !/\`/.test(t) && /\\$|\\\\[a-z]/.test(html.replace(/<annotation.*?<.annotation>/g, ''))) add(v, 'left over: ' + t.slice(0, 200)); if ((t.match(/\\*\\*/g) || []).length % 2) add(v, 'odd stars: ' + t.slice(0, 160)); }
    if (!p.q || !p.y) add(v, 'no question or no reason', p);
    if (p.k === 'pick') { const all = [p.a, ...p.x]; if (p.x.length !== 3 || new Set(all).size !== 4) add(v, 'options ' + all.join(' | '), p); const n = all.map(val); if (n[0] != null && n.slice(1).some(x => x != null && Math.abs(x - n[0]) < 1e-9)) add(v, 'two right answers ' + all.join(' | '), p); if (new Set(all.map(x => GL.rich(x).replace(/<[^>]+>/g, ''))).size !== 4 && !/frac|sqrt/.test(all.join())) add(v, 'options look alike ' + all.join(' | '), p); }
    else if (p.k === 'num') { if (!Number.isFinite(p.a)) add(v, 'answer ' + p.a, p); if (Math.abs(p.a) > 99999) add(v, 'huge ' + p.a, p); if (!Number.isInteger(Math.round(p.a * 1e8) / 1e6) && !p.d && !p.show) add(v, 'no way to type ' + p.a, p); if (p.show && Math.abs(GL.readNum(p.show) - p.a) > 1e-9) add(v, 'shows ' + p.show + ' for ' + p.a, p); if (String(Math.abs(p.a)).length > 12 && !p.show && !p.d) add(v, 'too long ' + p.a, p); }
    else if (p.k === 'judge') { judged++; yes += p.a; }
    else if (p.k === 'order') { if (new Set(p.a).size !== p.a.length) add(v, 'order repeats', p); }
    else if (p.k === 'spot') { if (!p.l[p.b]) add(v, 'no such line', p); }
    else if (p.k === 'tap' || p.k === 'many') { if (!p.a.length || new Set(p.a).size !== p.a.length || p.a.some(i => !(i >= 0 && i < p.n))) add(v, 'items ' + p.a + ' of ' + p.n, p); if (p.k === 'tap' && p.a.length >= p.n) add(v, 'every tap is right', p); }
    else if (p.k === 'seq') { if (p.path && (new Set(p.path).size !== p.path.length || p.path.some(i => !(i >= 0 && i < p.n)))) add(v, 'path ' + p.path, p); }
    else add(v, 'unknown kind ' + p.k, p);
  } }
  if (judged > 20 && (yes / judged < 0.2 || yes / judged > 0.8)) add(0, 'judge is true in ' + Math.round(100 * yes / judged) + '%');
  for (const v in seen) if (seen[v].size < 3) add(v, 'only ' + seen[v].size + ' different ones');
  if (slow > 120) add(0, 'slow: ' + Math.round(slow) + ' ms');
  return bad;`;

async function worker() {
  const p = await open(phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1280, h: 800 });
  await p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 8; GL.S.calling = Object.keys(GL.CALL)[0]; GL.S.set.sound = 0; GL.S.set.music = 0;
    GL.screen('testing', host => { document.body.classList.remove('open'); const box = GL.h('div.setup'); host.append(box); GL.testBox = box; }); GL.go('testing', {}, { cut: true });
    GL.testPlay = (id, v, seed) => { const g = GL.gens[id], room = g.rooms[seed % g.rooms.length]; document.querySelector('.screen').scrollTop = 0; GL.testOut = null; GL.playSpark(GL.testBox, { room, key: 'g:' + id + ':' + v, v, g, inst: g.gen(GL.rng('play' + id + v + seed), v, room) }, { auto: false }).then(o => (GL.testOut = o)); }; return 1`);
  list = list || (await p.eval('Object.values(GL.gens).map(g => ({ id: g.id, v: g.v || [1, 2, 3] }))')).filter(g => !only || only.includes(g.id));
  for (let g; (g = list.shift());) {
    for (const m of await p.eval(`const id = ${JSON.stringify(g.id)}, N = ${N};${CHECK}`).catch(e => ['CHECK ' + e.message])) say(g.id, m);
    for (const v of g.v) for (const right of [true, false]) {
      try {
        await p.eval(`GL.testPlay('${g.id}', ${v}, ${right ? 1 : 2}); return 1`); await p.sleep(40);
        const wide = await p.eval(`const s = document.querySelector('.screen'), a = document.querySelector('.arena'); const over = [...a.querySelectorAll('.opt,.tile,.strip,.lineb,.step,.ask,.claim')].filter(e => e.scrollWidth > e.clientWidth + 2).map(e => e.className + ' ' + (e.scrollWidth - e.clientWidth)); return [s.scrollWidth - innerWidth, over.slice(0, 2).join(', ')]`);
        if (wide[0] > 1 || wide[1]) say(g.id, `v${v} too wide ${wide}`);
        if (shots && right) await p.shot(`${shots}/${phone ? 'm-' : ''}${g.id}-${v}.jpg`);
        const r = await p.eval(`const u = GL.nowSpark; ${right ? 'u.solve()' : 'u.flub()'}; await new Promise(r => setTimeout(r, 30)); const over = u.over, b = document.querySelector('.foot .btn.main'), a = document.querySelector('.spark'), R = a.getBoundingClientRect().right + 1, far = [...a.querySelectorAll('.foot *, .ask, .opt, .step')].find(e => e.getBoundingClientRect().right > R); return [over, !!b, far ? far.className + ' ' + far.textContent.slice(0, 60) : '']`);
        if (r[2]) say(g.id, `v${v} answered, too wide: ${r[2]}`);
        if (!r[0]) { say(g.id, `v${v} ${right ? 'solve' : 'flub'} does not finish`); continue; }
        if (shots && !right) await p.shot(`${shots}/${phone ? 'm-' : ''}${g.id}-${v}x.jpg`);
        const ok = await p.eval(`document.querySelector('.foot .btn.main').click(); await new Promise(r => setTimeout(r, 10)); return GL.testOut && GL.testOut.ok`);
        if (ok !== right) say(g.id, `v${v} ${right ? 'solve' : 'flub'} counted as ${ok}`);
      } catch (e) { say(g.id, `v${v} ${right ? 'solve' : 'flub'} THREW ${e.message.split('\n').slice(0, 3).join(' ')}`); }
    }
  }
  const errs = [...p.logs, ...await p.eval('GL.errors')];
  if (errs.length) { bad++; console.log([...new Set(errs)].slice(0, 8).join('\n')); }
  await p.close();
}
await Promise.all([1, 2, 3].slice(0, only ? Math.min(3, only.length) : 3).map(worker));
console.log(bad ? `${bad} to look at` : 'every generated spark reads well, has one answer, and can be won and lost');
process.exit(bad ? 1 : 0);
