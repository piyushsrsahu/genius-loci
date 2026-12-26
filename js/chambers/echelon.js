// Echelon: row reduction as a puzzle, with exact fractions.
(function (GL) {
  const { h, rich } = GL;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a)), fr = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const add = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), mul = (a, b) => fr(a[0] * b[0], a[1] * b[1]), zero = a => a[0] === 0, str = a => `${a[0] < 0 ? '−' : ''}${Math.abs(a[0])}${a[1] > 1 ? `/${a[1]}` : ''}`;
  const run = (M, [t, i, j, k]) => { M = M.map(r => r.slice()); if (t === 'swap') [M[i], M[j]] = [M[j], M[i]]; else if (t === 'scale') M[i] = M[i].map(x => mul(x, k)); else M[i] = M[i].map((x, c) => add(x, mul(k, M[j][c]))); return M; };
  const undoOf = ([t, i, j, k]) => (t === 'swap' ? [t, i, j] : t === 'scale' ? [t, i, j, fr(k[1], k[0])] : [t, i, j, fr(-k[0], k[1])]);
  const isEch = M => { let last = -1, dead = false; for (const r of M) { const p = r.findIndex(x => !zero(x)); if (p < 0) { dead = true; continue; } if (dead || p <= last) return false; last = p; } return true; }, isId = (M, n) => M.every((r, i) => r.slice(0, n).every((x, j) => x[0] === (i === j ? 1 : 0) && x[1] === 1));
  const rank = M => M.filter(r => r.some(x => !zero(x))).length;
  const L = [{ name: 'One zero', r: 2, c: 3, rk: 2 }, { name: 'A staircase', r: 3, c: 3, rk: 3 }, { name: 'The row that vanishes', r: 3, c: 4, rk: 2 }, { name: 'Two unknowns', n: 2, b: 1, up: 1, sc: 1, rooms: ['ma/systems'] }, { name: 'Three unknowns', n: 3, b: 1, up: 2, rooms: ['ma/systems'] }, { name: 'Four by four', r: 4, c: 4, rk: 3 }, { name: 'The inverse', n: 2, inv: 1, up: 1, sc: 1, rooms: ['ma/inverse'] }, { name: 'The great inverse', n: 3, inv: 1, up: 2, rooms: ['ma/inverse'] }];
  GL.chamber({
    id: 'echelon', wing: 'ma', name: 'Echelon', say: 'A matrix is a locked staircase. Three kinds of move open it. Waste none.', rooms: ['ma/rank', 'ma/inverse', 'ma/systems'],
    how: 'Tap the row you want to **use**, then the row you want to **change**. Choose how many times to add it, watch the preview, and commit. Tap a row twice to multiply or divide it. **Echelon form**: each row starts further right than the one above, and empty rows sink to the bottom.',
    art: '<path d="M22 14H12v72h10M78 14h10v72H78"/><path class="h" d="M24 26h18v18h16v18h18v14"/><circle class="w" cx="32" cy="36" r="0"/><text x="33" y="42">1</text><text x="50" y="60">1</text><text x="67" y="78">1</text>',
    levels: L,
    play(host, lv, api) {
      const R = api.r, nz = m => { let k; do k = R.int(-m, m); while (!k); return k; }; let M, ops, aug = 0;
      for (let t = 0; t < 900; t++) {
        ops = [];
        if (lv.n) { const n = lv.n; M = Array.from({ length: n }, (_, i) => [...Array(n).keys()].map(j => fr(i === j ? 1 : 0)).concat(lv.b ? [fr(nz(4))] : [])); aug = n; for (let i = 0, k = 0; i < n && k < lv.up; i++) for (let j = n - 1; j > i && k < lv.up; j--, k++) ops.push(['add', i, j, fr(nz(2))]); if (lv.sc) ops.push(['scale', n - 1, 0, fr(R.pick([2, 3, -2]))]); for (let j = n - 2; j >= 0; j--) for (let i = n - 1; i > j; i--) ops.push(['add', i, j, fr(nz(3))]); } else {
          M = Array.from({ length: lv.r }, (_, i) => Array.from({ length: lv.c }, (_, j) => fr(i >= lv.rk || j < i ? 0 : j === i ? R.pick([1, 1, 2, -1]) : R.int(-3, 3)))); for (let j = Math.min(lv.rk, lv.r - 1) - 1; j >= 0; j--) for (let i = lv.r - 1; i > j; i--) ops.push(['add', i, j, fr(nz(3))]); }
        ops.forEach(o => (M = run(M, o))); if (M.flat().every(x => Math.abs(x[0]) <= 12)) break;
      }
      if (lv.inv) M = M.map((r, i) => [...r, ...M.map((_, j) => fr(i === j ? 1 : 0))]);
      const par = ops.length, done = () => (lv.n ? isId(M, lv.n) : isEch(M)), cols = M[0].length; let src = null, dst = null, k = 1, hist = [], moves = 0;
      const grid = h('div.panel', { style: { display: 'grid', gap: '7px', 'justify-content': 'center' } }), desk = h('div.panel', { style: { display: 'grid', gap: '12px', 'min-height': '176px', 'align-content': 'start' } });
      const cell = (x, c, gold) => h('span', { style: { 'text-align': 'center', font: '400 clamp(19px,2.6vw,33px)/1 var(--title)', color: gold ? '#ffe09a' : zero(x) ? 'rgba(243,232,208,.34)' : '', 'border-left': aug && c === aug ? '1.5px solid var(--gold)' : '0' } }, str(x));
      const row = (r, i, o = {}) => h(o.ghost ? 'div' : 'button', { onclick: o.ghost ? null : () => tap(i), 'aria-label': `row ${i + 1}`, style: { display: 'grid', 'grid-template-columns': `34px repeat(${cols}, minmax(${cols > 5 ? 40 : 52}px, ${cols > 5 ? 74 : 98}px))`, 'align-items': 'center', padding: o.ghost ? '0 4px' : '13px 4px', 'border-radius': '9px', background: o.ghost ? 'none' : src === i ? 'color-mix(in srgb, var(--hue) 38%, #143b41)' : dst === i ? 'rgba(48,104,110,.9)' : 'rgba(20,58,64,.72)' } }, h('span', { style: { color: 'var(--mist)', 'font-size': '14px' } }, o.ghost ? '' : `R${i + 1}`), r.map((x, c) => cell(x, c, o.ghost)));
      function tap(i) { if (api.over) return; GL.snd('focus'); if (src == null) src = i; else if (dst != null) { src = i; dst = null; } else { dst = i; k = -1; } draw(); }
      function go(op) { hist.push(M); M = run(M, op); moves++; src = dst = null; GL.snd(op[0] === 'swap' ? 'flip' : 'place', moves); draw(); if (done()) api.win(moves <= par ? 3 : moves <= par + 2 ? 2 : 1, `${moves} ${moves === 1 ? 'move' : 'moves'}, and the path I had in mind takes ${par}. ${lv.inv ? 'What stands on the right is the inverse: the moves that turn $A$ into $I$ turn $I$ into $A^{-1}$.' : lv.n ? 'Read the answer off the last column.' : `The rank is the number of rows that are left: **${rank(M)}**. Row moves never change it.`}`); }
      function draw() {
        const two = src != null && dst != null && src !== dst, pre = two ? run(M, ['add', dst, src, fr(k)])[dst] : null;
        grid.replaceChildren(...M.flatMap((r, i) => [row(r, i), two && i === dst ? row(pre, i, { ghost: true }) : ''])); const st = d => h('button.btn.quiet', { 'aria-label': d > 0 ? 'more' : 'less', onclick: () => { k += d; if (!k) k += d; GL.snd('tick'); draw(); }, style: { 'min-width': '52px', 'font-size': '22px' } }, d > 0 ? '+' : '−');
        if (src == null) desk.replaceChildren(h('p.goal', null, lv.n ? 'Turn the left block into the identity matrix.' : 'Bring it to echelon form.'), h('p.sub', null, `Tap the row you want to use. ${moves} of ${par} moves so far.`), GL.btn('Undo', () => { if (hist.length && !api.over) { M = hist.pop(); moves--; draw(); } }, 'quiet small'));
        else if (dst == null) desk.replaceChildren(h('p.goal', null, `Using R${src + 1}. Now tap the row to change.`), h('p.sub', null, `Tap R${src + 1} again to multiply or divide it.`));
        else if (two) desk.replaceChildren(h('p.goal', { style: { font: '400 25px var(--title)' } }, `R${dst + 1} ← R${dst + 1} ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)} R${src + 1}`), h('div.rowx', null, st(-1), h('b', { style: { font: '400 30px var(--title)', 'min-width': '52px', 'text-align': 'center' } }, String(k).replace('-', '−')), st(1), h('button.btn.main', { onclick: () => go(['add', dst, src, fr(k)]) }, 'Do it'), GL.btn('Swap them', () => go(['swap', src, dst]), 'quiet')));
        else { const p = M[src].find(x => !zero(x)) || fr(1), opt = [[fr(p[1], p[0]), `÷ ${str(p)}, its first number`], [fr(-1), '× −1'], [fr(2), '× 2'], [fr(3), '× 3'], [fr(1, 2), '÷ 2'], [fr(1, 3), '÷ 3']]; desk.replaceChildren(h('p.goal', null, `Multiply or divide R${src + 1}`), h('div.rowx', null, opt.map(([f, t]) => h('button.btn.quiet.small', { onclick: () => go(['scale', src, 0, f]) }, t)))); }
      }
      host.append(h('div.two', null, grid, desk)); draw(); api.key(x => (dst != null && src !== dst && (x === '+' || x === '=') ? (k += k === -1 ? 2 : 1, draw(), true) : dst != null && src !== dst && x === '-' ? (k -= k === 1 ? 2 : 1, draw(), true) : false));
      api.solve = () => ops.slice().reverse().map(undoOf).forEach(o => { if (!api.over) go(o); });
    },
  });
})(globalThis.GL);
