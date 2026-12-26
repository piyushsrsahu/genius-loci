// The Wumpus Below: every step can be proved, or priced. The game counts possible worlds so you can see what logic knew.
(function (GL) {
  const { h, rich, icon } = GL;
  const P = 0.2;
  // A cave: n x n rooms, pits (each with chance 1 in 5), one wumpus, one gold
  function cave(n, r) {
    const N = n * n, near = c => [c % n ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1, c - n, c + n].filter(x => x >= 0 && x < N), free = [...Array(N).keys()].filter(c => c !== 0);
    const w = r.pick(free.filter(c => !near(0).includes(c))), pits = new Set(free.filter(c => c !== w && !near(0).includes(c) && r.chance(P))), gold = r.pick(free.filter(c => !pits.has(c) && c !== w && !near(0).includes(c)));
    return { n, N, near, w, pits, gold, dead: false };
  }
  // The chance that each unseen room kills you, given everything felt so far
  function risk(C, seen) {
    const S = [...seen], edge = [...new Set(S.flatMap(C.near))].filter(c => !seen.has(c)), windy = S.filter(c => C.near(c).some(x => C.pits.has(x))), calm = new Set(S.filter(c => !windy.includes(c)).flatMap(C.near)), E = edge.filter(c => !calm.has(c));
    let tot = 0; const hit = {}; E.forEach(c => (hit[c] = 0));
    for (let m = 0; m < 1 << E.length; m++) { const on = new Set(E.filter((c, i) => (m >> i) & 1)); if (!windy.every(c => C.near(c).some(x => on.has(x)))) continue; const p = Math.pow(P / (1 - P), on.size); tot += p; on.forEach(c => (hit[c] += p)); }
    const smelly = S.filter(c => C.near(c).includes(C.w)), den = C.dead ? [] : [...Array(C.N).keys()].filter(c => !seen.has(c) && S.every(s => C.near(s).includes(c) === smelly.includes(s)));
    const out = {}; for (let c = 0; c < C.N; c++) if (!seen.has(c)) { const pit = c in hit ? hit[c] / tot : calm.has(c) ? 0 : P, w = den.includes(c) ? 1 / den.length : 0; out[c] = { pit, w, all: 1 - (1 - pit) * (1 - w) }; }
    out.den = den; return out;
  }
  // Plays by pure logic (and best odds when allowed) to grade a cave
  function solve(C, odds) {
    const c = { ...C }, seen = new Set([0]), path = []; let hard = 0, bets = 0, shot = 0;
    for (let g = 0; g < 60; g++) {
      if (seen.has(c.gold)) return { ok: true, hard, bets, shot, path };
      const R = risk(c, seen), edge = [...new Set([...seen].flatMap(c.near))].filter(x => !seen.has(x)), safe = edge.filter(x => R[x].all < 1e-9);
      if (safe.length) { const x = safe.sort((a, b) => a - b)[0]; if (c.near(x).filter(s => seen.has(s)).every(s => c.near(s).some(q => c.pits.has(q)) || (!c.dead && c.near(s).includes(c.w)))) hard++; seen.add(x); path.push(x); continue; }
      if (!c.dead && R.den.length === 1 && edge.includes(R.den[0])) { c.dead = true; shot++; path.push('s' + R.den[0]); continue; }
      if (!odds || !edge.length) return { ok: false };
      const best = edge.sort((a, b) => R[a].all - R[b].all)[0]; bets++; if (c.pits.has(best) || (!c.dead && best === c.w)) return { ok: false }; seen.add(best); path.push(best);
    }
    return { ok: false };
  }
  const find = (L, r) => { for (let k = 0; k < 6000; k++) { const C = cave(L.n, r), s = solve(C, L.bets); if (s.ok && s.hard >= (L.hard || 0) && s.hard <= (L.hard || 0) + 2 && !!s.shot === !!L.shot && (L.bets ? s.bets === L.bets : true) && s.path.length >= (L.min || 4)) return { C, s }; } return null; };
  GL.chamber({
    id: 'wumpus', wing: 'ai', name: 'The Wumpus Below', say: 'A cave, a smell, a cold draught. Prove which rooms are safe before you step into them.', rooms: ['ai/logic', 'ai/resolution', 'ai/forward'],
    how: 'A **breeze** means a pit is in a room next door. A **stench** means the wumpus is next door. Gold **glitters** only when you stand on it. Each unknown room holds a pit with chance 1 in 5. Never gamble when a safe step can be proved: that costs a star. When nothing is safe, take the best odds. Shoot only when you know.',
    art: '<path d="M12 84C10 40 26 16 50 16s40 24 38 68"/><circle class="h" cx="38" cy="50" r="7"/><circle class="h" cx="62" cy="50" r="7"/><path d="M32 70l6-6 6 6 6-6 6 6 6-6 6 6M36 26l-8-12M64 26l8-12"/>',
    levels: [{ name: 'First steps', n: 4 }, { name: 'Between two draughts', n: 4, hard: 1, min: 6 }, { name: 'Two smells make a fact', n: 4, hard: 2, min: 6 }, { name: 'One arrow', n: 4, shot: 1, min: 5 }, { name: 'Deeper', n: 5, hard: 3, min: 9 }, { name: 'The best odds', n: 4, bets: 1, min: 5, rooms: ['ai/chance', 'ai/logic'] }, { name: 'The long dark', n: 6, hard: 4, min: 13 }, { name: 'Two bets', n: 5, bets: 2, min: 8, rooms: ['ai/chance', 'ai/logic'] }],
    play(host, lv, api) {
      const got = find(lv, api.r) || find({ n: lv.n }, api.r), C = got.C, n = C.n, seen = new Set([0]), marks = {}; let slips = 0, mode = 'walk', arrow = 1, here = 0;
      const board = h('div', { style: { display: 'grid', 'grid-template-columns': `repeat(${n}, minmax(0, 1fr))`, gap: '5px', width: `min(100%, ${n * 92}px)`, margin: '0 auto' } }), note = h('p.goal', { 'aria-live': 'polite', style: { 'min-height': '4.2em' } }), modes = h('div.seg');
      const at = c => `column ${(c % n) + 1}, row ${Math.floor(c / n) + 1}`, felt = c => [C.near(c).some(x => C.pits.has(x)) && 'breeze', !C.dead && C.near(c).includes(C.w) && 'stench', c === C.gold && 'gold'].filter(Boolean), pct = x => `${Math.round(100 * x)}%`;
      const ART = { breeze: '<path d="M4 9c6-5 9 4 15-1s7-1 7-1M4 16c6-5 9 4 15-1s7-1 7-1"/>', stench: '<path d="M8 24c-4-6 4-8 0-14M15 24c-4-6 4-8 0-14M22 24c-4-6 4-8 0-14"/>', gold: '<path d="M15 4l8 9-8 13-8-13z"/>' };
      const edge = () => [...new Set([...seen].flatMap(C.near))].filter(x => !seen.has(x));
      function draw(end) {
        modes.replaceChildren(...[['walk', 'Walk'], ['mark', 'Mark'], ...(arrow && !C.dead ? [['shoot', 'Shoot']] : [])].map(([k, t]) => h(`button${mode === k ? '.on' : ''}`, { onclick: () => { mode = k; GL.snd('place'); draw(); } }, t)));
        const E = edge(), cells = [];
        for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) {
          const c = y * n + x, s = seen.has(c), open = E.includes(c), f = s ? felt(c) : [];
          cells.push(h('button', { disabled: api.over || (!open && !(mode === 'mark' && !s)), 'aria-label': `${at(c)}${s ? `, ${f.join(' and ') || 'quiet'}` : open ? ', unknown' : ''}`, onclick: () => act(c), style: { 'aspect-ratio': '1', 'border-radius': '10px', 'corner-shape': 'scoop', display: 'grid', 'place-items': 'center', position: 'relative', background: s ? (c === here ? 'linear-gradient(#fff3cc,#e9c877)' : '#d9c99f') : open ? 'rgba(48,104,110,.72)' : 'rgba(12,38,43,.75)', color: s ? '#1a1410' : 'var(--ivory)', 'box-shadow': open && !api.over ? 'inset 0 0 0 1.5px rgba(243,232,208,.6)' : 'inset 0 0 0 1px var(--line)', 'font-weight': 650 } },
            s ? h('span', { html: `<svg viewBox="0 0 ${Math.max(1, f.length) * 30} 30" style="width:${Math.min(88, 44 * Math.max(1, f.length))}%;max-height:46px;fill:none;stroke:#1a1410;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round">${f.map((k, i) => `<g transform="translate(${i * 30})"${k === 'gold' ? ' fill="#e9b44c"' : ''}>${ART[k]}</g>`).join('')}</svg>` }) : end && C.pits.has(c) ? 'pit' : end && c === C.w ? (C.dead ? 'dead' : 'wumpus') : end && c === C.gold ? 'gold' : marks[c] || (open ? '?' : '')));
        }
        board.replaceChildren(...cells);
      }
      function act(c) {
        if (api.over) return;
        if (mode === 'mark') { marks[c] = { undefined: 'pit?', 'pit?': 'beast?', 'beast?': 'safe', safe: '' }[marks[c] || undefined]; GL.snd('place'); return draw(); }
        const R = risk(C, seen);
        if (mode === 'shoot') { arrow = 0; mode = 'walk'; if (c === C.w) { C.dead = true; if (R.den.length > 1) { slips++; note.innerHTML = rich(`A scream in the dark. It is dead, but that was a guess: ${R.den.length} rooms were possible.`); } else note.innerHTML = rich('A scream in the dark. You knew, and you were right. Its room is safe now, unless there is a pit in it.'); GL.snd('perfect'); GL.fx.shake(8); } else { slips++; GL.snd('miss'); note.innerHTML = rich(`Silence. The arrow is gone, and it was not there. ${R.den.length > 1 ? `The smells allowed ${R.den.length} rooms.` : 'The smells had already told you where.'}`); } return draw(); }
        const best = edge().sort((a, b) => R[a].all - R[b].all)[0], k = R[c].all, lazy = k > R[best].all + 1e-9;
        if (lazy) slips++;
        if (C.pits.has(c) || (!C.dead && c === C.w)) { GL.fx.shake(14); api.lose(lazy ? `That room had a ${pct(k)} chance of killing you, and ${at(best)} had ${R[best].all < 1e-9 ? 'none: it was provably safe' : `only ${pct(R[best].all)}`}.` : `You took the best odds there were, ${pct(1 - k)} to live, and lost. The decision was right. The world was not kind.`, C.pits.has(c) ? 'You fell' : 'It was awake'); return draw(true); }
        seen.add(c); here = c; GL.snd('place', seen.size); const f = felt(c);
        if (c === C.gold) { draw(); api.win(3 - slips, `You ${got.s.bets ? 'weighed' : 'proved'} your way to the gold in ${seen.size - 1} steps. ${slips ? 'But some steps were gambles when better ones existed.' : 'Every step was the best one logic allowed.'}\n\nThe game does what a knowledge-based agent does: it keeps every world that fits the percepts, and a room is safe only if it is safe in **all** of them. That is entailment, $KB \\models \\alpha$.`); return draw(true); }
        note.innerHTML = rich(lazy ? `You lived, but that was a gamble at ${pct(k)}. ${R[best].all < 1e-9 ? `${at(best)} was provably safe.` : `${at(best)} was only ${pct(R[best].all)}.`}` : f.length ? `You feel a **${f.join('** and a **')}**.` : 'Quiet. Nothing next door can hurt you.'); if (lazy) GL.snd('bad'); draw();
      }
      const think = GL.btn('What does logic know?', () => { if (api.over) return; const R = risk(C, seen), E = edge(), s = E.filter(c => R[c].all < 1e-9); slips++; GL.snd('open'); note.innerHTML = rich(s.length ? `${s.length} ${s.length === 1 ? 'room is' : 'rooms are'} provably safe. One is ${at(s[0])}: ${C.near(s[0]).some(x => seen.has(x) && !felt(x).length) ? 'a quiet room touches it.' : 'every arrangement of dangers that explains what you felt leaves it empty.'}` : !C.dead && R.den.length === 1 ? `Nothing is safe to walk into, but the wumpus can only be at ${at(R.den[0])}.` : `Nothing can be proved. The odds of dying: ${E.map(c => `${at(c)}, ${pct(R[c].all)}`).join('; ')}.`); }, 'quiet small');
      note.innerHTML = rich('You stand in the bottom left room. It is quiet, so its neighbours are safe.');
      host.append(h('div.two', null, board, h('div.col', null, note, modes, think, h('p.sub', null, 'Mark cycles through: pit?, beast?, safe.')))); draw();
      api.solve = () => got.s.path.forEach(x => { if (typeof x === 'string') { mode = 'shoot'; act(+x.slice(1)); } else act(x); });
    },
  });
})(globalThis.GL);
