// Walking the palace: wings, floors, rooms, lamps, and the codex.
(function (GL) {
  const { h, icon, rich, S } = GL;
  const lit = id => S.rooms[id] && S.rooms[id].n;
  const bar = (title, ...more) => h('div.bar', null, h('button.iconbtn', { onclick: GL.back, 'aria-label': 'Back' }, icon('back')), h('h2', null, title), ...more);
  GL.bar = bar;
  // a window: dark, glowing or fading
  const win = (id, on) => { const r = GL.rooms[id], l = GL.light(id); return h(`button.win${lit(id) ? GL.recall(id) < 0.9 ? '.fading' : '' : '.dark'}`, { style: { '--hue': GL.wings[r.wing].hue, '--light': Math.max(0.05, l).toFixed(2) }, onclick: on || (() => GL.peek(id)), 'aria-label': `${r.name}${lit(id) ? '' : ', unlit'}` }, h('span.pane', { html: GL.sigil(id) }), h('span.wn', null, r.name)); };
  const asked = id => { let n = 0; for (const w in GL.pyqs) for (const p of GL.pyqs[w]) if (p.r.includes(id)) n++; return n; };
  GL.asked = asked;

  // ---- a room, in full ----------------------------------------------------------------
  GL.roomSheet = (id, nav) => {
    const r = GL.rooms[id], w = GL.wings[r.wing], k = S.rooms[id], n = asked(id);
    const sec = (cls, title, html) => (html ? h(`section.${cls}`, null, h('h3', null, title), h('div', { html })) : '');
    const links = [...r.links].map(x => { const b = GL.bridgeOf(id, x); return h('button.linkto', { style: { '--hue': GL.wings[GL.rooms[x].wing].hue }, onclick: () => nav(x) }, h('b', null, GL.rooms[x].name), h('span', null, b ? b.why : 'Next door on this floor.')); });
    return h('div.room', { style: { '--hue': w.hue } },
      h('aside', null, GL.card(id), h('p.stat', null, k && k.n ? `Recall ${Math.round(100 * GL.recall(id))}%. Solved ${k.n}, missed ${k.m}.` : 'Not lit yet.'), n ? h('p.stat', null, `In ${n} past ${n === 1 ? 'question' : 'questions'}.`) : '', (r.p || []).length ? h('div.tags', null, r.p.slice(0, 8).map(t => h('span', null, t))) : ''),
      h('div.copy', null, h('span.new', null, `${w.subject}, floor ${r.floor}`), h('h2', null, r.name), h('p.gist', { html: rich(r.g || '') }),
        (r.t || []).map((t, i) => [h('p.t', { html: rich(t) }), i === 0 && r.svg ? h('div.pic', { html: r.svg.replace('<svg', '<svg class="pic"') }) : '']),
        r.f && r.f.length ? h('div.plate', null, r.f.map(f => h('div', { html: rich(f) }))) : '',
        sec('exam', 'Write this in the exam', rich(r.e || '')), sec('trap', 'The trap', rich(r.w || '')), sec('scene', 'Picture it', rich(r.h || '')), sec('nerd', 'Nerd fact', rich(r.n || '')),
        h('section', null, h('h3', null, 'Connected rooms'), h('div.linkset', null, links))));
  };
  GL.peek = (id, o = {}) => {
    const floor = GL.wings[GL.rooms[id].wing].floors[GL.rooms[id].floor - 1].rooms, body = h('div');
    let cur = id;
    const show = x => { cur = x; body.replaceChildren(GL.roomSheet(x, show)); m && m.el.scrollTo(0, 0); GL.snd('open'); };
    const m = GL.modal({ cls: 'wide', body, actions: [...(GL.at() && GL.at().id === 'run' || o.look ? [] : [{ label: 'Practise this room', value: 'go' }]), { label: 'Ask Tuti', value: 'ask', cls: 'quiet' }, { label: 'Close', value: null, cls: 'quiet' }], key: k => { const f = GL.wings[GL.rooms[cur].wing].floors[GL.rooms[cur].floor - 1].rooms, i = f.indexOf(cur); if (k === '[' || k === ']') { const n = f[i + (k === ']' ? 1 : -1)]; if (n) show(n); return true; } return false; } });
    show(id);
    m.done.then(v => { if (v === 'go') GL.go('drill', { ids: [cur, cur, cur], title: GL.rooms[cur].name }); if (v === 'ask') GL.ask(cur); });
    return m;
  };

  // ---- a calm row of sparks ---------------------------------------------------------------
  // p: { ids, title, test: misses allowed, v, seal }
  GL.screen('drill', (host, p) => {
    const q = p.ids.map(id => ({ id })), total = q.length, res = { ok: 0, miss: [], first: [] };
    let alive = true, done = 0;
    const dots = h('div.prog', null, q.map(() => h('i'))), box = h('div.stagebox');
    host.append(h('div.drill', null, bar(p.title || 'Practice', p.test != null ? h('span.lives', null, Array.from({ length: p.test + 1 }, () => icon('heart'))) : ''), dots, box));
    GL.music.mood(GL.rooms[p.ids[0]].wing, p.test != null ? 2 : 0);
    (async () => {
      const shown = new Set();
      while (q.length && alive) {
        const c = q.shift(), fresh = !lit(c.id);
        if (fresh && !shown.has(c.id) && p.test == null) { shown.add(c.id); await GL.glance(box, c.id); if (!alive) return; }
        const spec = GL.sparkFor(c.id, { v: p.v ? GL.rand.pick(p.v) : undefined });
        if (!spec) continue;
        const r = await GL.playSpark(box, spec, { timed: p.test != null, tf: 1.35, next: q.length ? 'Next' : 'Finish', tools: (s, ok) => (ok ? '' : [GL.btn('Read the room', () => GL.peek(s.room, { look: 1 }), 'quiet'), GL.btn('Ask Tuti', () => GL.ask(s.room, s), 'quiet')]) });
        if (!alive) return;
        if (!c.again) { dots.children[done++].className = r.ok ? 'ok' : 'no'; if (r.ok) res.ok++; }
        if (r.lit) { res.first.push(c.id); }
        if (!r.ok) { if (!res.miss.includes(c.id)) res.miss.push(c.id); if (p.test != null) { const l = GL.$$('.lives .ic:not(.out)', host); if (l.length) l.pop().classList.add('out'); if (l.length === 0) break; } else if (!c.again) q.push({ id: c.id, again: true }); }
      }
      if (alive) end();
    })();
    function end() {
      const pass = p.test != null && res.miss.length <= p.test;
      if (pass && p.seal) { S.seals[p.seal] = Date.now(); GL.save(); }
      GL.snd(p.test != null && !pass ? 'lose' : 'win'); if (pass) GL.fx.burst([innerWidth / 2, innerHeight / 3], GL.wings[GL.rooms[p.ids[0]].wing].hue, 90, { v: 9 });
      box.replaceChildren(h('div.mid', null, h('h2', null, p.test != null ? (pass ? 'The seal is yours' : 'Not tonight') : res.miss.length ? 'Brighter than before' : 'Every one of them, lit'), h('div.tallys', null, h('div', null, h('b', null, `${res.ok} / ${total}`), h('span', null, 'first try')), res.first.length ? h('div', null, h('b', null, String(res.first.length)), h('span', null, 'rooms first lit')) : ''),
        res.miss.length ? [h('p', null, 'These slipped. Tap one to read it again.'), h('div.names', null, res.miss.map(id => h('button.chip', { style: { '--hue': GL.wings[GL.rooms[id].wing].hue }, onclick: () => GL.peek(id, { look: 1 }) }, GL.rooms[id].name)))] : '',
        h('div.names', null, h('button.btn.main', { 'data-first': '', onclick: GL.back }, 'Done'), GL.btn('Again', () => GL.go('drill', p, { replace: true }), 'quiet'))));
    }
    return () => { alive = false; };
  });

  // ---- six wings --------------------------------------------------------------------------------
  GL.screen('wings', host => {
    GL.music.mood('home', 0);
    host.append(h('div.setup', null, bar('The palace', h('button.iconbtn', { 'aria-label': 'Search', onclick: () => GL.go('codex') }, icon('find'))),
      h('div.wingset', null, GL.wingIds.map((w, i) => { const W = GL.wings[w], n = GL.lit(w).length, all = W.floors.reduce((s, f) => s + f.rooms.length, 0); return h('button.wingc', { style: { '--hue': W.hue }, 'data-first': i ? null : '', onclick: () => { GL.snd('tap'); GL.go('wing', { wing: w }); } }, h('span.facade', null, W.floors.slice().reverse().map(f => h('span', null, f.rooms.map(id => h('i', { style: { '--light': GL.light(id).toFixed(2) } }))))), h('b', null, W.name), h('span', null, W.subject), h('small', null, `${n} of ${all} lit. Exam ready: ${Math.round(100 * GL.ready(w))}%`)); }))));
  });
  GL.screen('wing', (host, { wing }) => {
    const W = GL.wings[wing], ready = Math.round(100 * GL.ready(wing)), all = W.floors.flatMap(f => f.rooms);
    GL.music.mood(wing, 0); GL.palace.focus(wing, true);
    const top = all.map(id => [id, asked(id)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 8);
    host.append(h('div.setup.wing', { style: { '--hue': W.hue } }, bar(W.name),
      h('p.lead', null, `${W.subject} (${W.code}). ${GL.lit(wing).length} of ${all.length} windows lit. Exam ready: ${ready}%, counting the rooms that get asked most. Raga: ${GL.music.name(wing)}.`),
      top.length ? h('div.most', null, h('h3', null, 'Asked most in past papers'), h('div.names', { style: { 'justify-content': 'flex-start' } }, top.map(([id, n]) => h('button.chip', { style: { '--hue': W.hue }, onclick: () => GL.peek(id) }, `${GL.rooms[id].name}  ×${n}`)))) : '',
      W.floors.slice().reverse().map(f => {
        const dark = f.rooms.filter(id => !lit(id)), seal = `${wing}${f.n}`, ok = S.seals[seal];
        return h('section.floor', null, h('div.fh', null, h('h3', null, h('small', null, `Floor ${f.n}`), f.title), ok ? h('span.seal', null, icon('star'), 'Sealed') : '',
          GL.btn(dark.length ? `Learn ${Math.min(4, dark.length)} new` : 'Practise', () => { const ids = dark.length ? dark.slice(0, 4) : GL.rand.sample(f.rooms, Math.min(8, f.rooms.length)); GL.go('drill', { ids: dark.length ? [...ids, ...ids] : ids, title: f.title }); }, 'main small'),
          GL.btn('Floor test', () => GL.go('drill', { ids: GL.rand.sample(f.rooms, Math.min(9, f.rooms.length)), title: `Floor ${f.n} test`, test: 2, v: [2, 3], seal }), 'quiet small')),
          h('div.wins', null, f.rooms.map(id => win(id))));
      })));
    return () => {};
  });

  // ---- lamps: what is fading ------------------------------------------------------------------------
  GL.screen('lamps', host => {
    const due = GL.due(), fresh = GL.roomIds.filter(id => !lit(id) && GL.rooms[id].s && GL.myWings().includes(GL.rooms[id].wing));
    const learn = () => { const r = GL.rng(GL.day()), pick = []; while (pick.length < 3 && pick.length < fresh.length) { const f = fresh.filter(x => !pick.includes(x)); pick.push(r.weighted(f, id => GL.weight(id) * (GL.rooms[id].floor === 1 ? 2 : 1) * (1 + [...GL.rooms[id].links].filter(lit).length))); } GL.go('drill', { ids: [...pick, ...pick], title: 'Three new rooms' }); };
    GL.music.mood('home', 0);
    host.append(h('div.setup', null, bar('Lamps'), h('p.lead', null, due.length ? `Memory leaks. ${due.length === 1 ? 'One room has' : `${due.length} rooms have`} dropped below 90% recall. A right answer now makes each one last much longer than it did before.` : GL.lit().length ? 'Every lamp you have lit is still burning. Nothing needs you tonight.' : 'No lamps lit yet. Learn a few rooms and they will start to burn here.'),
      due.length ? h('div.offers.row', null, due.slice(0, 10).map(id => GL.card(id, { small: true, onclick: () => GL.peek(id) }))) : '',
      h('div.names', null, due.length ? h('button.btn.main', { 'data-first': '', onclick: () => GL.go('drill', { ids: due.slice(0, 12), title: 'Lamps' }) }, `Relight ${Math.min(12, due.length)}`) : '', fresh.length ? GL.btn('Learn three new rooms', learn, due.length ? 'quiet' : 'main') : '')));
  });

  // ---- codex: every room, searchable --------------------------------------------------------------------
  const plain = s => String(s || '').replace(/[$*`\\{}]/g, ' ').toLowerCase();
  let index;
  GL.search = (text, n = 40) => {
    index = index || GL.roomIds.map(id => { const r = GL.rooms[id]; return { id, name: plain(r.name), top: plain(`${r.g} ${(r.f || []).join(' ')} ${GL.wings[r.wing].subject}`), all: plain(`${(r.t || []).join(' ')} ${r.e} ${r.w} ${r.n}`) }; });
    const ws = plain(text).split(/[^a-z0-9+#]+/).filter(x => x.length > 1 && !/^(the|and|what|is|are|of|in|to|for|how|why|does|do|an|explain|define|with|between|difference)$/.test(x));
    if (!ws.length) return [];
    return index.map(x => ({ id: x.id, s: ws.reduce((s, t) => s + (x.name.includes(t) ? 9 + (x.name.startsWith(t) ? 3 : 0) : 0) + (x.top.includes(t) ? 3 : 0) + (x.all.includes(t) ? 1 : 0), 0) + (x.name === plain(text).trim() ? 20 : 0) })).filter(x => x.s >= Math.min(3, ws.length)).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.id);
  };
  GL.screen('codex', host => {
    let f = 'all';
    const inp = h('input.find', { type: 'search', placeholder: 'Search 318 rooms: deadlock, eigenvalue, kernel...', 'data-first': '', oninput: () => draw(), autocomplete: 'off', spellcheck: 'false' }), list = h('div.found'), F = { all: 'Everything', asked: 'Asked most', fading: 'Fading', dark: 'Unlit', lit: 'Lit' };
    const chips = h('div.names', { style: { 'justify-content': 'flex-start' } }, Object.keys(F).map(k => h('button.chip', { data: { k }, onclick: () => { f = k; GL.snd('place'); draw(); } }, F[k])));
    function draw() {
      for (const c of chips.children) c.classList.toggle('on', c.dataset.k === f);
      let ids = inp.value.trim().length > 1 ? GL.search(inp.value) : GL.roomIds.slice();
      if (f === 'asked') ids = ids.map(id => [id, asked(id)]).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      if (f === 'fading') ids = ids.filter(id => lit(id) && GL.recall(id) < 0.9); if (f === 'dark') ids = ids.filter(id => !lit(id)); if (f === 'lit') ids = ids.filter(lit);
      list.replaceChildren(...ids.slice(0, 80).map(id => { const r = GL.rooms[id], n = asked(id); return h('button.hit', { style: { '--hue': GL.wings[r.wing].hue, '--light': GL.light(id).toFixed(2) }, onclick: () => GL.peek(id) }, h('span.pane', { html: GL.sigil(id) }), h('span', null, h('b', null, r.name), h('span', { html: rich(r.g || '') }), h('small', null, `${GL.wings[r.wing].short}, floor ${r.floor}${n ? `. Asked ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}` : ''}`))); }), ids.length ? '' : h('p.lead', null, 'Nothing here. Try fewer or simpler words.'));
    }
    host.append(h('div.setup', null, bar('Codex'), inp, chips, list)); draw();
    if (GL.mode !== 'touch') setTimeout(() => inp.focus(), 60);
  });
})(globalThis.GL);
