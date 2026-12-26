// Bhulbhulaiya: be the search algorithm. Named after the labyrinth above the great hall in Lucknow.
(function (GL) {
  const { h, rich } = GL;
  const RULE = { bfs: ['Breadth-first', 'the cell with the fewest **steps** from the start', c => c.d], ucs: ['Uniform cost', 'the cell with the smallest **cost so far**, $g$', c => c.g], greedy: ['Greedy best-first', 'the cell with the smallest **guess to the goal**, $h$', c => c.h], astar: ['A*', 'the cell with the smallest $f = g + h$', c => c.g + c.h] };
  const L = [
    { name: 'Ripples', by: 'bfs', rooms: ['ai/bfs'], m: ['S....', '.##.#', '.#...', '...#G'], why: 'Breadth-first search spreads in rings. It finds the path with the fewest steps, but remembers a whole ring to do it: $O(b^d)$ memory.' },
    { name: 'Sand and stone', by: 'ucs', rooms: ['ai/bfs'], m: ['S3.1G', '1#.#1', '1.333', '..#..'], why: 'When steps cost different amounts, the nearest cell is not the cheapest. Uniform cost search is Dijkstra\'s algorithm, stopped when the goal is taken out.' },
    { name: 'The impatient guest', by: 'greedy', rooms: ['ai/heuristic'], m: ['S.....', '.####.', '...#..', '##.#.#', '.....G'], why: 'Greedy search only asks how close it looks. It is quick, and it is easily led into dead ends. It promises nothing about the length of the path.' },
    { name: 'Memory and hope', by: 'astar', m: ['S...#.', '.##...', '...#.#', '#.....', '..#.#G'], why: 'A* adds what it has paid to what it expects to pay. With a guess that never overestimates, the first path it finishes is the best one.' },
    { name: 'Uneven ground', by: 'astar', m: ['S22..', '.#.#.', '..4.2', '#.#..', '...3G'], why: 'Both parts matter now: sand raises $g$, distance raises $h$. Cells with $f$ above the best cost are never opened.' },
    { name: 'No help', by: 'astar', hide: 1, m: ['S..#..', '.#..2.', '.2#.#.', '...2..', '#.#..G'], why: 'You worked out Manhattan distance and $f$ in your head: exactly what the 7-mark question asks for.' },
    { name: 'A guess that lies', by: 'astar', k: 3, m: ['S1111G', '9#99#9', '111119', '1#1#19', '111111'], swap: ['S5552G', '1#99#1', '1.11.1', '9#9#91', '999991'], why: 'Here $h$ was three times too large. A* rushed at the goal and paid more than it had to. An **admissible** guess never overestimates: that is the whole condition for a best path.' },
    { name: 'The great maze', by: 'astar', hide: 1, m: ['S..#....', '.#...##.', '.#.#....', '...#.#.#', '##.....2', '....#.#.', '.##.2..G'], why: 'A large space, and still only a corridor of it was opened. A better heuristic makes the corridor thinner.' },
  ];
  GL.chamber({
    id: 'labyrinth', wing: 'ai', name: 'Bhulbhulaiya', say: 'You are not in the maze. You are the algorithm that searches it. Open the right cell, every time.', rooms: ['ai/astar', 'ai/heuristic', 'ai/bfs'],
    how: 'Lit cells are the **frontier**. Tap the one your algorithm would open next. Ties may be broken any way you like. Numbers in the corners: $g$, the cost so far, on the left, and $h$, the guess to the goal, on the right. Cells with a number cost that much to enter; plain cells cost 1.',
    art: '<path d="M14 14h72v72H14zM28 14v44M28 72h30V44h-16M58 28h14v44M72 86V72M42 28h2"/><path class="h" d="M20 80l8-22 14-14 16-16 22-6"/>',
    levels: L,
    play(host, lv, api) {
      const M = (lv.swap || lv.m).map(r => [...r]), R = M.length, C = M[0].length, rule = RULE[lv.by], cells = []; let S, G, slips = 0, opened = 0;
      M.forEach((r, y) => r.forEach((c, x) => { const o = { x, y, wall: c === '#', cost: /\d/.test(c) ? +c : 1, g: null, d: null, st: '' }; if (c === 'S') S = o; if (c === 'G') G = o; cells.push(o); }));
      cells.forEach(o => (o.h = (Math.abs(o.x - G.x) + Math.abs(o.y - G.y)) * (lv.k || 1)));
      const at = (x, y) => (x < 0 || y < 0 || x >= C || y >= R ? null : cells[y * C + x]), near = o => [at(o.x + 1, o.y), at(o.x, o.y + 1), at(o.x - 1, o.y), at(o.x, o.y - 1)].filter(q => q && !q.wall);
      const grid = h('div', { style: { display: 'grid', 'grid-template-columns': `repeat(${C}, minmax(0, 1fr))`, gap: '4px', width: `min(100%, ${C * 74}px)`, margin: '0 auto' } }), note = h('p.goal', { 'aria-live': 'polite', style: { 'min-height': '4.4em' } }), num = h('p.sub');
      const front = () => cells.filter(o => o.st === 'front'), low = () => Math.min(...front().map(rule[2]));
      function open(o) { o.st = 'done'; opened++; for (const q of near(o)) { const g = o.g + q.cost; if (q.st === 'done') continue; if (q.st !== 'front' || (lv.by !== 'bfs' && g < q.g)) { q.g = g; q.d = o.d + 1; q.from = o; q.st = 'front'; } } }
      function tap(o) {
        if (api.over || o.st !== 'front') return; const k = rule[2](o), b = low();
        if (k > b) { slips++; GL.snd('bad'); GL.fx.shake(4); const w = front().find(q => rule[2](q) === b); note.innerHTML = rich(`Not that one. ${lv.by === 'astar' ? `Its $f = ${o.g} + ${o.h} = ${k}$, but another cell has $f = ${b}$.` : `Its number is ${k}, and another cell has ${b}.`}`); w.hint = true; draw(); w.hint = false; return; }
        GL.snd('place', opened); note.innerHTML = ''; open(o);
        if (o === G) { let q = G; const path = []; while (q) { q.path = true; path.push(q); q = q.from; } draw(); const cost = G.g; const best = cheapest(); return api.win(slips ? (slips > 2 ? 1 : 2) : 3, `Goal reached at cost **${cost}** after opening ${opened} cells${cost > best ? `, but the true best is **${best}**` : lv.by === 'bfs' || lv.by === 'greedy' ? '' : ', and no path is cheaper'}.\n\n${lv.why}`); }
        draw();
      }
      function cheapest() { const D = new Map([[S, 0]]), done = new Set(); for (;;) { let b = null; for (const [q, d] of D) if (!done.has(q) && (!b || d < D.get(b))) b = q; if (!b) return Infinity; if (b === G) return D.get(b); done.add(b); for (const q of near(b)) if (!D.has(q) || D.get(q) > D.get(b) + q.cost) D.set(q, D.get(b) + q.cost); } }
      function draw() {
        num.textContent = `${rule[0]}. ${opened} opened, ${front().length} waiting.`;
        grid.replaceChildren(...cells.map(o => { const f = o.st === 'front', d = o.st === 'done', seen = f || d; return h(`button${o.hint ? '.nope' : ''}`, { disabled: !f, onclick: () => tap(o), 'aria-label': o.wall ? 'wall' : `row ${o.y + 1} column ${o.x + 1}`, style: { 'aspect-ratio': '1', position: 'relative', 'border-radius': '7px', display: 'grid', 'place-items': 'center', font: '400 21px var(--title)', background: o.wall ? '#050f11' : o.path ? 'linear-gradient(#fff3cc,#f3c65f)' : d ? '#a99a74' : f ? 'rgba(72,140,146,.85)' : o.cost > 1 ? 'rgba(150,110,60,.42)' : 'rgba(20,58,64,.72)', color: o.path || d ? '#1a1410' : 'var(--ivory)', 'box-shadow': f ? `inset 0 0 0 2px ${o.hint ? '#fff3cc' : 'rgba(243,232,208,.7)'}` : 'none' } },
          o === S ? 'S' : o === G ? 'G' : o.cost > 1 ? String(o.cost) : '', !lv.hide && seen && (lv.by === 'ucs' || lv.by === 'astar') ? h('small', { style: { position: 'absolute', left: '6px', top: '3px', font: '600 13px var(--code)' } }, String(o.g)) : '', !lv.hide && seen && lv.by === 'bfs' ? h('small', { style: { position: 'absolute', left: '6px', top: '3px', font: '600 13px var(--code)' } }, String(o.d)) : '', !o.wall && !lv.hide && (lv.by === 'greedy' || lv.by === 'astar') && seen ? h('small', { style: { position: 'absolute', right: '6px', top: '3px', font: '600 13px var(--code)', opacity: 0.8 } }, String(o.h)) : ''); }));
      }
      host.append(h('div.two', null, grid, h('div.col', null, h('p.goal', { html: rich(`**${rule[0]}** opens ${rule[1]}.${lv.hide ? ' The numbers are hidden: count them yourself. $h$ is the Manhattan distance to G.' : ''}${lv.k ? ' Today the guess is **three times** the Manhattan distance.' : ''}`) }), num, note)));
      S.g = 0; S.d = 0; S.st = 'front'; open(S); draw();
      api.solve = () => { for (let i = 0; i < 99 && !api.over; i++) { const b = low(); tap(front().find(o => rule[2](o) === b)); } };
    },
  });
})(globalThis.GL);
