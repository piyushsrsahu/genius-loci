// node tools/check.mjs [db4 | db | db-pyq | all]   Checks content files against docs/CONTENT.md
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.join(import.meta.dirname, '..');
const ctx = vm.createContext({ console });
vm.runInContext('globalThis.GL = {}', ctx);
for (const f of ['tex', 'plan']) vm.runInContext(fs.readFileSync(path.join(root, 'js', `${f}.js`), 'utf8'), ctx, { filename: f });
const GL = ctx.GL;
GL.strict = 1;
GL.pyqs = {};
GL.pyq = (w, list) => { GL.pyqs[w] = list; };

const want = process.argv[2] || 'all';
const files = fs.readdirSync(path.join(root, 'data')).filter(f => f.endsWith('.js'))
  .filter(f => want === 'all' || f === `${want}.js` || (/^[a-z]{2}$/.test(want) && f.startsWith(want)));
if (!files.length) { console.log('no matching files in data/'); process.exit(1); }

const errs = [], warns = [];
const words = s => String(s).trim().split(/\s+/).length;
let at = '';
const E = m => errs.push(`${at}: ${m}`), W = m => warns.push(`${at}: ${m}`);

function text(s, max, what, unit = 'c') {
  if (typeof s !== 'string' || !s.trim()) return E(`${what} is empty or not a string`);
  if (/[\u0000-\u0009\u000b-\u001f]/.test(s)) E(`${what} has a control character: a backslash was not doubled: ${JSON.stringify(s.slice(0, 60))}`);
  if ((s.match(/\$/g) || []).length % 2) E(`${what} has an odd number of $ signs`);
  else try { GL.rich(s); } catch (e) { E(`${what}: ${e.message}`); }
  const plain = s.replace(/\$[^$]*\$/g, '');
  if (/\\[a-zA-Z]{2,}/.test(plain)) E(`${what} has TeX outside $...$`);
  if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(s)) E(`${what} has an emoji or dingbat`);
  if (/—/.test(s)) W(`${what} has an em dash`);
  const n = unit === 'c' ? s.replace(/\$[^$]*\$/g, m => m.replace(/\\[a-z]+|[{}$^_]/gi, '')).length : words(s);
  if (n > max * 1.12) E(`${what} is ${n} ${unit === 'c' ? 'characters' : 'words'}, limit ${max}`);
}
const uniq = (a, what) => { if (new Set(a.map(x => String(x).trim().toLowerCase())).size !== a.length) E(`${what} has duplicates`); };

