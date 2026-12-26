// The River: count the ones in an endless stream while remembering almost nothing. This is the DGIM algorithm, played by hand.
(function (GL) {
  const { h, rich } = GL;
  GL.dgim = { // buckets, oldest first: { s: size, t: time of its newest one }
    clash(B) { for (let s = 1; s <= 4096; s *= 2) { const i = B.map((b, k) => (b.s === s ? k : -1)).filter(k => k >= 0); if (i.length > 2) return [i[0], i[1]]; } return null; },
    guess(B, t, k) { const I = B.filter(b => b.t > t - k); return I.length ? I.reduce((a, b) => a + b.s, 0) - I[0].s + I[0].s / 2 : 0; },
  };
  const L = [{ name: 'One lantern at a time', n: 14, ms: 0, p: 0.72 }, { name: 'The current', n: 18, ms: 2600, p: 0.65 }, { name: 'Old light fades', n: 24, ms: 2300, p: 0.7, w: 14 }, { name: 'Rapids', n: 28, ms: 1700, p: 0.72, w: 20 }, { name: 'Three in the dark', n: 30, ms: 1500, p: 0.8, w: 24, blind: 1 }, { name: 'The flood', n: 40, ms: 1150, p: 0.8, w: 30 }];
  GL.chamber({
    id: 'river', wing: 'da', name: 'The River', say: 'Ones and zeros float past for ever. Keep a few lanterns that remember how many ones went by.', rooms: ['da/dgim', 'da/stream'],
    how: 'Every **1** lights a lantern of size 1. The law: never more than **two lanterns of one size**. When a third appears, tap the **two oldest** of that size (they are on the left) and they melt into one of double size. That may cause the next clash. Do it before the next 1 arrives.',
    art: '<path class="h" d="M8 62c12-9 20 9 32 0s20 9 32 0 14 4 20 2M8 78c12-9 20 9 32 0s20 9 32 0 14 4 20 2"/><circle cx="26" cy="36" r="14"/><circle cx="54" cy="40" r="10"/><circle cx="74" cy="43" r="7"/><circle cx="89" cy="45" r="4"/>',
    levels: L,
    play(host, lv, api) {
      const ms = GL.S.set.timers ? lv.ms * (GL.S.set.timers > 1 ? 1.6 : 1) : 0, bits = Array.from({ length: lv.n }, () => (api.r.chance(lv.p) ? 1 : 0)); let t = 0, B = [], slips = 0, sel = null, timer = null, ended = false;
      const river = h('div', { style: { display: 'flex', gap: '5px', 'justify-content': 'flex-end', overflow: 'hidden', height: '46px', 'align-items': 'center' } }), row = h('div', { style: { display: 'flex', gap: '10px', 'align-items': 'flex-end', 'justify-content': 'flex-end', 'flex-wrap': 'wrap', 'min-height': '190px', padding: '10px 0' } }), note = h('p.goal', { 'aria-live': 'polite', style: { 'min-height': '3em' } }), acts = h('div.rowx');
      const slip = m => { slips++; GL.snd('bad'); GL.fx.shake(6); note.innerHTML = rich(m); };
      function draw() {
        river.replaceChildren(...bits.slice(0, t).slice(-26).map((b, i, a) => h('span', { style: { flex: 'none', width: '30px', height: '38px', display: 'grid', 'place-items': 'center', 'border-radius': '7px', font: '400 22px var(--title)', background: b ? 'linear-gradient(#fff3cc,#e9b44c)' : 'rgba(20,58,64,.72)', color: b ? '#1a1410' : 'var(--mist)', opacity: lv.w && a.length - i > lv.w ? 0.3 : 1 } }, String(b))), h('span', { style: { color: 'var(--mist)', flex: 'none' } }, t < lv.n ? '←' : ''));
        const c = GL.dgim.clash(B); row.replaceChildren(...B.map((b, i) => { const z = 42 + 15 * Math.log2(b.s); return h('button', { 'aria-label': `lantern of size ${b.s}`, onclick: () => tap(i), style: { width: `${z}px`, height: `${z * 1.2}px`, 'border-radius': '50% 50% 42% 42%', display: 'grid', 'place-items': 'center', font: `400 ${20 + 3 * Math.log2(b.s)}px var(--title)`, color: '#1a1410', background: `radial-gradient(circle at 50% 62%, #fffbe9, #f3c65f 55%, ${sel === i ? '#dc3f2f' : '#b9721f'})`, 'box-shadow': sel === i ? '0 0 0 4px #fff3cc, 0 0 34px #f3c65f' : `0 0 ${12 + 6 * Math.log2(b.s)}px rgba(243,198,95,.5)`, transition: 'transform .15s', animation: 'rise .2s' } }, lv.blind ? '' : String(b.s)); }));
        if (!note.dataset.hold) note.innerHTML = rich(c ? `Three lanterns of size **${B[c[0]].s}**${ms ? '. Quick.' : '. Tap the two oldest.'}` : ended ? '' : `${t ? '' : 'Every **1** lights a lantern. Never keep more than **two of one size**: melt the two oldest into one. '}${t} of ${lv.n} drops.${lv.w ? ` Only the last ${lv.w} count: older lanterns go out by themselves.` : ''}`);
      }
      function tap(i) {
        if (api.over || ended) return; if (sel == null) { sel = i; GL.snd('focus'); return draw(); } if (sel === i) { sel = null; return draw(); } const a = Math.min(sel, i), b = Math.max(sel, i), c = GL.dgim.clash(B); sel = null; delete note.dataset.hold;
        if (!c) { slip('Nothing needs to melt now. Two of a size are allowed.'); note.dataset.hold = 1; return draw(); } if (a !== c[0] || b !== c[1]) { slip(B[a].s !== B[b].s ? 'Only equal lanterns melt together.' : 'The two **oldest** of that size melt, never the newest.'); note.dataset.hold = 1; return draw(); }
        B[b] = { s: B[b].s * 2, t: B[b].t }; B.splice(a, 1); GL.snd('light'); draw(); if (!GL.dgim.clash(B)) { if (!ms) manual(); if (t >= lv.n) ask(); }
      }
      function drop() { if (api.over || ended) return; if (t >= lv.n) return; const c = GL.dgim.clash(B); if (c && bits[t]) { slip('Too slow: a new 1 arrived while three lanterns were alike. I melted them for you.'); while (GL.dgim.clash(B)) { const [a, b] = GL.dgim.clash(B); B[b] = { s: B[b].s * 2, t: B[b].t }; B.splice(a, 1); } sel = null; note.dataset.hold = 1; } else if (!c) delete note.dataset.hold; if (bits[t]) B.push({ s: 1, t: t + 1 }); t++; if (lv.w) { const n = B.length; B = B.filter(b => b.t > t - lv.w); if (B.length < n) { GL.snd('flip'); sel = null; } } GL.snd(bits[t - 1] ? 'place' : 'tick'); draw(); if (!GL.dgim.clash(B)) { if (!ms) manual(); if (t >= lv.n) ask(); } }
      const manual = () => acts.replaceChildren(t < lv.n ? GL.btn('Next drop', () => { if (GL.dgim.clash(B)) { slip('First melt the two oldest of the three.'); return; } drop(); }) : '');
      function ask() {
        if (ended) return; ended = true; clearInterval(timer); const k = Math.max(5, Math.min(t, lv.w || t) - api.r.int(2, 5)), est = GL.dgim.guess(B, t, k), real = bits.slice(t - k, t).reduce((a, b) => a + b, 0), inn = B.filter(b => b.t > t - k), opts = new Set([est]); for (const d of [inn[0].s / 2, -inn[0].s / 2, inn[0].s, 2, -2, 3, 4]) if (opts.size < 4 && est + d > 0) opts.add(est + d);
        note.innerHTML = rich(`The river stops. **About how many 1s were among the last ${k} drops?** ${inn.length < B.length ? `${B.length - inn.length} ${B.length - inn.length === 1 ? 'lantern is' : 'lanterns are'} too old to count. ` : ''}Add every lantern that is recent enough, but take only **half** of the oldest of them.${lv.blind || true ? ` The recent ones are: ${inn.map(b => b.s).join(', ')}.` : ''}`);
        const pick = v => { if (v !== est) return slip('Sum all the recent ones, then remove half of the oldest one: part of it may lie outside the window.'); api.win(3 - slips, `The estimate is **${est}**, and the truth was **${real}**. With only ${B.length} lanterns the error can never exceed 50%, because only the oldest one is uncertain. For a window of $N$ bits DGIM needs $O(\\log^2 N)$ bits of memory instead of $N$.`); }; acts.replaceChildren(...api.r.shuffle([...opts]).map(v => h('button.btn.quiet', { onclick: () => pick(v) }, String(v)))); api.pick = () => pick(est);
      }
      host.append(river, h('div.panel', null, row), note, acts); draw(); if (ms) { acts.replaceChildren(h('button.btn.main', { onclick: e => { e.currentTarget.remove(); timer = setInterval(() => { if (!document.hidden && !GL.$('.modal')) drop(); }, ms / GL.speed); drop(); } }, 'Let it flow')); } else manual();
      api.solve = () => { clearInterval(timer); for (let g = 0; g < 400 && !ended; g++) { const c = GL.dgim.clash(B); if (c) { tap(c[0]); tap(c[1]); } else drop(); } api.pick(); }; return () => clearInterval(timer);
    },
  });
})(globalThis.GL);
