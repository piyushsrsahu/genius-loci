// Normal Surgery: find the keys, diagnose the normal form, cut until every table is healthy.
(function (GL) {
  const { h, rich } = GL;
  const bits = (s, A) => [...s].reduce((m, c) => m | (1 << A.indexOf(c)), 0), str = (m, A) => A.filter((c, i) => (m >> i) & 1).join('') || '∅', cnt = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
  const F = GL.fds = {
    bits, str, cnt,
    closure(x, fds) { let c = x, go = true; while (go) { go = false; for (const [l, r] of fds) if ((c & l) === l && (c & r) !== r) { c |= r; go = true; } } return c; },
    keys(all, fds) { const ks = []; const subs = []; for (let m = 1; m <= all; m++) if ((m & all) === m) subs.push(m); subs.sort((a, b) => cnt(a) - cnt(b)); for (const m of subs) if (!ks.some(k => (k & m) === k) && (F.closure(m, fds) & all) === all) ks.push(m); return ks; },
    project(R, fds) { const out = []; for (let m = 1; m < R; m++) { if ((m & R) !== m) continue; const r = F.closure(m, fds) & R & ~m; if (!r) continue; for (let b = 1; b <= R; b <<= 1) if (r & b && !out.some(([l, x]) => x === b && (l & m) === l)) out.push([m, b]); } const by = new Map(); out.filter(([l, x]) => !out.some(([l2, x2]) => x2 === x && l2 !== l && (l2 & l) === l2)).forEach(([l, x]) => by.set(l, (by.get(l) || 0) | x)); return [...by]; },
    form(R, fds) {
      const ks = F.keys(R, fds), prime = ks.reduce((a, k) => a | k, 0), P = F.project(R, fds), sup = l => (F.closure(l, fds) & R) === R;
      if (P.every(([l]) => sup(l))) return 4;
      if (P.every(([l, r]) => sup(l) || (r & ~prime) === 0)) return 3;
      return P.every(([l, r]) => (r & ~prime) === 0 || !ks.some(k => (l & k) === l && l !== k)) ? 2 : 1;
    },
  };
  const NF = ['', '1NF', '2NF', '3NF', 'BCNF'];
  const L = [
    { name: 'A chain', R: 'ABC', f: 'A>B B>C', why: '`C` hangs from `B`, not from the key. That is a transitive dependency: 2NF, not 3NF.' },
    { name: 'Half a key', R: 'ABCD', f: 'AB>C B>D', why: '`D` needs only half of the key `AB`. A partial dependency breaks 2NF.' },
    { name: 'Two doors', R: 'ABC', f: 'AB>C C>B', why: 'Every attribute is prime, so it is 3NF. But `C` decides `B` without being a key, so not BCNF. Cutting it loses `AB → C`: the classic price of BCNF.' },
    { name: 'The ring', R: 'ABCD', f: 'A>B B>C C>D D>A', why: 'In a ring every attribute is a key by itself, so every left side is a key. Already BCNF: the best surgery is none.' },
    { name: 'From the 2024-25 paper', R: 'ABCDE', f: 'AB>C B>E C>D', why: '`A` and `B` appear on no right side, so both must be in every key. That one observation finds the key at once.' },
    { name: 'The order book', R: 'ONCTQ', names: { O: 'order', N: 'item', C: 'customer', T: 'town', Q: 'quantity' }, f: 'O>C C>T ON>Q', why: 'Three facts were mixed in one table: orders, customers and order lines. Normalization is only this: one table, one kind of fact.' },
    { name: 'Four keys', rooms: ['db/closure', 'db/bcnf'], R: 'ABCDE', f: 'A>BC CD>E B>D E>A', why: '`A`, `E`, `BC` and `CD`. When keys keep appearing, replace part of a known key by any left side that decides it.' },
    { name: 'The full operation', rooms: ['db/closure', 'db/bcnf'], R: 'ABCDEG', f: 'AB>C C>D D>E B>G', why: 'Several cuts, and the order can matter. A lossless cut always keeps the left side in both halves.' },
  ];
  GL.chamber({
    id: 'surgery', wing: 'db', name: 'Normal Surgery', say: 'A sick table lies on the bench. Find its keys, name the disease, and cut without losing a fact.', rooms: ['db/closure', 'db/nf3', 'db/bcnf'],
    how: 'Tap attributes and watch the closure light up everything they decide. Claim every candidate key, name the highest normal form, then tap the dependency that breaks BCNF to cut the table along it. Each slip costs a star.',
    art: '<rect x="14" y="24" width="72" height="52" rx="4"/><path d="M14 40h72M34 24v52M66 24v52"/><path class="h" stroke-dasharray="6 5" d="M50 12v76"/><path d="M42 88l8-10 8 10"/>',
    levels: L,
    play(host, lv, api) {
      const A = [...lv.R], fds = lv.f.split(' ').map(x => x.split('>').map(s => bits(s, A))), all = (1 << A.length) - 1, keys = F.keys(all, fds), nm = c => (lv.names ? lv.names[c] : c), show = m => A.filter((c, i) => (m >> i) & 1).map(nm).join(lv.names ? ', ' : '');
      let set = 0, found = [], slips = 0, tables = null, stage = h('div.col'); const slip = t => { slips++; GL.snd('bad'); note.innerHTML = rich(t); }, note = h('p.sub', { 'aria-live': 'polite', style: { 'min-height': '1.5em', 'font-size': '17px', color: '#ffe9b8' } });
      const list = h('div.panel', null, h('h4', null, 'Dependencies'), fds.map(([l, r]) => h('p', { style: { font: '500 17px/1.7 var(--code)' } }, `${show(l)} → ${show(r)}`)));
      host.append(h('p.goal', { html: rich(`${lv.names ? '**Orders**' : '**R**'}(${A.map(nm).join(', ')}). ${lv.names ? 'One table for a whole shop.' : ''}`) }), h('div.two', null, h('div.col', null, stage, note), list)); note.textContent = 'Tap attributes to light up everything they decide. Claim every candidate key.';
      function ring() {
        const c = F.closure(set, fds), n = A.length, sup = set && c === all, min = sup && !A.some((x, i) => (set >> i) & 1 && F.closure(set & ~(1 << i), fds) === all), svg = GL.graph(420, 290, A.map((x, i) => { const t = -Math.PI / 2 + (i * 2 * Math.PI) / n; return { x: 210 + 140 * Math.cos(t), y: 145 + 105 * Math.sin(t), t: nm(x), r: lv.names ? 34 : 27, cls: (set >> i) & 1 ? 'on' : (c >> i) & 1 ? 'done' : '', on: () => { if (api.over) return; set ^= 1 << i; GL.snd((set >> i) & 1 ? 'place' : 'flip'); ring(); } }; }), fds.filter(([l, r]) => set && (c & l) === l).flatMap(([l, r]) => A.map((x, i) => i).filter(i => (l >> i) & 1).flatMap(i => A.map((x, j) => j).filter(j => (r >> j) & 1).map(j => ({ a: i, b: j, dir: 1, bend: 12, cls: 'hot' })))));
        svg.append(GL.s('text', { x: 210, y: 145 }, set ? `${lv.names ? 'closure' : `${str(set, A)}⁺`} = ${cnt(c)} of ${n}` : 'tap attributes'));
        stage.replaceChildren(svg, h('div.rowx', { style: { 'justify-content': 'center' } }, h('button.btn.main', { disabled: !set, onclick: () => { if (found.includes(set)) return slip('You already claimed that one.'); if (!sup) return slip(`That set does not reach ${show(all & ~c)}. Not even a super key.`); if (!min) return slip('A super key, but not minimal: one of these can be dropped.'); found.push(set); GL.snd('light'); GL.fx.burst(svg, api.hue, 24); set = 0; note.textContent = ''; ring(); } }, 'This is a candidate key'), GL.btn('That is all of them', () => { if (found.length < keys.length) return slip(found.length ? 'There is at least one more key hiding.' : 'Every table has at least one.'); note.textContent = ''; form(); }, 'quiet')), h('div.rowx', { style: { 'justify-content': 'center' } }, found.map(k => h('span.chip.on', null, show(k)))));
      }
      function form() {
        const f = F.form(all, fds);
        stage.replaceChildren(h('p.goal', { html: rich(`Keys: **${keys.map(show).join('**, **')}**. Prime attributes: ${show(keys.reduce((a, k) => a | k, 0))}.\n\nWhat is the **highest** normal form of this table?`) }), h('div.opts', null, [1, 2, 3, 4].map(i => h('button.opt', { onclick: e => { if (i !== f) { e.currentTarget.classList.add('wrong'); return slip(i > f ? 'Too kind. Something breaks that form.' : 'It is healthier than that.'); } e.currentTarget.classList.add('right'); GL.snd('light'); note.textContent = ''; setTimeout(cut, 700 / GL.speed); } }, NF[i]))));
        api.form = f;
      }
      const sick = R => F.project(R, fds).filter(([l]) => (F.closure(l, fds) & R) !== R);
      function cut() {
        tables = tables || [all];
        stage.replaceChildren(h('p.goal', null, 'Tap a dependency whose left side is not a key of its table. The table is cut along it.'), h('div.rowx', { style: { 'align-items': 'stretch' } }, tables.map(R => h('div.panel', null, h('h4', null, `(${show(R)})`), F.project(R, fds).map(([l, r]) => h('button.chip', { style: { font: '500 15px var(--code)', display: 'block', margin: '0 0 7px' }, onclick: () => { if (api.over) return; const c = F.closure(l, fds) & R; if (c === R) return slip(`${show(l)} is a key of this table, so that dependency is healthy.`); tables.splice(tables.indexOf(R), 1, c, l | (R & ~c)); GL.snd('wipe'); note.textContent = ''; cut(); } }, `${show(l)} → ${show(r)}`)), F.project(R, fds).length ? '' : h('p.sub', null, 'Only trivial dependencies.')))), h('div.rowx', null, GL.btn('Every table is healthy', () => { const s = tables.filter(R => sick(R).length); if (s.length) return slip(`(${show(s[0])}) still has a dependency from something that is not a key.`); finish(); })));
      }
      function finish() { // which dependencies can no longer be checked inside one table?
        const kept = tables.flatMap(R => F.project(R, fds)), lost = fds.filter(([l, r]) => (F.closure(l, kept) & r) !== r);
        api.win(3 - slips, `${lv.why}${lost.length ? `\n\nNo row was lost, but \`${lost.map(([l, r]) => `${show(l)} → ${show(r)}`).join('`, `')}\` can no longer be checked inside one table.` : tables.length > 1 ? '\n\nEvery dependency survived the cut.' : ''}`);
      }
      ring(); api.solve = async () => { for (const k of keys) { set = k; ring(); GL.$('.btn.main', stage).click(); } GL.$$('.btn', stage)[1].click(); GL.$$('.opt', stage)[api.form - 1].click(); await new Promise(r => setTimeout(r, 760 / GL.speed + 40)); for (let i = 0; i < 9; i++) { const R = tables.find(x => sick(x).length); if (R == null) break; const at = tables.indexOf(R), b = sick(R)[0]; const P = F.project(R, fds).findIndex(([l]) => l === b[0]); GL.$$('.panel', stage)[at].querySelectorAll('.chip')[P].click(); } GL.$$('.rowx .btn', stage).pop().click(); };
    },
  });
})(globalThis.GL);
