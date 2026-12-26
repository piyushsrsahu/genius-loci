// Plays many night runs without a screen, to balance targets and lenses.
//   node tools/sim.mjs [runs] [tier] [accuracy...]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.join(import.meta.dirname, '..');
const noop = () => {};
const el = { addEventListener: noop, removeEventListener: noop, classList: { add: noop }, dataset: {}, append: noop, style: {} };
const ctx = vm.createContext({ console, setTimeout, clearTimeout, addEventListener: noop, matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null, setItem: noop }, document: { ...el, documentElement: el, body: el, addEventListener: noop, querySelectorAll: () => [] }, performance, navigator: {}, requestAnimationFrame: noop, setInterval, clearInterval, innerWidth: 1200 });
for (const f of ['tex', 'plan', 'core', 'save', 'lenses']) vm.runInContext(fs.readFileSync(path.join(root, 'js', `${f}.js`), 'utf8'), ctx, { filename: f });
const GL = ctx.GL;
GL.sim = true; GL.save = noop;

const combos = n => { const o = []; for (let a = 0; a < n; a++) { o.push([a]); for (let b = a + 1; b < n; b++) { o.push([a, b]); for (let c = b + 1; c < n; c++) o.push([a, b, c]); } } return o; };
const CO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(combos);
const FXW = { gold: 0.5, etched: 1, prism: 1.5, mirror: 2 };

export function play({ acc = 0.75, tier = 'midnight', calling, lv = 0, seed, smart = 1 }) {
  const rng = GL.rng(seed);
  GL.S.rooms = {};
  if (lv) for (const id of GL.roomIds) if (rng.chance(0.6)) GL.S.rooms[id] = { s: 5, d: Date.now() - rng.f() * 5e8, n: 3, m: rng.chance(0.3) ? 1 : 0, lv: rng.int(1, lv), up: '' };
  const run = GL.newRun({ calling: calling || rng.pick(Object.keys(GL.CALL)), tier, seed: rng.i(1e9) });
  const T = GL.TIER[tier], log = { doors: 0, lights: 0, sparks: 0, ratio: [], lens: {} };
  const spark = c => { log.sparks++; return rng.chance(Math.min(0.97, acc - (c.v - 1) * 0.07 + GL.strikes(run) * 0.07 + (tier === 'horizon' ? -0.03 : 0))); };
  const card = i => { const c = GL.cardOf(run, i), S = GL.S.rooms[c.id]; return { ...c, lv: S ? S.lv : run.known.includes(c.id) ? 1 : 0, was: S ? S.m > 0 : false, speed: 0.4, first: !(S && S.n) && !run.known.includes(c.id) }; };
  const guess = cs => { let e = 0; const p = 0.8 ** cs.length; const r = GL.tally(run, cs.map(c => ({ ...c })), 0, GL.rng(1)); e = p * r.total; if (cs.length > 1) e += (1 - p) * 0.35 * r.total; return e; };
  const best = () => { let b = null, bv = -1; for (const co of CO[Math.min(10, run.hand.length)]) { const cs = co.map(k => card(run.hand[k])); const v = guess(cs) * (smart < 1 && rng.chance(1 - smart) ? rng.f() : 1); if (v > bv) { bv = v; b = co; } } return { co: b, v: bv }; };
  const reward = r => {
    if (r === 'lens') { const o = GL.lensPool(run, 3, rng); if (run.lenses.length < GL.slots(run) || o.includes('hyper')) run.lenses.push({ id: pickLens(o) }); else run.coins += 3; }
    if (r === 'chart') { const f = rng.sample(GL.figIds.slice(1), 3); run.charts[f[0]] = (run.charts[f[0]] || 0) + 1; }
    if (r === 'coins') run.coins += 9;
    if (r === 'oil') for (let i = 0; i < 2 && run.oils.length < 3; i++) run.oils.push(rng.pick(['midnight', 'ghee']));
    if (r === 'glaze') rng.pick(run.deck).fx = rng.pick(Object.keys(GL.GLAZE));
    if (r === 'room') run.deck.push({ id: GL.newRooms(run, 1, rng)[0] });
    if (r === 'flame') run.flames++;
  };
  // judge a lens by how much it lifts typical hands
  const pickLens = ids => { let b = ids[0], bv = -1; for (const id of ids) { let v = 0; const t = { ...run, lenses: [...run.lenses, { id }], hand: [], last: { foc: 10, total: 100 }, lumSum: 100, lumN: 1 }; for (let k = 0; k < 6; k++) { const cs = rng.sample(run.deck.map((_, i) => i), 3).map(card); v += Math.log(1 + GL.tally(t, cs, 0, rng).total); } if (GL.LENS[id].strike || GL.LENS[id].forgive || GL.LENS[id].extra) v += 1.2; if (v > bv) { bv = v; b = id; } } return b; };
  while (run.floor <= T.floors) {
    const doors = run.door < 2 ? GL.doorsFor(run, rng) : [{ r: [] }];
    let d = doors.find(x => x.r[0] === 'lens' && !x.curse) || doors[0], retry = false;
    for (;;) {
      GL.startDoor(run, { ...d, retry }, rng);
      while (run.score < run.target && GL.leftOver(run) > 0) {
        let b = best();
        const need = (run.target - run.score) / GL.leftOver(run);
        while (run.redraws > 0 && b.v < need && run.hand.length > 2) { const keep = b.co.map(k => run.hand[k]); const out = run.hand.filter(i => !keep.includes(i)); if (!out.length) break; GL.redraw(run, out, rng); b = best(); }
        if (GL.leftOver(run) === 1 && run.oils.length) { const o = run.oils.pop(); if (o === 'midnight') run.more++; else run.boost = 2; }
        const picks = b.co.map(k => run.hand[k]), cs = picks.map(card), lit = [];
        let miss = 0;
        for (const c of cs) { let ok = spark(c); if (!ok && !run.forgiven && (GL.stat(run, 'forgive') || run.calling === 'archivist')) { run.forgiven = true; ok = true; } if (ok) lit.push({ ...c, speed: rng.f() }); else miss++; }
        run.hand = run.hand.filter(i => !picks.includes(i));
        const res = GL.tally(run, lit, miss, rng);
        GL.settle(run, lit, miss, res);
        log.lights++;
        if (miss && GL.stat(run, 'refund') && !run.refunded) { run.refunded = true; run.used--; }
        if (run.score < run.target && GL.leftOver(run) === 0 && GL.stat(run, 'extra') && !run.scaled) { run.scaled = true; run.more++; }
        run.table = picks; GL.stir(run, rng); GL.deal(run, rng); run.table = [];
      }
      log.ratio.push([run.floor, run.door, run.score / run.target, run.used]);
      if (run.score >= run.target) break;
      if (--run.flames <= 0) return { win: false, floor: run.floor, door: run.door, ...log, run };
      retry = true;
    }
    log.doors++;
    run.coins += GL.payout(run).sum;
    run.reward.forEach(reward);
    if (run.door === 2) {
      for (let k = 0; k < 3; k++) for (const o of GL.stock(run, rng)) if (o.cost <= run.coins) {
        if (o.k === 'lens') { if (run.lenses.length < GL.slots(run)) { run.lenses.push({ id: o.id }); run.coins -= o.cost; } else if (o.cost >= 6 && rng.chance(0.3)) { run.lenses[rng.i(run.lenses.length)] = { id: o.id }; run.coins -= o.cost; } } else if (o.k === 'chart' && (run.lenses.length > 2)) { run.charts[o.id] = (run.charts[o.id] || 0) + 1; run.coins -= o.cost; } else if (o.k === 'oil' && run.oils.length < 2) { run.oils.push(rng.pick(['midnight', 'ghee'])); run.coins -= o.cost; }
      }
      run.floor++; run.door = 0;
    } else run.door++;
  }
  return { win: true, floor: T.floors, door: 2, ...log, run };
}

