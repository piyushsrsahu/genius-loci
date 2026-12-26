// The Merchant's Road: draw the shortest round trip by eye, then meet the exact answer.
(function (GL) {
  const { h, rich } = GL;
  const CITY = [['Kashi', 83, 25.3], ['Agra', 78, 27.2], ['Lahore', 74.3, 31.5], ['Leh', 77.6, 34.2], ['Kabul', 69.2, 34.5], ['Kashgar', 76, 39.5], ['Samarkand', 67, 39.7], ['Merv', 62, 37.7], ['Herat', 62.2, 34.3], ['Kandahar', 65.7, 31.6], ['Multan', 71.5, 30.2], ['Surat', 72.8, 21.2], ['Lhasa', 91.1, 29.7], ['Khotan', 79.9, 37.1], ['Pataliputra', 85.1, 28.4], ['Ujjain', 75.8, 23.2]];
  const slim = innerWidth < 640, W = slim ? 420 : 640, H = slim ? 540 : 470, pos = ([n, lo, la]) => ({ n, x: 44 + ((lo - 61) / 31) * (W - 96), y: 40 + ((40.5 - la) / 20) * (H - 80) });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * 4.6, tour = (P, o) => o.reduce((s, x, i) => s + dist(P[x], P[o[(i + 1) % o.length]]), 0);
  // Held and Karp, 1962: exact, in n squared times two to the n
  GL.tspBest = P => {
    const n = P.length, N = 1 << (n - 1), D = Array.from({ length: N }, () => new Float64Array(n - 1).fill(Infinity)), B = Array.from({ length: N }, () => new Int8Array(n - 1).fill(-1)), d = (a, b) => dist(P[a], P[b]);
    for (let i = 0; i < n - 1; i++) D[1 << i][i] = d(0, i + 1);
    for (let m = 1; m < N; m++) for (let j = 0; j < n - 1; j++) if ((m >> j) & 1 && D[m][j] < Infinity) for (let k = 0; k < n - 1; k++) if (!((m >> k) & 1)) { const v = D[m][j] + d(j + 1, k + 1), q = m | (1 << k); if (v < D[q][k]) { D[q][k] = v; B[q][k] = j; } }
    let best = Infinity, j = -1; for (let k = 0; k < n - 1; k++) { const v = D[N - 1][k] + d(k + 1, 0); if (v < best) { best = v; j = k; } }
    const o = []; let m = N - 1; while (j >= 0) { o.push(j + 1); const p = B[m][j]; m ^= 1 << j; j = p; } return { len: best, order: [0, ...o.reverse()] };
  };
  const mst = P => { const inn = new Set([0]); let s = 0; while (inn.size < P.length) { let b = Infinity, v = -1; for (const a of inn) P.forEach((q, i) => { if (!inn.has(i) && dist(P[a], q) < b) { b = dist(P[a], q); v = i; } }); s += b; inn.add(v); } return s; };
  const greedy = P => { const o = [0]; while (o.length < P.length) { const a = P[o[o.length - 1]]; let b = -1; P.forEach((q, i) => { if (!o.includes(i) && (b < 0 || dist(a, q) < dist(a, P[b]))) b = i; }); o.push(b); } return tour(P, o); };
  GL.chamber({
    id: 'merchant', wing: 'al', name: 'The Merchant\'s Road', say: 'Silk, salt and stars. Visit every city once and come home by the shortest road.', rooms: ['al/tsp', 'al/tspapprox', 'al/npc'],
    how: 'Tap the cities in the order you would travel. The road closes by itself after the last one. Tap the latest city again to step back. The game knows the exact optimum, by the Held-Karp dynamic program: match it for three stars.',
    art: '<path class="h" d="M20 70L34 30 62 18 84 42 70 78 46 58z"/><circle class="w" cx="20" cy="70" r="5"/><circle class="w" cx="34" cy="30" r="5"/><circle class="w" cx="62" cy="18" r="5"/><circle class="w" cx="84" cy="42" r="5"/><circle class="w" cx="70" cy="78" r="5"/><circle class="w" cx="46" cy="58" r="5"/>',
    levels: [6, 7, 8, 9, 10, 11, 12, 13].map((n, i) => ({ name: ['Six stops', 'Seven', 'A crooked eight', 'Nine gates', 'Ten thousand paces', 'Eleven wells', 'Twelve lamps', 'The whole silk road'][i], n })),
    play(host, lv, api) {
      const P = api.r.sample(CITY, lv.n).map(pos), best = GL.tspBest(P); let o = [], tries = 0; const pic = h('div.panel', { style: { padding: '6px' } }), info = h('p.goal', { 'aria-live': 'polite' });
      const fmt = x => `${Math.round(x).toLocaleString('en-IN')} km`;
      function tap(i) { if (api.over) return; if (o[o.length - 1] === i) { o.pop(); GL.snd('flip'); } else if (o.includes(i)) return; else { o.push(i); GL.snd('place', o.length); } draw(); if (o.length === P.length) end(); }
      function end() {
        const len = tour(P, o), q = len / best.len, g = greedy(P); tries++;
        if (q > 1.12) { GL.snd('miss'); info.innerHTML = rich(`${fmt(len)}, and there is a road ${Math.round((q - 1) * 100)}% shorter to find. Look for two roads that **cross**: uncrossing them always saves distance. Step back or clear.`); return; }
        draw(best.order); api.win(q < 1.0005 ? 3 : q < 1.045 ? 2 : 1, `Your road: **${fmt(len)}**. The best possible: **${fmt(best.len)}**${q < 1.0005 ? ', the same.' : `, drawn in gold. You are ${((q - 1) * 100).toFixed(1)}% over.`}\n\nAlways walking to the nearest city gives ${fmt(g)}. A minimum spanning tree weighs ${fmt(mst(P))}, so no tour can be shorter than that, and walking around it twice gives the 2-approximation. Trying every order means ${([...Array(P.length - 1).keys()].reduce((a, k) => a * (k + 1), 1) / 2).toLocaleString('en-IN')} tours.`);
      }
      function draw(gold) {
        const s = GL.s('svg', { class: 'fig', viewBox: `0 0 ${W} ${H}` }), line = (ord, close, cls) => { for (let i = 0; i + (close ? 0 : 1) < ord.length; i++) { const a = P[ord[i]], b = P[ord[(i + 1) % ord.length]]; s.append(GL.s('path', { class: `e ${cls}`, d: `M${a.x} ${a.y}L${b.x} ${b.y}` })); } };
        s.append(GL.s('path', { d: 'M150 150C230 110 330 130 400 200S560 250 620 240M330 60C390 90 470 80 560 110M120 300c40 40 60 90 130 110', fill: 'none', stroke: '#8fb0ac', 'stroke-width': 1, opacity: 0.25 }));
        if (gold) { line(gold, true, 'hot'); GL.$$('.hot', s).forEach(e => (e.style.cssText = 'stroke:#ffd98a;stroke-width:9;opacity:.45')); } line(o, o.length === P.length, gold ? '' : 'hot'); if (gold) GL.$$('.e:not(.hot)', s).forEach(e => (e.style.stroke = '#fff6e2'));
        P.forEach((c, i) => { const k = o.indexOf(i), g = GL.s('g', { class: 'tap', onclick: () => tap(i), role: 'button', 'aria-label': c.n }); g.append(GL.s('circle', { cx: c.x, cy: c.y, r: 26, fill: 'transparent' }), GL.s('circle', { class: `n ${k >= 0 ? 'on' : ''}`, cx: c.x, cy: c.y, r: 13 }), GL.s('text', { x: c.x, y: c.y }, k >= 0 ? String(k + 1) : ''), GL.s('text', { x: c.x, y: c.y + (c.y > H - 60 ? -25 : 27), style: 'font-size:17px;paint-order:stroke;stroke:#071719;stroke-width:4px' }, c.n)); s.append(g); });
        s.style.maxHeight = '62vh'; pic.replaceChildren(s); if (!gold) info.textContent = o.length ? `${o.length} of ${P.length} cities. ${fmt(o.slice(1).reduce((a, x, i) => a + dist(P[o[i]], P[x]), 0))} so far.` : 'Tap the cities in the order you would travel. The shortest round trip wins.';
      }
      host.append(pic, h('div.rowx', null, info, GL.btn('Clear', () => { if (!api.over) { o = []; draw(); } }, 'quiet small'))); draw(); api.solve = () => best.order.forEach(tap);
    },
  });
})(globalThis.GL);
