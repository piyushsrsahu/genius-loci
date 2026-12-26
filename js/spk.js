// Generated sparks: puzzles whose answers are computed, so they never run out. This file holds what they share.
(function (GL) {
  const { h, rich } = GL, T = GL.types;

  // An instance says what kind of play it is (k), and the game does the rest. Every instance has q (the question) and y (why).
  //   pick { a, x }   num { a, d }   judge { a }   order { a }   spot { l, b }      played like the written types; fig() adds a picture
  //   tap  { n, a: [right items], draw(st) }          one tap decides
  //   many { n, a: [right items], ok?(sel), draw(st) } choose a set, then say so
  //   seq  { n, path: [items] or next(sel) and len, draw(st) }   one thing after another
  // draw gets st = { sel, end, tap(i), cls(i), num(i) } and returns an element.
  GL.playInst = (ui, p) => (['tap', 'many', 'seq'].includes(p.k) ? tapping(ui, p) : T[p.k].make(ui, p));

  function tapping(ui, p) {
    const box = h('div.puz'), tip = h('p.tip', { 'aria-live': 'polite' }, p.tip || ''), sel = [], A = new Set(p.a || []);
    const next = p.next || (s => [p.path[s.length]]), len = p.len || (p.path || []).length;
    let slips = 0, wrong = -1, end = false, won = false;
    const st = {
      sel, tap, get end() { return end; },
      num: i => { const k = (end && p.path ? p.path : sel).indexOf(i); return p.k !== 'seq' || k < 0 ? '' : k + 1; },
      cls: i => {
        if (p.k === 'seq') return i === wrong ? 'bad' : sel.includes(i) || (end && p.path && p.path.includes(i)) ? 'done' : '';
        if (!end) return sel.includes(i) ? 'on' : '';
        return won ? (sel.includes(i) ? 'done' : '') : A.has(i) ? 'done' : sel.includes(i) ? 'bad' : '';
      },
    };
    const paint = () => box.replaceChildren(p.draw(st));
    const over = (ok, x) => { end = true; won = ok; ui.answer(ok, x); paint(); };
    function tap(i) {
      if (ui.over) return;
      if (p.k === 'tap') { sel.push(i); GL.snd('place'); over(A.has(i)); return; }
      if (p.k === 'many') { const k = sel.indexOf(i); if (k < 0) sel.push(i); else sel.splice(k, 1); GL.snd(k < 0 ? 'place' : 'flip'); if (p.note) tip.textContent = p.note(sel); paint(); return; }
      if (sel.includes(i)) return;
      if (next(sel).includes(i)) {
        sel.push(i); wrong = -1; GL.snd('place', sel.length);
        if (sel.length >= len) over(true, { flaw: slips > 0 }); else paint();
        return;
      }
      wrong = i;
      if (slips++) { over(false); return; }
      GL.snd('bad'); tip.textContent = p.slip || 'Not that one. One more try.'; paint();
      setTimeout(() => { if (!ui.over) { wrong = -1; paint(); } }, 700);
    }
    function check() {
      if (ui.over) return;
      const miss = [...A].filter(i => !sel.includes(i)).length, extra = sel.filter(i => !A.has(i)).length;
      if (p.ok ? p.ok(sel) : !miss && !extra) { over(true, { flaw: slips > 0 }); return; }
      if (slips++) { over(false); return; }
      GL.snd('bad'); GL.fx.shake(4);
      tip.textContent = p.ok ? p.slip || 'Not yet. One more try.' : `Not yet: ${[miss && `${miss} missing`, extra && `${extra} too many`].filter(Boolean).join(', ')}. One more try.`;
    }
    ui.ask(p.q);
    ui.el.append(box);
    if (p.code) ui.el.append(h('pre.code', null, p.code));
    ui.el.append(tip, p.k === 'many' ? h('div.puzgo', null, h('button.btn.main', { onclick: check }, p.done || 'That is all of them')) : '');
    paint();
    if (p.names) ui.key(k => { const i = p.names.findIndex(n => String(n).toLowerCase() === k.toLowerCase()); return i >= 0 && (tap(i), true); });
    if (p.k === 'many') ui.key(k => k === 'Enter' && document.activeElement === document.body && (check(), true));
    const others = () => [...Array(p.n).keys()].filter(i => !sel.includes(i) && !(p.k === 'seq' ? next(sel) : [...A]).includes(i));
    ui.reveal = () => { end = true; paint(); };
    ui.solve = () => { if (p.k === 'tap') tap([...A][0]); else if (p.k === 'many') { sel.splice(0, sel.length, ...A); check(); } else while (!ui.over) tap(next(sel)[0]); };
    ui.flub = () => { if (p.k === 'tap') tap(others()[0]); else if (p.k === 'many') { sel.length = 0; check(); check(); } else { tap(others()[0]); tap(others()[0]); } };
  }

  const P = GL.puz = {
    // keep drawing until something worth asking turns up
    until(f, n = 4000) { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } throw new Error('no puzzle found'); },
    range: (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i),
    sum: a => a.reduce((s, x) => s + x, 0),
    gcd: (a, b) => (b ? P.gcd(b, a % b) : Math.abs(a)),
    fact: n => (n < 2 ? 1 : n * P.fact(n - 1)),
    round: (x, d = 2) => +x.toFixed(d),
    list: a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`),

    // three wrong options: the given mistakes first, then near numbers
    wrong(r, a, list) {
      const out = [], ok = t => t !== String(a) && !out.includes(t) && out.length < 3 && !/NaN|undefined|Infinity/.test(t);
      for (const x of list) if (ok(String(x))) out.push(String(x));
      const t = String(a), num = /^(-?[\d.]+)(%?)$/.exec(t), f = /^\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$$/.exec(t);
      if (num) for (let k = 1; out.length < 3 && k < 60; k++) for (const d of r.shuffle([k, -k])) { const v = P.round(+num[1] + d, 4); if ((v >= 0 || num[1] < 0) && ok(v + num[2])) out.push(v + num[2]); }
      if (f) for (const [n, d] of [[f[3] - f[2], +f[3]], [+f[2], +f[3] + 1], [+f[2] + 1, +f[3] + 2], [+f[2], +f[3] + 2]]) if (n > 0 && n * f[3] !== d * f[2] && ok(`$${f[1]}${P.fr(n, d)}$`)) out.push(`$${f[1]}${P.fr(n, d)}$`);
      if (out.length < 3) throw new Error(`too few wrong answers for ${a}`);
      return out;
    },
    pick: (r, q, a, list, y, more = {}) => ({ k: 'pick', q, a: String(a), x: P.wrong(r, a, list), y, ...more }),
    num: (q, a, y, more = {}) => ({ k: 'num', q, a, y, ...more }),
    judge: (q, a, y, more = {}) => ({ k: 'judge', q, a: !!a, y, ...more }),

    // ---- formulas ----
    fr(n, d = 1) { const g = P.gcd(n, d) || 1, s = d < 0 ? -1 : 1; n = (s * n) / g; d = (s * d) / g; return d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`; },
    plus(ts) { let s = ''; for (const [c, v] of ts) { if (!c) continue; const a = Math.abs(c), b = v ? (a === 1 ? v : `${a}${v}`) : `${a}`; s += s ? ` ${c < 0 ? '-' : '+'} ${b}` : `${c < 0 ? '-' : ''}${b}`; } return s || '0'; },
    mat: M => `\\begin{bmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`,
    // a polynomial is a list of terms [coefficient, power of x, of y, of z]
    mono: (e, V = 'xyz') => e.map((k, i) => (k ? V[i] + (k > 1 ? `^{${k}}` : '') : '')).join(''),
    poly: (p, V) => P.plus(p.map(([c, ...e]) => [c, P.mono(e, V)])),
    tidy(p) { const m = new Map(); p.forEach(([c, ...e]) => { const k = e.join(); m.set(k, [(m.get(k) || [0])[0] + c, ...e]); }); return [...m.values()].filter(t => t[0]); },
    d: (p, i) => P.tidy(p.map(t => { const q = t.slice(); q[0] *= q[i + 1]; q[i + 1]--; return q; })),
    at: (p, v) => p.reduce((s, [c, ...e]) => s + c * e.reduce((m, k, i) => m * v[i] ** k, 1), 0),
    vec: v => `(${v.join(', ')})`,

    // ---- pictures ----
    // a row of cells; o: { idx, hot(i), dim(i), still, w }
    strip: (arr, st, o = {}) => h('div.strip', { style: { 'grid-template-columns': `repeat(${arr.length}, minmax(0, ${o.w || 54}px))` } }, arr.map((x, i) => { const live = st && !st.end && !o.still; return h(`${live ? 'button' : 'div'}.cell ${st ? st.cls(i) : ''} ${o.hot && o.hot(i) ? 'hot' : ''} ${o.dim && o.dim(i) ? 'dim' : ''}`.trim().replace(/\s+/g, '.'), { onclick: live ? () => st.tap(i) : null }, h('span', { html: rich(String(x)) }), o.idx ? h('small', null, String(o.idx === true ? i : i + o.idx)) : ''); })),
    chips: (items, st, o = {}) => h('div.tiles', { style: { 'justify-content': 'center' } }, items.map((x, i) => h(`button.tile${st.cls(i) ? `.${st.cls(i)}` : ''}`, { disabled: st.end, onclick: () => st.tap(i), html: rich(String(x)) + (st.num(i) ? ` <b class="ord">${st.num(i)}</b>` : '') }))),
    // a table with headings; o: { rows, cols, st, live(i, j), hot(i, j), show(i, j) }
    grid(M, o = {}) {
      const m = M[0].length, cells = [];
      if (o.cols) cells.push(o.rows ? h('div.cell.h', null, o.corner || '') : '', ...o.cols.map(c => h('div.cell.h', { html: rich(String(c)) })));
      M.forEach((row, i) => { if (o.rows) cells.push(h('div.cell.h', { html: rich(String(o.rows[i])) })); row.forEach((x, j) => { const k = i * m + j, st = o.st, live = st && !st.end && (!o.live || o.live(i, j)), c = st ? st.cls(k) : ''; cells.push(h(`${live ? 'button' : 'div'}.cell${c ? `.${c}` : ''}${o.hot && o.hot(i, j) ? '.hot' : ''}${x === '?' ? '.q' : ''}`, { onclick: live ? () => st.tap(k) : null, html: rich(String(x)) })); }); });
      return h('div.strip', { style: { 'grid-template-columns': `${o.rows ? 'auto ' : ''}repeat(${m}, minmax(0, ${o.w || 54}px))` } }, cells);
    },
    svg: (w, hgt, ...kids) => { const s = GL.s('svg', { class: 'fig', viewBox: `0 0 ${w} ${hgt}`, style: `max-height:min(46vh,${Math.round(hgt * 1.35)}px)` }); s.append(...kids.flat(Infinity).filter(Boolean)); return s; },
    path: (d, style, cls) => GL.s('path', { d, style: `fill:none;${style || ''}`, class: cls === 'arrow' ? null : cls || null, 'marker-end': cls === 'arrow' ? 'url(#ar)' : null }),
    text: (x, y, t, style, cls) => GL.s('text', { x, y, style: style || null, class: cls || null }, String(t)),

    // ---- small graphs with a hand-made layout, so edges never cross ----
    net(r, n, o = {}) {
      const LAY = {
        5: ['45,125 165,38 165,212 300,38 385,170', 'AB AC BC BD CD CE DE'], 6: ['40,125 150,38 150,212 280,38 280,212 390,125', 'AB AC BC BD CD CE DE DF EF'],
        7: ['36,125 135,36 135,214 215,125 295,36 295,214 394,125', 'AB AC AD BD CD BE CF DE DF DG EG FG'], 8: ['34,125 125,38 125,212 215,125 305,38 305,212 396,70 396,180', 'AB AC BD CD BE CF DE DF DG EG FH GH'],
      }, fx = r.chance(0.5), fy = r.chance(0.5), pts = LAY[n][0].split(' ').map(p => p.split(',').map(Number)).map(([x, y]) => ({ x: fx ? 430 - x : x, y: fy ? 250 - y : y }));
      let E = LAY[n][1].split(' ').map(s => [s.charCodeAt(0) - 65, s.charCodeAt(1) - 65]);
      const joined = F => { const seen = new Set([0]); let k = 0; while (k !== seen.size) { k = seen.size; F.forEach(([a, b]) => { if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); } }); } return k === n; };
      for (let k = 0; k < (o.drop || 0); k++) { const i = r.i(E.length), F = E.filter((e, j) => j !== i); if (joined(F)) E = F; }
      const w = r.sample(P.range(1, o.max || 15), E.length), N = { n, pts, names: [...'ABCDEFGH'].slice(0, n), E: E.map(([a, b], i) => ({ a, b, w: w[i] })) };
      N.near = v => N.E.filter(e => e.a === v || e.b === v).map(e => ({ v: e.a === v ? e.b : e.a, w: e.w })).sort((a, b) => a.v - b.v);
      return N;
    },
    // o: { edges: edges are tapped instead of nodes, sub(i), plain: no weights, still, fill(i), cls(i) }
    netFig: (N, st, o = {}) => GL.graph(430, 262, N.pts.map((p, i) => ({ ...p, t: N.names[i], cls: o.cls ? o.cls(i) : o.edges || !st ? '' : st.cls(i), fill: o.fill && o.fill(i), sub: o.sub ? o.sub(i) : st && st.num(i) && !o.edges ? st.num(i) : null, on: st && !st.end && !o.edges && !o.still ? () => st.tap(i) : null })), N.E.map((e, i) => ({ ...e, w: o.plain ? null : e.w, dir: e.dir, bend: e.bend, cls: o.edges ? { on: 'hot', done: 'hot', bad: 'bad' }[st.cls(i)] || '' : o.ecls ? o.ecls(e) : '', on: o.edges && !st.end ? () => st.tap(i) : null })), { r: 21 }),

    // ---- a game tree: b = children per level; leaves are given left to right ----
    tree(b, leaves, min) {
      let k = 0; const all = [], mk = (d, p) => { const o = { d, p, kids: [], max: (d % 2 === 0) !== !!min, i: all.length }; all.push(o); if (d === b.length) { o.leaf = k; o.v = leaves[k++]; } else for (let i = 0; i < b[d]; i++) o.kids.push(mk(d + 1, o)); return o; }, root = mk(0, null), total = leaves.length, W = Math.max(400, total * 46);
      const X = o => (o.kids.length ? (X(o.kids[0]) + X(o.kids[o.kids.length - 1])) / 2 : ((o.leaf + 0.5) * W) / total); all.forEach(o => { o.x = X(o); o.y = 30 + o.d * (b.length > 2 ? 66 : 80); });
      return { root, all, W, H: 62 + b.length * (b.length > 2 ? 66 : 80), leaves: all.filter(o => o.leaf != null) };
    },
    // o: { leafTap, topTap, val(node), cls(node) }
    treeFig(t, st, o = {}) {
      const s = P.svg(t.W, t.H);
      for (const n of t.all) for (const c of n.kids) s.append(P.path(`M${n.x} ${n.y + 14}L${c.x} ${c.y - 14}`, '', `e ${o.ecls ? o.ecls(c) : ''}`));
      for (const n of t.all) {
        const leaf = n.leaf != null, k = leaf ? n.leaf : n.p ? n.p.kids.indexOf(n) : -1, live = !st.end && (leaf ? o.leafTap : o.topTap && n.d === 1), c = `n ${(leaf && o.leafTap) || (o.topTap && n.d === 1) ? st.cls(k) : ''} ${o.cls ? o.cls(n) : ''}`, g = GL.s('g', { class: live ? 'tap' : '', onclick: live ? () => st.tap(k) : null, role: live ? 'button' : null });
        g.append(leaf ? GL.s('rect', { class: c, x: n.x - 19, y: n.y - 16, width: 38, height: 32, rx: 5 }) : GL.s('path', { class: c, d: n.max ? `M${n.x} ${n.y - 20}L${n.x + 24} ${n.y + 16}H${n.x - 24}Z` : `M${n.x} ${n.y + 20}L${n.x + 24} ${n.y - 16}H${n.x - 24}Z` }), P.text(n.x, n.y + (leaf ? 1 : n.max ? 7 : -6), o.val ? o.val(n) : leaf ? n.v : '')); s.append(g);
      }
      return s;
    },
    minimax: n => (n.kids.length ? (n.max ? Math.max : Math.min)(...n.kids.map(P.minimax)) : n.v),
  };
})(globalThis.GL);