if (process.argv[1] === import.meta.filename) {
  const N = +(process.argv[2] || 200), tiers = process.argv[3] && process.argv[3] !== 'all' ? [process.argv[3]] : Object.keys(GL.TIER), accs = process.argv.slice(4).map(Number);
  for (const tier of tiers) for (const acc of accs.length ? accs : [0.6, 0.75, 0.88]) {
    let wins = 0, lights = 0, sparks = 0; const die = {}, by = {}, used = {};
    for (let i = 0; i < N; i++) {
      const r = play({ acc, tier, lv: acc > 0.7 ? 3 : 0, seed: `${tier}${acc}${i}` });
      wins += r.win; lights += r.lights; sparks += r.sparks;
      if (!r.win) { const k = `${r.floor}.${r.door + 1}`; die[k] = (die[k] || 0) + 1; }
      for (const [f, d, q, u] of r.ratio) { const k = `${f}.${d + 1}`; (by[k] = by[k] || []).push(q); (used[k] = used[k] || []).push(u); }
    }
    const med = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)], pass = a => a.filter(x => x >= 1).length / a.length;
    console.log(`${tier} acc ${acc}: win ${(100 * wins / N).toFixed(0)}%  sparks ${(sparks / N).toFixed(0)}  lightings ${(lights / N).toFixed(0)}  lost at ${Object.entries(die).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}:${v}`).join(' ')}`);
    console.log('   ' + Object.keys(by).sort().map(k => `${k} ${Math.round(100 * pass(by[k]))}% x${med(by[k]).toFixed(1)}`).join(' | '));
  }
}
export { GL };
