// Title and home: a big menu over the living palace.
(function (GL) {
  const { h, icon, S } = GL;
  GL.homeItems = () => {
    const due = GL.due().length, live = S.run.live;
    return [
      { id: 'night', name: 'Night Run', look: 'all', say: live ? `Your night is waiting: floor ${live.floor}, door ${live.door + 1}.` : 'Cards, lenses, guardians. Climb until dawn.', go: () => GL.go(live ? 'run' : 'night') },
      { id: 'blitz', name: 'Blitz', look: 'hole', say: S.blitz.best ? `Three lives, faster and faster. Best: ${S.blitz.best}.` : 'Quick sparks, three lives, faster and faster.', go: () => GL.go('blitz') },
      { id: 'lamps', name: 'Lamps', look: 'gate', badge: due || '', say: due ? `${due} ${due === 1 ? 'room is' : 'rooms are'} fading. Five calm minutes brings them back.` : 'Nothing is fading. Come back tomorrow, or learn something new.', go: () => GL.go('lamps') },
      { id: 'wings', name: 'Palace', look: 'ma', say: `Six wings, 318 rooms. ${GL.lit().length} are lit.`, go: () => GL.go('wings') },
      { id: 'chambers', name: 'Chambers', look: 'cc', say: 'Hand-built puzzles, one big idea each.', go: () => GL.go('chambers') },
      { id: 'trials', name: 'Trials', look: 'db', say: 'Real exam questions, marked point by point.', go: () => GL.go('trials') },
    ];
  };

  GL.screen('title', host => {
    document.body.classList.add('open'); host.classList.add('flat');
    const start = () => { if (start.done) return; start.done = true; GL.snd('light'); GL.palace.intro(); GL.music.mood('home', 0); el.classList.add('gone'); setTimeout(() => GL.go('home', { fresh: true }, { replace: true, cut: true }), GL.calm() ? 100 : 1500); };
    const kept = h('small', null, 'Saved to your account, on every device');
    const el = h('button.title', { 'data-first': '', onclick: start }, h('h1', null, h('span', null, 'Genius'), ' ', h('span', null, 'Loci')), h('p', null, 'A palace of everything you learn'), h('i', null, S.run.n || GL.lit().length ? 'Light the lamps' : 'Tap to begin'), kept);
    host.append(el);
    const safe = () => kept.classList.add('on'), offline = GL.on('online', safe); if (GL.online) safe();
    GL.palace.focus(null, true);
    const off = GL.onKey(() => { start(); return true; });
    return () => { off(); offline(); document.body.classList.remove('open'); };
  });

  GL.screen('home', (host, p) => {
    if (!S.calling) { setTimeout(() => GL.go('oath', {}, { replace: true, cut: true })); return; }
    document.body.classList.add('open'); host.classList.add('flat');
    GL.palace.live(true); GL.palace.refresh(); GL.palace.focus(null); GL.music.mood('home', 0);
    const items = GL.homeItems(), say = h('p.hsay'), rk = GL.rank(), hue = GL.wings[GL.CALL[S.calling].wing].hue;
    const show = it => { say.textContent = it.say; GL.palace.focus(GL.phone() ? null : it.look === 'all' ? null : it.look); };
    const menu = h('nav.menu', null, items.map((it, i) => h('button', { data: { id: it.id }, 'data-first': i ? null : '', onclick: () => { GL.snd('tap'); it.go(); }, onfocus: () => show(it), onpointerenter: e => { if (e.pointerType === 'mouse') { show(it); e.currentTarget.focus({ preventScroll: true }); } } }, h('b', null, it.name, it.badge ? h('i.badge', null, String(it.badge)) : ''), h('small', null, it.say))));
    const who = h('button.who', { style: { '--hue': hue }, onclick: () => { GL.snd('tap'); GL.go('you'); }, 'aria-label': 'You' }, h('span.face', { html: GL.avatar(S.calling) }), h('span', null, h('b', null, rk.name), h('span.meter', null, h('i', { style: { transform: `scaleX(${rk.to})` } })), h('small', null, `${GL.CALL[S.calling].name}. ${GL.lit().length} of 318 windows lit`)));
    host.append(h('div.home', null, h('h1.word', null, 'Genius Loci'), menu, say, who),
      h('div.corner', null, h('button.iconbtn', { 'aria-label': 'Search every room', onclick: () => { GL.snd('tap'); GL.go('codex'); } }, icon('find')), h('button.iconbtn', { 'aria-label': 'Ask Tuti', onclick: () => { GL.snd('tap'); GL.ask(); } }, icon('parrot')), h('button.iconbtn', { 'aria-label': 'Settings', onclick: () => { GL.snd('tap'); GL.settings(); } }, icon('gear'))));
    say.textContent = items[0].say;
    if (p.fresh) host.classList.add('arrive');
    // the towers themselves are doors
    const sky = e => { if (e.target.closest('button')) return; const w = GL.palace.at(e.clientX, e.clientY); if (w) { GL.snd('tap'); GL.go('wing', { wing: w }); } };
    host.addEventListener('click', sky);
    host.addEventListener('pointermove', e => { host.style.cursor = !e.target.closest('button') && GL.palace.at(e.clientX, e.clientY) ? 'pointer' : ''; });
    const offH = GL.hints(host, [['↑↓', 'D', 'choose'], ['Enter', 'A', 'open'], ['/', 'Y', 'search']]);
    const offK = GL.onKey(k => { if (k === '/' || k === 'y') { GL.go('codex'); return true; } if (k === 'Escape') return true; if (/^[1-6]$/.test(k)) { items[k - 1].go(); return true; } return false; });
    const offS = GL.on('synced', () => GL.go('home', {}, { back: true, cut: true }));
    if (GL.mode !== 'touch') menu.firstChild.focus({ preventScroll: true });
    return () => { offH(); offK(); offS(); document.body.classList.remove('open'); GL.palace.live(false); };
  });

  // The first night: choose who you are
  GL.screen('oath', host => {
    document.body.classList.remove('open');
    let pick = null;
    const go = h('button.btn.main', { disabled: true, onclick: () => { S.calling = pick; GL.save(); GL.snd('win'); GL.go('home', { fresh: true }, { replace: true }); } }, 'Take the lamp');
    const calls = h('div.calls', null, Object.keys(GL.CALL).map((id, i) => { const c = GL.CALL[id]; return h('button.call', { style: { '--hue': GL.wings[c.wing].hue }, 'data-first': i ? null : '', onclick: e => { pick = id; GL.snd('place'); GL.fx.embers(e.currentTarget, GL.wings[c.wing].hue, 18); for (const b of calls.children) b.classList.toggle('on', b === e.currentTarget); go.disabled = false; go.textContent = `Become the ${c.name}`; } }, h('div', { html: GL.avatar(id), style: { width: '82%' } }), h('b', null, c.name), h('i', null, c.creed), h('span', null, c.say)); }));
    host.append(h('div.setup.oath', null, h('h2', null, 'Every night the palace goes dark'), h('p.lead', null, 'It stands on a lake beneath Lethe, a black hole that eats memories. Every window is one thing you know. You are the Lamplighter: what you learn, you light. What you forget, goes out.'), h('h3', null, 'Who are you?'), calls, h('div.startbar', null, h('span.quiet', null, 'You can change this any night.'), go)));
  });
})(globalThis.GL);
