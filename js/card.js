// Room cards: ivory tarot cards, each with a sigil grown from the room's own id.
(function (GL) {
  const memo = {};
  const P = (r, a) => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;

  // A rangoli: rings of petals, stars and dots with one shared symmetry
  GL.sigil = id => {
    if (memo[id]) return memo[id];
    const r = GL.rng(`sigil ${id}`), n = r.pick([5, 6, 7, 8, 8, 9, 10, 12]), tau = Math.PI * 2, up = -Math.PI / 2;
    const out = [], ring = f => Array.from({ length: n }, (_, i) => f(up + (i * tau) / n, i)).join('');
    const kinds = {
      petal(a, b) { const w = (tau / n) * (0.24 + r.f() * 0.2); return ring(t => `<path d="M${P(a, t)}Q${P((a + b) / 2, t - w)} ${P(b, t)}Q${P((a + b) / 2, t + w)} ${P(a, t)}"/>`); },
      star(a, b) { const k = r.int(2, Math.max(2, Math.floor((n - 1) / 2))); return `<path d="${Array.from({ length: n }, (_, i) => `M${P(b, up + (i * tau) / n)}L${P(b, up + ((i + k) * tau) / n)}`).join('')}"/>`; },
      dots(a, b) { const d = (a + b) / 2, z = 1.1 + r.f() * 1.6; return ring(t => `<circle class="dot" cx="${P(d, t).split(' ')[0]}" cy="${P(d, t).split(' ')[1]}" r="${z.toFixed(1)}"/>`); },
      arch(a, b) { const w = tau / n / 2; return ring(t => `<path d="M${P(a, t - w)}Q${P(b * 1.12, t)} ${P(a, t + w)}"/>`); },
      ray(a, b) { return `<path d="${Array.from({ length: n * 2 }, (_, i) => `M${P(a, up + (i * tau) / n / 2)}L${P(i % 2 ? (a + b) / 2 : b, up + (i * tau) / n / 2)}`).join('')}"/>`; },
      ring(a, b) { return `<circle cx="50" cy="50" r="${b.toFixed(1)}"/><circle cx="50" cy="50" r="${(b - 2.2).toFixed(1)}"/>`; },
      drop(a, b) { return ring(t => `<path class="full" d="M${P(a, t)}Q${P(b, t - 0.16)} ${P(b, t)}Q${P(b, t + 0.16)} ${P(a, t)}"/>`); },
    };
    const cuts = [r.int(5, 9), r.int(15, 20), r.int(25, 31), 42], order = r.shuffle(Object.keys(kinds));
    out.push(`<circle class="full" cx="50" cy="50" r="${(cuts[0] * 0.45).toFixed(1)}"/>`);
    for (let i = 0; i < 3; i++) out.push(kinds[order[i]](cuts[i], cuts[i + 1]));
    if (r.chance(0.5)) out.push(`<circle cx="50" cy="50" r="45"/>`);
    return (memo[id] = `<svg class="sigil" viewBox="0 0 100 100" aria-hidden="true">${out.join('')}</svg>`);
  };

  // o: { v, onclick, small, lumens }
  GL.card = (id, o = {}) => {
    const r = GL.rooms[id], w = GL.wings[r.wing], k = GL.know(id), light = GL.light(id), fading = k && k.n && GL.recall(id) < 0.9;
    const el = GL.h(`button.card.pickable${o.small ? '.small' : ''}${!k || !k.n ? '.dark' : ''}${fading ? '.fading' : ''}`, { style: { '--hue': w.hue, '--light': Math.max(0.12, light).toFixed(2) }, data: { room: id, wing: r.wing }, 'aria-label': `${r.name}, ${w.short}` },
      GL.h('span.face', null,
        GL.h('span.top', null, GL.h('span.sub', null, w.short), o.v ? GL.h('span.pips', null, [1, 2, 3].map(i => GL.h(`i${i <= o.v ? '.on' : ''}`))) : ''),
        GL.h('span.arch', { html: GL.sigil(id) }),
        GL.h('span.nm', null, r.name),
        GL.h('span.bot', null, GL.h('span.lv', null, [1, 2, 3, 4, 5].map(i => GL.h(`i${k && k.lv >= i ? '.on' : ''}`))), GL.h('span.tag', null, !k || !k.n ? 'unlit' : fading ? 'fading' : ''))));
    if (o.onclick) el.addEventListener('click', o.onclick);
    return el;
  };
})(globalThis.GL);
