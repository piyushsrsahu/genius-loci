// The rules of a night run: figures, lenses, oils, guardians, callings. No screen code here, so tools/sim.mjs can play it.
(function (GL) {
  // ---- figures: what the solved cards make together ---------------------------
  GL.FIG = {
    glint: { name: 'Glint', how: 'Any cards at all', lum: 10, foc: 1, up: [10, 1] },
    pair: { name: 'Pair', how: 'Two from one wing', lum: 20, foc: 2, up: [15, 1] },
    thread: { name: 'Thread', how: 'Two linked rooms', lum: 30, foc: 3, up: [15, 2] },
    triad: { name: 'Triad', how: 'Three from one wing', lum: 40, foc: 3, up: [20, 2] },
    storey: { name: 'Storey', how: 'Three from one floor', lum: 55, foc: 4, up: [25, 2] },
    bridge: { name: 'Bridge', how: 'Two linked rooms, different wings', lum: 60, foc: 5, up: [25, 3] },
    path: { name: 'Path', how: 'Three rooms joined by links', lum: 80, foc: 6, up: [30, 3] },
    white: { name: 'White Light', how: 'Three wings, all joined by links', lum: 120, foc: 9, up: [45, 4] },
  };
  const FIGS = Object.keys(GL.FIG);
  GL.linked = (a, b) => a.id !== b.id && (a.fx === 'mirror' || b.fx === 'mirror' || GL.rooms[a.id].links.has(b.id));
  GL.figBase = (run, f) => { const F = GL.FIG[f], n = ((run.charts || {})[f] || 0) + (run.calling === 'geometer' ? 1 : 0); return { lum: F.lum + F.up[0] * n, foc: F.foc + F.up[1] * n, n: n + 1 }; };
  GL.figure = (run, cards) => {
    const R = cards.map(c => GL.rooms[c.id]), can = ['glint'], n = cards.length;
    let links = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const same = R[i].wing === R[j].wing, l = GL.linked(cards[i], cards[j]);
      if (same) can.push('pair');
      if (l) { links++; can.push(same ? 'thread' : 'bridge'); }
    }
    if (n === 3) {
      const w = new Set(R.map(r => r.wing)).size;
      if (w === 1) can.push('triad');
      if (w === 1 && new Set(R.map(r => r.floor)).size === 1) can.push('storey');
      if (links >= 2) can.push(w === 3 ? 'white' : 'path');
    }
    let best = 'glint', bv = -1;
    for (const f of new Set(can)) { const b = GL.figBase(run, f), v = b.lum * b.foc + b.lum; if (v > bv) { bv = v; best = f; } }
    return { id: best, links, ...GL.figBase(run, best) };
  };

  // ---- lenses --------------------------------------------------------------------
  // rarity 1 common, 2 uncommon, 3 rare, 4 legendary. x is the lens's own memory.
  const LENS = GL.LENS = {};
  const add = (wing, id, name, rar, say, idea, o = {}) => { LENS[id] = { id, wing, name, rar, say, idea, cost: [0, 4, 6, 8, 12][rar], ...o }; };
  const wings = c => new Set(c.lit.map(k => GL.rooms[k.id].wing)).size;

  add('al', 'greedy', 'Greedy Choice', 1, 'Your brightest card counts twice.', 'Greedy algorithms grab the best thing in reach and never look back.', { hand: c => c.lum(Math.max(...c.lit.map(k => k.lum))) });
  add('al', 'dnc', 'Divide and Conquer', 1, 'Exactly two cards solved: x2 focus.', 'Split in two, solve both halves, combine.', { hand: c => c.lit.length === 2 && c.mul(2) });
  add('al', 'pivot', 'Random Pivot', 1, 'Adds a random 0 to 24 focus.', 'A random pivot makes quicksort fast on average, whatever the input.', { hand: c => c.foc(c.rng.int(0, 24)) });
  add('al', 'heapify', 'Heapify', 1, '+2 focus for every pip on the cards you solve.', 'In a heap the big things float to the top.', { hand: c => c.foc(2 * c.lit.reduce((s, k) => s + k.v, 0)) });
  add('al', 'backtrack', 'Backtracking', 1, 'Once per door, a lighting with a miss is not spent.', 'Hit a dead end, step back, try the next branch.', { refund: true });
  add('al', 'doubling', 'Amortized Doubling', 2, 'Holds focus, starting at 3. Doubles after 4, 8, 16, 32, 64 solved cards.', 'A full array doubles. Each push is still O(1) on average.', { now: L => `+${3 * 2 ** Math.max(0, Math.floor(Math.log2(Math.max(1, (L.x || 0) / 2))))}`, hand: (c, L) => c.foc(3 * 2 ** Math.max(0, Math.floor(Math.log2(Math.max(1, (L.x || 0) / 2))))), after: (c, L) => { L.x = (L.x || 0) + c.lit.length; } });
  add('al', 'fib', 'Fibonacci Heap', 3, 'Every clean lighting adds the next Fibonacci number of focus: 1, 2, 3, 5, 8, 13. A miss starts it over.', 'Tree sizes in this heap grow at least as fast as Fibonacci numbers.', { now: L => `+${L.x || 0}`, hand: (c, L) => c.foc(L.x || 0), after: (c, L) => { if (c.missed) { if (!c.safe) { L.x = 0; L.y = 1; } } else { const a = L.x || 0, b = L.y || 1; L.x = Math.min(a + b, 987); L.y = Math.max(1, a); } } });
  add('al', 'memo', 'Memoization', 3, 'If your first card was already solved tonight, it answers itself.', 'Never solve the same subproblem twice.', { memo: true });

  add('db', 'atom', 'Atomicity', 2, 'All or nothing. No misses: x2 focus. Any miss: this lighting scores zero.', 'A transaction happens completely or not at all.', { hand: c => (c.missed ? c.zero() : c.mul(2)) });
  add('db', 'wal', 'Write-Ahead Log', 2, 'Your first miss at each door is rolled back and counts as solved.', 'The log reaches disk before the data, so a crash can be undone.', { forgive: true });
  add('db', 'twopl', 'Two-Phase Locking', 2, 'Growing phase: +18 focus on your first two lightings at a door. Shrinking phase: nothing.', 'Take all your locks, then release them. Never the other way round.', { hand: c => c.used < 2 && c.foc(18) });
  add('db', 'join', 'Natural Join', 2, 'Two solved rooms are linked: x1.75 focus.', 'Rows meet wherever their common columns agree.', { hand: c => c.fig.links > 0 && c.mul(1.75) });
  add('db', 'cross', 'Cartesian Product', 1, '+1 focus for every pair of one solved card and one lens.', 'Every row of one table with every row of the other.', { hand: c => c.foc(c.lit.length * c.run.lenses.length) });
  add('db', 'index', 'Index', 1, '+1 redraw. Redraws look for rooms linked to your hand.', 'A B-tree finds a row without reading the whole table.', { redraws: 1, seek: true });
  add('db', 'normal', 'Normal Form', 2, 'Two or more cards, no wing repeated: x1.75 focus.', 'Store every fact once.', { hand: c => c.lit.length > 1 && wings(c) === c.lit.length && c.mul(1.75) });
  add('db', 'ckpt', 'Checkpoint', 1, 'Lose a door and the retry starts half done.', 'After a crash, replay only from the last checkpoint.', { retry: 0.5 });
  add('db', 'trigger', 'Trigger', 2, 'A room you light for the first time ever adds +3 focus for the rest of the night.', 'ON INSERT, do this. The database watches so you need not.', { now: L => `+${L.x || 0}`, hand: (c, L) => c.foc(L.x || 0), after: (c, L) => { L.x = (L.x || 0) + 3 * c.lit.filter(k => k.first).length; } });

  add('ai', 'astar', 'A* Search', 2, '+9 focus for each link between solved rooms.', 'f = g + h: what it cost so far, plus an honest guess of what is left.', { hand: c => c.foc(9 * c.fig.links) });
  add('ai', 'prune', 'Alpha-Beta', 1, 'After each lighting, the least connected card in your hand is pruned and replaced.', 'Stop reading a branch the moment it cannot change the answer.', { prune: true });
  add('ai', 'anneal', 'Simulated Annealing', 1, 'Starts at +30 focus, cools by 2 with every lighting. Guardians reheat it.', 'Hot metal explores. Cold metal settles.', { now: L => `+${L.x ?? 30}`, hand: (c, L) => c.foc(L.x ?? 30), after: (c, L) => { if (!c.safe) L.x = Math.max(0, (L.x ?? 30) - 2); }, guard: L => { L.x = 30; } });
  add('ai', 'hill', 'Hill Climbing', 2, 'A lighting that beats the one before adds +6 focus here. One that does not resets it.', 'Always step uphill. Pray it is not a local maximum.', { now: L => `+${L.x || 0}`, hand: (c, L) => c.foc(L.x || 0), after: (c, L) => { if (c.total > (c.run.last ? c.run.last.total : 0)) L.x = (L.x || 0) + 6; else if (!c.safe) L.x = 0; } });
  add('ai', 'unify', 'Unification', 3, 'Becomes whatever lens is on its right.', 'Find the substitution that makes two terms identical.', { copy: true });
  add('ai', 'prior', 'Bayesian Prior', 1, 'Adds focus equal to the memory levels of the rooms you solve, twice over.', 'What you already believe shapes what new evidence is worth.', { hand: c => c.foc(2 * c.lit.reduce((s, k) => s + (k.lv || 0), 0)) });
  add('ai', 'maximin', 'Minimax', 1, 'Your weakest solved card counts three times.', 'Assume the worst, and make the worst as good as it can be.', { hand: c => c.lum(2 * Math.min(...c.lit.map(k => k.lum))) });
  add('ai', 'epsilon', 'Epsilon-Greedy', 2, 'One lighting in four explores and gets x4 focus.', 'Mostly do what works. Sometimes try something else.', { hand: c => c.rng.chance(0.25) && c.mul(4) });

  add('da', 'bloom', 'Bloom Filter', 2, 'Strikes out one option on every choice. Its "no" is always right.', 'A Bloom filter may say "maybe" by mistake. It never says "no" by mistake.', { strike: 1 });
  add('da', 'clt', 'Central Limit', 1, 'Adds the average lumens of your lightings tonight, halved.', 'Averages of almost anything end up bell-shaped.', { hand: c => c.run.lumN && c.lum(Math.round(c.run.lumSum / c.run.lumN / 2)) });
  add('da', 'kmeans', 'K-Means', 2, 'Two or more cards, all from one wing: x1.6 focus.', 'Join the nearest centre. Move the centre. Repeat until still.', { hand: c => c.lit.length > 1 && wings(c) === 1 && c.mul(1.6) });
  add('da', 'pca', 'Principal Component', 2, 'Three cards solved: throws away the weakest one and gives x1.9 focus.', 'Keep the directions that vary most. Drop the rest.', { hand: c => { if (c.lit.length < 3) return; c.lum(-Math.min(...c.lit.map(k => k.lum))); c.mul(1.9); } });
  add('da', 'overfit', 'Overfitting', 2, '+7 focus each time in a row you light the same figure. A new figure resets it.', 'It learned the training set by heart, and nothing else.', { now: L => `+${7 * (L.x || 0)}`, hand: (c, L) => c.foc(7 * (L.y === c.fig.id || c.safe ? L.x || 0 : 0)), after: (c, L) => { L.x = L.y === c.fig.id || (c.safe && L.y) ? (L.x || 0) + 1 : 1; L.y = c.fig.id; } });
  add('da', 'dropout', 'Dropout', 2, 'Each lighting switches off one other lens at random. x2 focus.', 'Silence random neurons in training, and none of them gets lazy.', { hand: c => c.mul(2), dropout: true });
  add('da', 'boost', 'Boosting', 1, '+12 focus for each room you solve that you have missed before.', 'Each new learner studies exactly what the last ones got wrong.', { hand: c => c.foc(12 * c.lit.filter(k => k.was).length) });
  add('da', 'reservoir', 'Reservoir Sampling', 2, 'Hold one more card.', 'A fair sample from a stream whose length nobody knows.', { hold: 1 });
  add('da', 'decay', 'Decaying Window', 1, 'Adds a third of your last lighting\'s focus.', 'Old news fades by a constant factor at each tick.', { hand: c => c.run.last && c.foc(Math.round(c.run.last.foc / 3)) });

  add('cc', 'autoscale', 'Auto Scaling', 2, 'Short of the target on your last lighting? One more appears. Once per door.', 'Load goes up, machines appear. Load goes down, the bill does too.', { extra: true });
  add('cc', 'paygo', 'Pay As You Go', 2, 'Costs 1 coin per lighting. x1.8 focus.', 'Rent the supercomputer by the second.', { hand: c => c.run.coins > 0 && c.mul(1.8), after: c => { if (c.run.coins > 0) c.run.coins--; } });
  add('cc', 'elastic', 'Elasticity', 1, 'Hold one more card after each lighting. Shrinks back at the next door.', 'Capacity follows demand, in both directions.', { grow: 1 });
  add('cc', 'hyper', 'Hypervisor', 3, 'Runs two more lenses in this one slot.', 'One machine pretending, convincingly, to be several.', { slots: 2 });
  add('cc', 'reduce', 'MapReduce', 3, 'Counts the cards you solved tonight by wing. Adds the biggest count as focus.', 'Map, shuffle by key, reduce.', { now: (L, run) => `+${Math.max(0, ...Object.values(run.byWing || {}))}`, hand: c => c.foc(Math.max(0, ...Object.values(c.run.byWing || {}))) });
  add('cc', 'nines', 'Eleven Nines', 3, '+8 focus. Your other lenses never lose their charge.', 'S3 is built to lose one object in ten thousand about every ten million years.', { safe: true, hand: c => c.foc(8) });
  add('cc', 'faas', 'Cold Start', 1, 'First lighting at a door: half focus. Every other one: x1.7.', 'A serverless function sleeps until the first request wakes it.', { hand: c => c.mul(c.used ? 1.7 : 0.5) });
  add('cc', 'edge', 'Edge Cache', 1, '+6 focus for every fast answer.', 'Keep a copy close to the person asking.', { hand: c => c.foc(6 * c.lit.filter(k => k.speed > 0.5).length) });

  add('ma', 'eigen', 'Eigenvector', 2, 'Same leading wing as last time? Grows by x0.25. Turn away and it starts over.', 'Most vectors turn. A few only stretch.', { now: L => `x${(1 + 0.25 * (L.x || 0)).toFixed(2)}`, hand: (c, L) => { const w = GL.rooms[c.lit[0].id].wing; c.mul(1 + 0.25 * (L.y === w || c.safe ? (L.x || 0) + (L.y ? 1 : 0) : 0)); }, after: (c, L) => { if (!c.lit.length) return; const w = GL.rooms[c.lit[0].id].wing; L.x = L.y === w || (c.safe && L.y) ? (L.x || 0) + 1 : 0; L.y = w; } });
  add('ma', 'gradient', 'Gradient', 2, '+1 focus for every 10 lumens.', 'It always points the steepest way up.', { hand: c => c.foc(Math.floor(c.L / 10)) });
  add('ma', 'gamma', 'Gamma Function', 1, '+2, +4 or +12 focus for one, two or three solved cards.', 'Factorials, with the gaps filled in.', { hand: c => c.foc([0, 2, 4, 12][c.lit.length]) });
  add('ma', 'taylor', 'Taylor Series', 1, 'First card +15 lumens, second +30, third +60.', 'Each extra term hugs the curve a little closer.', { hand: c => c.lum([0, 15, 45, 105][c.lit.length]) });
  add('ma', 'det', 'Determinant', 3, 'Three cards from three wings: x2.5 focus. Two from the same wing: x0.6.', 'Two equal rows and the whole thing collapses to zero.', { hand: c => (wings(c) === 3 ? c.mul(2.5) : wings(c) < c.lit.length && c.mul(0.6)) });
  add('ma', 'stokes', "Stokes' Theorem", 1, '+45 lumens for every solved room at either end of its floor.', 'What happens on the boundary tells you what happens inside.', { hand: c => c.lum(45 * c.lit.filter(k => { const r = GL.rooms[k.id], f = GL.wings[r.wing].floors[r.floor - 1].rooms; return r.pos === 0 || r.pos === f.length - 1; }).length) });
  add('ma', 'integral', 'Integral', 2, '+3 lumens for every card solved tonight, and counting.', 'Small slices, added up without end.', { now: (L, run) => `+${3 * (run.solved || 0)}`, hand: c => c.lum(3 * (c.run.solved || 0)) });
  add('ma', 'lagrange', 'Lagrange Multiplier', 4, 'Makes lumens and focus equal, keeping their sum.', 'Of all rectangles with the same perimeter, the square holds the most.', { late: true, hand: c => c.level() });

  // ---- the beam: score one lighting ------------------------------------------------
  // lit: solved cards [{ id, v, speed 0..1, first, was, lv, fx }], missed: how many failed
  GL.LUM = [10, 20, 35];
  GL.tally = (run, lit, missed = 0, rng = GL.rand) => {
    const steps = [], off = new Set(run.off || []), guard = run.guard;
    let lum = 0, foc = 0, zero = false;
    const log = (who, k, v) => steps.push({ who, k, v, lum: Math.round(lum), foc: Math.round(foc * 10) / 10 });
    const fig = GL.figure(run, lit);
    lum = fig.lum; foc = fig.foc;
    log('fig', 'fig', fig.id);
    lit.forEach((k, i) => {
      k.lum = Math.round(GL.LUM[k.v - 1] * (1 + 0.5 * (k.speed || 0)) + (k.fx === 'etched' ? 40 : 0) + (k.faded ? 10 : 0));
      lum += k.lum; log(`card:${i}`, 'lum', k.lum);
      if (k.fx === 'prism') { foc *= 1.5; log(`card:${i}`, 'x', 1.5); }
    });
    const safe = run.lenses.some((l, i) => LENS[l.id].safe && !off.has(i));
    if (run.lenses.some((l, i) => LENS[l.id].dropout && !off.has(i))) {
      const other = run.lenses.map((l, i) => i).filter(i => !LENS[run.lenses[i].id].dropout && !off.has(i));
      if (other.length) { const d = rng.pick(other); off.add(d); steps.push({ who: `lens:${d}`, k: 'off', lum: Math.round(lum), foc }); }
    }
    const cold = guard === 'cold' && !run.used;
    run.lenses.forEach((l, i) => {
      let def = LENS[l.id], st = l;
      if (def.copy) { const r = run.lenses[i + 1]; if (!r) return; def = LENS[r.id]; st = { ...r }; }
      if (off.has(i) || cold || !def.hand || !lit.length) return;
      const who = `lens:${i}`;
      const c = {
        run, lit, fig, missed, rng, safe, used: run.used || 0, get L() { return lum; },
        lum(n) { if (!n) return; lum = Math.max(0, lum + n); log(who, 'lum', n); },
        foc(n) { if (!n) return; foc = Math.max(0, foc + n); log(who, 'foc', n); },
        mul(k) { if (k === 1) return; if (guard === 'singular' && k > 1) return log(who, 'no', 0); foc *= k; log(who, 'x', Math.round(k * 100) / 100); },
        level() { const m = (lum + foc) / 2; lum = foc = m; log(who, 'level', Math.round(m)); },
        zero() { zero = true; log(who, 'zero', 0); },
      };
      def.hand(c, st);
    });
    if (run.boost) { foc *= run.boost; log('oil', 'x', run.boost); }
    if (guard === 'overfitting' && lit.length && (run.figs || []).includes(fig.id)) { zero = true; log('guard', 'zero', 0); }
    const total = zero || !lit.length ? 0 : Math.round(Math.round(lum) * foc);
    return { fig, lum: Math.round(lum), foc: Math.round(foc * 10) / 10, total, steps, safe };
  };
  // What a lighting changes in the run once it has been scored
  GL.settle = (run, lit, missed, res) => {
    const c = { run, lit, missed, fig: res.fig, total: res.total, safe: res.safe };
    run.lenses.forEach(l => { const d = LENS[l.id]; if (d.after && (lit.length || missed)) d.after({ ...c }, l); });
    run.last = { total: res.total, foc: res.foc, fig: res.fig.id };
    run.solved = (run.solved || 0) + lit.length;
    run.byWing = run.byWing || {};
    lit.forEach(k => { const w = GL.rooms[k.id].wing; run.byWing[w] = (run.byWing[w] || 0) + 1; if (!run.known.includes(k.id)) run.known.push(k.id); if (k.fx === 'gold') run.coins += 2; });
    if (lit.length) { run.lumSum = (run.lumSum || 0) + res.lum; run.lumN = (run.lumN || 0) + 1; (run.figs = run.figs || []).push(res.fig.id); }
    run.used++; run.boost = 0;
    run.score += res.total;
    run.best = Math.max(run.best || 0, res.total);
    if (run.guard === 'lethe' && run.score < run.target) run.score = Math.round(run.score * 0.85);
    if (run.guard === 'nphard' && run.score < run.target) run.target = Math.round(run.target * 1.12);
  };
  GL.stat = (run, k) => run.lenses.reduce((s, l, i) => s + ((run.off || []).includes(i) ? 0 : LENS[l.id][k] === true ? 1 : LENS[l.id][k] || 0), 0);
  GL.handSize = run => 5 + (run.calling === 'skywright' ? 1 : 0) + GL.stat(run, 'hold') + GL.stat(run, 'grow') * (run.used || 0);
  GL.lightings = run => 4 + (run.calling === 'wayfarer' ? 1 : 0) + (run.more || 0);
  GL.slots = run => 5 + GL.stat({ ...run, off: [] }, 'slots');

  // ---- the rest of the cast -----------------------------------------------------------
  GL.OIL = {
    midnight: { name: 'Midnight Oil', say: 'One more lighting at this door.', hue: '#e9b44c' },
    ghee: { name: 'Ghee', say: 'x2 focus on your next lighting.', hue: '#f4dc86' },
    camphor: { name: 'Camphor', say: 'No timers for the rest of this door.', hue: '#dfeef0' },
    attar: { name: 'Attar', say: 'Swap your hand for rooms that link together.', hue: '#e58ba4' },
    mustard: { name: 'Mustard Oil', say: 'Two wrong options struck out in your next lighting.', hue: '#c9a227' },
    silver: { name: 'Quicksilver', say: 'Your next miss at this door is forgiven.', hue: '#b9c6cf' },
    turpentine: { name: 'Turpentine', say: 'Three more redraws at this door.', hue: '#8fb77a' },
  };
  GL.GLAZE = {
    gold: { name: 'Gold leaf', say: '+2 coins whenever you solve it.' },
    etched: { name: 'Etched', say: '+40 lumens.' },
    prism: { name: 'Prismatic', say: 'x1.5 focus.' },
    mirror: { name: 'Mirrored', say: 'Counts as linked to every other room.' },
  };
  GL.GUARD = {
    phantom: { name: 'The Phantom', say: 'After every lighting, one card left in your hand turns into another.', idea: 'Read the same rows twice and find new ones there: a phantom read.', from: 1 },
    starvation: { name: 'Starvation', say: 'No redraws.', idea: 'Always runnable, never chosen: a process can wait for ever.', from: 1 },
    herd: { name: 'The Thundering Herd', say: 'Timers run at half length.', idea: 'Everyone wakes at once and tramples one poor server.', from: 1 },
    wumpus: { name: 'The Wumpus', say: 'Two cards in your hand are always face down.', idea: 'You smell it. You feel the breeze. You have to infer the rest.', from: 1 },
    singular: { name: 'The Singular Matrix', say: 'Lenses that multiply do nothing.', idea: 'Determinant zero: no inverse, no way back.', from: 2 },
    deadlock: { name: 'Deadlock', say: 'Two of your lenses wait for each other. A different two each lighting.', idea: 'Each holds what the other needs.', from: 2 },
    cold: { name: 'The Cold Start', say: 'Your first lighting gets nothing from lenses.', idea: 'The first request pays for waking the machine.', from: 2 },
    nphard: { name: 'NP-Hard', say: 'The target grows by 12% after every lighting.', idea: 'Every extra city makes the tour much worse.', from: 3 },
    overfitting: { name: 'The Overfitter', say: 'Each figure scores only once.', idea: 'Memorise one answer and the next question breaks you.', from: 3 },
    examiner: { name: 'The Examiner', say: 'Every spark is exam-hard.', idea: 'Attempt all questions. Assume missing data suitably.', from: 3 },
    lethe: { name: 'Lethe', say: 'After every lighting it swallows 15% of your light.', idea: 'Without review, memory falls away fast at first, then slowly.', from: 9 },
  };
  GL.CALL = {
    archivist: { name: 'Archivist', wing: 'db', creed: 'Nothing is ever lost.', say: 'Your first miss at each door is forgiven.' },
    skywright: { name: 'Skywright', wing: 'cc', creed: 'There is always more sky.', say: 'Hold six cards, not five.' },
    geometer: { name: 'Geometer', wing: 'ma', creed: 'Everything has a shape.', say: 'Every figure starts one level higher.' },
    oracle: { name: 'Oracle', wing: 'ai', creed: 'I have seen your next move.', say: 'One wrong option is struck out on every choice.' },
    diviner: { name: 'Diviner', wing: 'da', creed: 'The river remembers.', say: 'Choose between three doors, not two.' },
    wayfarer: { name: 'Wayfarer', wing: 'al', creed: 'There is a shorter way.', say: 'One more lighting at every door.' },
  };
  GL.TIER = {
    dusk: { name: 'Dusk', say: 'Three floors, slow timers. About 15 minutes.', floors: 3, tf: 1.6, push: -0.2, k: 0.75, flames: 3 },
    midnight: { name: 'Midnight', say: 'Five floors. The real thing.', floors: 5, tf: 1.1, push: 0, k: 1, flames: 3 },
    eclipse: { name: 'Eclipse', say: 'Harder sparks, higher targets, less time.', floors: 5, tf: 0.9, push: 0.6, k: 1.7, flames: 3 },
    horizon: { name: 'Event Horizon', say: 'Exam-hard everything. Two flames. Nothing escapes.', floors: 5, tf: 0.75, push: 1.2, k: 2.5, flames: 2 },
  };
  GL.TARGET = [[150, 300, 500], [900, 1500, 2300], [2900, 4300, 6400], [8500, 12500, 19000], [26000, 38000, 55000]];
  GL.REWARD = {
    lens: { name: 'A lens', say: 'Choose one of three', icon: 'lens' }, chart: { name: 'A star chart', say: 'Raise a figure one level', icon: 'chart' },
    coins: { name: '9 coins', say: 'For the bazaar', icon: 'coin' }, oil: { name: 'Two oils', say: 'One use each', icon: 'oil' },
    glaze: { name: 'A glaze', say: 'Make one card special', icon: 'star' }, room: { name: 'A new room', say: 'Learn it, add it to your deck', icon: 'door' },
    flame: { name: 'A flame', say: 'One more life', icon: 'flame' },
  };
  GL.CURSE = {
    taller: { say: 'Target 40% higher', k: 1.4 }, windy: { say: 'Timers a third shorter', tf: 0.67 }, narrow: { say: 'One lighting fewer', more: -1 }, dry: { say: 'Only one redraw', redraws: 1 },
  };

  // ---- building a night -------------------------------------------------------------
  // The deck grows by walking along links, so good figures are always in reach.
  GL.deckFor = (wings, n, rng) => {
    const all = GL.roomIds.filter(id => wings.includes(GL.rooms[id].wing) && (GL.rooms[id].s || GL.sim)), S = GL.S.rooms, inn = new Set(all), deck = [];
    if (!all.length) return deck;
    const lit = all.filter(id => S[id] && S[id].n).length, budget = lit < 12 ? n : Math.max(3, Math.round(n * 0.3));
    let fresh = 0;
    const w = id => {
      const r = S[id];
      if (!r || !r.n) return fresh >= budget ? 0.02 : (GL.rooms[id].floor === 1 ? 1.5 : GL.rooms[id].floor === 2 ? 0.9 : 0.55) * (0.6 + 0.5 * GL.weight(id));
      return 0.5 + 3 * (1 - GL.recall(id)) + (r.m > r.n * 0.4 ? 1.4 : 0) + 0.4 * GL.weight(id);
    };
    const take = id => { deck.push(id); if (!S[id] || !S[id].n) fresh++; };
    while (deck.length < Math.min(n, all.length)) {
      const free = all.filter(id => !deck.includes(id)), used = wings.map(x => deck.filter(d => GL.rooms[d].wing === x).length);
      let at = rng.weighted(free, id => w(id) / (1 + 0.6 * used[wings.indexOf(GL.rooms[id].wing)]));
      take(at);
      for (let k = 0; k < 2 && deck.length < n; k++) {
        const next = [...GL.rooms[at].links].filter(id => inn.has(id) && !deck.includes(id));
        if (!next.length) break;
        at = rng.weighted(next, id => w(id) * (GL.rooms[id].wing !== GL.rooms[at].wing ? 2.6 : 1));
        take(at);
      }
    }
    return deck;
  };
  GL.newRun = ({ calling, tier = 'midnight', wings = GL.wingIds, seed = Math.floor(Math.random() * 1e9) }) => {
    const rng = GL.rng(seed), T = GL.TIER[tier];
    const run = { v: 1, seed, calling, tier, wings, floor: 1, door: 0, coins: 4, flames: T.flames, deck: GL.deckFor(wings, T.floors === 3 ? 13 : 16, rng).map(id => ({ id })), lenses: [], oils: [], charts: {}, known: [], solved: 0, byWing: {}, score: 0, used: 0, firsts: [], missed: [], guards: [], phase: 'choose', t0: Date.now(), secs: 0 };
    const pool = rng.shuffle(Object.keys(GL.GUARD).filter(g => g !== 'lethe'));
    for (let f = 1; f <= T.floors; f++) { const g = f === T.floors ? 'lethe' : pool.find(x => GL.GUARD[x].from <= f && !run.guards.includes(x)); run.guards.push(g); }
    return run;
  };
  GL.targetFor = (run, door = run.door, curse) => { const n = GL.TARGET[run.floor - 1][door] * GL.TIER[run.tier].k * ((GL.CURSE[curse] || {}).k || 1); const p = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
  GL.doorsFor = (run, rng = GL.rand) => {
    const n = run.calling === 'diviner' ? 3 : 2, kinds = ['lens', 'lens', 'chart', 'coins', 'oil', 'glaze', 'room', 'room'], out = [];
    if (run.flames < GL.TIER[run.tier].flames) kinds.push('flame');
    if (run.floor === 1 && run.door === 0) out.push({ r: ['lens'] });
    while (out.length < n) { const r = rng.pick(kinds); if (!out.some(d => d.r[0] === r)) out.push({ r: [r] }); }
    if (run.floor > 1 || run.door > 0) { const d = rng.pick(out); if (rng.chance(0.55)) { d.curse = rng.pick(Object.keys(GL.CURSE)); d.r.push(rng.pick(['coins', 'oil', 'chart', 'lens', 'glaze'].filter(x => x !== d.r[0]))); } }
    return out;
  };
  GL.lensPool = (run, n, rng = GL.rand) => {
    const have = new Set(run.lenses.map(l => l.id)), out = [];
    const all = Object.values(LENS).filter(l => !have.has(l.id) && (!l.late || run.floor > 2));
    while (out.length < n && out.length < all.length) { const l = rng.weighted(all.filter(x => !out.includes(x)), x => [0, 10, 6, 2.2 + run.floor * 0.4, 0.7][x.rar] * (run.wings.includes(x.wing) ? 1.4 : 1)); out.push(l); }
    return out.map(l => l.id);
  };
  GL.figIds = FIGS;

  // ---- cards in motion ----------------------------------------------------------------
  // run.deck holds every card. run.hand and run.pile hold indices into it.
  GL.cardV = (run, i) => { const d = run.deck[i], T = GL.TIER[run.tier]; return run.guard === 'examiner' ? 3 : GL.wantV(d.id, T.push + (run.floor - 1) * 0.24 + (d.up || 0)); };
  GL.cardOf = (run, i) => ({ id: run.deck[i].id, fx: run.deck[i].fx, v: GL.cardV(run, i), i });
  const drawOne = (run, rng, seek) => {
    if (!run.pile.length) { // what was just played comes back only when nothing else is left
      const rest = run.deck.map((_, i) => i).filter(i => !run.hand.includes(i)), fresh = rest.filter(i => !(run.table || []).includes(i));
      run.pile = rng.shuffle(fresh.length ? fresh : rest);
    }
    if (!run.pile.length) return null;
    let k = 0;
    if (seek && run.hand.length) { const h = run.hand.map(i => run.deck[i]), f = run.pile.findIndex(i => h.some(x => GL.linked(x, run.deck[i]))); if (f >= 0) k = f; }
    return run.pile.splice(k, 1)[0];
  };
  GL.deal = (run, rng = GL.rand, seek = false) => {
    const got = [];
    while (run.hand.length < Math.min(GL.handSize(run), run.deck.length)) { const i = drawOne(run, rng, seek); if (i == null) break; run.hand.push(i); got.push(i); }
    run.hid = run.guard === 'wumpus' ? rng.sample(run.hand, 2) : [];
    return got;
  };
  GL.redraw = (run, picks, rng = GL.rand) => { run.redraws--; run.hand = run.hand.filter(i => !picks.includes(i)); run.table = picks; const got = GL.deal(run, rng, GL.stat(run, 'seek') > 0); run.table = []; return got; };
  GL.swap = (run, i, rng = GL.rand) => { const at = run.hand.indexOf(i); run.hand.splice(at, 1); const j = drawOne(run, rng); if (j == null) { run.hand.splice(at, 0, i); return null; } run.hand.splice(at, 0, j); return j; };
  // After a lighting: guardians and lenses that touch the hand
  GL.stir = (run, rng = GL.rand) => {
    const moved = [];
    if (GL.stat(run, 'prune') && run.hand.length > 1) {
      const links = i => run.hand.filter(j => j !== i && (GL.linked(run.deck[i], run.deck[j]) || GL.rooms[run.deck[i].id].wing === GL.rooms[run.deck[j].id].wing)).length;
      moved.push(GL.swap(run, run.hand.slice().sort((a, b) => links(a) - links(b))[0], rng));
    }
    if (run.guard === 'phantom' && run.hand.length) moved.push(GL.swap(run, rng.pick(run.hand), rng));
    if (run.guard === 'deadlock') run.off = run.lenses.length > 1 ? rng.sample(run.lenses.map((_, i) => i), 2) : [];
    return moved;
  };
  GL.startDoor = (run, d, rng = GL.rand) => {
    const C = GL.CURSE[d.curse] || {}, boss = run.door === 2;
    Object.assign(run, { phase: 'play', reward: d.r, curse: d.curse || null, guard: boss ? run.guards[run.floor - 1] : null, used: 0, more: C.more || 0, figs: [], off: [], hand: [], table: [], pile: rng.shuffle(run.deck.map((_, i) => i)), forgiven: false, forgiven2: false, fell: false, refunded: false, scaled: false, still: false, quick: false, boost: 0, mustard: 0, last: run.last || null });
    run.redraws = run.guard === 'starvation' ? 0 : (C.redraws ?? 3) + GL.stat(run, 'redraws');
    run.target = GL.targetFor(run, run.door, d.curse);
    run.score = d.retry && GL.stat(run, 'retry') ? Math.round(run.target / 2) : 0;
    if (boss) { run.lenses.forEach(l => { const g = LENS[l.id].guard; if (g) g(l); }); if (run.guard === 'deadlock' && run.lenses.length > 1) run.off = rng.sample(run.lenses.map((_, i) => i), 2); }
    GL.deal(run, rng);
  };
  GL.leftOver = run => GL.lightings(run) - run.used;
  GL.payout = run => { const left = Math.max(0, GL.leftOver(run)), base = run.door === 2 ? 6 : 4, interest = Math.min(5, Math.floor(run.coins / 5)); return { base, left, interest, sum: base + left + interest }; };
  GL.timeFactor = run => GL.TIER[run.tier].tf * ((GL.CURSE[run.curse] || {}).tf || 1) * (run.guard === 'herd' ? 0.5 : 1);
  GL.strikes = run => Math.min(2, GL.stat(run, 'strike') + (run.calling === 'oracle' ? 1 : 0) + (run.mustard ? 2 : 0));
  // The offers in the bazaar
  GL.stock = (run, rng = GL.rand) => {
    const ls = GL.lensPool(run, 3, rng).map(id => ({ k: 'lens', id, cost: LENS[id].cost }));
    const f = rng.sample(FIGS.slice(1), 2).map(id => ({ k: 'chart', id, cost: 4 }));
    const o = rng.sample(Object.keys(GL.OIL), 2).map(id => ({ k: 'oil', id, cost: 3 }));
    return [...ls, ...f, ...o];
  };
  // New rooms to learn: linked to the deck if possible, so they help at once
  GL.newRooms = (run, n, rng = GL.rand) => {
    const inn = new Set(run.deck.map(d => d.id)), S = GL.S.rooms;
    const all = GL.roomIds.filter(id => !inn.has(id) && run.wings.includes(GL.rooms[id].wing) && (GL.rooms[id].s || GL.sim)), out = [];
    while (out.length < n && out.length < all.length) out.push(rng.weighted(all.filter(id => !out.includes(id)), id => { const l = [...GL.rooms[id].links].filter(x => inn.has(x)); return (0.25 + l.length + 1.5 * new Set(l.filter(x => GL.rooms[x].wing !== GL.rooms[id].wing)).size) * (S[id] && S[id].n ? 0.6 : 1) * (0.5 + 0.4 * GL.weight(id)); }));
    return out;
  };
})(globalThis.GL);