const types = {
  pick(s) {
    text(s.q, 220, 'q'); text(s.a, 70, 'a');
    if (!Array.isArray(s.x) || s.x.length !== 3) return E('pick needs exactly 3 wrong options in x');
    s.x.forEach(o => text(o, 70, 'option')); uniq([s.a, ...s.x], 'options');
    const L = s.x.map(o => o.length), m = Math.max(...L);
    if (s.a.length > m * 1.6 && s.a.length > 24) W('right answer is much longer than the wrong ones');
    if (/all of the above|none of (the|these)|both a and b/i.test([s.a, ...s.x].join('|'))) E('no "all/none of the above"');
    if (s.code && s.code.split('\n').some(l => l.length > 60)) W('code line over 60 characters');
  },
  judge(s) { text(s.q, 220, 'q'); if (typeof s.a !== 'boolean') E('judge needs a: true or false'); },
  order(s) { text(s.q, 160, 'q'); if (!Array.isArray(s.a) || s.a.length < 3 || s.a.length > 6) return E('order needs 3 to 6 steps'); s.a.forEach(x => text(x, 80, 'step')); uniq(s.a, 'steps'); },
  bins(s) {
    text(s.q, 160, 'q');
    const k = Object.keys(s.b || {});
    if (k.length < 2 || k.length > 4) return E('bins needs 2 to 4 bins');
    const all = k.flatMap(b => { text(b, 30, 'bin name'); if (!Array.isArray(s.b[b]) || !s.b[b].length || s.b[b].length > 5) { E(`bin ${b} needs 1 to 4 items`); return []; } return s.b[b]; });
    all.forEach(x => text(x, 36, 'bin item')); uniq(all, 'bin items');
    if (all.length < 4 || all.length > 10) W(`${all.length} bin items, best is 4 to 8`);
  },
  match(s) {
    text(s.q, 160, 'q');
    if (!Array.isArray(s.p) || s.p.length < 3 || s.p.length > 5) return E('match needs 3 to 5 pairs');
    s.p.forEach(p => { if (p.length !== 2) return E('pair needs two sides'); text(p[0], 60, 'left'); text(p[1], 70, 'right'); });
    uniq(s.p.map(p => p[0]), 'left sides'); uniq(s.p.map(p => p[1]), 'right sides');
  },
  fill(s) {
    text(s.q, 240, 'q');
    const n = (String(s.q).match(/___/g) || []).length;
    if (!Array.isArray(s.a) || !n || n !== s.a.length) return E(`fill has ${n} blanks but ${s.a?.length} answers`);
    if (/\$[^$]*___[^$]*\$/.test(s.q)) E('a blank cannot sit inside $...$; close the maths before it');
    if (!Array.isArray(s.x) || s.x.length < 2 || s.x.length > 4) return E('fill needs 2 to 4 wrong tiles');
    [...s.a, ...s.x].forEach(x => text(x, 40, 'tile'));
    if (s.x.some(x => s.a.includes(x))) E('a wrong tile equals an answer');
  },
  spot(s) { text(s.q, 160, 'q'); if (!Array.isArray(s.l) || s.l.length < 3 || s.l.length > 6) return E('spot needs 3 to 5 lines'); s.l.forEach(x => text(x, 90, 'line')); if (!(s.b >= 0 && s.b < s.l.length)) E('spot b is out of range'); },
  num(s) {
    text(s.q, 260, 'q');
    if (typeof s.a !== 'number' || !isFinite(s.a)) return E('num needs a numeric a');
    const d = s.d || 0;
    if (Math.abs(s.a - +s.a.toFixed(d)) > 1e-9) E(`answer ${s.a} has more than ${d} decimals: set d or round`);
    if (Math.abs(s.a) >= 1e6) W('answer is long to type');
  },
  who(s) { if (!Array.isArray(s.c) || s.c.length !== 3) return E('who needs 3 clues'); s.c.forEach(x => text(x, 130, 'clue')); text(s.a, 50, 'a'); if (!Array.isArray(s.x) || s.x.length !== 3) return E('who needs 3 wrong options'); s.x.forEach(o => text(o, 50, 'option')); uniq([s.a, ...s.x], 'options'); },
};

