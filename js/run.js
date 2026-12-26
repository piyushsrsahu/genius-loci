// The night run on screen: choosing doors, lighting cards, the beam, rewards, the bazaar.
(function (GL) {
  const { h, icon, rich, S } = GL;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  let uid = 0;

  // ---- before the night ----------------------------------------------------------------
  GL.screen('night', host => {
    let call = S.calling || 'archivist', tier = S.run.pick || (S.run.n ? 'midnight' : 'dusk'), wings = new Set(GL.myWings());
    const root = h('div.setup');
    const calls = h('div.calls', null, Object.keys(GL.CALL).map(id => {
      const c = GL.CALL[id];
      return h('button.call', { data: { id }, style: { '--hue': GL.wings[c.wing].hue }, onclick: () => { call = id; GL.snd('place'); draw(); } }, h('div', { html: GL.avatar(id), style: { width: '78%' } }), h('b', null, c.name), h('i', null, c.creed), h('span', null, c.say));
    }));
    const tiers = h('div.tiers', null, Object.keys(GL.TIER).map(id => {
      const t = GL.TIER[id], won = (S.run.won || {})[id], best = S.run.best[id];
      return h('button.tier', { data: { id }, onclick: () => { tier = id; GL.snd('place'); draw(); } }, h('b', null, t.name, won ? h('span.won', null, icon('star')) : ''), h('span', null, t.say), best ? h('span', null, won ? `Won ${plural(won, 'time')}` : `Best: ${plural(best, 'door')}`) : '');
    }));
    const chips = h('div.names', { style: { 'justify-content': 'flex-start' } }, GL.wingIds.map(w => h('button.chip', { data: { id: w }, style: { '--hue': GL.wings[w].hue }, onclick: () => { if (wings.has(w) && wings.size > 1) wings.delete(w); else wings.add(w); GL.snd('place'); draw(); } }, GL.wings[w].short)));
    function draw() {
      for (const b of calls.children) b.classList.toggle('on', b.dataset.id === call);
      for (const b of tiers.children) b.classList.toggle('on', b.dataset.id === tier);
      for (const b of chips.children) { b.classList.toggle('on', wings.has(b.dataset.id)); }
    }
    const begin = () => {
      S.calling = call; S.run.pick = tier;
      S.run.live = GL.newRun({ calling: call, tier, wings: GL.wingIds.filter(w => wings.has(w)) });
      S.run.n++; GL.save(); GL.go('run', {}, { replace: true });
    };
    const live = S.run.live;
    root.append(
      h('div.bar', null, h('button.iconbtn', { onclick: GL.back, 'aria-label': 'Back' }, icon('back')), h('h2', null, 'Who walks the palace tonight?')),
      calls, h('h3', { style: { 'font-size': '26px' } }, 'How dark?'), tiers, h('h3', { style: { 'font-size': '26px' } }, 'Which wings?'), chips,
      h('div.startbar', null, live ? GL.btn(`Continue: floor ${live.floor}, door ${live.door + 1}`, () => GL.go('run', {}, { replace: true }), 'quiet') : '', h('button.btn.main', { 'data-first': '', onclick: () => { GL.snd('guard'); begin(); } }, live ? 'Start a new night' : 'Begin the night')));
    host.append(root);
    draw();
    GL.music.mood('home', 1);
  });

  // ---- small drawings ---------------------------------------------------------------------
  const ARCH = 'M8 244V92A20 20 0 0 1 22 60A23 23 0 0 1 50 31A25 25 0 0 1 82 14Q95 12 100 2Q105 12 118 14A25 25 0 0 1 150 31A23 23 0 0 1 178 60A20 20 0 0 1 192 92V244Z';
  function gate() {
    const id = `gt${++uid}`;
    const el = h('div.gate', { html: `<svg viewBox="0 0 200 250" aria-hidden="true"><defs><clipPath id="${id}"><path d="${ARCH}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe9"/><stop offset=".06" stop-color="#fbe3a4"/><stop offset=".45" stop-color="#eda94a"/><stop offset="1" stop-color="var(--hue)"/></linearGradient></defs><path class="void" d="${ARCH}"/><g clip-path="url(#${id})"><g class="lite" style="transform:translateY(250px)"><rect x="0" y="0" width="200" height="260" fill="url(#${id}g)"/><ellipse cx="100" cy="0" rx="120" ry="16" fill="#fff6d2" opacity=".4"/></g><path class="leaf" d="M100 0V250M30 110H88V230H30zM112 110H170V230H112zM30 96A34 40 0 0 1 88 60V96zM170 96A34 40 0 0 0 112 60V96z"/></g><path class="fr" d="${ARCH}"/><path class="fr2" d="${ARCH}" transform="translate(6 7) scale(.94 .955)"/></svg>` });
    const b = h('b'), t = h('span');
    el.append(h('div.nums', null, b, t));
    let shown = 0, turn = 0;
    el.set = (score, target, ms = 0) => {
      const mine = ++turn;
      GL.$('.lite', el).style.transform = `translateY(${250 - 236 * Math.min(1, score / target)}px)`;
      t.textContent = `of ${GL.fmt(target)}`;
      if (!ms) { shown = score; b.textContent = GL.fmt(score); return; }
      const from = shown, t0 = performance.now(); shown = score;
      (function go() { if (mine !== turn) return; const k = Math.min(1, (performance.now() - t0) / ms); b.textContent = GL.fmt(from + (score - from) * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected && mine === turn) requestAnimationFrame(go); })();
    };
    return el;
  }
  const star = r => { const g = GL.rng(`chart ${r}`), n = { glint: 1, pair: 2, thread: 2, triad: 3, storey: 3, bridge: 4, path: 5, white: 7 }[r], p = Array.from({ length: n }, (_, i) => [12 + (46 * i) / Math.max(1, n - 1) * 0.98 + g.int(-3, 3), 14 + g.int(0, 34)]); return `<svg viewBox="0 0 70 62" aria-hidden="true"><path class="ln" d="M${p.map(q => q.join(' ')).join('L')}"/>${p.map(([x, y]) => `<path class="st" d="M${x} ${y - 7}L${x + 1.8} ${y - 1.8}L${x + 7} ${y}L${x + 1.8} ${y + 1.8}L${x} ${y + 7}L${x - 1.8} ${y + 1.8}L${x - 7} ${y}L${x - 1.8} ${y - 1.8}z"/>`).join('')}</svg>`; };
  const oilArt = (hue, full = true) => `<svg viewBox="0 0 46 66" style="--c:${hue}" aria-hidden="true">${full ? '<path class="lq" d="M8 40Q22 34 38 40Q40 60 23 60Q6 60 8 40Z"/>' : ''}<path class="gl" d="M18 6h10v14q14 8 13 24-1 18-18 18T5 44Q4 28 18 20zM15 6h16"/></svg>`;

  // A first look at a room nobody has shown you yet: read, then be asked
  GL.glance = (host, id, label = 'Ask me') => new Promise(res => {
    const r = GL.rooms[id], w = GL.wings[r.wing];
    const go = h('button.btn.main', { 'data-first': '', onclick: () => { off(); GL.snd('tap'); res(); } }, label);
    host.replaceChildren(h('div.glance', { style: { '--hue': w.hue } }, GL.card(id), h('span.new', null, `${w.subject}, floor ${r.floor}. New to you.`), h('h2', null, r.name), h('p.gist', { html: rich(r.g || '') }), h('p.t', { html: rich((r.t || [''])[0]) }), r.svg ? h('div.pic', { html: r.svg.replace('<svg', '<svg class="pic"') }) : '', (r.t || [])[1] ? h('p.t', { html: rich(r.t[1]) }) : '', r.h ? h('p.locus', { html: rich(r.h) }) : '', h('div.askme', null, go)));
    const off = GL.onKey(k => (k === 'Enter' || k === ' ' ? (go.click(), true) : false));
    if (GL.mode !== 'touch') go.focus({ preventScroll: true });
    host.closest('.over')?.scrollTo(0, 0);
    GL.snd('open');
  });

  // ---- the run ----------------------------------------------------------------------------------
  GL.screen('run', host => {
    const run = S.run.live;
    if (!run) { setTimeout(() => GL.go('night', {}, { replace: true, cut: true })); return; }
    let alive = true, busy = false, quick = 1, picks = [];
    const T = GL.TIER[run.tier], started = Date.now(), had = run.secs || 0;
    const stash = () => { run.secs = had + Math.round((Date.now() - started) / 1000); S.run.live = run; GL.save(); };
    const wait = ms => GL.wait(ms / quick);
    host.classList.add('flat');

    const where = h('div.where'), G = gate(), note = h('div'), fname = h('h3'), lum = h('b.lum'), foc = h('b.foc'), res = h('div.res');
    const bench = h('div.bench'), play = h('div.play'), hand = h('div.hand'), deal = h('div.deal'), table = h('div.table');
    const root = h('div.run', null, h('aside.score', null, where, G, h('div.read', null, fname, h('div.mult', null, lum, h('i', null, '×'), foc)), res, note), table);
    host.append(root);
    const hue = () => GL.wings[GL.wingIds[(run.seed + run.floor) % 6]].hue;

    const tick = (el, v) => { if (el.textContent !== v) { el.textContent = v; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } };
    const readout = (name, L, F, n) => { fname.replaceChildren(name || '\u00a0', n > 1 ? h('small', null, `level ${n}`) : ''); tick(lum, L == null ? '0' : GL.fmt(L)); tick(foc, F == null ? '0' : String(Math.round(F * 10) / 10)); };
    function side() {
      root.style.setProperty('--hue', hue());
      const nm = run.phase === 'shop' ? 'The bazaar' : run.phase === 'choose' || run.phase === 'reward' ? 'The stair' : run.guard ? GL.GUARD[run.guard].name : ['First door', 'Second door', 'Guardian'][run.door];
      where.replaceChildren(h('span', null, h('b', null, nm), `Floor ${run.floor} of ${T.floors}, ${T.name}`), h('button.iconbtn', { 'aria-label': 'Pause', onclick: pause }, icon('gear')));
      const inPlay = run.phase === 'play', open = inPlay || run.phase === 'reward';
      G.set(open ? run.score : 0, open ? run.target : GL.targetFor(run));
      const left = inPlay ? GL.leftOver(run) : GL.lightings({ ...run, more: 0 });
      res.replaceChildren(
        h('span', { title: 'Lightings left' }, icon('flame'), `${left} ${GL.phone() ? '' : left === 1 ? 'lighting' : 'lightings'}`), h('span', { title: 'Redraws left' }, icon('redo'), `${inPlay ? run.redraws : 3} ${GL.phone() ? '' : 'redraws'}`),
        h('span.coins', { title: 'Coins' }, icon('coin'), String(run.coins)), h('span.flames', { title: 'Flames: lose a door and one goes out' }, Array.from({ length: Math.max(T.flames, run.flames) }, (_, i) => icon('heart', i < run.flames ? '' : 'out'))));
      note.replaceChildren(...(inPlay && run.guard ? [h('div.gnote', null, h('b', null, GL.GUARD[run.guard].say), GL.GUARD[run.guard].idea)] : inPlay && run.curse ? [h('div.gnote', null, h('b', null, GL.CURSE[run.curse].say))] : !inPlay && run.phase !== 'end' ? [h('div.gnote', null, h('b', null, GL.GUARD[run.guards[run.floor - 1]].name), `waits at the end of this floor. ${GL.GUARD[run.guards[run.floor - 1]].say}`)] : []));
    }
    function drawBench() {
      const n = Math.max(GL.slots(run), run.lenses.length);
      bench.replaceChildren(...run.lenses.map((l, i) => { const e = GL.lensEl(l, { run, onclick: () => lensInfo(i) }); if ((run.off || []).includes(i)) e.classList.add('off'); return e; }), ...Array.from({ length: Math.max(0, n - run.lenses.length) }, () => h('i.slot0')),
        h('div.oils', null, run.oils.map((o, i) => h('button.oil', { 'aria-label': GL.OIL[o].name, html: oilArt(GL.OIL[o].hue), onclick: () => oilInfo(i) }))));
    }
    async function lensInfo(i) {
      if (busy) return;
      const l = run.lenses[i], L = GL.LENS[l.id], sell = Math.floor(L.cost / 2);
      const v = await GL.modal({ title: L.name, body: h('div.body', null, h('div', { style: { width: '84px', float: 'left', margin: '0 18px 6px 0' }, html: GL.lensArt(l.id) }), h('p', { style: { 'font-size': '19px', 'font-weight': 500 }, html: rich(L.say) }), L.now ? h('p', null, `Now: ${L.now(l, run)}`) : '', h('p', { style: { color: 'var(--mist)', 'margin-top': '8px' } }, L.idea)), actions: [{ label: 'Keep it' }, { label: `Sell for ${sell}`, value: 'sell' }, ...(i ? [{ label: 'Move left', value: 'left' }] : [])] }).done;
      if (v === 'sell') { run.lenses.splice(i, 1); run.coins += sell; GL.snd('coin'); }
      if (v === 'left') { [run.lenses[i - 1], run.lenses[i]] = [run.lenses[i], run.lenses[i - 1]]; GL.snd('place'); }
      if (v === 'sell' || v === 'left') { stash(); side(); drawBench(); if (run.phase === 'play') preview(); if (run.phase === 'shop') phase(); }
    }
    async function oilInfo(i) {
      if (busy) return;
      const o = run.oils[i], O = GL.OIL[o], can = run.phase === 'play';
      const v = await GL.modal({ title: O.name, body: O.say + (can ? '' : ' Use it at a door.'), actions: can ? [{ label: 'Use it', value: 'use' }, { label: 'Keep it' }] : [{ label: 'Close' }] }).done;
      if (v !== 'use') return;
      run.oils.splice(i, 1);
      if (o === 'midnight') run.more++;
      if (o === 'ghee') run.boost = 2;
      if (o === 'camphor') run.still = true;
      if (o === 'mustard') run.mustard = 1;
      if (o === 'silver') run.quick = true;
      if (o === 'turpentine') run.redraws += 3;
      if (o === 'attar') attar();
      GL.snd('light'); GL.fx.embers(bench, O.hue, 26); GL.toast(`**${O.name}.** ${O.say}`, { hue: O.hue });
      stash(); side(); drawBench(); if (o === 'attar') await drawHand(true); preview();
    }
    function attar() {
      const all = run.deck.map((_, i) => i), at = i => ({ ...run.deck[i], i }), deg = i => all.filter(j => GL.linked(at(i), at(j))).length;
      const start = all.slice().sort((a, b) => deg(b) - deg(a) + Math.random() * 1.5 - 0.75)[0], got = [start];
      while (got.length < GL.handSize(run)) { const n = all.find(j => !got.includes(j) && got.some(i => GL.linked(at(i), at(j)))) ?? all.find(j => !got.includes(j)); if (n == null) break; got.push(n); }
      run.hand = got; run.pile = run.pile.filter(i => !got.includes(i)); picks = [];
    }

    // ---- hand ---------------------------------------------------------------------------------------
    const els = new Map();
    function cardEl(i) {
      const c = GL.cardOf(run, i), hid = (run.hid || []).includes(i), e = GL.card(c.id, { v: c.v });
      e.dataset.i = i;
      if (c.fx) e.append(h(`span.fx.${c.fx}`, null, GL.GLAZE[c.fx].name));
      if (hid) { e.classList.add('back'); e.setAttribute('aria-label', 'A face-down card'); }
      e.addEventListener('click', () => pick(i));
      return e;
    }
    // Tall phones show the hand in rows, so every name can be read. Otherwise the cards fan out.
    let lighting = false;
    function layout() {
      const n = hand.children.length;
      if (!n) return;
      const W = hand.clientWidth, cols = n <= 6 ? 3 : 4, rows = Math.ceil(n / cols), free = table.clientHeight - bench.offsetHeight - deal.offsetHeight - 64;
      const w = Math.floor(Math.min(122, (W - (cols - 1) * 9) / cols, (free / rows - 12) / 1.54)), rowed = GL.phone() && !lighting && w >= 84;
      hand.classList.toggle('rows', rowed); hand.style.setProperty('--hw', `${w}px`);
      const cw = hand.firstChild.offsetWidth;
      hand.style.setProperty('--gap', n > 1 && !rowed ? `${Math.min(10, Math.floor((W - 4 - n * cw) / (n - 1)))}px` : '10px');
      hand.firstChild.style.marginLeft = 0; hand.lastChild.style.marginRight = 0;
    }
    async function drawHand(fresh) {
      const old = new Map([...hand.children].map(e => [+e.dataset.i, e.getBoundingClientRect()]));
      if (fresh) old.clear();
      const list = run.hand.map(i => { const e = cardEl(i); els.set(i, e); return e; });
      hand.replaceChildren(...list);
      layout();
      let k = 0;
      for (const e of list) {
        const was = old.get(+e.dataset.i), now = e.getBoundingClientRect();
        if (was) { if (Math.abs(was.left - now.left) > 1) e.animate([{ transform: `translate(${was.left - now.left}px,${was.top - now.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1)' }); } else {
          GL.snd('draw', k);
          e.animate([{ transform: `translate(${innerWidth - now.left}px, 60px) rotate(16deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 330 / GL.speed, delay: (k++ * 55) / GL.speed, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1.1)' });
        }
      }
      if (k) await wait(180 + k * 55);
    }
    const seenOf = i => (run.hid || []).includes(i) && !picks.includes(i) ? null : GL.cardOf(run, i);
    function preview() {
      if (run.phase !== 'play') return;
      for (const [i, e] of els) { e.classList.toggle('sel', picks.includes(i)); e.setAttribute('aria-pressed', picks.includes(i)); }
      const sel = picks.map(i => GL.cardOf(run, i)), any = picks.length;
      for (const i of run.hand) { const c = seenOf(i), e = els.get(i); if (e) e.classList.toggle('near', any > 0 && any < 3 && !picks.includes(i) && !!c && sel.some(s => GL.linked(s, c))); }
      if (any && any <= 3) { const f = GL.figure(run, sel); readout(GL.FIG[f.id].name, f.lum, f.foc, f.n); } else readout(any > 3 ? 'Too many to light' : '', null, null);
      say(any === 0 ? 'Choose up to three cards. Gold ones link to your choice.' : any > 3 ? 'Light at most three. You can redraw up to five.' : GL.FIG[GL.figure(run, sel).id].how + (any === 1 ? '. Add linked cards for more.' : '.'));
      lightB.disabled = busy || !any || any > 3; redrawB.disabled = busy || !any || !run.redraws;
      lightB.replaceChildren(icon('flame'), h('span', null, 'Light ', h('small', null, `${GL.leftOver(run)} left`)));
      redrawB.replaceChildren(icon('redo'), h('span', null, 'Redraw ', h('small', null, `${run.redraws} left`)));
    }
    function pick(i) {
      if (busy) return;
      const k = picks.indexOf(i);
      if (k >= 0) picks.splice(k, 1); else if (picks.length < 5) picks.push(i); else return GL.snd('bad');
      GL.snd(k >= 0 ? 'back' : 'flip'); preview();
    }
    const sayEl = h('p.say');
    const say = (t, why) => { sayEl.className = `say${why ? ' why' : ''}`; sayEl.innerHTML = rich(t); };
    const lightB = h('button.btn.main', { onclick: light }), redrawB = h('button.btn.quiet', { onclick: redraw });

    async function redraw() {
      if (busy || !picks.length || !run.redraws) return;
      busy = true;
      for (const i of picks) els.get(i)?.animate([{ transform: 'translateY(-24px)' }, { transform: 'translate(-60px, 240px) rotate(-14deg)', opacity: 0 }], { duration: 240, fill: 'forwards' });
      GL.snd('flip'); await wait(200);
      GL.redraw(run, picks.slice()); picks = [];
      stash(); side(); await drawHand(); busy = false; preview();
    }

    // ---- lighting -------------------------------------------------------------------------------------
    async function light() {
      if (busy || !picks.length || picks.length > 3) return;
      busy = true; quick = 1; lightB.disabled = redrawB.disabled = true;
      const chosen = picks.slice(); picks = [];
      const cards = chosen.map(i => { const c = GL.cardOf(run, i), r = S.rooms[c.id]; return { ...c, lv: r ? r.lv : 0, was: !!(r && r.m), faded: !!(r && r.n && GL.recall(c.id) < 0.9), first: !(r && r.n) }; });
      // lift the cards onto the table
      const from = chosen.map(i => els.get(i).getBoundingClientRect());
      const out = chosen.map(i => { const e = cardEl(i); e.classList.remove('back'); e.tabIndex = -1; return e; });
      chosen.forEach(i => { els.get(i).remove(); els.delete(i); });
      lighting = true;
      play.replaceChildren(...out, sayEl); say(''); layout();
      out.forEach((e, k) => { const b = e.getBoundingClientRect(); e.animate([{ transform: `translate(${from[k].left - b.left}px,${from[k].top - b.top}px)` }, { transform: 'none' }], { duration: 300 / GL.speed, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
      GL.snd('place'); await wait(330);
      if (!alive) return;

      const trail = h('div.trail', null, cards.map(() => h('i'))), box = h('div'), over = h('div.over', null, trail, box);
      table.append(over);
      const lit = []; let missed = 0;
      const rescue = () => (run.quick ? 'Quicksilver' : !run.forgiven && run.calling === 'archivist' ? 'Archivist' : !run.forgiven2 && GL.stat(run, 'forgive') ? 'Write-Ahead Log' : ''); // what rolls the next miss back
      for (const [k, c] of cards.entries()) {
        trail.children[k].className = 'at';
        const known = run.known.includes(c.id);
        if (!k && known && GL.stat(run, 'memo')) {
          lit.push({ ...c, speed: 0 }); trail.children[k].className = 'ok'; GL.snd('perfect', 3);
          box.replaceChildren(h('div.memo', null, GL.card(c.id, { v: c.v }), h('h3', null, 'Memoization'), h('p', null, 'You solved this room earlier tonight, so it answers itself.')));
          await wait(1300); if (!alive) return; continue;
        }
        if (c.first && !run.firsts.includes(c.id)) { await GL.glance(box, c.id); if (!alive) return; run.firsts.push(c.id); stash(); }
        const spec = GL.sparkFor(c.id, { v: c.v });
        const r = await GL.playSpark(box, spec, { timed: !run.still, tf: GL.timeFactor(run), strike: GL.strikes(run), next: k < cards.length - 1 ? 'Next card' : 'See the light', tools: (s, ok) => (ok ? '' : [GL.peek ? GL.btn('Read the room', () => GL.peek(s.room), 'quiet') : '', rescue() ? h('p.rolled', null, h('b', null, `${rescue()}. `), 'This miss is rolled back.') : '']) });
        if (!alive) return;
        let ok = r.ok;
        const d = run.deck[c.i];
        d.up = GL.clamp((d.up || 0) + (ok ? 0.4 : -0.35), -0.6, 2);
        run.asked = (run.asked || 0) + 1;
        if (!ok) {
          if (!run.missed.includes(c.id)) run.missed.push(c.id);
          const save = rescue();
          if (save) { ok = true; run[{ Quicksilver: 'quick', Archivist: 'forgiven' }[save] || 'forgiven2'] = save !== 'Quicksilver'; }
        }
        if (ok) { lit.push({ ...c, speed: r.speed, first: c.first && r.ok }); trail.children[k].className = 'ok'; } else { missed++; trail.children[k].className = 'no'; }
        stash();
      }
      run.mustard = 0;
      over.classList.add('out'); await wait(150); over.remove();
      cards.forEach((c, k) => out[k].classList.add(lit.some(l => l.i === c.i) ? 'lit' : 'miss'));

      run.hand = run.hand.filter(i => !chosen.includes(i));
      const res = GL.tally(run, lit, missed), before = run.score, goal = run.target;
      GL.settle(run, lit, missed, res);
      let note = '';
      if (missed && GL.stat(run, 'refund') && !run.refunded) { run.refunded = true; run.used--; note = '**Backtracking.** That lighting is not spent.'; }
      if (run.score < run.target && GL.leftOver(run) <= 0 && GL.stat(run, 'extra') && !run.scaled) { run.scaled = true; run.more++; note = '**Auto Scaling.** One more lighting appears.'; }
      stash();
      await beam(res, cards, lit, out, before, goal);
      if (!alive) return;
      if (note) GL.toast(note, { hue: 'var(--gold)' });
      if (run.score >= run.target) return won();
      if (GL.leftOver(run) <= 0) return lost();
      run.table = chosen; GL.stir(run); GL.deal(run); run.table = []; stash();
      side(); drawBench();
      await wait(cards.length > 1 && GL.$('.say.why', play) ? 900 : 250);
      if (!alive) return;
      out.forEach((e, k) => e.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px) scale(.8)', opacity: 0 }], { duration: 260, delay: k * 40, fill: 'forwards' }));
      await wait(260);
      play.replaceChildren(sayEl); lighting = false;
      await drawHand(); busy = false; preview();
    }

    // The optical bench: every step of the score, one flash each
    async function beam(res, cards, lit, out, before, goal) {
      const skip = () => (quick = 6);
      host.addEventListener('pointerdown', skip);
      const n = res.steps.length, H = hue(), lensAt = i => bench.children[i];
      const fig = GL.FIG[res.fig.id];
      if (!lit.length) { readout('Nothing caught', 0, 0); say('No card was solved, so there is nothing to light.'); GL.snd('miss'); await wait(1100); host.removeEventListener('pointerdown', skip); return; }
      const why = [];
      for (let a = 0; a < lit.length; a++) for (let b = a + 1; b < lit.length; b++) { const br = GL.bridgeOf(lit[a].id, lit[b].id); if (br) { why.push(br.why); const key = `${br.a}|${br.b}`; if (!S.stat.bridges[key]) { S.stat.bridges[key] = 1; GL.toast('**New bridge found.**', { icon: 'link', hue: H }); } } }
      const pairs = []; out.forEach((e, a) => out.forEach((f, b) => { if (a < b && lit.some(l => l.i === cards[a].i) && lit.some(l => l.i === cards[b].i) && GL.linked(cards[a], cards[b])) pairs.push([e, f]); }));
      pairs.forEach(([e, f]) => GL.fx.beam(e, f, '#ffe9b0', { w: 5, dur: 0.9 }));
      if (why.length) say(why.join(' '), true); else say(`${fig.name}. ${fig.how}.`);
      let last = null, note = 0;
      for (const st of res.steps) {
        const ms = Math.max(120, 420 - n * 16), [kind, i] = st.who.split(':');
        if (kind === 'fig') { readout(fig.name, res.fig.lum, res.fig.foc, res.fig.n); GL.snd('light'); if (res.fig.id === 'white') { GL.fx.flash('#fff', 0.55); GL.wingIds.forEach((w, k) => GL.fx.beam([0, innerHeight * 0.3], [innerWidth, innerHeight * (0.1 + 0.14 * k)], GL.wings[w].hue, { w: 9, dur: 1.2 })); } await wait(ms + 120); continue; }
        const at = kind === 'card' ? out[cards.findIndex(c => c.i === lit[+i].i)] : kind === 'lens' ? lensAt(+i) : G;
        if (!at) continue;
        if (kind === 'card') { at.classList.remove('pop'); void at.offsetWidth; at.classList.add('pop'); GL.snd('count', note++ * 2); GL.fx.beam(at, lum, GL.wings[GL.rooms[lit[+i].id].wing].hue, { w: 3 }); }
        if (kind === 'lens') { at.classList.remove('fire'); void at.offsetWidth; at.classList.add('fire'); GL.snd('lens', note++); const p = GL.fx.xy(at), q = last || [p[0] - 130, p[1]]; GL.fx.beam([q[0], q[1] - 4], [p[0], p[1] - 4], '#fff3cc', { w: 6, dur: 0.5 }); last = p; }
        const txt = { lum: `${st.v > 0 ? '+' : ''}${st.v}`, foc: `${st.v > 0 ? '+' : ''}${st.v}`, x: `×${st.v}`, no: 'no effect', off: 'off', zero: 'zero', level: 'equal' }[st.k];
        GL.fx.num(at, txt, { lum: 'l', foc: 'f', x: 'x', zero: 'x' }[st.k] || 'c');
        if (kind !== 'guard') { tick(lum, GL.fmt(st.lum)); tick(foc, String(Math.round(st.foc * 10) / 10)); }
        await wait(ms);
      }
      await wait(160);
      const share = res.total / goal;
      if (res.total) {
        GL.fx.num(play, GL.fmt(res.total), 'x big'); GL.snd('hit', Math.min(3, share * 3)); GL.fx.shake(4 + Math.min(16, share * 14)); GL.fx.beam(play, G, H, { w: Math.min(16, 6 + share * 8), dur: 0.6 }); GL.fx.burst(play, H, 20 + Math.min(60, share * 60), { v: 8 });
        G.set(Math.min(before + res.total, 1e15), goal, 700);
      } else { GL.snd('miss'); say(run.guard === 'overfitting' ? 'You have used that figure already. The Overfitter knows it by heart.' : 'All or nothing, and it was nothing.'); }
      await wait(800);
      if (run.score !== before + res.total) { GL.toast('**Lethe swallows some of your light.**', { hue: '#8fb0ac' }); }
      if (run.target !== goal) GL.toast(`**The target grows** to ${GL.fmt(run.target)}.`, { hue: 'var(--red)' });
      G.set(run.score, run.target, 400);
      host.removeEventListener('pointerdown', skip); quick = 1;
    }

    // ---- outcomes ----------------------------------------------------------------------------------------
    async function won() {
      G.classList.add('won'); GL.snd('win'); GL.fx.flash('#ffe9b0', 0.4); GL.fx.burst(G, '#f3c65f', 70, { v: 9 });
      const p = GL.payout(run);
      run.coins += p.sum; run.phase = 'reward'; run.todo = run.reward.slice(); run.paid = p; run.offer = null;
      run.doors = (run.doors || 0) + 1;
      S.run.best[run.tier] = Math.max(S.run.best[run.tier] || 0, run.doors);
      stash(); await wait(1100); if (alive) { G.classList.remove('won'); busy = false; phase(); }
    }
    async function lost() {
      if (!run.fell) { run.fell = true; run.flames--; GL.snd('lose'); GL.fx.flash('#000', 0.6); stash(); side(); await wait(900); }
      if (!alive) return;
      busy = false;
      if (run.flames <= 0) return finish(false);
      await GL.modal({ close: false, title: 'The door holds', body: `You were ${GL.fmt(run.target - run.score)} short, and a flame goes out. **${plural(run.flames, 'flame')}** left. Same door, fresh hand.`, actions: [{ label: 'Try again' }] }).done;
      if (!alive) return;
      GL.startDoor(run, { r: run.reward, curse: run.curse, retry: true }); stash(); phase();
    }
    function finish(win) {
      run.phase = 'end'; run.win = win;
      S.run.live = null; S.run.won = S.run.won || {};
      if (win) { S.run.wins++; S.run.won[run.tier] = (S.run.won[run.tier] || 0) + 1; }
      run.lenses.forEach(l => { S.lenses[l.id] = (S.lenses[l.id] || 0) + 1; });
      S.run.top = Math.max(S.run.top || 0, run.best || 0);
      run.secs = had + Math.round((Date.now() - started) / 1000);
      GL.save(); GL.emit('night', run); GL.go('dawn', { run, stay: false }, { replace: true });
    }

    // ---- phases --------------------------------------------------------------------------------------------
    function stage(...kids) { table.classList.add('wide'); const b = h('div.stagebox', { style: { 'pointer-events': 'none' } }, h('div.mid', null, kids)); setTimeout(() => (b.style.pointerEvents = ''), 260 / GL.speed); /* a double tap must not choose twice */ table.replaceChildren(bench, b); if (GL.mode === 'keys' || GL.mode === 'pad') GL.focus(GL.$('[data-first]', b)); return b; }
    function phase() {
      if (!alive) return;
      picks = []; lighting = false; els.clear(); side(); drawBench(); readout('', null, null);
      const lvl = run.phase === 'play' ? (run.guard ? 3 : Math.min(2, run.floor > 2 ? 2 : 1)) : 0;
      GL.music.mood(GL.wingIds[(run.seed + run.floor) % 6], lvl);
      ({ choose, play: table_, reward, shop })[run.phase]();
    }
    async function table_() {
      table.classList.remove('wide');
      table.replaceChildren(bench, play, hand, deal);
      play.replaceChildren(sayEl); deal.replaceChildren(redrawB, lightB);
      // the game may have been closed while the light was still counting
      if (run.score >= run.target) { busy = true; return won(); }
      if (GL.leftOver(run) <= 0) { busy = true; return lost(); }
      if (run.hand.length < Math.min(GL.handSize(run), run.deck.length)) { GL.deal(run); stash(); }
      if (run.guard && !run.used && !run.met) {
        busy = true; run.met = true; GL.snd('guard');
        const g = GL.GUARD[run.guard];
        await GL.modal({ close: false, cls: 'boss', title: g.name, body: h('div.body', null, h('div', { style: { width: '150px', margin: '0 auto 12px' }, html: GL.guardArt(run.guard) }), h('p', { style: { 'font-size': '21px', 'text-align': 'center', color: '#ffcabd', 'font-weight': 600 } }, g.say), h('p', { style: { 'text-align': 'center', color: 'var(--mist)' } }, g.idea)), actions: [{ label: `Face it: ${GL.fmt(run.target)}`, cls: 'hot' }] }).done;
        busy = false; if (!alive) return;
      }
      preview(); await drawHand(true); preview();
      if (!S.seen.table) { S.seen.table = 1; GL.save(); tutorial(); }
    }
    function choose() {
      if (run.door === 2) { run.met = false; GL.startDoor(run, { r: [] }); stash(); return phase(); }
      run.offer = run.offer || GL.doorsFor(run); stash();
      const open = d => { GL.snd('open'); run.offer = null; GL.startDoor(run, d); stash(); phase(); };
      stage(h('h2', null, run.floor === 1 && !run.door ? `${run.offer.length > 2 ? 'Three' : 'Two'} doors, one lamp` : `Floor ${run.floor}: which way?`), h('p', null, 'Every door hides a reward. Bring enough light and it is yours.'),
        h(`div.doors${run.offer.length > 2 ? '.three' : ''}`, null, run.offer.map((d, k) => { const R = GL.REWARD[d.r[0]]; return h('button.door', { style: { '--c': ['#dc3f2f', '#2f80d0', '#36a06b'][k] }, 'data-first': k ? null : '', onclick: () => open(d) }, icon(R.icon, 'big'), h('b', null, R.name), h('span', null, d.r[1] ? `and ${GL.REWARD[d.r[1]].name.toLowerCase()}` : R.say), d.curse ? h('span.curse', null, GL.CURSE[d.curse].say) : '', h('span.tg', null, GL.fmt(GL.targetFor(run, run.door, d.curse)))); })));
    }
    const nextDoor = () => {
      run.offer = null; run.paid = null;
      if (run.door === 2) { if (run.floor >= T.floors) return finish(true); run.phase = 'shop'; run.shop = { items: GL.stock(run), cost: 2, taught: false }; } else { run.door++; run.phase = 'choose'; }
      stash(); phase();
    };
    const done1 = () => { run.todo.shift(); run.offer = null; stash(); reward(); };
    function gainLens(id) {
      if (run.lenses.length >= GL.slots(run) && id !== 'hyper') { pickOut(id); return false; }
      run.lenses.push({ id }); GL.snd('light'); return true;
    }
    async function pickOut(id) {
      const m = GL.modal({ title: 'The bench is full', cls: 'plain', body: h('div', { style: { display: 'grid', gap: '9px' } }, h('p', null, `Swap one out for ${GL.LENS[id].name}, or leave it.`), run.lenses.map((l, i) => GL.lensEl(l, { big: true, onclick: () => m.close(i) }))), actions: [{ label: 'Leave it', value: -1, cls: 'quiet' }] });
      const v = await m.done;
      if (v != null && v >= 0) { run.coins += Math.floor(GL.LENS[run.lenses[v].id].cost / 2); run.lenses[v] = { id }; GL.snd('light'); }
      if (run.phase === 'reward') done1(); else { stash(); phase(); }
    }
    const chartCard = (f, onclick, first) => { const F = GL.FIG[f], a = GL.figBase(run, f); return h('button.chartc', { onclick, 'data-first': first ? '' : null }, h('div', { html: star(f) }), h('div', null, h('b', null, `Chart of the ${F.name}`), h('span', null, `${F.how}. Level ${a.n} to ${a.n + 1}: ${a.lum} × ${a.foc} becomes ${a.lum + F.up[0]} × ${a.foc + F.up[1]}.`))); };
    function reward() {
      if (!alive) return;
      side(); drawBench();
      const r = run.todo[0], pay = run.paid;
      const head = pay ? h('p', null, `+${pay.sum} coins: ${pay.base} for the door${pay.left ? `, ${pay.left} for lightings you did not need` : ''}${pay.interest ? `, ${pay.interest} interest` : ''}.`) : '';
      if (pay) { GL.snd('coin'); }
      run.paid = null;
      if (!r) {
        if (!pay) return nextDoor();
        const last = run.floor >= T.floors;
        return void stage(h('h2', null, last ? 'Lethe lets go' : 'The guardian falls'), head, h('button.btn.main', { 'data-first': '', onclick: () => { GL.snd('tap'); nextDoor(); } }, last ? 'See the dawn' : 'To the bazaar'));
      }
      if (r === 'coins') return void stage(h('h2', null, 'Nine coins'), head, h('p', null, 'Left on the sill by someone who no longer needs them.'), h('button.btn.main', { 'data-first': '', onclick: () => { run.coins += 9; GL.snd('coin'); done1(); } }, 'Take them'));
      if (r === 'flame') return void stage(h('h2', null, 'A flame'), head, h('p', null, 'It was still burning, after all this time.'), h('button.btn.main', { 'data-first': '', onclick: () => { run.flames++; GL.snd('light'); done1(); } }, 'Carry it'));
      if (r === 'lens') { run.offer = run.offer || GL.lensPool(run, 3); stash(); return void stage(h('h2', null, 'Choose a lens'), head, h('div.offers', null, run.offer.map((id, k) => { const e = GL.lensEl({ id }, { big: true, onclick: () => { if (gainLens(id)) done1(); } }); if (!k) e.dataset.first = ''; return e; })), GL.btn('Take 3 coins instead', () => { run.coins += 3; done1(); }, 'quiet')); }
      if (r === 'chart') { run.offer = run.offer || GL.rand.sample(GL.figIds.slice(1), 3); stash(); return void stage(h('h2', null, 'Choose a star chart'), head, h('div.offers', null, run.offer.map((f, k) => chartCard(f, () => { run.charts[f] = (run.charts[f] || 0) + 1; GL.snd('light'); done1(); }, !k)))); }
      if (r === 'oil') { run.offer = run.offer || GL.rand.sample(Object.keys(GL.OIL), 2); stash(); return void stage(h('h2', null, 'Two oils'), head, h('div.offers.row', null, run.offer.map(o => h('div', { style: { width: '190px' } }, h('div', { style: { width: '64px', margin: '0 auto 8px' }, class: 'oil', html: oilArt(GL.OIL[o].hue) }), h('b', null, GL.OIL[o].name), h('p', null, GL.OIL[o].say)))), h('button.btn.main', { 'data-first': '', onclick: () => { for (const o of run.offer) if (run.oils.length < 4) run.oils.push(o); else run.coins += 2; GL.snd('light'); done1(); } }, 'Take both')); }
      if (r === 'glaze') {
        run.offer = run.offer || { g: GL.rand.pick(Object.keys(GL.GLAZE)), c: GL.rand.sample(run.deck.map((_, i) => i).filter(i => !run.deck[i].fx), 4) }; stash();
        const g = GL.GLAZE[run.offer.g]; let used = false;
        return void stage(h('h2', null, `Glaze: ${g.name.toLowerCase()}`), head, h('p', null, `${g.say} Choose a card for it.`), h('div.offers.row', null, run.offer.c.map((i, k) => { const e = GL.card(run.deck[i].id, { v: GL.cardV(run, i), onclick: () => { if (used) return; used = true; run.deck[i].fx = run.offer.g; GL.snd('light'); GL.fx.burst(e, '#f3c65f', 30); run.todo.shift(); run.offer = null; stash(); setTimeout(reward, 420); } }); if (!k) e.dataset.first = ''; return e; })));
      }
      if (r === 'room') { run.offer = run.offer || GL.newRooms(run, 3); stash(); return void stage(h('h2', null, 'Learn a new room'), head, h('p', null, 'It joins your deck. Rooms that link to what you hold make better figures.'), h('div.offers.row', null, run.offer.map((id, k) => roomOffer(id, () => learn(id, done1), !k))), GL.btn('Not now', done1, 'quiet')); }
    }
    const roomOffer = (id, onclick, first) => { const n = [...GL.rooms[id].links].filter(x => run.deck.some(d => d.id === x)).length, e = GL.card(id, { onclick }); if (first) e.dataset.first = ''; return h('div', { style: { display: 'grid', 'justify-items': 'center', gap: '8px' } }, e, h('span', { style: { 'font-size': '15px', color: n ? '#ffe09a' : 'var(--mist)' } }, n ? `${plural(n, 'link')} to your deck` : 'no links yet')); };
    async function learn(id, then) {
      const over = h('div.over'), box = h('div'); over.append(box); table.append(over);
      await GL.glance(box, id, 'Add it to my deck');
      if (!alive) return;
      if (!run.firsts.includes(id)) run.firsts.push(id);
      run.deck.push({ id }); over.remove(); GL.snd('light'); then();
    }
    function shop() {
      const sh = run.shop, buy = (it, fn) => () => { if (run.coins < it.cost) { GL.snd('bad'); return GL.toast('Not enough coins.'); } if (fn() === false) return; run.coins -= it.cost; it.sold = true; GL.snd('buy'); stash(); phase(); };
      const offer = (it, el) => h(`div.offer${it.sold ? '.sold' : it.cost > run.coins ? '.dear' : ''}`, null, h('span.price', null, icon('coin'), String(it.cost)), el);
      const show = it => {
        if (it.k === 'lens') return offer(it, GL.lensEl({ id: it.id }, { big: true, onclick: buy(it, () => { if (run.lenses.length >= GL.slots(run) && it.id !== 'hyper') { GL.toast('The bench is full. Tap a lens above to sell it.'); GL.snd('bad'); return false; } run.lenses.push({ id: it.id }); }) }));
        if (it.k === 'chart') return offer(it, chartCard(it.id, buy(it, () => { run.charts[it.id] = (run.charts[it.id] || 0) + 1; })));
        const O = GL.OIL[it.id];
        return offer(it, h('button.chartc', { onclick: buy(it, () => { if (run.oils.length >= 4) { GL.toast('Your oil shelf is full.'); return false; } run.oils.push(it.id); }) }, h('div.oil', { style: { width: '40px', height: '58px' }, html: oilArt(O.hue) }), h('div', null, h('b', null, O.name), h('span', null, O.say))));
      };
      stage(h('h2', null, 'The bazaar'), h('p', null, `You have ${plural(run.coins, 'coin')}. Tap a lens on your bench to sell or move it. Lenses fire from left to right.`),
        h('div.shop', null, h('div', null, sh.items.filter(i => i.k === 'lens').map(show)), h('div', null, sh.items.filter(i => i.k !== 'lens').map(show))),
        h('div.names', null,
          GL.btn(`New goods: ${sh.cost}`, () => { if (run.coins < sh.cost) return GL.toast('Not enough coins.'); run.coins -= sh.cost; sh.cost++; sh.items = GL.stock(run); stash(); phase(); }, 'quiet small', 'redo'),
          sh.taught ? '' : GL.btn('Learn a room: free', () => { sh.offer = sh.offer || GL.newRooms(run, 3); stash(); stage(h('h2', null, 'Learn a new room'), h('div.offers.row', null, sh.offer.map(id => roomOffer(id, () => learn(id, () => { sh.taught = true; stash(); phase(); })))), GL.btn('Back to the bazaar', phase, 'quiet')); }, 'quiet small', 'door'),
          run.deck.length > 8 ? GL.btn('Drop a card: 3', () => { if (run.coins < 3) return GL.toast('Not enough coins.'); stage(h('h2', null, 'Drop which card?'), h('p', null, 'A smaller deck finds its figures more often.'), h('div.offers.row', null, run.deck.map((d, i) => GL.card(d.id, { small: true, onclick: () => { run.coins -= 3; run.deck.splice(i, 1); run.hand = []; run.pile = []; GL.snd('flip'); stash(); phase(); } }))), GL.btn('Keep them all', phase, 'quiet')); }, 'quiet small', 'close') : ''),
        h('button.btn.main', { 'data-first': '', onclick: () => { GL.snd('wipe'); run.floor++; run.door = 0; run.phase = 'choose'; run.shop = null; run.offer = null; stash(); phase(); } }, `Climb to floor ${run.floor + 1}`));
    }

    async function pause() {
      if (busy && !GL.$('.over', table)) return;
      const v = await GL.modal({ title: 'Paused', body: h('div.body', null, h('p', null, 'The night waits for you. Leave now and it will be here when you come back.'), h('div', { style: { display: 'grid', gap: '4px', 'margin-top': '14px', 'font-size': '16px' } }, GL.figIds.map(f => { const b = GL.figBase(run, f); return h('div', { style: { display: 'grid', 'grid-template-columns': '110px 1fr auto', gap: '10px' } }, h('strong', null, GL.FIG[f].name), h('span', { style: { color: 'var(--mist)' } }, GL.FIG[f].how), `${b.lum} × ${b.foc}`); }))), actions: [{ label: 'Keep going' }, { label: 'Leave for now', value: 'leave' }, { label: 'Settings', value: 'set' }, { label: 'End this night', value: 'end' }] }).done;
      if (v === 'leave') { stash(); GL.home(); }
      if (v === 'set' && GL.settings) GL.settings();
      if (v === 'end' && await GL.modal({ title: 'End this night?', body: 'What you learned stays lit. The lenses and coins are gone.', actions: [{ label: 'Keep going' }, { label: 'End it', value: 1 }] }).done === 1) finish(false);
    }
    async function tutorial() {
      const tips = [['How a night works', 'Fill the door with light before you run out of **lightings**. Each card is a room from your subjects. Choose up to three, answer their sparks, and every one you solve adds light.'], ['Links are everything', 'Cards that connect make better **figures**. Two linked rooms from different subjects are a **Bridge**. Three in a chain are a **Path**. Tap one card and its links glow gold.'], ['Lumens times focus', 'Your score is **lumens × focus**. Lenses on the bench raise one or the other, and fire from left to right. Lose a door and you lose a flame, not the night.']];
      for (const [t, b] of tips) { if (!alive) return; await GL.modal({ title: t, body: b, actions: [{ label: t === tips[2][0] ? 'Light it up' : 'Next' }] }).done; }
    }

    const offKey = GL.onKey((k, e) => {
      if (k === 'Escape') { pause(); return true; }
      if (run.phase !== 'play' || busy) return false;
      if (/^[1-9]$/.test(k) && run.hand[k - 1] != null) { pick(run.hand[k - 1]); return true; }
      if (k === 'l' || k === 'y' || (k === 'Enter' && document.activeElement === document.body)) { light(); return true; }
      if (k === 'r' || k === 'x') { redraw(); return true; }
      return false;
    });
    const offHints = GL.hints(host, [['1-5', 'A', 'choose'], ['L', 'Y', 'light'], ['R', 'X', 'redraw'], ['Esc', 'B', 'pause']]);
    const onSize = () => layout();
    addEventListener('resize', onSize);
    GL.nowRun = { run, light, pick, redraw, get busy() { return busy; } };
    phase();
    return () => { alive = false; offKey(); offHints(); removeEventListener('resize', onSize); GL.nowRun = null; };
  });

  // ---- after the night ---------------------------------------------------------------------------------------
  GL.screen('dawn', (host, { run }) => {
    const acc = run.asked ? Math.round(100 * (1 - run.missed.length / Math.max(run.missed.length, run.asked))) : 0, first = run.firsts.filter(id => S.rooms[id] && S.rooms[id].n);
    const chips = (ids, n) => h('div.names', null, ids.slice(0, n).map(id => h('button.chip', { style: { '--hue': GL.wings[GL.rooms[id].wing].hue }, onclick: () => GL.peek && GL.peek(id) }, GL.rooms[id].name)));
    const mins = Math.max(1, Math.round((run.secs || 0) / 60)), few = GL.phone() ? 5 : 8;
    host.append(h('div.mid.dawn', null,
      h('div', { style: { width: 'min(190px, 36vw, 21vh)', '--hue': GL.wings[GL.CALL[run.calling].wing].hue }, html: GL.avatar(run.calling) }),
      h('h2', null, run.win ? 'Dawn over the palace' : run.floor > 3 ? 'So close to dawn' : 'The night wins this one'),
      h('p', null, run.win ? `${GL.TIER[run.tier].name} survived. Lethe took nothing from you tonight.` : `You reached floor ${run.floor}, door ${run.door + 1}. Everything you learned is still lit.`),
      h('div.tallys', null, [[run.doors || 0, 'doors opened'], [run.solved || 0, 'sparks solved'], [first.length, 'rooms first lit'], [GL.fmt(run.best || 0), 'best lighting'], [mins, mins === 1 ? 'minute' : 'minutes']].map(([a, b]) => h('div', null, h('b', null, String(a)), h('span', null, b)))),
      first.length ? [h('h3', null, 'New windows in the palace'), chips(first, few)] : '',
      run.missed.length ? [h('h3', null, 'Worth another look'), chips(run.missed, few)] : '',
      h('div.names', null, h('button.btn.main', { 'data-first': '', onclick: () => { GL.snd('tap'); GL.go('night', {}, { replace: true }); } }, 'One more night'), GL.btn('Back to the palace', GL.home, 'quiet'))));
    GL.music.mood('home', 0); GL.snd(run.win ? 'win' : 'light');
    if (run.win) for (let i = 0; i < 5; i++) setTimeout(() => GL.fx.burst([innerWidth * (0.15 + 0.7 * Math.random()), innerHeight * (0.2 + 0.3 * Math.random())], GL.wings[GL.wingIds[i]].hue, 50, { v: 7 }), i * 380);
  });
})(globalThis.GL);
