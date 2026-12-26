// The Slicer: change the order of integration and see your limits draw themselves.
(function (GL) {
  const { h, rich } = GL;
  const moves = x => x.f(0.31) !== x.f(0.77); // a limit that depends on the other variable
  const q = Math.sqrt, c = (t, v) => ({ t, f: () => v }), Z = c('0', 0), O = c('1', 1), T2 = c('2', 2), F4 = c('4', 4), IN = c('\\infty', 6);
  const y = { t: 'y', f: v => v }, sy = { t: '\\sqrt{y}', f: v => q(Math.max(0, v)) }, y2 = { t: 'y^2', f: v => v * v }, ty = { t: '2-y', f: v => 2 - v }, oy = { t: '1-y', f: v => 1 - v }, ci = { t: '\\sqrt{1-y^2}', f: v => q(Math.max(0, 1 - v * v)) }, y4 = { t: 'y^2/4', f: v => (v * v) / 4 }, s2 = { t: '2\\sqrt{y}', f: v => 2 * q(Math.max(0, v)) };
  // given: the integral on the page; in: the same region as a test; parts: each integral as [inner low, inner high, outer low, outer high]
  const L = [
    { name: 'A triangle', given: '\\int_0^1 \\int_x^1 f\\,dy\\,dx', in: (a, b) => a >= 0 && a <= 1 && b >= a && b <= 1, box: [1.25, 1.25], ans: [[Z, y, Z, O]], pool: [Z, y, O, oy], lines: ['M0 0L1 1'], why: 'The strip used to stand up from $y = x$ to $y = 1$. Lying down, it runs from $x = 0$ to $x = y$.' },
    { name: 'The other triangle', given: '\\int_0^2 \\int_0^x f\\,dy\\,dx', in: (a, b) => a >= 0 && a <= 2 && b >= 0 && b <= a, box: [2.4, 2.4], ans: [[y, T2, Z, T2]], pool: [Z, y, T2, ty], lines: ['M0 0L2 2'], why: 'A horizontal strip enters at the line $x = y$ and leaves at the wall $x = 2$.' },
    { name: 'Between line and parabola', given: '\\int_0^1 \\int_{x^2}^{x} f\\,dy\\,dx', in: (a, b) => a >= 0 && a <= 1 && b >= a * a && b <= a, box: [1.25, 1.25], ans: [[y, sy, Z, O]], pool: [Z, y, sy, y2, O], curve: [x => x, x => x * x], why: 'Solve each curve for $x$: the line gives $x = y$, the parabola $x = \\sqrt{y}$. Between 0 and 1 the root is the larger one.' },
    { name: 'A quarter of a coin', given: '\\int_0^1 \\int_0^{\\sqrt{1-x^2}} f\\,dy\\,dx', in: (a, b) => a >= 0 && b >= 0 && a * a + b * b <= 1, box: [1.25, 1.25], ans: [[Z, ci, Z, O]], pool: [Z, y, ci, O, oy], curve: [x => q(Math.max(0, 1 - x * x))], why: 'The region is symmetric, so the new limits look exactly like the old ones.' },
    { name: 'Out to infinity', given: '\\int_0^\\infty \\int_x^\\infty \\frac{e^{-y}}{y}\\,dy\\,dx', in: (a, b) => a >= 0 && b >= a, box: [4, 4], ans: [[Z, y, Z, IN]], pool: [Z, y, O, IN], lines: ['M0 0L4 4'], why: 'In the old order $e^{-y}/y$ has no antiderivative. Swapped, the inner integral gives $y$, it cancels, and $\\int_0^\\infty e^{-y}dy = 1$. This is why anyone changes the order.' },
    { name: 'Two parabolas', given: '\\int_0^4 \\int_{x^2/4}^{2\\sqrt{x}} f\\,dy\\,dx', in: (a, b) => a >= 0 && a <= 4 && b >= (a * a) / 4 && b <= 2 * q(a), box: [4.8, 4.8], ans: [[y4, s2, Z, F4]], pool: [Z, y4, s2, y, F4], curve: [x => (x * x) / 4, x => 2 * q(Math.max(0, x))], why: 'The favourite of past papers, with $a = 1$. Each curve is the other one reflected in $y = x$.' },
    { name: 'The strip that breaks', given: '\\int_0^1 \\int_{x^2}^{2-x} f\\,dy\\,dx', in: (a, b) => a >= 0 && a <= 1 && b >= a * a && b <= 2 - a, box: [1.6, 2.4], ans: [[Z, sy, Z, O], [Z, ty, O, T2]], pool: [Z, sy, ty, O, T2, y], curve: [x => x * x, x => 2 - x], why: 'Below $y = 1$ the strip ends on the parabola, above it on the line. One ending needs one integral, so here there are two.' },
    { name: 'In circles', polar: 1, rooms: ['ma/variables'], given: '\\int_0^2 \\int_0^{\\sqrt{2x-x^2}} f\\,dy\\,dx', in: (a, b) => b >= 0 && a * a + b * b <= 2 * a, box: [2.4, 1.5], ans: [[Z, { t: '2\\cos\\theta', f: v => 2 * Math.cos(v) }, Z, c('\\pi/2', Math.PI / 2)]], pool: [Z, O, T2, { t: '2\\cos\\theta', f: v => 2 * Math.cos(v) }, { t: '\\cos\\theta', f: v => Math.cos(v) }, c('\\pi/2', Math.PI / 2), c('\\pi', Math.PI)], curve: [x => q(Math.max(0, 2 * x - x * x))], why: '$x^2 + y^2 = 2x$ becomes $r^2 = 2r\\cos\\theta$, so $r = 2\\cos\\theta$. The angle opens from the axis to $\\pi/2$. And never forget the extra $r$ in $r\\,dr\\,d\\theta$.' },
  ];
  GL.chamber({
    id: 'slicer', wing: 'ma', name: 'The Slicer', say: 'Cut the same region the other way. Choose the limits and watch them draw the slice.', rooms: ['ma/order', 'ma/double', 'ma/variables'],
    how: 'The integral on the page cuts its region into upright strips. You must cut the same region into **lying** strips: the inner limits say where a strip begins and ends, the outer ones how far the strips are stacked. Tap a gap, then a limit. Your region is painted live.',
    art: '<path d="M18 82V16M18 82h66"/><path class="h" d="M18 82C44 80 70 56 78 22L18 82"/><path d="M34 70h22M44 58h24M56 44h18"/>',
    levels: L,
    play(host, lv, api) {
      const parts = lv.ans.length, put = Array.from({ length: parts }, () => [null, null, null, null]); let at = [0, 0], slips = 0;
      const [bx, by] = lv.box, K = Math.min(330 / bx, 330 / by), X = a => 34 + a * K, Y = b => 356 - b * K, W = X(bx) + 14, svg = GL.s('svg', { class: 'fig', viewBox: `0 0 ${W} 390`, style: 'max-height:56vh' }), form = h('div.rowx', { style: { font: '400 24px var(--title)', gap: '8px 14px' } }), pool = h('div.tiles'), note = h('p.goal', { 'aria-live': 'polite' });
      const inside = (p, a, b) => { if (p.some(x => !x)) return false; const u = lv.polar ? Math.atan2(b, a) : b, v = lv.polar ? Math.hypot(a, b) : a; return u >= p[2].f() - 1e-9 && u <= p[3].f() + 1e-9 && v >= p[0].f(u) - 1e-9 && v <= p[1].f(u) + 1e-9; };
      const HU = ['var(--hue)', '#7fc7c0'];
      function draw() {
        svg.replaceChildren(); const n = 84, dx = bx / n, dy = by / n; let want = '', mine = put.map(() => '');
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = (i + 0.5) * dx, b = (j + 0.5) * dy, r = `M${X(i * dx).toFixed(1)} ${Y((j + 1) * dy).toFixed(1)}h${(dx * K + 0.7).toFixed(1)}v${(dy * K + 0.7).toFixed(1)}h-${(dx * K + 0.7).toFixed(1)}z`; if (lv.in(a, b)) want += r; put.forEach((p, k) => { if (inside(p, a, b)) mine[k] += r; }); }
        svg.append(GL.s('path', { d: want, style: 'fill:#f3e8d0;opacity:.2' }), ...mine.map((d, k) => GL.s('path', { d, style: `fill:${HU[k]};opacity:.62` })));
        const line = d => svg.append(GL.s('path', { d, style: 'fill:none;stroke:#ffeec4;stroke-width:2.4' })); (lv.curve || []).forEach(f => { let d = ''; for (let a = 0; a <= bx; a += bx / 160) { const b = f(a); if (b <= by + 0.01 && b >= 0) d += `${d ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`; } line(d); }); (lv.lines || []).forEach(s => line(s.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${X(+a)} ${Y(+b)}`)));
        svg.append(GL.s('path', { d: `M${X(0)} ${Y(by)}V${Y(0)}H${X(bx)}`, style: 'fill:none;stroke:#8fb0ac;stroke-width:1.6' }), GL.s('text', { x: X(bx) - 2, y: Y(0) + 18 }, 'x'), GL.s('text', { x: X(0) - 14, y: Y(by) + 8 }, 'y')); for (const v of [1, 2, 4]) { if (v <= bx * 0.93) svg.append(GL.s('text', { x: X(v), y: Y(0) + 18, class: 'cap' }, String(v))); if (v <= by * 0.93) svg.append(GL.s('text', { x: X(0) - 14, y: Y(v), class: 'cap' }, String(v))); }
        const slot = (p, i) => h(`button.slot${at[0] === p && at[1] === i ? '.next' : ''}${put[p][i] ? '.on' : ''}`, { 'aria-label': ['inner lower limit', 'inner upper limit', 'outer lower limit', 'outer upper limit'][i], onclick: () => { at = [p, i]; GL.snd('focus'); draw(); }, style: { 'min-width': '64px', 'min-height': '44px' }, html: put[p][i] ? rich(`$${put[p][i].t}$`) : '' });
        const pair = (p, i) => h('span', { style: { display: 'inline-grid', gap: '2px' } }, slot(p, i + 1), slot(p, i)), S = () => h('span', { style: { 'font-size': '58px', 'line-height': 1, color: '#ffe9b0' } }, '∫');
        form.replaceChildren(...put.flatMap((x, p) => [p ? h('span', null, '+') : '', h('span', { style: { display: 'inline-flex', 'align-items': 'center', gap: '4px' } }, S(), pair(p, 2), S(), pair(p, 0), h('span', { html: rich(lv.polar ? '$f\\,r\\,dr\\,d\\theta$' : '$f\\,dx\\,dy$') }))]));
        pool.replaceChildren(...lv.pool.map(t => h('button.tile', { onclick: () => { if (api.over) return; put[at[0]][at[1]] = t; GL.snd('place'); const e = put.flatMap((x, p) => x.map((v, i) => (v ? null : [p, i]))).find(Boolean); if (e) at = e; draw(); }, html: rich(`$${t.t}$`) })));
      }
      function check() {
        if (api.over) return; if (put.flat().some(x => !x)) { note.textContent = 'Fill every limit first.'; return; }
        let bad = 0, twice = 0, all = 0; for (let i = 0; i < 120; i++) for (let j = 0; j < 120; j++) { const a = ((i + 0.5) * bx) / 120, b = ((j + 0.5) * by) / 120, w = lv.in(a, b), m = put.filter(p => inside(p, a, b)).length; if (w) all++; if (w !== m > 0) bad++; if (m > 1) twice++; }
        if (bad < all * 0.03 && twice < all * 0.03 && !put.some(p => p.slice(2).some(moves))) return api.win(3 - slips, lv.why);
        slips++; GL.snd('bad'); GL.fx.shake(4); note.innerHTML = rich(put.some(p => p.slice(2).some(moves)) ? 'The outer limits must be plain numbers. Only the inner ones may depend on the other variable.' : 'Your painted region does not match the pale one. Follow one strip from its entry to its exit.');
      }
      host.append(h('div.two', null, svg, h('div.col', null, h('p.goal', { style: { 'font-size': '25px' }, html: rich(`$${lv.given}$`) }), h('p.sub', null, lv.polar ? 'Write it in polar form.' : parts > 1 ? 'Change the order. This one needs two integrals.' : 'Change the order of integration.'), form, pool, h('div.rowx', null, GL.btn('Check', check, 'main')), note))); draw();
      api.solve = () => { lv.ans.forEach((p, i) => p.forEach((x, j) => (put[i][j] = lv.pool.find(t => t.t === x.t)))); draw(); check(); };
    },
  });
})(globalThis.GL);
