// What the player knows, how it fades, and keeping it safe.
(function (GL) {
  const KEY = 'genius-loci', DAY = 864e5;
  const fresh = () => ({
    v: 1, made: Date.now(), upd: 0, calling: null, name: '', rooms: {}, coins: 0,
    run: { n: 0, wins: 0, best: {}, tier: 0, live: null }, blitz: { best: 0, n: 0 }, lenses: {}, badges: {}, chambers: {}, trials: {}, seals: {}, papers: [], paper: null, drafts: {},
    stat: { right: 0, wrong: 0, streak: 0, best: 0, bridges: {} }, log: {}, seen: {},
    set: { sound: 0.8, music: 0.5, calm: false, timers: 1, wings: null, exam: '' },
  });
  const deep = (a, b) => { for (const k in a) if (!(k in b)) b[k] = a[k]; else if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && b[k] && typeof b[k] === 'object') deep(a[k], b[k]); return b; };

  let S;
  try { S = deep(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { S = fresh(); }
  GL.S = S;

  let t1, t2, cloud = null;
  GL.save = () => {
    S.upd = Date.now();
    clearTimeout(t1);
    t1 = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: play on without saving */ }
      if (cloud) { clearTimeout(t2); t2 = setTimeout(cloud.push, 4000); }
    }, 150);
  };
  addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* nothing to do */ } if (cloud) cloud.push(); });

  // Two devices, one memory: keep whichever copy of each thing knows more.
  GL.merge = (a, b) => {
    if ((a.wiped || 0) > (b.upd || 0)) b = a; else if ((b.wiped || 0) > (a.upd || 0)) a = b; // starting over stays that way on every device
    const newer = (b.upd || 0) > (a.upd || 0) ? b : a;
    const out = deep(fresh(), JSON.parse(JSON.stringify(newer)));
    for (const src of [a, b]) {
      for (const id in src.rooms || {}) { const x = out.rooms[id], y = src.rooms[id]; if (!x || y.d > x.d) out.rooms[id] = y; }
      for (const d in src.log || {}) out.log[d] = Math.max(out.log[d] || 0, src.log[d]);
      for (const k of ['lenses', 'badges', 'seals']) for (const i in src[k] || {}) out[k][i] = out[k][i] || src[k][i];
      for (const c in src.chambers || {}) { out.chambers[c] = out.chambers[c] || {}; for (const l in src.chambers[c]) out.chambers[c][l] = Math.max(out.chambers[c][l] || 0, src.chambers[c][l]); }
      for (const p in src.trials || {}) { const x = out.trials[p], y = src.trials[p]; out.trials[p] = x && x.d >= y.d ? { ...x, best: Math.max(x.best || 0, y.best || 0) } : { ...y, best: Math.max((x || {}).best || 0, y.best || 0) }; }
      for (const p of src.papers || []) if (!out.papers.some(x => x.d === p.d)) out.papers.push(p);
      for (const t in src.run?.best || {}) out.run.best[t] = Math.max(out.run.best[t] || 0, src.run.best[t]);
      for (const t in src.run?.won || {}) (out.run.won = out.run.won || {})[t] = Math.max(out.run.won[t] || 0, src.run.won[t]);
      for (const k of ['n', 'wins', 'tier', 'top']) out.run[k] = Math.max(out.run[k] || 0, src.run?.[k] || 0);
      for (const k of ['best', 'n']) out.blitz[k] = Math.max(out.blitz[k] || 0, src.blitz?.[k] || 0);
      for (const k of ['right', 'wrong', 'best']) out.stat[k] = Math.max(out.stat[k], src.stat?.[k] || 0);
      Object.assign(out.stat.bridges, src.stat?.bridges || {});
      out.made = Math.min(out.made, src.made || out.made);
      out.calling = out.calling || src.calling;
    }
    out.papers.sort((x, y) => x.d - y.d);
    return out;
  };
  // Take on a merged save without pulling the rug from under an open screen: the night or paper being played stays the one in hand
  const adopt = (o, quiet) => {
    const at = GL.at && GL.at() ? GL.at().id : '', live = S.run && S.run.live, paper = S.paper;
    for (const k in S) if (!(k in o)) delete S[k];
    for (const k in o) {
      const x = S[k], y = o[k];
      if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(y)) { for (const i in x) if (!(i in y)) delete x[i]; Object.assign(x, y); } else S[k] = y;
    }
    if (quiet && at === 'run') S.run.live = live;
    if (quiet && at === 'paper') S.paper = paper;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fine */ }
    GL.emit('synced');
  };

  GL.takeOver = o => adopt(GL.merge(S, o)); // the save from the page this one replaces

  // Online, the save lives in the player's own private row, so laptop and phone share it.
  // Every write first looks whether the other device has been here, and merges if it has.
  // A copy that comes from the browser's cache may be old, so it is read but never written over.
  (async () => {
    if (!globalThis.claude || !claude.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = user && await user.id();
      if (!db || !id) return;
      const doc = db.doc(`data/users/${id}/save`);
      let busy = false, again = false, seen = null;
      const pull = async () => {
        const snap = await doc.get(), d = snap.exists ? snap.data() : null;
        if (d && d.upd !== seen) { const theirs = JSON.parse(d.json); seen = d.upd; if (theirs.upd !== S.upd) { const o = GL.merge(S, theirs); if (o.upd === theirs.upd && JSON.stringify(o) !== d.json) o.upd = Date.now(); adopt(o, true); } } // knows more than the online copy: worth a write
        return { d, sure: !(snap.metadata && snap.metadata.fromCache) };
      };
      const push = async () => {
        if (busy) { again = true; return; }
        busy = true;
        try { const { d, sure } = await pull(); if (sure && S.upd && (!d || d.upd !== S.upd)) { const upd = S.upd; await doc.set({ json: JSON.stringify(S), upd }); seen = upd; } } catch { /* offline: the next save tries again */ }
        busy = false;
        if (again) { again = false; push(); }
      };
      await pull();
      cloud = { push };
      GL.online = true;
      GL.emit('online');
      push();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) push(); }); // back on this device
      addEventListener('online', push);
    } catch (e) { GL.cloudError = String(e && e.message || e); }
  })();

  // ---- memory --------------------------------------------------------------
  GL.know = id => S.rooms[id];
  GL.recall = (id, t = Date.now()) => { const r = S.rooms[id]; return r && r.n ? Math.pow(0.9, (t - r.d) / DAY / r.s) : 0; };
  GL.light = (id, t) => { const r = S.rooms[id]; return r && r.n ? GL.recall(id, t) * (0.4 + 0.12 * r.lv) : 0; };

  GL.grade = (id, ok, { fast = false, v = 1 } = {}) => {
    const t = Date.now(), r = S.rooms[id] = S.rooms[id] || { s: 0, d: 0, n: 0, m: 0, lv: 0, up: '' };
    const R = GL.recall(id, t), first = !r.n, today = GL.day(t);
    if (ok) {
      if (first) { r.s = fast ? 1 : 0.6; r.lv = 1; r.up = today; }
      else {
        r.s *= GL.day(r.d) === today ? 1.12 : GL.clamp(1 + 8 * (1 - R), 1.25, 2.6) * (fast ? 1.08 : 1);
        if (r.up !== today || v > r.lv) { r.lv = Math.min(5, r.lv + 1); r.up = today; }
      }
      r.s = Math.min(r.s, 240);
      r.n++; S.stat.right++; S.stat.streak++; S.stat.best = Math.max(S.stat.best, S.stat.streak);
    } else {
      r.m++; r.s = Math.max(0.4, r.s * 0.35);
      if (r.lv > 1 && R < 0.95) r.lv--;
      S.stat.wrong++; S.stat.streak = 0;
    }
    r.d = t;
    S.log[today] = (S.log[today] || 0) + 1;
    GL.emit('graded', { id, ok, first: ok && first });
    GL.save();
    return ok && first;
  };
  // the level a room should be asked at, from how well it is known
  GL.wantV = (id, push = 0) => { const r = GL.know(id); return GL.clamp(Math.round((!r || !r.n ? 1 : 1 + r.lv * 0.45) + push), 1, 3); };
  GL.myWings = () => S.set.wings && S.set.wings.length ? S.set.wings : GL.wingIds;
  // Learned rooms that are slipping, worst first
  GL.due = (cut = 0.9) => Object.keys(S.rooms).filter(id => GL.rooms[id] && S.rooms[id].n && GL.myWings().includes(GL.rooms[id].wing))
    .map(id => ({ id, r: GL.recall(id) })).filter(x => x.r < cut).sort((a, b) => a.r - b.r).map(x => x.id);

  // ---- how much the exam cares ---------------------------------------------
  GL.pyqs = {};
  GL.pyq = (w, list) => { GL.pyqs[w] = list; list.forEach((p, i) => { p.id = `${w}:${i}`; p.wing = w; }); GL._w = null; };
  GL.weight = id => {
    if (!GL._w) { GL._w = {}; for (const w in GL.pyqs) for (const p of GL.pyqs[w]) p.r.forEach((x, i) => { GL._w[x] = (GL._w[x] || 0) + p.m / 7 / (i + 1); }); }
    return 0.35 + (GL._w[id] || 0);
  };
  GL.ready = w => {
    let a = 0, b = 0;
    for (const f of GL.wings[w].floors) for (const id of f.rooms) { const k = GL.weight(id), r = S.rooms[id]; b += k; if (r && r.n) a += k * GL.recall(id) * (0.45 + 0.11 * r.lv); }
    return a / b;
  };
  GL.lit = w => GL.roomIds.filter(id => (!w || GL.rooms[id].wing === w) && S.rooms[id] && S.rooms[id].n);
  GL.ray = w => { const rs = GL.wings[w].floors.flatMap(f => f.rooms); return rs.reduce((s, id) => s + GL.light(id), 0) / rs.length; };

  GL.ranks = [['Ember', 0], ['Wick', 0.04], ['Lamplighter', 0.12], ['Keeper', 0.27], ['Luminary', 0.45], ['Prism', 0.65], ['Genius Loci', 0.85]];
  GL.rank = () => {
    const x = GL.wingIds.reduce((s, w) => s + GL.ray(w), 0) / GL.wingIds.length;
    let i = 0;
    while (i + 1 < GL.ranks.length && x >= GL.ranks[i + 1][1]) i++;
    const lo = GL.ranks[i][1], hi = GL.ranks[i + 1] ? GL.ranks[i + 1][1] : 1;
    return { i, name: GL.ranks[i][0], x, to: GL.clamp((x - lo) / (hi - lo), 0, 1), next: GL.ranks[i + 1] && GL.ranks[i + 1][0] };
  };

  // Move a save by hand between the offline copy and the online one
  GL.exportSave = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  GL.importSave = code => { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!o || !o.rooms) throw new Error('not a save'); adopt(GL.merge({ ...S, wiped: 0 }, { ...o, wiped: 0 })); GL.save(); };
  GL.wipeSave = () => { adopt({ ...fresh(), wiped: Date.now(), set: S.set }); GL.save(); };
})(globalThis.GL);
