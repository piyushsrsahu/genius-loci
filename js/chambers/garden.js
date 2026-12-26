// Cluster Garden: plant the seeds of k-means, do its work by hand, and learn where it goes wrong.
(function (GL) {
  const { h, rich } = GL;
  const W = 600, H = 420, PAL = ['#f5c26b', '#f08a78', '#8dbcf0', '#98d8a4', '#c2a1e6', '#f3e8d0'], d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const near = (p, C) => { let b = 0; C.forEach((c, i) => { if (d2(p, c) < d2(p, C[b])) b = i; }); return b; }, mean = P => ({ x: P.reduce((s, p) => s + p.x, 0) / P.length, y: P.reduce((s, p) => s + p.y, 0) / P.length }), cost = (P, C) => P.reduce((s, p) => s + d2(p, C[near(p, C)]), 0);
  const step = (P, C) => C.map((c, i) => { const m = P.filter(p => near(p, C) === i); return m.length ? mean(m) : c; });
  const run = (P, C) => { for (let i = 0; i < 60; i++) { const N = step(P, C); if (N.every((n, k) => d2(n, C[k]) < 0.01)) break; C = N; } return C; };
  const best = (P, k, r) => { let B = null, b = Infinity; for (let t = 0; t < 70; t++) { const C = [r.pick(P)]; while (C.length < k) C.push(r.weighted(P, p => d2(p, C[near(p, C)]) + 1e-6)); const F = run(P, C), v = cost(P, F); if (v < b) { b = v; B = F; } } return { C: B, v: b }; };
  const blob = (r, x, y, s, n) => Array.from({ length: n }, () => { const a = r.f() * Math.PI * 2, d = s * Math.sqrt(-2 * Math.log(1 - r.f() * 0.92)); return { x: GL.clamp(x + d * Math.cos(a), 16, W - 16), y: GL.clamp(y + d * Math.sin(a), 16, H - 16) }; });
  const L = [
    { name: 'Three beds', t: 'seed', k: 3, b: [[130, 120, 30, 16], [450, 110, 30, 16], [300, 310, 32, 16]] }, { name: 'The middle of things', t: 'mean', k: 3, b: [[150, 140, 48, 9], [440, 130, 48, 9], [320, 320, 44, 9]] }, { name: 'Changing sides', t: 'swap', k: 3, b: [[200, 160, 70, 11], [390, 160, 70, 11], [300, 300, 60, 10]] },
    { name: 'The trap', t: 'seed', k: 4, b: [[90, 100, 22, 14], [90, 320, 22, 14], [470, 160, 20, 14], [545, 250, 20, 14]] }, { name: 'On a line, as in the exam', t: 'line', n: [2, 3, 4, 10, 11, 12, 20, 25, 30], c: [3, 4] }, { name: 'How many beds?', t: 'elbow', k: 4, b: [[120, 110, 28, 14], [460, 100, 30, 14], [150, 330, 28, 14], [450, 320, 30, 14]] },
    { name: 'Six in a crowd', t: 'seed', k: 6, b: [[90, 90, 25, 10], [230, 210, 25, 10], [100, 330, 25, 10], [400, 90, 26, 10], [520, 220, 25, 10], [390, 340, 26, 10]] }, { name: 'The ring', t: 'ring', k: 2 },
  ];
  GL.chamber({
    id: 'garden', wing: 'da', name: 'Cluster Garden', say: 'Flowers grew without a plan. Plant k gardeners and let each care for the nearest ones.', rooms: ['da/kmeans', 'da/clustering'],
    how: 'k-means repeats two steps: every flower joins the **nearest** gardener, then every gardener walks to the **middle** of their flowers. It always stops, but not always at the best garden. Where you plant decides everything.',
    art: '<circle class="s" cx="28" cy="30" r="5"/><circle class="s" cx="40" cy="22" r="5"/><circle class="s" cx="24" cy="44" r="5"/><circle class="w" cx="68" cy="66" r="5"/><circle class="w" cx="80" cy="56" r="5"/><circle class="w" cx="78" cy="78" r="5"/><path d="M32 24v16M24 32h16"/><path class="h" d="M75 58v18M66 67h18"/><path stroke-dasharray="5 6" d="M16 84L86 18"/>',
    levels: L,
    play(host, lv, api) {
      const r = api.r, svg = GL.s('svg', { class: 'fig', viewBox: `0 0 ${W} ${H}`, style: 'max-height:62vh;background:rgba(4,14,16,.4);border-radius:12px' }), note = h('p.goal', { 'aria-live': 'polite' }), acts = h('div.rowx'); let slips = 0;
      const P = lv.t === 'ring' ? [...Array.from({ length: 34 }, (_, i) => ({ x: 300 + 165 * Math.cos((i * Math.PI) / 17) + r.int(-8, 8), y: 210 + 165 * Math.sin((i * Math.PI) / 17) + r.int(-8, 8), g: 0 })), ...blob(r, 300, 210, 26, 16).map(p => ({ ...p, g: 1 }))] : (lv.b || []).flatMap(b => blob(r, ...b));
      const flower = (p, c, o = {}) => { const g = GL.s('g', { class: o.on ? 'tap' : '', onclick: o.on || null }); g.append(GL.s('circle', { cx: p.x, cy: p.y, r: o.on ? 20 : 7, fill: 'transparent' }), GL.s('circle', { cx: p.x, cy: p.y, r: o.big ? 10 : 6.5, fill: c, stroke: o.ring || '#0b2024', 'stroke-width': o.ring ? 3 : 1 })); return g; }, gard = (c, i) => GL.s('path', { d: `M${c.x - 12} ${c.y}h24M${c.x} ${c.y - 12}v24`, stroke: PAL[i], 'stroke-width': 7, 'stroke-linecap': 'round', style: 'filter:drop-shadow(0 0 5px #000)' });
      const paint = (C, o = {}) => svg.replaceChildren(...(C && o.lines !== false ? P.map(p => { const c = C[near(p, C)]; return GL.s('path', { d: `M${p.x} ${p.y}L${c.x} ${c.y}`, stroke: PAL[near(p, C)], opacity: 0.22 }); }) : []), ...P.map(p => flower(p, C ? PAL[(o.as || (x => near(x, C)))(p)] : '#d9ceb4', o.tap ? { on: () => o.tap(p), ring: o.sel && o.sel.has(p) ? '#fff' : null } : {})), ...(C || []).map(gard)), at = e => { const b = svg.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H }; };
      host.append(h('div.two', null, svg, h('div.col', null, note, acts)));
      // tap anywhere on the map; with keys or a gamepad, arrows move a crosshair, and at the edge they move on to the buttons
      const anywhere = pick => {
        let c = { x: W / 2, y: H / 2 }; const cross = GL.s('path', { fill: 'none', stroke: '#fff6e2', 'stroke-width': 2, 'pointer-events': 'none' });
        const aim = () => { cross.setAttribute('d', GL.hands() && document.activeElement === svg ? `M${c.x - 22} ${c.y}h14m16 0h14M${c.x} ${c.y - 22}v14m0 16v14` : ''); svg.append(cross); };
        svg.setAttribute('tabindex', 0); svg.setAttribute('role', 'button'); svg.setAttribute('aria-label', 'the garden: arrows move the crosshair, Enter plants');
        svg.addEventListener('click', e => { pick(at(e)); aim(); }); svg.addEventListener('focus', aim); svg.addEventListener('blur', aim); if (GL.hands()) svg.focus({ preventScroll: true });
        api.key(k => {
          if (document.activeElement !== svg) return false;
          if (k === 'Enter' || k === ' ') { pick({ ...c }); aim(); return true; }
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k], n = d && { x: GL.clamp(c.x + d[0] * 15, 10, W - 10), y: GL.clamp(c.y + d[1] * 15, 10, H - 10) };
          if (!d || (n.x === c.x && n.y === c.y)) return false;
          c = n; aim(); return true;
        });
      };
      if (lv.t === 'seed' || lv.t === 'ring') {
        let C = [], busy = false; const B = best(P, lv.k, r), show = () => { paint(null); C.forEach((c, i) => svg.append(gard(c, i))); note.innerHTML = rich(C.length < lv.k ? `Tap to plant gardener ${C.length + 1} of ${lv.k}.${lv.t === 'ring' ? ' You can see two groups. Can k-means?' : ''}` : 'All planted. Let them work.'); acts.replaceChildren(h('button.btn.main', { disabled: C.length < lv.k, onclick: go }, 'Let them work'), GL.btn('Clear', () => { if (!busy && !api.over) { C = []; show(); } }, 'quiet')); };
        async function go() {
          if (busy) return; busy = true; let D = C, n = 0; paint(D); await GL.wait(500);
          for (; n < 40; n++) { const N = step(P, D); if (N.every((x, i) => d2(x, D[i]) < 0.3)) break; D = N; paint(D); GL.snd('tick'); note.textContent = `Round ${n + 1}: everyone walked to the middle of their flowers.`; await GL.wait(430); if (!svg.isConnected) return; }
          const v = cost(P, D), f = v / B.v; busy = false;
          if (lv.t === 'ring') return api.win(3, 'It settled, and it cut the ring in two. k-means only knows distance to a centre, so it draws straight borders. Shapes like this need density-based methods such as CLIQUE or DBSCAN.', 'It cannot');
          if (f > 1.25) { slips++; GL.snd('miss'); note.innerHTML = rich(`Settled after ${n} rounds, but the total distance is **${Math.round((f - 1) * 100)}% worse** than it could be. This is a **local optimum**: two gardeners share one bed while another looks after two. Plant again.`); C = []; acts.replaceChildren(GL.btn('Plant again', show)); return; }
          api.win(f < 1.005 ? 3 - slips : 2 - slips, `Settled after ${n} rounds${f < 1.005 ? ', at the best garden I could find in seventy tries.' : `, ${Math.round((f - 1) * 100)}% from the best.`} ${lv.k === 4 ? 'Seeds far apart avoid the trap. **k-means++** does this on purpose: it picks each new seed with a chance that grows with the square of its distance.' : 'The sum of squared distances falls in every round, and there are only finitely many ways to share the flowers, so it must stop.'}`);
        }
        anywhere(c => { if (busy || api.over || C.length >= lv.k) return; C.push(c); GL.snd('place', C.length); show(); if (C.length >= lv.k && GL.hands()) acts.firstChild.focus(); }); show(); api.solve = () => { C = lv.t === 'ring' ? [P[0], P[17]] : B.C.map(c => ({ x: c.x + 3, y: c.y - 3 })); go(); }; return;
      }
      if (lv.t === 'mean') {
        let C = lv.b.map(b => ({ x: b[0] + r.int(-60, 60), y: b[1] + r.int(-60, 60) })), as = new Map(P.map(p => [p, near(p, C)])), i = 0; const G = k => P.filter(p => as.get(p) === k), show = () => { paint(C, { as: p => as.get(p), lines: false }); P.forEach(p => { if (as.get(p) !== i) return; svg.append(GL.s('circle', { cx: p.x, cy: p.y, r: 11, fill: 'none', stroke: '#fff6e2', 'stroke-width': 1.5 })); }); };
        note.textContent = 'Every flower has joined the nearest gardener. Tap where the ringed group\'s gardener should walk: the middle of its flowers.'; show();
        const tap = p => { if (api.over) return; const m = mean(G(i)), e = Math.sqrt(d2(p, m)); if (e > 34) { slips++; GL.snd('bad'); note.textContent = 'Too far. Balance the flowers: as much pull to the left as to the right, above as below.'; return; } C[i] = m; GL.snd('light'); i++; if (i === lv.k) { paint(C); return api.win(3 - slips, 'The mean is the one point where the pulls cancel. It also makes the sum of squared distances as small as it can be, and that is exactly why the method uses it.'); } note.textContent = e < 14 ? 'Dead centre. Next group.' : 'Close enough. Next group.'; show(); };
        anywhere(tap); api.solve = () => { while (!api.over) tap(mean(G(i))); }; return;
      }
      if (lv.t === 'swap') {
        let C, old, C2, ch = []; for (let t = 0; t < 400 && !(ch.length >= 3 && ch.length <= 6); t++) { C = lv.b.map(b => ({ x: b[0] + r.int(-110, 110), y: b[1] + r.int(-90, 90) })); old = new Map(P.map(p => [p, near(p, C)])); C2 = step(P, C); ch = P.filter(p => near(p, C2) !== old.get(p)); }
        const sel = new Set(), show = () => paint(C2, { as: p => old.get(p), lines: false, sel, tap: p => { if (api.over) return; sel.has(p) ? sel.delete(p) : sel.add(p); GL.snd('place'); show(); } }); show();
        const check = () => { const miss = ch.filter(p => !sel.has(p)).length, extra = [...sel].filter(p => !ch.includes(p)).length; if (miss || extra) { slips++; GL.snd('bad'); note.textContent = `${miss ? `${miss} more should move. ` : ''}${extra ? `${extra} of yours should stay. ` : ''}Compare the distance to each cross.`; return; } paint(C2); api.win(3 - slips, 'These flowers were nearer to another gardener after the walk. When a round changes nobody, the algorithm has converged.'); };
        note.textContent = 'The gardeners have just moved. The colours are old. Tap every flower that now belongs to someone else.'; acts.replaceChildren(GL.btn('Those are all', check)); api.solve = () => { ch.forEach(p => sel.add(p)); check(); }; return;
      }
      if (lv.t === 'elbow') {
        const V = [1, 2, 3, 4, 5, 6, 7, 8].map(k => best(P, k, r).v), m = V[0]; paint(null);
        const g = GL.s('svg', { class: 'fig', viewBox: '0 0 360 200', style: 'max-height:240px' }), x = k => 34 + (k - 1) * 44, y = v => 170 - (v / m) * 145; g.append(GL.s('path', { class: 'e hot', d: V.map((v, i) => `${i ? 'L' : 'M'}${x(i + 1)} ${y(v)}`).join('') }), ...V.flatMap((v, i) => [GL.s('circle', { cx: x(i + 1), cy: y(v), r: 5, fill: '#fff3cc' }), GL.s('text', { x: x(i + 1), y: 188, class: 'cap' }, String(i + 1))]));
        const pick = k => { if (api.over) return; if (k !== lv.k) { slips++; GL.snd('bad'); note.textContent = k < lv.k ? 'The curve is still falling fast there. One more gardener helps a lot.' : 'After the bend each extra gardener helps only a little. Look for the bend itself.'; return; } paint(best(P, lv.k, r).C); api.win(3 - slips, 'The **elbow**: up to here each new cluster explains real structure, after it you are only splitting beds. The total always falls as $k$ grows, down to zero when every flower has its own gardener, so the smallest value is never the answer.'); };
        note.textContent = 'The curve shows the total squared distance for each number of gardeners. How many should you hire?'; acts.replaceChildren(g, h('div.rowx', null, V.map((v, i) => h('button.btn.quiet', { style: { 'min-width': '48px', padding: '8px 12px' }, onclick: () => pick(i + 1) }, String(i + 1))))); api.solve = () => pick(lv.k); return;
      }
      // one-dimensional, by hand
      const N = lv.n; let M = lv.c.slice(), side = N.map(() => null), round = 1; const X = v => 30 + (v / 32) * 540, right = () => N.map(v => (Math.abs(v - M[0]) <= Math.abs(v - M[1]) ? 0 : 1)), f = v => String(Math.round(v * 100) / 100);
      const show = () => { svg.replaceChildren(GL.s('path', { d: `M20 220H580`, stroke: '#8fb0ac', 'stroke-width': 2 }), ...M.map((m, i) => GL.s('path', { d: `M${X(m)} ${i ? 296 : 142}V${i ? 236 : 204}`, stroke: PAL[i], 'stroke-width': 5, 'marker-end': 'url(#ar)' })), ...M.map((m, i) => GL.s('text', { x: X(m), y: i ? 316 : 126, style: 'font-size:19px' }, `mean ${f(m)}`)), ...N.map((v, i) => { const g = GL.s('g', { class: 'tap', onclick: () => { if (api.over) return; side[i] = side[i] === 0 ? 1 : 0; GL.snd('place'); show(); } }); g.append(GL.s('circle', { cx: X(v), cy: 220, r: 15, fill: side[i] == null ? '#143b41' : PAL[side[i]], stroke: '#f3e8d0', 'stroke-width': 2 }), GL.s('text', { x: X(v), y: 220, style: `font-size:14px;fill:${side[i] == null ? '#f3e8d0' : '#1a1410'}` }, String(v))); return g; })); };
      const check = () => { if (side.includes(null)) { note.textContent = 'Give every number a side first.'; return; } const R = right(); if (R.some((x, i) => x !== side[i])) { slips++; GL.snd('bad'); note.textContent = 'One of them is closer to the other mean. Compare the two distances.'; return; } const m = [0, 1].map(k => { const g = N.filter((v, i) => side[i] === k); return g.reduce((a, b) => a + b, 0) / g.length; }); if (m.every((x, i) => Math.abs(x - M[i]) < 1e-9)) return api.win(3 - slips, `The means did not move in round ${round}, so it is finished: {${N.filter((v, i) => !side[i]).join(', ')}} and {${N.filter((v, i) => side[i]).join(', ')}}, with means ${f(M[0])} and ${f(M[1])}. In the exam, write each round as a table exactly like this.`); M = m; round++; GL.snd('light'); show(); note.innerHTML = rich(`Round ${round}. The new means are **${f(M[0])}** and **${f(M[1])}**. Who changes sides?`); };
      note.innerHTML = rich('Round 1. Two means start at **3** and **4**. Tap each number until it has the colour of the nearer mean.'); acts.replaceChildren(GL.btn('Move the means', check)); show(); api.solve = () => { for (let i = 0; i < 20 && !api.over; i++) { side = right(); check(); } };
    },
  });
})(globalThis.GL);
