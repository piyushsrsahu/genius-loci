// Chambers: hand-built puzzles, one big idea each. This file is the hall they stand in.
(function (GL) {
  const { h, icon, rich, S } = GL;
  const all = GL.chambers = [];
  // { id, wing, name, say, how, rooms, art, levels: [{ name, rooms }], play(host, level, api) => cleanup }
  GL.chamber = c => { c.rooms.concat(c.levels.flatMap(l => l.rooms || [])).forEach(r => { if (!GL.rooms[r]) throw new Error(`chamber ${c.id}: no room ${r}`); }); all.push(c); };
  const get = id => all.find(c => c.id === id), won = (c, i) => (S.chambers[c.id] || {})[i] || 0, sum = c => c.levels.reduce((s, l, i) => s + won(c, i), 0);
  const stars = (n, cls = '') => { const e = h(`span.stars${cls}`, { 'aria-label': `${n} of 3 stars` }, [1, 2, 3].map(i => icon('star', i <= n ? 'on' : ''))); if (cls) [...e.children].forEach((x, i) => (x.style.animationDelay = `${i * 0.18}s`)); return e; };
  const emblem = c => h('div', { html: `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">${c.art}</svg>` });

  GL.screen('chambers', host => {
    GL.music.mood('home', 0);
    const order = GL.wingIds.flatMap(w => all.filter(c => c.wing === w)), got = all.reduce((s, c) => s + sum(c), 0), max = all.reduce((s, c) => s + 3 * c.levels.length, 0);
    host.append(h('div.setup', null, GL.bar('Chambers', h('span.stars', null, icon('star', 'on'), h('b', { style: { color: '#ffe09a' } }, `${got} of ${max}`))), h('p.lead', null, 'Each chamber is one hard idea, turned into something you can touch.'),
      h('div.chams', null, order.map((c, i) => h('button.chamc', { style: { '--hue': GL.wings[c.wing].hue }, 'data-first': i ? null : '', onclick: () => { GL.snd('tap'); GL.go('chamber', { id: c.id }); } }, emblem(c), h('div', null, h('b', null, c.name), h('span', null, c.say), h('small', null, `${GL.wings[c.wing].short}. ${sum(c)} of ${3 * c.levels.length} stars`)))))));
  });

  GL.screen('chamber', (host, { id }) => {
    const c = get(id), next = c.levels.findIndex((l, i) => !won(c, i));
    GL.music.mood(c.wing, 0);
    host.append(h('div.setup', { style: { '--hue': GL.wings[c.wing].hue } }, GL.bar(c.name), h('div.gatec', null, emblem(c), h('div', { style: { display: 'grid', gap: '14px' } }, h('p.lead', { html: rich(c.how) }), h('div.names', { style: { 'justify-content': 'flex-start' } }, c.rooms.map(r => h('button.chip', { onclick: () => GL.peek(r) }, `Read: ${GL.rooms[r].name}`))))),
      h('div.levels', null, c.levels.map((l, i) => h(`button.levelb${i === next ? '.next' : ''}`, { 'data-first': i === Math.max(0, next) ? '' : null, onclick: () => { GL.snd('tap'); GL.go('level', { id, i }); } }, h('i', null, String(i + 1)), h('b', null, l.name), stars(won(c, i)))))));
  });

  GL.screen('level', (host, { id, i }) => {
    const c = get(id), level = c.levels[i], body = h('div.cham'), W = GL.wings[c.wing], off = [], t0 = Date.now();
    GL.music.mood(c.wing, 1);
    host.append(h('div.setup', { style: { '--hue': W.hue } }, GL.bar(`${i + 1}. ${level.name}`, h('button.iconbtn', { 'aria-label': 'How it works', onclick: () => GL.modal({ title: c.name, body: c.how }) }, icon('book')), h('button.iconbtn', { 'aria-label': 'Start again', onclick: () => { GL.snd('flip'); GL.go('level', { id, i }, { replace: true, cut: true }); } }, icon('redo'))), body));
    host.style.setProperty('--hue', W.hue);
    const api = GL.nowLevel = {
      i, level, hue: W.hue, host: body, off, over: false, r: GL.rng(`${id} ${i} ${(S.chambers[id] || {})[i] ? Date.now() : 0}`),
      key: fn => off.push(GL.onKey((k, e) => !api.over && fn(k, e))),
      win(n, why, title) { if (!api.over) end(GL.clamp(Math.round(n), 1, 3), why, title || (n >= 3 ? 'Perfect' : n >= 2 ? 'Solved' : 'Solved, just')); },
      lose(why, title) { if (!api.over) end(0, why, title || 'Not yet'); },
    };
    function end(n, why, title) {
      api.over = true;
      if (n) { const s = S.chambers[id] = S.chambers[id] || {}, first = !s[i]; s[i] = Math.max(s[i] || 0, n); if (first) (level.rooms || c.rooms.slice(0, 1)).forEach(r => GL.grade(r, true, { v: 3, fast: n === 3 })); GL.save(); GL.checkBadges(); }
      GL.snd(n ? 'win' : 'lose'); if (n === 3) GL.fx.burst([innerWidth / 2, innerHeight * 0.6], W.hue, 90, { v: 9 });
      const more = c.levels[i + 1], go = (id2, p, o) => () => { GL.snd('tap'); GL.go(id2, p, o); };
      const fin = h('div.fin', null, n ? stars(n, '.big') : '', h('h2', null, title), h('p', { html: rich(why || '') }), h('div.names', null, n && more ? h('button.btn.main', { 'data-first': '', onclick: go('level', { id, i: i + 1 }, { replace: true, cut: true }) }, 'Next') : '', h(`button.btn.${n && more ? 'quiet' : 'main'}`, { onclick: go('level', { id, i }, { replace: true, cut: true }) }, n ? 'Again' : 'Try again'), h('button.btn.quiet', { onclick: go('chamber', { id }, { replace: true }) }, 'All levels')));
      body.append(fin); setTimeout(() => fin.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60); const f = GL.$('button', fin); if (GL.mode !== 'touch') f.focus({ preventScroll: true });
    }
    const clean = c.play(body, level, api);
    return () => { off.forEach(f => f()); if (typeof clean === 'function') clean(); GL.nowLevel = null; };
  });

  // ---- shared drawing ------------------------------------------------------------------------
  // nodes: [{ x, y, t, cls, on }], edges: [{ a, b, w, cls, dir, bend }]
  GL.graph = (w, hgt, nodes, edges, o = {}) => {
    const s = GL.s('svg', { class: 'fig', viewBox: `0 0 ${w} ${hgt}` }), R = o.r || 19;
    for (const e of edges) {
      const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, k = e.bend || 0, mx = (a.x + b.x) / 2 - uy * k, my = (a.y + b.y) / 2 + ux * k, ra = (a.r || R) + 1, rb = (b.r || R) + (e.dir ? 4 : 1);
      const d = `M${a.x + ux * ra} ${a.y + uy * ra}Q${mx - uy * k * 0.5} ${my + ux * k * 0.5} ${b.x - ux * rb} ${b.y - uy * rb}`, tx = mx - uy * (k ? k * 0.45 : 0), ty = my + ux * (k ? k * 0.45 : 0), g = e.on ? GL.s('g', { class: 'tap', onclick: e.on, role: 'button' }) : s;
      if (e.on) g.append(GL.s('path', { d, stroke: 'transparent', 'stroke-width': 26, fill: 'none' }), GL.s('circle', { cx: tx, cy: ty, r: 23, fill: 'transparent' }));
      g.append(GL.s('path', { class: `e ${e.cls || ''}`, d, 'marker-end': e.dir ? 'url(#ar)' : null }));
      if (e.w != null) g.append(GL.s('text', { class: 'w', x: tx, y: ty }, String(e.w)));
      if (g !== s) s.append(g);
    }
    nodes.forEach((n, i) => { const g = GL.s('g', { class: n.on ? 'tap' : '', onclick: n.on || null, role: n.on ? 'button' : null }); g.append(n.box ? GL.s('rect', { class: `n ${n.cls || ''}`, x: n.x - (n.box / 2), y: n.y - (n.r || R), width: n.box, height: 2 * (n.r || R), rx: 5 }) : GL.s('circle', { class: `n ${n.cls || ''}`, cx: n.x, cy: n.y, r: n.r || R, style: n.fill ? `fill:${n.fill}` : null }), GL.s('text', { x: n.x, y: n.y }, String(n.t ?? ''))); if (n.sub != null) g.append(GL.s('text', { class: 'cap', x: n.x, y: n.y + (n.r || R) + 12 }, String(n.sub))); s.append(g); });
    return s;
  };
  GL.table = (cols, rows, cap) => h('table.tbl', null, cap ? h('caption', null, cap) : '', h('thead', null, h('tr', null, cols.map(c => h('th', null, c)))), h('tbody', null, rows.map(r => h('tr', null, r.map(x => h('td', null, x == null ? h('i', { style: { opacity: 0.55 } }, 'NULL') : String(x)))))));
})(globalThis.GL);
