// Eigenlens: turn an arrow until the matrix can only stretch it.
(function (GL) {
  const { h, rich } = GL;
  const eig = ([a, b, c, d]) => { const t = a + d, D = a * d - b * c, q = t * t - 4 * D; if (q < -1e-9) return []; const s = Math.sqrt(Math.max(0, q)), out = []; for (const l of s < 1e-9 ? [t / 2] : [(t + s) / 2, (t - s) / 2]) { const v = Math.abs(b) > 1e-9 ? [b, l - a] : Math.abs(c) > 1e-9 ? [l - d, c] : Math.abs(a - l) < 1e-9 ? [1, 0] : [0, 1], n = Math.hypot(...v); out.push({ l, a: Math.atan2(v[1] / n, v[0] / n) }); } return out; };
  const L = [
    { name: 'Two stubborn arrows', m: [2, 0, 0, 1], why: 'A diagonal matrix stretches along the axes. Its eigenvalues stand on the diagonal.' },
    { name: 'A mirror of itself', m: [2, 1, 1, 2], why: 'A symmetric matrix always has real eigenvalues, and its eigenvectors are perpendicular. PCA lives on this fact.' },
    { name: 'Not square to each other', m: [1, 2, 0.5, 1], show: '1 & 2 \\\\ 1/2 & 1', why: 'Eigenvalues 2 and 0. The second arrow is crushed to nothing: a zero eigenvalue means the determinant is zero.' },
    { name: 'Turned around', m: [1, 1, 1, -0.5], show: '1 & 1 \\\\ 1 & -1/2', why: 'One arrow comes back pointing the other way. That is a negative eigenvalue, and it is still an eigenvector: the line has not moved.' },
    { name: 'The shear', m: [1, 1, 0, 1], why: 'The eigenvalue 1 is repeated, but there is only one direction for it. Such a matrix cannot be diagonalized.' },
    { name: 'The turn', m: [0, -1, 1, 0], why: 'A quarter turn moves every direction. The eigenvalues are $\\pm i$: no real eigenvector exists.' },
    { name: 'Compute, then aim', m: [2.5, 2, 0.5, 1], blind: 1, show: '5 & 4 \\\\ 1 & 2', scale: 2, why: 'For $\\lambda = 6$ solve $(A - 6I)v = 0$: $v = (4, 1)$. For $\\lambda = 1$: $v = (1, -1)$. Their sum is the trace, 7, and their product the determinant, 6.' },
    { name: 'Aim in the dark', m: [2, 0.5, 1, 1.5], blind: 1, show: '4 & 1 \\\\ 2 & 3', scale: 2, why: 'Trace 7, determinant 10, so $\\lambda = 5$ and $2$, with $v = (1, 1)$ and $(1, -2)$. Two sums, no determinant expansion needed.' },
  ];
  GL.chamber({
    id: 'eigenlens', wing: 'ma', name: 'Eigenlens', say: 'A matrix twists every arrow you give it. Almost every arrow. Find the ones it cannot turn.', rooms: ['ma/eigen', 'ma/eigenvec', 'ma/complex'],
    how: 'Drag the ivory arrow $v$ around the circle. The coloured arrow is $Av$. Where both lie on **one line**, you have an eigenvector: lock it. When you have found every direction there is, say so. Some matrices have one, some have none.',
    art: '<circle cx="50" cy="54" r="24"/><ellipse class="h" cx="50" cy="54" rx="42" ry="14" transform="rotate(-38 50 54)" fill="none"/><path d="M50 54L66 41M58 40l9 0-1 9"/><path class="h" d="M50 54L84 27"/>',
    levels: L,
    play(host, lv, api) {
      const A = lv.m, E = eig(A), found = []; let th = 0.9, slips = 0; const S = 62, C = 200, note = h('p.goal', { 'aria-live': 'polite', style: { 'min-height': '3em' } }), svg = GL.s('svg', { class: 'fig', viewBox: '0 0 400 400', style: 'max-height:62vh;cursor:grab' });
      const im = t => [A[0] * Math.cos(t) + A[1] * Math.sin(t), A[2] * Math.cos(t) + A[3] * Math.sin(t)], pt = v => `${(C + v[0] * S).toFixed(1)} ${(C - v[1] * S).toFixed(1)}`, gap = t => { const w = im(t), n = Math.hypot(...w); return n < 1e-6 ? 0 : Math.abs(Math.cos(t) * w[1] - Math.sin(t) * w[0]) / n; }, near = (a, b) => { const d = Math.abs(((a - b) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); return d; };
      const fmt = x => String(Math.round(x * 100) / 100).replace('-', '−'), vec = a => { const c = Math.cos(a), s = Math.sin(a); for (let k = 1; k <= 6; k++) for (const [p, q] of [[k * Math.sign(c || 1), (k * s) / Math.abs(c)], [(k * c) / Math.abs(s), k * Math.sign(s || 1)]]) if (isFinite(p) && isFinite(q) && Math.abs(p - Math.round(p)) < 0.02 && Math.abs(q - Math.round(q)) < 0.02) return `(${Math.round(p)}, ${Math.round(q)})`; return `(${c.toFixed(2)}, ${s.toFixed(2)})`; };
      function draw() {
        const w = im(th), hit = gap(th) < 0.035 && !lv.blind; svg.replaceChildren(); const p = (d, st) => svg.append(GL.s('path', { d, style: `fill:none;stroke-linecap:round;${st}` }));
        for (let i = -3; i <= 3; i++) p(`M${C + i * S} 8V392M8 ${C + i * S}H392`, `stroke:#8fb0ac;opacity:${i ? 0.13 : 0.4};stroke-width:1.2`);
        p(`M${pt([1, 0])}${Array.from({ length: 73 }, (_, i) => `L${pt([Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)])}`).join('')}`, 'stroke:#f3e8d0;opacity:.55;stroke-width:1.5'); if (!lv.blind) p(`M${pt(im(0))}${Array.from({ length: 73 }, (_, i) => `L${pt(im((i * Math.PI) / 36))}`).join('')}`, 'stroke:var(--hue);opacity:.6;stroke-width:1.5;stroke-dasharray:4 5');
        found.forEach(f => p(`M${pt([3.1 * Math.cos(f.a), 3.1 * Math.sin(f.a)])}L${pt([-3.1 * Math.cos(f.a), -3.1 * Math.sin(f.a)])}`, 'stroke:#ffd98a;stroke-width:3;opacity:.8'));
        if (!lv.blind || api.over) { p(`M${C} ${C}L${pt(w)}`, `stroke:${hit ? '#fff3cc' : 'var(--hue)'};stroke-width:${hit ? 9 : 6}`); svg.append(GL.s('circle', { cx: C + w[0] * S, cy: C - w[1] * S, r: hit ? 10 : 7, style: `fill:${hit ? '#fff3cc' : 'var(--hue)'}` })); }
        const v = [Math.cos(th), Math.sin(th)]; p(`M${C} ${C}L${pt(v)}`, 'stroke:#f3e8d0;stroke-width:4'); svg.append(GL.s('circle', { cx: C + v[0] * S, cy: C - v[1] * S, r: 13, style: 'fill:#f3e8d0;stroke:#0b2024;stroke-width:3' })); if (hit !== draw.hit && hit) GL.snd('focus'); draw.hit = hit;
      }
      function lock() { if (api.over) return; const e = E.find(x => near(x.a, th) < (lv.blind ? 0.055 : 0.05)); if (!e) { slips++; GL.snd('bad'); note.innerHTML = rich(lv.blind ? 'Not that line. The matrix would turn it.' : 'The two arrows are not on one line yet.'); return; } if (found.includes(e)) { note.textContent = 'You already have that line. Any length, either way round, is the same eigenvector.'; return; } found.push(e); th = near(e.a, th) === Math.abs(e.a - th) ? e.a : th; GL.snd('light'); GL.fx.burst(svg, api.hue, 26); note.innerHTML = rich(`Locked: along **${vec(e.a)}** the matrix only stretches, by $\\lambda$ = **${fmt(e.l * (lv.scale || 1))}**.`); draw(); }
      function none() { if (api.over) return; if (found.length < E.length) { slips++; GL.snd('bad'); note.textContent = found.length ? 'There is another one.' : 'There is at least one. Go all the way round.'; return; } api.win(3 - slips, `${found.length ? `$\\lambda$ = ${found.map(f => fmt(f.l * (lv.scale || 1))).join(' and ')}. ` : ''}${lv.why}`); draw(); }
      const aim = e => { const b = svg.getBoundingClientRect(); th = Math.atan2(-(e.clientY - b.top - b.height / 2), e.clientX - b.left - b.width / 2); draw(); }; svg.style.touchAction = 'none';
      svg.addEventListener('pointerdown', e => { if (api.over) return; svg.setPointerCapture(e.pointerId); aim(e); svg.onpointermove = aim; svg.onpointerup = svg.onpointercancel = () => (svg.onpointermove = null); });
      api.key(k => (k === 'ArrowLeft' || k === 'ArrowUp' ? ((th += 0.03), draw(), true) : k === 'ArrowRight' || k === 'ArrowDown' ? ((th -= 0.03), draw(), true) : k === 'Enter' && document.activeElement === document.body ? (lock(), true) : false));
      const m = lv.show || `${A[0]} & ${A[1]} \\\\ ${A[2]} & ${A[3]}`; host.append(h('div.two', null, svg, h('div.col', null, h('p.goal', { style: { 'font-size': '26px' }, html: rich(`$A = \\begin{bmatrix} ${m} \\end{bmatrix}$`) }), lv.blind ? h('p.sub', null, `The image is hidden now. Work out the direction, then aim.${lv.scale ? '' : ''}`) : '', h('div.rowx', null, GL.btn('Lock this direction', lock, 'main'), GL.btn('There are no more', none, 'quiet')), note))); note.textContent = lv.blind ? '' : 'Drag the ivory arrow until both arrows lie on one line.'; draw();
      api.solve = () => { E.forEach(e => { th = e.a; draw(); lock(); }); none(); };
    },
  });
})(globalThis.GL);
