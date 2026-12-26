// node test/answers/dump.mjs <file.json> [N] : writes N puzzles of every kind, with their answers, for the two Python checkers
import { writeFileSync } from 'fs';
import { open } from '../chrome.mjs';
const out = process.argv[2], N = +(process.argv[3] || 30);
const parts = await Promise.all([0, 1, 2].map(async w => { const p = await open({ w: 1280, h: 800, gl: false });
const res = await p.eval(`await GL.loaded; const cap = [], P = GL.puz, all = [];
  const f1 = P.strip; P.strip = (arr, st, o = {}) => { cap.push({ strip: arr.map(String), idx: o.idx, hot: arr.map((x, i) => !!(o.hot && o.hot(i))), dim: arr.map((x, i) => !!(o.dim && o.dim(i))) }); return f1(arr, st, o); };
  const f2 = P.grid; P.grid = (M, o = {}) => { cap.push({ grid: M.map(r => r.map(String)), rows: o.rows, cols: o.cols, hot: M.map((r, i) => r.map((x, j) => !!(o.hot && o.hot(i, j)))) }); return f2(M, o); };
  const f3 = P.chips; P.chips = (a, st, o) => { cap.push({ chips: a.map(String) }); return f3(a, st, o); };
  const f4 = P.treeFig; P.treeFig = (t, st, o) => { const j = n => n.kids.length ? { max: n.max, kids: n.kids.map(j) } : n.v; cap.push({ tree: j(t.root) }); return f4(t, st, o); };
  const f5 = GL.graph; GL.graph = (w, h, V, E, o) => { cap.push({ nodes: V.map(v => ({ t: v.t, x: v.x, y: v.y, sub: v.sub, cls: v.cls, fill: v.fill })), edges: E.map(e => ({ a: e.a, b: e.b, w: e.w, dir: e.dir, cls: e.cls })) }); return f5(w, h, V, E, o); };
  const st = { sel: [], end: false, tap() {}, cls: () => '', num: () => '' };
  for (const g of Object.values(GL.gens).filter((g, i) => i % 3 === ${w})) for (const v of g.v || [1, 2, 3]) for (let i = 0; i < ${N}; i++) {
    const room = g.rooms[i % g.rooms.length], q = g.gen(GL.rng('${process.env.SEED || 'dump'}' + g.id + v + i), v, room); cap.length = 0; let txt = null, sol = null;
    if (g.play) { all.push({ id: g.id, v, room, play: JSON.parse(JSON.stringify(q)) }); continue; }
    const el = q.draw ? q.draw(st) : q.fig ? q.fig() : null; if (el) { txt = [...el.querySelectorAll('table')].map(t => [...t.rows].map(r => [...r.cells].map(c => c.textContent))); if (!txt.length) txt = [...el.querySelectorAll('text')].map(t => [+t.getAttribute('x'), +t.getAttribute('y'), t.textContent]); }
    if (q.next) { sol = []; while (sol.length < q.len) { const c = q.next(sol); if (!c || !c.length) break; sol.push(c[0]); } }
    let okset = null, seqs = null;
    if (q.k === 'many' && q.ok) { okset = []; for (let m = 0; m < 1 << q.n; m++) { const sel = [...Array(q.n).keys()].filter(i => m >> i & 1); if (q.ok(sel)) okset.push(sel); } }
    if (q.k === 'seq' && q.next) { seqs = []; const go = c => { if (seqs.length > 3000) return; if (c.length >= q.len) { seqs.push(c); return; } for (const i of q.next(c)) if (!c.includes(i)) go([...c, i]); }; go([]); }
    all.push({ okset, seqs, id: g.id, v, room, k: q.k, q: q.q, a: q.a, x: q.x, d: q.d, show: q.show, l: q.l, b: q.b, n: q.n, path: q.path, sol, code: q.code, names: q.names, tip: q.tip, y: q.y, cap: JSON.parse(JSON.stringify(cap)), txt, html: el && !cap.some(c => c.nodes || c.tree || c.strip || c.grid) ? el.outerHTML : null });
  } return JSON.stringify(all)`);
await p.close(); return JSON.parse(res); }));
const all = parts.flat(); writeFileSync(out, JSON.stringify(all)); console.log(all.length, 'instances');
