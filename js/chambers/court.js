// Pruner's Court: walk a game tree as alpha-beta does, and refuse to look at what cannot matter.
(function (GL) {
  const { h, rich } = GL;
  const INF = 1e9, show = x => (x >= INF ? '∞' : x <= -INF ? '−∞' : x);
  GL.chamber({
    id: 'court', wing: 'ai', name: 'Pruner\'s Court', say: 'Two perfect players, one tree. Find the value of the game while looking at as little of it as you can.', rooms: ['ai/minimax', 'ai/alphabeta'],
    how: 'Go left to right. △ picks the largest child, ▽ the smallest. At each step choose: **look** at the lit branch, or **cut** it and its brothers to the right. Cut exactly when the value can no longer reach the top: when $\\alpha \\ge \\beta$. Looking when you could cut, or cutting when you could not, costs a star.',
    art: '<path d="M50 14l14 22H36z"/><path d="M22 52h24L34 74zM54 52h24L66 74z"/><path d="M46 36L36 52M54 36l10 16"/><path class="h" d="M58 40l18-8M64 48l16-10"/>',
    levels: [{ name: 'The textbook tree', b: [3, 3], v: [3, 12, 8, 2, 4, 6, 14, 5, 2] }, { name: 'One glance is enough', b: [3, 3] }, { name: 'Three storeys', b: [2, 2, 2] }, { name: 'Wider', b: [3, 2, 2] }, { name: 'The minimizer speaks first', b: [2, 3, 2], min: 1 }, { name: 'Do it in your head', b: [3, 2, 2], blind: 1 }, { name: 'Four storeys', b: [2, 2, 2, 2], blind: 1 }, { name: 'The high court', b: [3, 2, 3], blind: 1, min: 1 }],
    play(host, lv, api) {
      const D = lv.b.length, total = lv.b.reduce((a, x) => a * x, 1);
      let root, best = 0;
      const build = vals => { let k = 0; const mk = (d, p) => { const o = { d, p, kids: [], max: (d % 2 === 0) !== !!lv.min, a: -INF, b: INF, v: null, st: '' }; if (d === D) o.leaf = vals[k++]; else for (let i = 0; i < lv.b[d]; i++) o.kids.push(mk(d + 1, o)); return o; }; return mk(0, null); };
      const cuts = n => { let c = 0; const go = (o, a, b) => { if (!o.kids.length) return o.leaf; let v = o.max ? -INF : INF; for (let i = 0; i < o.kids.length; i++) { const x = go(o.kids[i], a, b); if (o.max) { v = Math.max(v, x); a = Math.max(a, v); } else { v = Math.min(v, x); b = Math.min(b, v); } if (a >= b && i < o.kids.length - 1) { c++; break; } } return v; }; go(n, -INF, INF); return c; };
      if (lv.v) root = build(lv.v); else for (let t = 0; t < 60; t++) { const r = build(api.r.sample([...Array(24).keys()].map(x => x + 1), total)), c = cuts(r); if (c > best || !root) { root = r; best = c; } if (c >= Math.max(2, D - 0)) break; }
      const leaves = [], nodes = []; (function walk(o) { nodes.push(o); if (o.kids.length) o.kids.forEach(walk); else leaves.push(o); })(root);
      const slim = GL.phone() && total <= 9, W = Math.max(396, total * (slim ? 44 : 52)), X = o => (o.kids.length ? (X(o.kids[0]) + X(o.kids[o.kids.length - 1])) / 2 : ((leaves.indexOf(o) + 0.5) * W) / total), Y = o => 34 + o.d * (D > 3 ? 72 : 88), H = Y(leaves[0]) + 34;
      let cur = null, looked = 0, slips = 0; const pic = h('div.panel', { style: { padding: '8px' } }), note = h('p.goal', { 'aria-live': 'polite', style: { 'min-height': '3em' } }), acts = h('div.rowx', { style: { 'justify-content': 'center' } });
      const dead = o => { o.st = 'cut'; o.kids.forEach(dead); };
      // move on until the player has a decision to make
      function advance(o) {
        for (;;) {
          if (!o) return finish();
          const i = o.kids.findIndex(k => k.v == null && k.st !== 'cut');
          if (i < 0) { const p = o.p; o.v = o.max ? o.a0 : o.b0; if (p) report(p, o.v); o = p; continue; }
          const k = o.kids[i]; k.a = o.a; k.b = o.b; k.a0 = -INF; k.b0 = INF; cur = k; return draw();
        }
      }
      function report(p, v) { if (p.max) { p.a0 = Math.max(p.a0, v); p.a = Math.max(p.a, p.a0); } else { p.b0 = Math.min(p.b0, v); p.b = Math.min(p.b, p.b0); } }
      const why = p => `Here $\\alpha = ${String(show(p.a)).replace('−', '-').replace('∞', '\\infty')}$ and $\\beta = ${String(show(p.b)).replace('−', '-').replace('∞', '\\infty')}$`;
      function look() {
        if (api.over || !cur) return; const p = cur.p, i = p.kids.indexOf(cur);
        if (p.a >= p.b && i > 0) { slips++; GL.snd('miss'); note.innerHTML = rich(`That look was wasted. ${why(p)}, so nothing below this ${p.max ? '△' : '▽'} can change the top.`); } else { GL.snd('place', looked); note.textContent = ''; }
        if (cur.kids.length) { const o = cur; return advance(o); }
        looked++; cur.v = cur.leaf; report(p, cur.v); advance(p);
      }
      function cut() {
        if (api.over || !cur) return; const p = cur.p, i = p.kids.indexOf(cur);
        if (!(p.a >= p.b) || !i) { slips++; GL.snd('bad'); GL.fx.shake(5); note.innerHTML = rich(i ? `Too soon. ${why(p)}: a value in between would still change the answer.` : 'The first child must be seen. Nothing is known about this node yet.'); return; }
        p.kids.slice(i).forEach(dead); GL.snd('wipe'); note.innerHTML = rich(`Cut. ${why(p)}: the player above already has something better.`); advance(p);
      }
      function finish() { cur = null; draw(); acts.replaceChildren(); api.win(3 - slips, `The game is worth **${root.v}**. You looked at ${looked} of ${total} leaves.\n\nWith perfect ordering alpha-beta looks at about $b^{d/2}$ leaves instead of $b^d$: the same answer, twice the depth.`); }
      function draw() {
        const s = GL.s('svg', { class: 'fig', viewBox: `0 0 ${W} ${H}`, style: `min-width:${slim ? 0 : Math.min(W, total * 44)}px;max-height:none` });
        for (const o of nodes) for (const k of o.kids) s.append(GL.s('path', { class: `e ${k.st === 'cut' ? 'off' : k === cur ? 'hot' : ''}`, d: `M${X(o)} ${Y(o) + 17}L${X(k)} ${Y(k) - 17}` }));
        for (const o of nodes) {
          const x = X(o), y = Y(o), c = `n ${o.st === 'cut' ? 'dim' : o === cur ? 'on' : o.v != null ? 'done' : ''}`;
          s.append(o.kids.length ? GL.s('path', { class: c, d: o.max ? `M${x} ${y - 22}L${x + 25} ${y + 17}H${x - 25}Z` : `M${x} ${y + 22}L${x + 25} ${y - 17}H${x - 25}Z` }) : GL.s('rect', { class: c, x: x - 18, y: y - 15, width: 36, height: 30, rx: 4 }));
          const v = o.v != null ? o.v : o.kids.length && o.a0 != null && (o.max ? o.a0 > -INF : o.b0 < INF) && !lv.blind ? `${o.max ? '≥' : '≤'}${o.max ? o.a0 : o.b0}` : o.kids.length ? '' : o.st === 'cut' ? '×' : '?';
          s.append(GL.s('text', { x, y: y + (o.kids.length ? (o.max ? 7 : -6) : 0), style: `font-size:15px${o === cur ? ';fill:#1a1410' : ''}` }, String(v)));
        }
        pic.replaceChildren(s); if (cur) { const p = cur.p; acts.replaceChildren(h('button.btn.main', { onclick: look }, h('kbd.key', { style: { color: 'inherit' } }, '←'), 'Look'), h('button.btn.hot', { onclick: cut }, 'Cut', h('kbd.key', { style: { color: 'inherit' } }, '→')), lv.blind ? '' : h('p.sub', { style: { font: '600 16px var(--code)' } }, `α = ${show(p.a)}  β = ${show(p.b)}`)); const el = GL.$('.on', s); if (el && pic.scrollWidth > pic.clientWidth) pic.scrollTo({ left: (X(cur) / W) * s.getBoundingClientRect().width - pic.clientWidth / 2, behavior: 'smooth' }); }
      }
      host.append(pic, acts, note); api.key(k => (k === 'ArrowLeft' ? (look(), true) : k === 'ArrowRight' ? (cut(), true) : false));
      root.a0 = -INF; root.b0 = INF; note.innerHTML = rich(lv.blind ? 'No bounds shown this time. Keep $\\alpha$ and $\\beta$ in your head.' : 'Find the value at the top, and look at as few leaves as you can. Start with the leftmost branch.'); advance(root);
      api.solve = () => { for (let g = 0; g < 99 && !api.over; g++) { const p = cur.p; if (p.a >= p.b && p.kids.indexOf(cur)) cut(); else look(); } };
    },
  });
})(globalThis.GL);
