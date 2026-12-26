// Sparks: the small challenges. Nine written types live here; generated ones register with GL.spark().
(function (GL) {
  const { h, rich } = GL;
  const T = GL.types = {};
  GL.gens = {};
  const byRoom = {};
  // GL.spark({ id, rooms, verb, v: [levels], time: 20 or one per level, quick: true or [levels], gen(r, v, room) => inst })
  GL.spark = g => { GL.gens[g.id] = g; g.rooms.forEach(x => { if (!GL.rooms[x]) throw new Error(`spark ${g.id}: no room ${x}`); (byRoom[x] = byRoom[x] || []).push(g); }); };
  GL.gensFor = room => byRoom[room] || [];

  // ---- the nine written types ------------------------------------------------
  function options(ui, s, o = {}) {
    const all = ui.r.shuffle([s.a, ...s.x]), gone = ui.o.strike ? ui.r.sample(s.x, ui.o.strike) : [];
    const bs = all.map((t, i) => h('button.opt', { onclick: () => pick(i), disabled: gone.includes(t) }, h('kbd.key', null, i + 1), h('span', { html: rich(/^-[\d.]+%?$/.test(t) ? `−${t.slice(1)}` : t) })));
    function pick(i) {
      if (ui.over || !bs[i] || bs[i].disabled) return;
      bs[i].classList.add(all[i] === s.a ? 'right' : 'wrong');
      ui.answer(all[i] === s.a);
    }
    ui.el.append(h(`div.opts${Math.max(...all.map(x => x.length)) > 34 ? '.long' : ''}`, null, bs));
    ui.key(k => /^[1-4]$/.test(k) && (pick(k - 1), true));
    ui.reveal = () => bs[all.indexOf(s.a)].classList.add('right');
    ui.solve = () => bs[all.indexOf(s.a)].click();
    ui.flub = () => bs.find((b, i) => all[i] !== s.a && !b.disabled).click();
    if (o.after) o.after();
  }

  const figure = (ui, s) => { if (s.fig) ui.el.append(h('div.puz', null, s.fig())); };

  T.pick = { base: 6, verb: 'Choose', make(ui, s) { ui.ask(s.q); figure(ui, s); if (s.code) ui.el.append(h('pre.code', null, s.code)); options(ui, s); } };

  T.who = {
    base: 9, verb: 'Name it', make(ui, s) {
      const list = h('div.clues'), more = h('button.btn.quiet.small', { onclick: () => next() }, 'Next clue');
      let n = 0;
      function next() {
        if (n >= s.c.length) return;
        list.append(h('p.clue', { html: rich(s.c[n++]) }));
        ui.clues = n;
        if (n > 1) GL.snd('flip');
        if (n >= s.c.length) more.remove();
      }
      ui.el.append(list, more);
      next();
      const t = setInterval(() => (ui.over ? clearInterval(t) : ui.o.timed && next()), 5200);
      ui.off.push(() => clearInterval(t));
      options(ui, s);
    },
  };

  T.judge = {
    base: 3.5, verb: 'True or false', make(ui, s) {
      const card = h('div.claim', null, h('div', { html: rich(s.q) }));
      const say = v => {
        if (ui.over) return;
        card.style.transform = '';
        card.classList.add(v ? 'yes' : 'no');
        (v ? T1 : F1).classList.add(v === s.a ? 'right' : 'wrong');
        ui.answer(v === s.a);
      };
      const F1 = h('button.half', { onclick: () => say(false) }, h('kbd.key', null, '←'), 'False'), T1 = h('button.half', { onclick: () => say(true) }, 'True', h('kbd.key', null, '→'));
      GL.drag(card, {
        start: () => !ui.over,
        move: d => { card.style.transform = `translateX(${d.dx}px) rotate(${d.dx / 24}deg)`; card.dataset.lean = d.dx > 50 ? 'True' : d.dx < -50 ? 'False' : ''; },
        end: d => { card.dataset.lean = ''; if (Math.abs(d.dx) > 80 && !d.cancel) say(d.dx > 0); else card.style.transform = ''; },
      });
      figure(ui, s);
      ui.el.append(card, h('div.halves', null, F1, T1));
      ui.key(k => (k === 'ArrowLeft' || k === 'f' ? (say(false), true) : k === 'ArrowRight' || k === 't' ? (say(true), true) : false));
      ui.reveal = () => (s.a ? T1 : F1).classList.add('right');
      ui.solve = () => (s.a ? T1 : F1).click();
      ui.flub = () => (s.a ? F1 : T1).click();
    },
  };

  T.order = {
    base: 9, verb: 'Tap in order', make(ui, s) {
      ui.ask(s.q);
      let mix; do mix = ui.r.shuffle(s.a); while (mix.every((x, i) => x === s.a[i]));
      const seq = [], bs = mix.map((t, i) => h('button.step', { onclick: () => tap(i) }, h('b'), h('span', { html: rich(t) })));
      const draw = () => bs.forEach((b, i) => { const k = seq.indexOf(i); b.firstChild.textContent = k < 0 ? '' : k + 1; b.classList.toggle('on', k >= 0); });
      function tap(i) {
        if (ui.over) return;
        const k = seq.indexOf(i);
        if (k >= 0) seq.splice(k); else seq.push(i);
        GL.snd('place'); draw();
        if (seq.length === mix.length) ui.answer(seq.every((x, n) => mix[x] === s.a[n]));
      }
      const box = h('div.steps', null, bs);
      ui.el.append(box, h('p.tip', null, 'Tap a step again to take it back.'));
      ui.key(k => /^[1-6]$/.test(k) && bs[k - 1] && (tap(k - 1), true));
      ui.reveal = () => s.a.forEach((t, n) => { const i = mix.indexOf(t); bs[i].classList.add(seq[n] === i ? 'right' : 'wrong'); bs[i].firstChild.textContent = n + 1; box.append(bs[i]); });
      ui.solve = () => s.a.forEach(t => bs[mix.indexOf(t)].click());
      ui.flub = () => [...s.a].reverse().forEach(t => bs[mix.indexOf(t)].click());
    },
  };

  T.bins = {
    base: 5, verb: 'Sort', make(ui, s) {
      ui.ask(s.q);
      const names = Object.keys(s.b), items = ui.r.shuffle(names.flatMap(b => s.b[b].map(t => ({ t, b })))), wrong = [];
      let n = 0;
      const spot = h('div.nowitem'), left = h('div.leftn');
      const bins = names.map((b, i) => h('button.bin', { onclick: () => put(i), data: { i } }, h('kbd.key', null, i + 1), h('strong', { html: rich(b) }), h('div.in')));
      function show() {
        left.textContent = `${items.length - n} to go`;
        const it = h('div.item.pickable', { html: rich(items[n].t) });
        GL.drag(it, {
          start: () => !ui.over,
          move: d => { it.style.transform = `translate(${d.dx}px,${d.dy}px) scale(1.04)`; const u = GL.under(d.x, d.y, '.bin'); bins.forEach(b => b.classList.toggle('over', b === u)); },
          end: d => { bins.forEach(b => b.classList.remove('over')); const u = GL.under(d.x, d.y, '.bin'); if (u) put(+u.dataset.i); else it.style.transform = ''; },
        });
        spot.replaceChildren(it);
      }
      function put(i) {
        if (ui.over || n >= items.length) return;
        const it = items[n], ok = it.b === names[i], at = names.indexOf(it.b);
        if (!ok) wrong.push(it.t);
        bins[at].lastChild.append(h(`span.${ok ? 'good' : 'bad'}`, { html: rich(it.t) }));
        GL.snd(ok ? 'place' : 'bad');
        bins[i].classList.remove('hit', 'nope'); void bins[i].offsetWidth; bins[i].classList.add(ok ? 'hit' : 'nope');
        if (++n < items.length) show(); else { spot.replaceChildren(); left.textContent = ''; ui.answer(wrong.length <= (items.length >= 6 ? 1 : 0), { flaw: wrong.length > 0 }); }
      }
      ui.el.append(left, spot, h(`div.bins.n${names.length}`, null, bins));
      ui.key(k => /^[1-4]$/.test(k) && bins[k - 1] && (put(k - 1), true));
      ui.reveal = () => { while (n < items.length) { const it = items[n++]; bins[names.indexOf(it.b)].lastChild.append(h('span.bad', { html: rich(it.t) })); } spot.replaceChildren(); };
      ui.solve = () => { while (n < items.length) bins[names.indexOf(items[n].b)].click(); };
      ui.flub = () => { while (n < items.length) bins[(names.indexOf(items[n].b) + 1) % names.length].click(); };
      show();
    },
  };

  T.match = {
    base: 9, verb: 'Connect', make(ui, s) {
      ui.ask(s.q);
      const L = ui.r.shuffle(s.p), R = ui.r.shuffle(s.p);
      let cur = null, miss = 0, done = 0;
      const wire = GL.s('svg', { class: 'wires' });
      const lb = L.map((p, i) => h('button.pin', { onclick: () => take(i) }, h('span', { html: rich(p[0]) })));
      const rb = R.map((p, i) => h('button.pin.to', { onclick: () => join(i) }, h('span', { html: rich(p[1]) })));
      const box = h('div.match', null, h('div', null, lb), h('div', null, rb), wire);
      function line(a, b, cls = '') {
        const o = box.getBoundingClientRect(), x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        const x1 = x.right - o.left, y1 = x.top + x.height / 2 - o.top, x2 = y.left - o.left, y2 = y.top + y.height / 2 - o.top, m = (x1 + x2) / 2;
        wire.append(GL.s('path', { d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, class: cls }));
      }
      function take(i) { if (ui.over || lb[i].disabled) return; lb.forEach((b, k) => b.classList.toggle('on', k === i)); cur = i; GL.snd('focus'); }
      function join(j) {
        if (ui.over || rb[j].disabled) return;
        if (cur == null) { const f = lb.findIndex(b => !b.disabled); return take(f); }
        const a = lb[cur], b = rb[j];
        if (L[cur] === R[j]) {
          line(a, b); a.disabled = b.disabled = true; a.classList.remove('on'); a.classList.add('right'); b.classList.add('right'); GL.snd('ok', done++);
          const f = lb.findIndex(x => !x.disabled); cur = null;
          if (done === L.length) ui.answer(miss < 2, { flaw: miss > 0 }); else take(f);
        } else {
          miss++; GL.snd('bad'); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
          if (miss > 1) ui.answer(false);
        }
      }
      ui.el.append(box);
      take(0);
      ui.key(k => /^[1-5]$/.test(k) && rb[k - 1] && (join(k - 1), true));
      ui.reveal = () => L.forEach((p, i) => { if (!lb[i].disabled) line(lb[i], rb[R.indexOf(p)], 'late'); });
      ui.solve = () => L.forEach((p, i) => { lb[i].click(); rb[R.indexOf(p)].click(); });
      ui.flub = () => { for (let k = 0; k < 2; k++) { lb[0].click(); rb[R.findIndex(p => p !== L[0])].click(); } };
    },
  };

  T.fill = {
    base: 8, verb: 'Fill the gaps', make(ui, s) {
      const q = h('p.ask.gaps', { html: rich(s.q.replace(/___/g, '\u0003')).replace(/\u0003/g, '<button class="slot"></button>') });
      const slots = GL.$$('.slot', q), put = slots.map(() => null), tiles = ui.r.shuffle([...s.a, ...s.x]);
      const bs = tiles.map((t, i) => h('button.tile', { onclick: () => add(i) }, h('span', { html: rich(t) })));
      const draw = () => {
        slots.forEach((e, k) => { e.innerHTML = put[k] == null ? '' : rich(tiles[put[k]]); e.classList.toggle('on', put[k] != null); });
        bs.forEach((b, i) => b.classList.toggle('used', put.includes(i)));
        const k = put.indexOf(null); slots.forEach((e, i) => e.classList.toggle('next', i === k));
      };
      function add(i) {
        if (ui.over) return;
        const at = put.indexOf(i);
        if (at >= 0) put[at] = null; else { const k = put.indexOf(null); if (k < 0) return; put[k] = i; }
        GL.snd('place'); draw();
        if (!put.includes(null)) ui.answer(put.every((x, k) => tiles[x] === s.a[k]));
      }
      slots.forEach((e, k) => e.addEventListener('click', () => { if (!ui.over && put[k] != null) { put[k] = null; GL.snd('flip'); draw(); } }));
      ui.el.append(q, h('div.tiles', null, bs));
      draw();
      ui.key(k => /^[1-9]$/.test(k) && bs[k - 1] && (add(k - 1), true));
      ui.reveal = () => slots.forEach((e, k) => { const ok = put[k] != null && tiles[put[k]] === s.a[k]; e.innerHTML = rich(s.a[k]); e.classList.add('on', ok ? 'right' : 'wrong'); });
      ui.solve = () => s.a.forEach(t => bs.find((b, i) => tiles[i] === t && !put.includes(i)).click());
      ui.flub = () => s.a.forEach((t, k) => bs.find((b, i) => tiles[i] !== s.a[k] && !put.includes(i)).click());
    },
  };

  T.spot = {
    base: 7, verb: 'Find the wrong line', make(ui, s) {
      ui.ask(s.q);
      const bs = s.l.map((t, i) => h('button.lineb', { onclick: () => pick(i) }, h('kbd.key', null, i + 1), h('span', { html: rich(t) })));
      function pick(i) { if (ui.over || !bs[i]) return; bs[i].classList.add(i === s.b ? 'right' : 'wrong'); ui.answer(i === s.b); }
      ui.el.append(h('div.lines', null, bs));
      ui.key(k => /^[1-6]$/.test(k) && (pick(k - 1), true));
      ui.reveal = () => bs[s.b].classList.add('lie');
      ui.solve = () => bs[s.b].click();
      ui.flub = () => bs[(s.b + 1) % bs.length].click();
    },
  };

  GL.readNum = t => {
    const x = t.replace(/[−–]/g, '-').replace(/\s/g, ''), m = /^(-?[\d.]+)\/(-?[\d.]+)$/.exec(x);
    return m ? +m[1] / +m[2] : /^-?(\d+\.?\d*|\.\d+)$/.test(x) ? +x : NaN;
  };
  T.num = {
    base: 48, verb: 'Work it out', make(ui, s) {
      ui.ask(s.q); figure(ui, s);
      let v = '', tries = 0;
      const out = h('output.numout'), d = s.d || 0;
      const draw = () => out.replaceChildren(h('b', null, v.replace(/-/g, '−') || ' '), h('i'), s.u ? h('span', { html: rich(s.u) }) : '');
      // 1/3 may also be typed as 0.333
      const close = x => Math.abs(x - s.a) <= (d ? 0.525 * Math.pow(10, -d) : Number.isInteger(s.a) ? 1e-6 : 0.002 * Math.abs(s.a));
      function type(k) {
        if (ui.over) return true;
        if (k === 'Backspace') v = v.slice(0, -1);
        else if (k === 'Enter') return check();
        else if (/^[\d./-]$/.test(k) && v.length < 12) v += k;
        else return false;
        GL.snd('focus'); draw(); return true;
      }
      function check() {
        const x = GL.readNum(v);
        if (isNaN(x)) { GL.snd('bad'); return true; }
        if (close(x)) ui.answer(true, { flaw: tries > 0 });
        else if (tries++ < 1) { GL.snd('bad'); out.classList.remove('nope'); void out.offsetWidth; out.classList.add('nope'); tip.textContent = Math.abs(x + s.a) < 1e-9 && s.a ? 'Look at the sign. One more try.' : 'Not quite. One more try.'; v = ''; draw(); } else ui.answer(false);
        return true;
      }
      const tip = h('p.tip', null, d ? `Answer to ${d} decimal place${d > 1 ? 's' : ''}. Fractions like 3/4 work too.` : 'Fractions like 3/4 and minus signs are welcome.');
      const pad = h('div.pad', null, ['7', '8', '9', 'Backspace', '4', '5', '6', '-', '1', '2', '3', '/', '0', '.', 'Enter'].map(k => h(`button.k${k === 'Enter' ? '.go' : ''}`, { onclick: () => type(k), 'aria-label': k }, k === 'Backspace' ? '⌫' : k === 'Enter' ? 'Check' : k === '-' ? '−' : k)));
      ui.el.append(out, tip, pad);
      draw();
      let walking = false; // once the arrows are used, Enter presses the highlighted key and no longer checks
      ui.key(k => { if (k.startsWith('Arrow')) { walking = true; return false; } if (k === 'Enter' && (walking || GL.mode === 'pad') && pad.contains(document.activeElement)) return false; walking = false; return type(k); });
      ui.reveal = () => { v = s.show || String(+s.a.toFixed(4)); draw(); out.classList.add('right'); };
      ui.solve = () => { v = String(s.a); check(); };
      ui.flub = () => { v = String(s.a + 7); check(); v = String(s.a + 9); check(); };
    },
  };

  // ---- choosing a spark for a room ---------------------------------------------
  const short = s => s.t === 'judge' ? s.q.length < 150 : s.t === 'pick' && !s.code && s.q.length < 120 && [s.a, ...s.x].every(o => o.length < 44);
  const locus = r => ({ t: 'pick', v: 1, kind: 'locus', q: r.h, a: r.name, x: GL.rand.sample(GL.roomIds.filter(x => GL.rooms[x].wing === r.wing && x !== r.id), 3).map(x => GL.rooms[x].name), y: r.g });
  function bridgeQ(r) {
    const b = GL.rand.pick(GL.bridges.filter(x => x.a === r.id || x.b === r.id));
    const others = GL.rand.sample(GL.bridges.filter(x => x !== b && ![x.a, x.b].some(y => y === b.a || y === b.b)), 3);
    return { t: 'pick', v: 3, kind: 'bridge', q: `**${GL.rooms[b.a].name}** and **${GL.rooms[b.b].name}**. What connects them?`, a: b.why, x: others.map(x => x.why), y: 'The same idea in two subjects. Play these rooms together for a Bridge.' };
  }
  GL.sparkFor = (id, o = {}) => {
    const r = GL.rooms[id], want = o.v || GL.wantV(id, o.push), seen = GL.S.seen[id] || [], pool = [];
    const add = (key, v, w, make) => pool.push({ key, v, w: w * [1, 0.32, 0.08][Math.abs(v - want)] * (seen.includes(key) ? 0.12 : 1), make });
    (r.s || []).forEach((s, i) => { if (!o.quick || short(s)) add(`s${i}`, s.v, 1, () => ({ s })); });
    for (const g of GL.gensFor(id)) for (const v of g.v || [1, 2, 3]) if (!o.quick || g.quick === true || (g.quick || []).includes(v)) add(`g:${g.id}:${v}`, v, 1.5, () => ({ g, inst: g.gen(o.rng || GL.rand, v, id) }));
    if (r.h && !o.quick) add('locus', 1, 0.7, () => ({ s: locus(r) }));
    if (!o.quick && GL.bridges.some(b => b.a === id || b.b === id)) add('bridge', 3, 0.5, () => ({ s: bridgeQ(r) }));
    if (!pool.length) return o.quick ? GL.sparkFor(id, { ...o, quick: false }) : null;
    while (pool.length) { // a puzzle that cannot be built this time makes way for the next one
      const p = (o.rng || GL.rand).weighted(pool, x => x.w);
      try { return { room: id, key: p.key, v: p.v, ...p.make() }; } catch { pool.splice(pool.indexOf(p), 1); }
    }
    return null;
  };

  // ---- playing one ---------------------------------------------------------------
  const YES = ['Lit.', 'Clean.', 'Exactly.', 'Yes.', 'Sharp.', 'That is it.'], NO = ['Not this one.', 'Dark.', 'It slipped.', 'Close the book on that guess.', 'No, but now you will remember.'];
  const chars = s => [s.q, ...(s.x || []), ...(s.l || []), ...(s.c || []), typeof s.a === 'string' ? s.a : '', ...(Array.isArray(s.a) ? s.a : []), s.code, ...(s.p ? s.p.flat() : []), ...(s.b && typeof s.b === 'object' ? Object.values(s.b).flat() : [])].join(' ').replace(/\$[^$]*\$/g, 'xxxxxxx').length;

  // host: element. o: { timed, tf, start, strike, quick, next: label, calm }
  GL.playSpark = (host, spec, o = {}) => new Promise(res => {
    const { s, g, inst } = spec, room = GL.rooms[spec.room], wing = GL.wings[room.wing], type = g || T[s.t];
    const slow = GL.S.set.timers, total = (g ? (Array.isArray(g.time) ? g.time[spec.v - 1] : g.time || 20) : type.base * (spec.v === 3 ? 1.3 : 1) + chars(s) / 17) * (o.tf || 1) * (slow || 1);
    const timed = o.timed && slow > 0, hide = s && (s.t === 'who' || s.kind === 'locus');
    const root = h(`div.spark.t-${g ? 'gen' : s.t}`, { style: { '--hue': wing.hue } });
    const wick = h('div.wick', null, h('i')), arena = h('div.arena'), foot = h('div.foot');
    root.append(
      h('header', null, h('span.what', null, h('b', null, g ? g.verb || g.name : s.kind === 'locus' ? 'Whose scene is this?' : s.kind === 'bridge' ? 'Find the bridge' : type.verb), hide ? wing.name : room.name), h('span.pips', { 'aria-label': `level ${spec.v}` }, [1, 2, 3].map(i => h(`i${i <= spec.v ? '.on' : ''}`)))),
      timed ? wick : '', arena, foot);
    host.replaceChildren(root);
    let used = (o.start || 0) * total, last = performance.now(), warned = 0;
    const ui = {
      el: arena, o, r: GL.rand, v: spec.v, over: false, off: [], room, hue: wing.hue, root,
      ask: q => arena.append(h(`p.ask${q.length < 70 ? '.big' : ''}`, { html: rich(q) })),
      key: fn => ui.off.push(GL.onKey((k, e) => !ui.over && fn(k, e))),
      reveal() {}, solve() {},
      answer(ok, x = {}) { if (ui.over) return; finish(!!ok, x); },
    };
    let shown = root.isConnected;
    const clock = setInterval(() => {
      if (root.isConnected) shown = true; else if (shown) return drop(); // the player walked away in the middle
      const t = performance.now();
      if (!document.hidden && !GL.$('.modal')) used += Math.min((t - last) / 1000, 0.5);
      last = t;
      if (!timed || ui.over) return;
      const k = GL.clamp(1 - used / total, 0, 1);
      wick.firstChild.style.transform = `scaleX(${k})`;
      wick.classList.toggle('low', k < 0.25);
      if (k < 0.25 && Math.floor(used * 2) !== warned) { warned = Math.floor(used * 2); GL.snd('tick'); }
      if (used >= total) finish(false, { late: true });
    }, 60);
    ui.off.push(() => clearInterval(clock));

    async function finish(ok, x) {
      ui.over = true; GL.toast.next();
      const fast = ok && !x.flaw && used < total * 0.42 && (ui.clues || 1) < 3, why = (g ? inst.y : s.y) || '';
      root.classList.add(ok ? 'won' : 'lost');
      const n = GL.S.stat.streak;
      GL.snd(ok ? (fast ? 'perfect' : 'ok') : 'bad', n);
      if (ok) GL.fx.burst(arena, wing.hue, fast ? 34 : 16); else { GL.fx.shake(5); ui.reveal(); }
      const out = { ok, fast, late: !!x.late, flaw: !!x.flaw, v: spec.v, used, speed: ok ? GL.clamp(1 - used / total, 0, 1) : 0, spec };
      if (o.quick) { // after a miss, wait for a tap, or long enough to read why
        if (ok) await GL.wait(420);
        else { foot.append(h('p.why', { html: rich(why) }), h('p.tip', null, 'Tap to go on.')); await new Promise(r => { const go = () => (off(), root.removeEventListener('pointerdown', go), r()); const off = GL.onKey(k => ((k === 'Enter' || k === ' ') ? (go(), true) : false)); setTimeout(() => root.addEventListener('pointerdown', go), 350); setTimeout(go, (2600 + why.length * 42) / GL.speed); }); }
        return end(out);
      }
      const word = x.late ? 'Out of time.' : ok ? (fast ? 'Brilliant.' : GL.rand.pick(YES)) : GL.rand.pick(NO);
      const go = h('button.btn.main', { onclick: () => end(out), 'data-first': '' }, h('span', null, o.next || 'Continue'));
      foot.append(h('div.verdict', null, h('b', null, word), h('p.why', { html: rich(why) })), h('div.row', null, go, o.tools ? o.tools(spec, ok) : ''));
      foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      ui.off.push(GL.onKey(k => { const at = document.activeElement; if ((k !== 'Enter' && k !== ' ') || (at !== go && foot.contains(at))) return false; end(out); return true; }));
      if (GL.mode !== 'touch') go.focus({ preventScroll: true });
      // right answers move on by themselves unless you stop to read
      if (ok && o.auto !== false) {
        let stop = false;
        foot.addEventListener('pointerenter', () => (stop = true)); foot.addEventListener('pointerdown', () => (stop = true));
        go.classList.add('auto'); go.style.setProperty('--d', `${1400 + why.length * 14}ms`);
        await GL.wait(1400 + why.length * 14);
        if (!stop) end(out); else go.classList.remove('auto');
      }
    }
    ui.drop = drop;
    function drop() { ui.gone = ui.over = true; ui.off.forEach(f => f()); if (GL.nowSpark === ui) GL.nowSpark = null; GL.toast.next(); }
    function end(out) {
      if (ui.gone) return;
      ui.gone = true;
      ui.off.forEach(f => f());
      const list = GL.S.seen[spec.room] = (GL.S.seen[spec.room] || []).filter(k => k !== spec.key);
      list.push(spec.key); if (list.length > 4) list.shift();
      out.lit = GL.grade(spec.room, out.ok, { fast: out.fast, v: spec.v });
      GL.nowSpark = null; GL.toast.next();
      res(out);
    }
    if (GL.nowSpark && !GL.nowSpark.over) GL.nowSpark.drop();
    GL.nowSpark = ui; GL.toast.hush();
    if (g) (g.play || GL.playInst)(ui, inst); else type.make(ui, s);
    if (GL.hands()) GL.focus(GL.focusables().find(e => arena.contains(e) && !e.matches('.slot')));
  });
})(globalThis.GL);
