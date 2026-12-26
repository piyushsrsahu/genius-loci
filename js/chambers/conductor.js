// The Conductor: weave transactions into schedules with exactly the property you are asked for.
(function (GL) {
  const { h, rich } = GL;
  const ops = (s, t) => s.split(' ').map(x => (x === 'c' ? { t, k: 'c' } : { t, k: x[0], x: x[2] }));
  const name = o => (o.k === 'c' ? 'commit' : `${o.k === 'r' ? 'read' : 'write'} ${o.x}`);
  const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
  function study(S, n) {
    const E = new Map(), at = (t, k) => S.findIndex(o => o.t === t && o.k === k), done = t => { const i = at(t, 'c'); return i < 0 ? 1e9 : i; };
    S.forEach((a, i) => S.slice(i + 1).forEach(b => { if (a.t !== b.t && a.x && a.x === b.x && (a.k === 'w' || b.k === 'w')) E.set(`${a.t}${b.t}`, [a.t, b.t, a.x]); }));
    const edges = [...E.values()], orders = perms([...Array(n).keys()]).filter(p => edges.every(([a, b]) => p.indexOf(a) < p.indexOf(b)));
    const from = (Q) => { const last = {}, out = []; Q.forEach(o => { if (o.k === 'r') out.push(`${o.t}${o.x}<${last[o.x] ?? '-'}`); if (o.k === 'w') last[o.x] = o.t; }); return { reads: out.sort().join(), last: JSON.stringify(Object.keys(last).sort().map(k => k + last[k])) }; };
    const me = from(S), view = perms([...Array(n).keys()]).filter(p => { const q = from(p.flatMap(t => S.filter(o => o.t === t))); return q.reads === me.reads && q.last === me.last; });
    let rec = true, casc = true, strict = true, chain = 0; const w = {}, dirty = {};
    S.forEach((o, i) => { const l = o.x && w[o.x]; if (l && l.t !== o.t && done(l.t) > i) { strict = false; if (o.k === 'r') { casc = false; chain = Math.max(chain, (dirty[o.t] = (dirty[l.t] || 0) + 1)); } } if (o.k === 'r' && l && l.t !== o.t && done(l.t) > done(o.t)) rec = false; if (o.k === 'w') w[o.x] = o; });
    const sw = S.filter((o, i) => i && S[i - 1].t !== o.t).length;
    return { edges, orders, cs: orders.length > 0, vs: view.length > 0, view, serial: sw === n - 1, rec, casc, strict, chain, sw };
  }
  GL.scheduleFacts = study;
  const L = [
    { name: 'Weave', t: ['r(A) w(A) r(B) w(B)', 'r(A) w(A) r(B) w(B)'], q: 'Make a schedule that is **conflict serializable but not serial**: truly interleaved, yet as good as running one after the other.', ok: s => s.cs && !s.serial, why: 'Every conflict points the same way, so swapping neighbours that do not conflict turns your schedule into a serial one.' },
    { name: 'The lost update', t: ['r(A) w(A)', 'r(A) w(A)'], q: 'Now do harm. Order these so that **one update is lost**: make the precedence graph contain a cycle.', ok: s => !s.cs, why: 'Both read the old value, then both wrote. The second write erased the first. An arrow each way is a cycle, so no serial order gives this result.' },
    { name: 'As if T2 went first', t: ['r(A) w(A) r(B) w(B)', 'r(A) w(A) r(B) w(B)'], q: 'Interleave them so that the result is **equivalent to T2 then T1**, and the schedule is not serial.', ok: s => !s.serial && s.cs && s.orders.length === 1 && s.orders[0][0] === 1, why: 'On each item, T2 finished before T1 touched it. The item decides the arrow, not who started first.' },
    { name: 'Too late to undo', rooms: ['db/recoverable'], t: ['w(A) r(B) c', 'r(A) w(A) c'], q: 'Make an **unrecoverable** schedule: someone commits work built on a value that might still be rolled back.', ok: s => !s.rec, why: 'T2 read what T1 wrote and committed first. If T1 now aborts, T2 has committed a value that never existed, and nothing can undo a commit.' },
    { name: 'Dominoes', rooms: ['db/recoverable'], t: ['w(A) c', 'r(A) w(B) c', 'r(B) c'], q: 'Keep it **recoverable**, but set up a **cascade of two**: T3 depends on T2, which depends on T1, and nobody has committed when they are read.', ok: s => s.rec && s.chain >= 2, why: 'If T1 aborts, T2 must abort, and then T3. Recoverable only promises that this is still possible. Cascadeless schedules promise it never happens.' },
    { name: 'Clean, but not strict', rooms: ['db/recoverable'], t: ['w(A) w(B) c', 'w(A) r(C) c'], q: 'Make a schedule that is **cascadeless but not strict**.', ok: s => s.casc && !s.strict, why: 'Nobody read uncommitted data, so nothing cascades. But someone overwrote an uncommitted value, so restoring the old value after an abort would destroy the newer write.' },
    { name: 'Three in line', t: ['r(A) w(A) r(B) w(B)', 'r(B) w(B) r(C)', 'w(A) r(D) w(C)'], q: 'Three transactions. Make the **only** equivalent serial order **T3, T1, T2**, and switch between them at least 5 times.', ok: s => s.orders.length === 1 && s.orders[0].join('') === '201' && s.sw >= 5, why: 'Topological sort of the precedence graph gives the serial order. One order means the arrows leave no choice.' },
    { name: 'The blind writer', rooms: ['db/viewser'], t: ['r(A) w(A)', 'w(A)', 'w(A)'], q: 'The hard one. Make a schedule that is **view serializable but not conflict serializable**.', ok: s => s.vs && !s.cs, why: 'T2 and T3 write without reading: blind writes. T1 still reads the first value and T3 still writes last, so the view matches T1, T2, T3, although the graph has a cycle.' },
    { name: 'The embrace', rooms: ['db/twophase', 'db/deadlock'], locks: true, t: ['r(A) w(B) c', 'r(B) w(A) c'], q: 'Now a lock manager runs **strict two-phase locking**: read takes a shared lock, write an exclusive one, all held until commit. Cause a **deadlock**.', dead: true, why: 'Each holds what the other wants. The wait-for graph has a cycle, so one must be rolled back. Locking buys serializability and pays with this.' },
    { name: 'Slip through', rooms: ['db/twophase'], locks: true, t: ['w(A) w(B) c', 'w(B) w(C) c', 'w(C) w(A) c'], q: 'Same lock manager, three transactions that want each other\'s items in a circle. Get **all three to commit** without a deadlock, and **not** one after the other.', free: true, why: 'Someone waited, but the waiting never closed into a circle. Asking for items in one fixed order would have guaranteed it.' },
  ];
  GL.chamber({
    id: 'conductor', wing: 'db', name: 'The Conductor', say: 'Two hands, one score. Interleave transactions until the schedule does exactly what you want.', rooms: ['db/conflict', 'db/viewser', 'db/recoverable'],
    how: 'Tap a transaction to run its next step. The table grows downwards in time, like in the exam, and the graph draws an arrow for every conflict: same item, different transactions, at least one write. Finishing on the first try earns three stars.',
    art: '<path d="M18 22v58M50 22v58M82 22v58"/><path class="h" d="M18 30L50 42 18 54 82 66 50 78"/><circle class="w" cx="18" cy="30" r="4"/><circle class="w" cx="50" cy="42" r="4"/><circle class="w" cx="18" cy="54" r="4"/><circle class="w" cx="82" cy="66" r="4"/>',
    levels: L,
    test(a) { // find any schedule that meets the goal, by random search, then play it
      const known = { 8: '1212', 9: '1221233133' }[a.i], n = a.T.length, r = GL.rng(1); let seq = known && [...known].map(k => +k - 1);
      for (let k = 0; !seq && k < 60000; k++) { const left = a.T.map(x => x.length), out = []; while (left.some(Boolean)) { const t = r.pick([...Array(n).keys()].filter(x => left[x])); left[t]--; out.push(t); } const at = Array(n).fill(0); if (a.level.ok(study(out.map(t => a.T[t][at[t]++]), n))) seq = out; }
      (seq || []).forEach(a.step);
    },
    play(host, lv, api) {
      const T = lv.t.map((s, i) => ops(s, i)), n = T.length; let S = [], tries = 0;
      const btns = h('div.rowx'), sheet = h('div.panel'), gr = h('div.panel'), note = h('p.sub', { 'aria-live': 'polite' });
      const next = t => S.filter(o => o.t === t && !o.wait).length;
      // strict 2PL: who holds what right now
      function locks() { const held = {}, gone = new Set(S.filter(o => o.k === 'c').map(o => o.t)); S.forEach(o => { if (o.x && !o.wait && !gone.has(o.t)) { const l = (held[o.x] = held[o.x] || {}); l[o.t] = l[o.t] === 'X' || o.k === 'w' ? 'X' : 'S'; } }); return held; }
      const blockers = o => { const l = o.x ? locks()[o.x] || {} : {}; return Object.keys(l).map(Number).filter(t => t !== o.t && (l[t] === 'X' || o.k === 'w')); };
      const waits = () => (lv.locks ? T.flatMap((x, t) => (S.some(o => o.t === t && o.wait) ? blockers(x[next(t)]).map(b => [t, b]) : [])) : []);
      function step(t) {
        if (api.over) return; const o = T[t][next(t)]; if (!o || S.some(x => x.t === t && x.wait)) return;
        if (lv.locks && blockers(o).length) { S.push({ ...o, wait: true }); GL.snd('miss'); } else { S.push({ ...o }); GL.snd('place', S.length); if (o.k === 'c') wake(); }
        draw(); check();
      }
      function wake() { let more = true; while (more) { more = false; for (const w of S.filter(o => o.wait)) if (!blockers(w).length) { w.wait = false; S.splice(S.indexOf(w), 1); S.push(w); more = true; break; } } }
      function check() {
        const W = waits(), cyc = W.some(([a, b]) => { const seen = new Set(), go = x => x === a || (!seen.has(x) && (seen.add(x), W.filter(e => e[0] === x).some(e => go(e[1])))); return go(b); });
        if (cyc) { if (lv.dead) return api.win(3 - tries, lv.why); GL.snd('bad'); tries++; note.textContent = 'Deadlock: they wait for each other in a circle. Undo or start again.'; return; }
        if (S.filter(o => !o.wait).length < T.flat().length) return;
        if (lv.dead) { tries++; note.textContent = 'Everyone finished, so nobody was stuck. Undo and try again.'; return; }
        const s = study(S, n), ok = lv.free ? !s.serial : lv.ok(s);
        if (ok) return api.win(3 - tries, lv.why);
        tries++; GL.snd('miss');
        note.innerHTML = rich(`Not this one. Your schedule is ${s.serial ? '**serial**' : 'not serial'}, ${s.cs ? `**conflict serializable** as ${s.orders[0].map(x => `T${x + 1}`).join(', ')}${s.orders.length > 1 ? ' (and other orders)' : ''}` : '**not conflict serializable**'}${s.cs || !s.vs ? '' : ' but view serializable'}${T.flat().some(o => o.k === 'c') ? `, ${s.strict ? '**strict**' : s.casc ? '**cascadeless**, not strict' : s.rec ? '**recoverable**, but it can cascade' : '**unrecoverable**'}` : ''}${/least/.test(lv.q) ? `, with ${s.sw} switches` : ''}. Undo and rethink.`);
      }
      function draw() {
        btns.replaceChildren(...T.map((x, t) => { const o = x[next(t)], w = S.some(y => y.t === t && y.wait); return h(`button.btn.${o && !w ? 'main' : 'quiet'}`, { disabled: !o || w, onclick: () => step(t) }, h('span', null, `T${t + 1}: ${w ? 'waiting' : o ? name(o) : 'done'}`)); }), GL.btn('Undo', () => { if (!api.over && S.length) { S.pop(); draw(); note.textContent = ''; } }, 'quiet'));
        sheet.replaceChildren(h('table.tbl', { style: { width: '100%' } }, h('thead', null, h('tr', null, T.map((x, t) => h('th', null, `T${t + 1}`)))), h('tbody', null, S.map(o => h('tr', null, T.map((x, t) => h('td', { style: { height: '34px', color: o.wait ? '#ffb4a4' : '' } }, o.t === t ? (o.wait ? `${name(o)} (waits)` : name(o)) : '')))), S.length ? '' : h('tr', null, h('td', { colspan: n }, 'Time flows down. Nothing has run yet.')))));
        const s = study(S.filter(o => !o.wait), n), R = 92, P = T.map((x, i) => ({ x: 160 + R * Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n + (n === 2 ? Math.PI / 2 : 0)), y: 120 + (n === 2 ? 0 : R * Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / n)), t: `T${i + 1}`, r: 25 })), W = waits();
        gr.replaceChildren(h('h4', null, lv.locks ? 'Who waits for whom' : 'Precedence graph'), GL.graph(320, 240, P, lv.locks ? W.map(([a, b]) => ({ a, b, dir: 1, bend: 34, cls: 'hot' })) : s.edges.map(([a, b, x]) => ({ a, b, w: x, dir: 1, bend: 34, cls: s.cs ? '' : 'hot' }))), lv.locks ? h('p.sub', null, Object.entries(locks()).map(([x, l]) => `${x}: ${Object.entries(l).map(([t, k]) => `T${+t + 1} ${k === 'X' ? 'exclusive' : 'shared'}`).join(', ')}`).join('. ') || 'No locks held.') : h('p.sub', null, S.length ? (s.cs ? `No cycle. Equivalent to ${s.orders.slice(0, 2).map(p => p.map(x => `T${x + 1}`).join(', ')).join(' or ')}.` : 'A cycle: not conflict serializable.') : 'Arrows appear when steps conflict.'));
      }
      host.append(h('p.goal', { html: rich(lv.q) }), h('div.rowx', null, T.map((x, t) => h('p.sub', null, `T${t + 1}: ${x.map(name).join(', ')}`))), btns, note, h('div.two', null, sheet, gr));
      api.key(k => /^[1-3]$/.test(k) && +k <= n ? (step(+k - 1), true) : k === 'Backspace' ? (S.pop(), draw(), true) : false);
      draw(); api.step = step; api.T = T;
    },
  });
})(globalThis.GL);
