// Start the game once the content is in.
(function (GL) {
  const files = GL.wingIds.flatMap(w => [1, 2, 3, 4, 5].map(n => `${w}${n}`).concat(`${w}-pyq`)), bar = GL.$('.loading i');
  let n = 0;
  const load = (f, tries = 3) => new Promise(res => {
    const s = document.createElement('script');
    s.src = `data/${f}.js`;
    s.onload = () => { if (bar) bar.style.transform = `scaleX(${++n / files.length})`; res(true); };
    s.onerror = () => { s.remove(); if (tries > 1) setTimeout(() => load(f, tries - 1).then(res), 900); else res(false); };
    document.head.append(s);
  });

  // When a new version of the page arrives, the save and the open screen come along.
  const hot = globalThis.claude && claude.hot, STAY = /^(home|wings|wing|lamps|codex|you|trials|question|paper|chambers|chamber|level|night|run)$/;
  if (hot && hot.snapshot) hot.snapshot(() => { const at = GL.at(); return { save: JSON.stringify(GL.S), at: at && STAY.test(at.id) ? { id: at.id, params: at.params } : null }; });
  const before = new Promise(res => { if (hot && hot.ready) { hot.ready(res); setTimeout(res, 4000); } else res(hot && hot.data); });

  // Fonts never hold the page up; the title only waits a moment for its typeface.
  const type = new Promise(res => {
    const l = GL.$('#fonts'), go = () => { l.media = 'all'; document.fonts.load('400 40px "Rozha One"').then(res, res); };
    if (l.media === 'all') go(); else { l.addEventListener('load', go); l.addEventListener('error', res); }
    setTimeout(() => { l.media = 'all'; res(); }, 1500);
  });

  GL.loaded = Promise.all([before, type, ...files.map(f => load(f))]).then(([old, , ...ok]) => {
    GL.missing = files.filter((f, i) => !ok[i]);
    if (GL.missing.length) { // half a palace is worse than none
      GL.$('#stage').replaceChildren(GL.h('div.loading', null, GL.h('b', null, 'Genius Loci'), GL.h('p', null, 'The palace did not load completely. Check the connection and try again.'), GL.h('button.btn.main', { onclick: () => location.reload() }, 'Try again')));
      return;
    }
    if (old && old.save) try { GL.takeOver(JSON.parse(old.save)); } catch { /* the copy in this browser is good enough */ }
    GL.emit('ready');
    GL.palace.start();
    if (old && old.at) GL.go(old.at.id, old.at.params || {}, { cut: true }); else GL.go('title', { stay: true }, { cut: true });
  });
})(globalThis.GL);