let rooms = 0, sparks = 0, pics = 0, truths = 0, judges = 0, pyq = 0;
const count = {};
for (const f of files) {
  at = f;
  const seen = {};
  const fill = GL.fill;
  GL.fill = (w, n, r) => { Object.assign(seen, r); seen.__ = [w, n]; fill(w, n, r); };
  try { vm.runInContext(fs.readFileSync(path.join(root, 'data', f), 'utf8'), ctx, { filename: f }); } catch (e) { E(e.message + ' ' + (e.stack.split('\n')[0] || '')); GL.fill = fill; continue; }
  GL.fill = fill;

  if (f.includes('-pyq')) {
    const w = f.slice(0, 2);
    for (const p of GL.pyqs[w] || []) {
      at = `${f} ${p.y} ${p.q}`; pyq++;
      text(p.t, 420, 't');
      if (!p.y || !p.q || !p.m) E('needs y, q and m');
      if (!Array.isArray(p.r) || !p.r.length || p.r.some(x => !GL.rooms[x])) E(`bad room in r: ${p.r}`);
      if (!Array.isArray(p.k) || p.k.length < 2 || p.k.length > 8) E('k needs 2 to 8 points'); else p.k.forEach(x => text(x, 130, 'point'));
      (p.z || []).forEach(x => text(x, 130, 'z'));
    }
    continue;
  }
  const [w, n] = seen.__ || [];
  if (!w) { E('no GL.fill call'); continue; }
  if (f !== `${w}${n}.js`) E(`file name should be ${w}${n}.js`);
  for (const id of GL.wings[w].floors[n - 1].rooms) {
    const k = id.split('/')[1], r = seen[k];
    at = id;
    if (!r) { E('room is missing'); continue; }
    rooms++;
    text(r.g, 140, 'g');
    if (!Array.isArray(r.t) || r.t.length < 2 || r.t.length > 5) E('t needs 2 to 4 paragraphs'); else r.t.forEach((x, i) => text(x, 75, `t[${i}]`, 'w'));
    if (r.f) { if (!Array.isArray(r.f)) E('f must be an array'); else r.f.forEach(x => text(x, 160, 'f')); }
    text(r.e, 85, 'e', 'w'); text(r.w, 50, 'w', 'w'); text(r.h, 50, 'h', 'w'); text(r.n, 50, 'n', 'w');
    if (r.p && (!Array.isArray(r.p) || r.p.some(x => !/^\d{4}-\d{2}( [A-Z]{3}\d{3})? Q\d.* \[\d+\]$/.test(x)))) E(`p entries look like '2024-25 Q5(a) [7]': ${JSON.stringify(r.p)}`);
    if (r.svg) {
      pics++;
      if (!/^<svg viewBox="0 0 320 \d+">/.test(r.svg)) E('svg must start with <svg viewBox="0 0 320 H">');
      if (!/<\/svg>$/.test(r.svg)) E('svg is not closed');
      if (/style=|fill=|stroke=|<script|<image|on\w+=/.test(r.svg)) E('svg: use classes only, no styles, colours or scripts');
      if (r.svg.length > 2000) W(`svg is ${r.svg.length} characters`);
      const h = +/320 (\d+)/.exec(r.svg)?.[1];
      for (const m of r.svg.matchAll(/<text[^>]*?\bx="([\d.-]+)"[^>]*?\by="([\d.-]+)"/g)) if (+m[1] < 0 || +m[1] > 320 || +m[2] < 8 || +m[2] > h) E(`svg text outside the box at ${m[1]},${m[2]}`);
      for (const t of ['g', 'text', 'tspan']) if ((r.svg.match(new RegExp(`<${t}[\\s>]`, 'g')) || []).length !== (r.svg.match(new RegExp(`</${t}>`, 'g')) || []).length) E(`svg has unbalanced <${t}>`);
    }
    if (!Array.isArray(r.s) || r.s.length < 5) E(`needs at least 5 sparks, has ${r.s?.length || 0}`);
    const kinds = new Set();
    (r.s || []).forEach((s, i) => {
      at = `${id} spark ${i} (${s.t})`; sparks++;
      kinds.add(s.t); count[s.t] = (count[s.t] || 0) + 1;
      if (!types[s.t]) return E('unknown type');
      if (![1, 2, 3].includes(s.v)) E('v must be 1, 2 or 3');
      text(s.y, 260, 'y');
      types[s.t](s);
      if (s.t === 'judge') { judges++; if (s.a) truths++; }
    });
    at = id;
    if (kinds.size < 3) E('needs at least 3 different spark types');
    if (![...kinds].some(x => x !== 'pick' && x !== 'judge')) E('needs a spark that is not pick or judge');
    const u = Object.keys(r).filter(x => !['g', 't', 'f', 'e', 'w', 'h', 'n', 'p', 'svg', 's'].includes(x));
    if (u.length) E(`unknown fields ${u}`);
  }
}
errs.slice(0, 60).forEach(e => console.log('ERROR ', e));
if (errs.length > 60) console.log(`... and ${errs.length - 60} more errors`);
warns.slice(0, 20).forEach(e => console.log('warn  ', e));
if (warns.length > 20) console.log(`... and ${warns.length - 20} more warnings`);
console.log(`${files.length} files, ${rooms} rooms, ${sparks} sparks ${JSON.stringify(count)}, ${pics} pictures, ${judges ? Math.round(100 * truths / judges) : 0}% of judges true, ${pyq} past questions, ${errs.length} errors`);
process.exit(errs.length ? 1 : 0);
