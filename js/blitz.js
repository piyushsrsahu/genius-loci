// Blitz: three flames, quick sparks, and a clock that never stops tightening.
(function (GL) {
  const { h, icon, S } = GL;
  const words = [[60, 'You are the storm.'], [40, 'Absurd.'], [25, 'Quick hands, quick mind.'], [12, 'Warming up nicely.'], [0, 'Every flame starts small.']];
  GL.screen('blitz', (host, p) => {
    let alive = true, n = 0, streak = 0, lives = 3, top = 0;
    const missed = [], lit = [], last = [];
    const num = h('b'), fl = h('span.flames', null, [0, 1, 2].map(() => icon('flame'))), chain = h('span.chain'), box = h('div.stagebox'), was = S.blitz.best;
    const draw = () => { num.textContent = n; [...fl.children].forEach((x, i) => x.classList.toggle('out', i >= lives)); chain.textContent = streak > 1 ? `${streak} in a row` : ''; host.style.setProperty('--heat', Math.min(1, n / 45)); };
    const wings = GL.myWings();
    host.append(h('div.blitz', null, h('header', null, h('button.iconbtn', { 'aria-label': 'Leave', onclick: GL.back }, icon('back')), fl, num, chain), box));
    draw();
    async function play() {
      GL.music.mood(GL.rand.pick(wings), 1);
      for (const c of ['3', '2', '1']) { box.replaceChildren(h('div.count', null, c)); GL.snd('tick'); await GL.wait(430); if (!alive) return; }
      while (alive && lives > 0) {
        const wing = GL.rand.pick(wings), pool = GL.wings[wing].floors.flatMap(f => f.rooms).filter(id => !last.includes(id));
        const id = GL.rand.weighted(pool, x => GL.weight(x) * (missed.includes(x) ? 3 : 1) * (S.rooms[x] && S.rooms[x].n ? 1.6 : 1));
        last.push(id); if (last.length > 14) last.shift();
        const v = n < 8 ? 1 : n < 22 ? GL.rand.pick([1, 2, 2]) : GL.rand.pick([2, 3, 3]);
        const r = await GL.playSpark(box, GL.sparkFor(id, { v, quick: true }), { timed: true, quick: true, tf: Math.max(0.5, 1.25 * Math.pow(0.984, n)) });
        if (!alive) return;
        if (r.ok) { n++; streak++; top = Math.max(top, streak); if (r.lit) lit.push(id); if (streak % 12 === 0 && lives < 3) { lives++; GL.snd('light'); GL.toast('Twelve in a row. A flame comes back.', { icon: 'flame' }); } if (n % 10 === 0) { GL.fx.flash(GL.wings[wing].hue, 0.25); GL.music.level(Math.min(3, 1 + Math.floor(n / 10))); } }
        else { lives--; streak = 0; if (!missed.includes(id)) missed.push(id); GL.fx.shake(9); }
        num.classList.remove('tick'); void num.offsetWidth; if (r.ok) num.classList.add('tick');
        draw();
      }
      if (alive) end();
    }
    function end() {
      const best = n > was; S.blitz.n++; S.blitz.best = Math.max(was, n); GL.save(); GL.emit('night'); GL.snd(best ? 'win' : 'lose'); GL.music.level(0);
      if (best && n) GL.fx.burst([innerWidth / 2, innerHeight / 3], '#e9b44c', 120, { v: 10 });
      box.replaceChildren(h('div.mid', null, h('h2', null, String(n)), h('p', null, best && was ? `A new best, up from ${was}. ${words.find(w => n >= w[0])[1]}` : `${words.find(w => n >= w[0])[1]} Your best is ${S.blitz.best}.`), h('div.tallys', null, h('div', null, h('b', null, String(top)), h('span', null, 'longest chain')), h('div', null, h('b', null, String(lit.length)), h('span', null, 'rooms first lit'))),
        missed.length ? [h('p', null, 'These put your flames out. Tap one to learn it.'), h('div.names', null, missed.map(id => h('button.chip', { style: { '--hue': GL.wings[GL.rooms[id].wing].hue }, onclick: () => GL.peek(id, { look: 1 }) }, GL.rooms[id].name)))] : '',
        h('div.names', null, h('button.btn.main', { 'data-first': '', onclick: () => GL.go('blitz', {}, { replace: true, cut: true }) }, 'Again'), missed.length ? GL.btn('Practise what I missed', () => GL.go('drill', { ids: [...missed], title: 'After the storm' }, { replace: true }), 'quiet') : '', GL.btn('Done', GL.back, 'quiet'))));
      const f = GL.$('[data-first]', box); if (f && GL.mode !== 'touch') f.focus();
    }
    play();
    return () => { alive = false; };
  });
})(globalThis.GL);
