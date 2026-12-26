// Rotations: a tree has just grown and lost its balance. Two moves exist. Use as few as you can.
(function (GL) {
  const { h, rich, icon } = GL;
  const node = (k, c) => ({ k, c, l: null, r: null, p: null }), ht = n => (n ? 1 + Math.max(ht(n.l), ht(n.r)) : 0);
  function Tree() { return { root: null }; }
  function add(T, k) { const n = node(k, 'r'); let p = null, x = T.root; while (x) { p = x; x = k < x.k ? x.l : x.r; } n.p = p; if (!p) T.root = n; else if (k < p.k) p.l = n; else p.r = n; return n; }
  function up(T, x) { // rotate x with its parent
    const p = x.p, g = p.p; if (p.l === x) { p.l = x.r; if (x.r) x.r.p = p; x.r = p; } else { p.r = x.l; if (x.l) x.l.p = p; x.l = p; }
    p.p = x; x.p = g; if (!g) T.root = x; else if (g.l === p) g.l = x; else g.r = x;
  }
  // the textbook repairs, recorded as the moves a player would make
  function fixRB(T, z) {
    const mv = []; const flip = n => { n.c = n.c === 'r' ? 'b' : 'r'; mv.push(['c', n.k]); }, rot = n => { up(T, n); mv.push(['r', n.k]); }; let cases = '';
    while (z.p && z.p.c === 'r') { const p = z.p, g = p.p, u = g.l === p ? g.r : g.l; if (u && u.c === 'r') { cases += '1'; flip(p); flip(u); if (g !== T.root) flip(g); z = g; if (g === T.root) break; } else { let q = p; if ((g.l === p) !== (p.l === z)) { cases += '2'; rot(z); q = z; } cases += '3'; rot(q); flip(q); flip(g); break; } }
    if (T.root.c === 'r') flip(T.root); return { mv, cases };
  }
  function fixAVL(T, z) { const mv = []; let x = z.p; while (x) { const b = ht(x.l) - ht(x.r); if (Math.abs(b) > 1) { const c = b > 0 ? x.l : x.r, cb = ht(c.l) - ht(c.r); if (b > 0 ? cb < 0 : cb > 0) { const q = b > 0 ? c.r : c.l; up(T, q); mv.push(['r', q.k]); up(T, q); mv.push(['r', q.k]); } else { up(T, c); mv.push(['r', c.k]); } break; } x = x.p; } return { mv, cases: `${mv.length}` }; }
  const grow = (keys, avl) => { const T = Tree(); keys.forEach(k => { const z = add(T, k); if (avl) { z.c = 'n'; fixAVL(T, z); } else fixRB(T, z); }); return T; };
  const clone = T => { const go = (n, p) => { if (!n) return null; const m = { ...n, p }; m.l = go(n.l, m); m.r = go(n.r, m); return m; }; return { root: go(T.root, null) }; };
  function check(T) { let red = true, bh = true, bal = true; const go = n => { if (!n) return 1; if (n.c === 'r' && [n.l, n.r].some(x => x && x.c === 'r')) red = false; const a = go(n.l), b = go(n.r); if (a !== b) bh = false; if (Math.abs(ht(n.l) - ht(n.r)) > 1) bal = false; return Math.max(a, b) + (n.c === 'b' ? 1 : 0); }; go(T.root); return { root: !T.root || T.root.c === 'b', red, bh, bal }; }
  const L = [
    { name: 'Leaning left', avl: 1, keys: [50, 30, 70, 20, 40, 10] }, { name: 'The bent branch', avl: 1, keys: [50, 30, 70, 20, 40, 45] }, { name: 'Bent the other way', avl: 1, want: '2', size: 9 },
    { name: 'A red uncle', keys: [50, 30, 70, 20] }, { name: 'A straight red line', keys: [50, 30, 70, 20, 10] }, { name: 'A red zigzag', keys: [50, 30, 70, 20, 25] }, { name: 'Trouble climbs', want: '13', size: 9 }, { name: 'The whole staircase', want: '123', size: 11 },
  ];
  GL.chamber({
    id: 'rotations', wing: 'al', name: 'Rotations', say: 'A search tree has grown crooked. Two moves can straighten any of them. How few do you need?', rooms: ['al/rbinsert', 'al/rbtree'],
    how: 'Tap a node, then **rotate it up** over its parent, or **flip its colour**. A rotation never breaks the search order. Repair every rule on the list. Matching the textbook\'s number of moves earns three stars.',
    art: '<circle cx="62" cy="22" r="11"/><circle class="h" cx="36" cy="50" r="11"/><circle cx="60" cy="78" r="11"/><circle cx="14" cy="78" r="9"/><path d="M54 30L44 42M43 59l11 11M29 59l-9 11"/><path class="h" d="M78 34c12 14 10 30-2 40M76 74l-1-9M76 74l9-1"/>',
    levels: L,
    play(host, lv, api) {
      let keys = lv.keys; if (!keys) for (let t = 0; t < 4000; t++) { const ks = api.r.sample([...Array(60).keys()].map(x => x + 10), lv.size), T = grow(ks.slice(0, -1), lv.avl), z = add(T, ks[ks.length - 1]); if (lv.avl) z.c = 'n'; const f = lv.avl ? fixAVL(T, z) : fixRB(T, z); if (f.cases === lv.want) { keys = ks; break; } }
      const last = keys[keys.length - 1], T0 = grow(keys.slice(0, -1), lv.avl); add(T0, last).c = lv.avl ? 'n' : 'r';
      const S = clone(T0), par = (z => (lv.avl ? fixAVL(S, z) : fixRB(S, z)))((function f(n) { return n.k === last ? n : f(last < n.k ? n.l : n.r); })(S.root));
      let T = clone(T0), sel = null, hist = [], moves = 0; const pic = h('div.panel'), rules = h('div.panel'), acts = h('div.rowx'), by = k => (function f(n) { return !n ? null : n.k === k ? n : f(k < n.k ? n.l : n.r); })(T.root);
      const ok = () => { const c = check(T); return lv.avl ? c.bal : c.root && c.red && c.bh; };
      function move(kind) { const n = by(sel); if (!n || api.over) return; hist.push([clone(T), sel]); if (kind === 'r') { up(T, n); GL.snd('wipe'); } else { n.c = n.c === 'r' ? 'b' : 'r'; GL.snd('flip'); } moves++; draw(); if (ok()) api.win(moves <= par.mv.length ? 3 : moves <= par.mv.length + 2 ? 2 : 1, `Balanced in ${moves} ${moves === 1 ? 'move' : 'moves'}. The textbook needs ${par.mv.length}: ${par.mv.map(([k, x]) => (k === 'r' ? `rotate ${x} up` : `recolour ${x}`)).join(', ')}.\n\n${lv.avl ? 'One rotation if the heavy path is straight, two if it bends.' : par.cases === '1' ? 'A red uncle needs only new colours, but it can push the problem two levels up.' : par.cases.includes('2') ? 'A bend is first rotated into a straight line, and then the line is rotated and recoloured. Never more than two rotations.' : 'With a black uncle, one rotation and two colours end it for good.'}`); }
      function draw() {
        const order = [], P = []; (function f(n, d) { if (!n) return; f(n.l, d + 1); n.d = d; n.i = order.length; order.push(n); f(n.r, d + 1); })(T.root, 0);
        const W = Math.max(340, order.length * (innerWidth < 640 ? 37 : 50)), dep = Math.max(...order.map(n => n.d)); order.forEach(n => P.push({ x: ((n.i + 0.5) * W) / order.length, y: 32 + n.d * 66, t: n.k, cls: '', on: () => { sel = sel === n.k ? null : n.k; GL.snd('focus'); draw(); }, sub: lv.avl ? ht(n.l) - ht(n.r) : null }));
        const s = GL.graph(W, 70 + dep * 66 + (lv.avl ? 12 : 0), P, order.filter(n => n.p).map(n => ({ a: n.p.i, b: n.i })));
        GL.$$('.n', s).forEach((c, i) => { const n = order[i], bad = lv.avl ? Math.abs(ht(n.l) - ht(n.r)) > 1 : false; c.style.fill = lv.avl ? (bad ? '#7c2415' : '#143b41') : n.c === 'r' ? '#c93a29' : '#0a1b1f'; c.style.stroke = n.k === sel ? '#ffe9b0' : n.k === last ? '#e9b44c' : '#d9ceb4'; c.style.strokeWidth = n.k === sel ? 5 : 2; c.nextSibling.style.fill = '#fff6e2'; });
        s.style.maxHeight = '52vh'; pic.replaceChildren(s);
        const c = check(T), row = (o, t) => h('p', { style: { display: 'flex', gap: '9px', color: o ? '#ffe9b0' : '#ffb4a4', 'align-items': 'center' } }, icon(o ? 'check' : 'cross'), t);
        rules.replaceChildren(h('h4', null, 'The rules'), ...(lv.avl ? [row(c.bal, 'Every node\'s two sides differ in height by at most 1')] : [row(c.root, 'The root is black'), row(c.red, 'No red node has a red child'), row(c.bh, 'Every path down has the same number of black nodes')]), h('p.sub', { style: { 'margin-top': '10px' } }, `${moves} ${moves === 1 ? 'move' : 'moves'}. The textbook uses ${par.mv.length}.`));
        const n = by(sel); acts.replaceChildren(h('button.btn.main', { disabled: !n || !n.p, onclick: () => move('r') }, n && n.p ? `Rotate ${n.k} up over ${n.p.k}` : 'Rotate up'), lv.avl ? '' : h('button.btn.hot', { disabled: !n, onclick: () => move('c') }, 'Flip its colour'), h('button.btn.quiet', { disabled: !hist.length, onclick: () => { if (api.over) return; [T, sel] = hist.pop(); moves--; GL.snd('flip'); draw(); } }, 'Undo'));
      }
      host.append(h('p.goal', { html: rich(`**${last}** has just been added${lv.avl ? '. The number under a node is its balance: left height minus right height.' : ' as a red leaf.'}`) }), h('div.two', null, h('div.col', null, pic, acts), rules)); draw();
      api.solve = () => par.mv.forEach(([k, x]) => { sel = x; move(k); });
    },
  });
})(globalThis.GL);
