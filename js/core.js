// DOM, random numbers, screens, controls. Everything else stands on this.
(function (GL) {
  const $ = GL.$ = (s, r = document) => r.querySelector(s);
  const $$ = GL.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';

  function fill(el, props, kids) {
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style' && typeof v === 'object') for (const p in v) el.style.setProperty(p, v[p]);
      else if (k === 'data') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(3)) if (c != null && c !== false) el.append(c);
    return el;
  }
  // h('button.big#go', { onclick }, 'Go')
  GL.h = (sel, props, ...kids) => {
    const [, tag, id, cls] = /^([\w-]*)(?:#([\w-]+))?(.*)$/.exec(sel);
    const el = document.createElement(tag || 'div');
    if (id) el.id = id;
    if (cls) el.className = cls.split('.').filter(Boolean).join(' ');
    return fill(el, props, kids);
  };
  GL.s = (tag, props, ...kids) => fill(document.createElementNS(NS, tag), props && props.onclick ? { tabindex: 0, role: 'button', ...props } : props, kids);

  GL.hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  GL.rng = seed => {
    let a = typeof seed === 'number' ? seed >>> 0 : GL.hash(String(seed));
    const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const r = {
      f, i: n => Math.floor(f() * n), int: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
      pick: x => x[Math.floor(f() * x.length)], chance: p => f() < p,
      shuffle(x) { x = x.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; },
      sample: (x, n) => r.shuffle(x).slice(0, n),
      weighted(x, w) { let t = x.reduce((s, y) => s + w(y), 0) * f(); for (const y of x) if ((t -= w(y)) <= 0) return y; return x[x.length - 1]; },
    };
    return r;
  };
  GL.rand = GL.rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  GL.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  GL.lerp = (a, b, t) => a + (b - a) * t;
  GL.speed = 1; // tests turn this up
  GL.wait = ms => new Promise(r => setTimeout(r, ms / GL.speed));
  GL.frame = () => new Promise(r => requestAnimationFrame(r));
  GL.fmt = n => (n < 1e7 ? Math.round(n).toLocaleString('en-IN') : n.toExponential(2).replace('e+', 'e'));
  GL.day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  GL.phone = () => innerWidth < 720;
  GL.calm = () => (GL.S && GL.S.set.calm) || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const subs = {};
  GL.on = (e, fn) => { (subs[e] = subs[e] || new Set()).add(fn); return () => subs[e].delete(fn); };
  GL.emit = (e, x) => { for (const fn of [...(subs[e] || [])]) fn(x); };
  GL.errors = [];
  addEventListener('error', e => GL.errors.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', e => GL.errors.push('promise: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)));

  const P = {
    flame: 'M12 2.5c1 4-4.5 6-4.5 11a4.5 4.5 0 0 0 9 0c0-2-1-3.4-1.8-4.4-.2 1.3-.9 2-1.7 2.3.6-3-.1-6.6-1-8.9z',
    coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9 9.5c1.5-1.4 4.5-1.4 6 0M9 14.5c1.5 1.4 4.5 1.4 6 0',
    lens: 'M12 3c4 2.5 4 15.5 0 18-4-2.5-4-15.5 0-18zM2 12h5M17 12l5-3M17 12l5 3',
    prism: 'M12 4 3 19h18zM1 13l6-1M15 9l8 1M16 12l7 2',
    chart: 'M4 20V9M10 20V4M16 20v-8M22 20H2', oil: 'M9 3h6M10 3v4l-4 6v6a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-6l-4-6V3M7 15h10',
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M5 5l14 14M19 5L5 19', check: 'M4 13l5 5L20 6', cross: 'M6 6l12 12M18 6L6 18',
    book: 'M4 5c3-1.5 6-1 8 1 2-2 5-2.5 8-1v14c-3-1.5-6-1-8 1-2-2-5-2.5-8-1zM12 6v14', eye: 'M2 12c4-7 16-7 20 0-4 7-16 7-20 0zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    star: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.4L12 17l-5.6 3.3 1.4-6.4L3 9.6 9.4 9z', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    sound: 'M4 10v4h3l5 4V6L7 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute: 'M4 10v4h3l5 4V6L7 10zM16 10l5 5M21 10l-5 5',
    gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    find: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2',
    link: 'M9 15l6-6M8 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L13 16M11 8l2.5-2.5a3.5 3.5 0 0 1 5 5L16 13', redo: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
    door: 'M5 21V11a7 7 0 0 1 14 0v10zM5 21h14M12 21V9', scroll: 'M6 4h11v13a3 3 0 0 0 3 3H9a3 3 0 0 1-3-3zM9.5 8h4.5M9.5 12h4.5', mask: 'M4 6c5 2 11 2 16 0 0 7-2 13-8 14C6 19 4 13 4 6zM7.5 11c1-1 2.500-1 3.500 0M13 11c1-1 2.500-1 3.500 0',
    parrot: 'M8 21c-1-6 0-9 3-11-1-4 2-7 5.500-6.500C20 4 21 7 19.500 9.500 18 8.500 17 8.500 16 9c1.500 5-1 9-5 9.500M15.500 6.500h.01M8 21l3-2.500', pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v8',
    speed: 'M13 2 5 14h6l-1 8 8-12h-6z', heart: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11.500 19 15 12 20z',
  };
  GL.icon = (name, cls = '') => { const el = GL.s('svg', { viewBox: '0 0 24 24', class: `ic ${cls}`, 'aria-hidden': 'true' }); el.append(GL.s('path', { d: P[name] || P.star })); return el; };

  // ---- controls ----------------------------------------------------------
  const handlers = [];
  GL.onKey = fn => { handlers.push(fn); return () => { const i = handlers.indexOf(fn); if (i >= 0) handlers.splice(i, 1); }; };
  GL.mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  document.documentElement.dataset.input = GL.mode;
  const setMode = m => { if (GL.mode !== m) { GL.mode = m; document.documentElement.dataset.input = m; GL.emit('input', m); } };

  const TAP = 'button:not([disabled]),[tabindex="0"],a[href],input,select,textarea', hands = GL.hands = () => GL.mode === 'keys' || GL.mode === 'pad';
  const layer = () => $$('.modal:not(.out)').pop() || $$('.over:not(.out)').pop() || $('#stage');
  const focusables = GL.focusables = () => $$(TAP, layer()).filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const mid = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
  GL.focus = el => { if (!el) return; el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };

  // Puzzles redraw themselves after every move. The place of the focus is remembered, so it comes back to the same spot.
  let spot = null;
  const nearest = list => { let best = list[0], bd = Infinity; if (spot) for (const e of list) { const m = mid(e), d = Math.hypot(m.x - spot.x, m.y - spot.y); if (d < bd) { bd = d; best = e; } } return best; };
  addEventListener('focusin', e => { spot = mid(e.target); });
  new MutationObserver(() => {
    if (!spot || !hands() || document.activeElement !== document.body) return;
    const e = nearest(focusables());
    if (e) e.focus({ preventScroll: true });
  }).observe(document.body, { childList: true, subtree: true });

  // a page longer than the screen: up and down (or the right stick) read on
  function roll(px, smooth) {
    const l = layer(), box = [l, ...$$('.screen,.sheet,.stagebox', l)].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    if (!box || (px < 0 ? box.scrollTop < 2 : box.scrollTop + box.clientHeight > box.scrollHeight - 2)) return false;
    box.scrollBy({ top: px, behavior: smooth && !GL.calm() ? 'smooth' : 'auto' });
    return true;
  }
  function step(dir) {
    const list = focusables(), cur = document.activeElement, turn = /Up|Down/.test(dir), read = () => turn && roll((dir === 'ArrowUp' ? -0.4 : 0.4) * innerHeight, true);
    if (!list.length) return read();
    if (!list.includes(cur)) return GL.focus(list.find(e => 'first' in e.dataset) || nearest(list));
    const a = cur.getBoundingClientRect(), flat = cur instanceof HTMLElement;
    let best, bs = 1e9;
    for (const e of list) {
      if (e === cur) continue;
      const b = e.getBoundingClientRect(), dx = (b.left + b.right - a.left - a.right) / 2, dy = (b.top + b.bottom - a.top - a.bottom) / 2;
      const [along, gap] = { ArrowLeft: [-dx, a.left - b.right], ArrowRight: [dx, b.left - a.right], ArrowUp: [-dy, a.top - b.bottom], ArrowDown: [dy, b.top - a.bottom] }[dir];
      if (along < 4) continue;
      const lined = flat && e instanceof HTMLElement && (turn ? Math.min(a.right, b.right) - Math.max(a.left, b.left) > Math.min(a.width, b.width) / 2 : Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2);
      // buttons in the same row or column: the gap counts. Anything else, such as a drawn graph: the first one touched by a circle growing that way
      const s = lined ? Math.max(0, gap) + (Math.abs(dx) + Math.abs(dy)) / 10 : (dx * dx + dy * dy) / along;
      if (s < bs) { bs = s; best = e; }
    }
    const y = best && mid(best).y;
    if ((!best || y < 0 || y > innerHeight) && read()) return;
    if (best) { GL.focus(best); GL.snd('focus'); }
  }
  GL.press = (key, e) => {
    for (let i = handlers.length - 1; i >= 0; i--) if (handlers[i](key, e)) return true;
    if (key.startsWith('Arrow')) { step(key); return true; }
    if (key === 'Escape') { GL.back(); return true; }
    const el = document.activeElement; // real buttons press themselves; drawn ones need a hand
    if ((key === 'Enter' || key === ' ') && el !== document.body && !/^(button|a|input|select|textarea)$/i.test(el.tagName)) { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }
    return false;
  };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.repeat && e.key === 'Enter') { e.preventDefault(); return; } // a held key must not answer the next question
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (typing && e.key !== 'Escape' && !(e.key === 'Enter' && e.target.tagName === 'INPUT')) return;
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) setMode('keys');
    if (GL.press(e.key, e)) e.preventDefault();
  });
  addEventListener('pointerdown', e => setMode(e.pointerType === 'touch' ? 'touch' : 'mouse'), true);
  addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const b = e.target.closest && e.target.closest('button,.pickable'); if (b && b !== step.last) { step.last = b; GL.snd('hover'); } else if (!b) step.last = null; } });

  // gamepad: left stick or d-pad moves, right stick reads on, A chooses, B goes back, X and Y are shortcuts
  const pad = { held: {}, t: 0 };
  function pollPad() {
    let g;
    try { g = [...navigator.getGamepads()].find(Boolean); } catch { /* not allowed here */ }
    if (!g) { pad.on = false; return; }
    const now = performance.now(), b = i => g.buttons[i] && g.buttons[i].pressed;
    const st = { ArrowUp: b(12) || g.axes[1] < -0.55, ArrowDown: b(13) || g.axes[1] > 0.55, ArrowLeft: b(14) || g.axes[0] < -0.55, ArrowRight: b(15) || g.axes[0] > 0.55, Enter: b(0), Escape: b(1), x: b(2), y: b(3), '[': b(4), ']': b(5) };
    for (const k in st) {
      const h = pad.held[k];
      if (st[k] && (!h || (k.startsWith('Arrow') && now > h))) {
        pad.held[k] = now + (h ? 110 : 330);
        setMode('pad');
        if (!GL.press(k) && k === 'Enter' && document.activeElement && document.activeElement.click) document.activeElement.click();
      } else if (!st[k]) pad.held[k] = 0;
    }
    if (Math.abs(g.axes[3] || 0) > 0.25) roll(g.axes[3] * 17);
    requestAnimationFrame(pollPad);
  }
  addEventListener('gamepadconnected', () => { if (!pad.on) { pad.on = true; pollPad(); } });

  GL.drag = (el, { start, move, end }) => {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      const x0 = e.clientX, y0 = e.clientY;
      if (start && start(e) === false) return;
      el.setPointerCapture(e.pointerId);
      const mv = v => move && move({ x: v.clientX, y: v.clientY, dx: v.clientX - x0, dy: v.clientY - y0, e: v });
      const up = v => {
        el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        end && end({ x: v.clientX, y: v.clientY, dx: v.clientX - x0, dy: v.clientY - y0, tap: Math.hypot(v.clientX - x0, v.clientY - y0) < 7, cancel: v.type === 'pointercancel' });
      };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
  };
  GL.under = (x, y, sel) => { for (const e of document.elementsFromPoint(x, y)) { const m = e.closest(sel); if (m) return m; } return null; };

  // ---- screens -----------------------------------------------------------
  const screens = {};
  let now = null, clean = null, busy = false;
  const trail = [];
  GL.screen = (id, fn) => { screens[id] = fn; };
  GL.at = () => now;
  GL.go = async (id, params = {}, o = {}) => {
    if (busy) return;
    busy = true;
    if (now && !o.replace && !o.back) trail.push(now);
    const st = $('#stage'), quick = o.cut || GL.calm() || !now;
    if (!quick) { GL.snd('wipe'); document.body.classList.add('wiping'); await GL.wait(230); }
    try { if (clean) clean(); } catch (e) { GL.errors.push('cleanup: ' + e.message); }
    $$('.modal').forEach(m => m.remove());
    handlers.length = 0; spot = null;
    const host = GL.h(`section.screen.s-${id}`);
    st.replaceChildren(host);
    now = { id, params };
    busy = false;
    clean = screens[id](host, params) || null;
    GL.emit('screen', now);
    if (GL.mode === 'keys' || GL.mode === 'pad') { const f = $('[data-first]', host); if (f) GL.focus(f); }
    if (!quick) { document.body.classList.replace('wiping', 'wiped'); await GL.wait(260); document.body.classList.remove('wiped'); }
  };
  GL.back = () => {
    if (now && now.params.stay) return;
    const p = trail.pop();
    GL.snd('back');
    if (p) GL.go(p.id, p.params, { back: true }); else if (now && now.id !== 'home') GL.go('home', {}, { back: true });
  };
  GL.home = () => { trail.length = 0; GL.go('home', {}, { back: true }); };

  // ---- overlays ----------------------------------------------------------
  GL.modal = o => {
    let res;
    const done = new Promise(r => (res = r)), before = document.activeElement;
    const close = v => { if (!el.isConnected) return; off(); el.classList.add('out'); setTimeout(() => el.remove(), 160 / GL.speed); if (before && before.isConnected) before.focus({ preventScroll: true }); res(v); };
    const el = GL.h(`div.modal.${o.cls || 'plain'}`, { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || '' },
      GL.h('div.sheet', null,
        o.title && GL.h('h2', { html: GL.rich(o.title) }),
        typeof o.body === 'string' ? GL.h('div.body', { html: GL.rich(o.body) }) : o.body,
        o.actions !== null && GL.h('div.acts', null, (o.actions || [{ label: 'Close' }]).map((a, i) => GL.h(`button.btn.${a.cls || (i ? 'quiet' : 'main')}`, { onclick: () => { GL.snd('tap'); close(a.value === undefined ? a.label : a.value); }, 'data-first': i ? null : '' }, a.label)))));
    if (o.close !== false) el.addEventListener('pointerdown', e => { if (e.target === el) close(null); });
    const off = GL.onKey((k, e) => {
      if (k === 'Escape') { if (o.close !== false) close(null); return true; }
      if (o.key && o.key(k, e)) return true;
      if (k.startsWith('Arrow')) { step(k); return true; }
      return k !== 'Enter' && k !== ' ';
    });
    document.body.append(el);
    GL.snd('open');
    const f = $('[data-first]', el) || $('button', el);
    if (f) f.focus({ preventScroll: true });
    return { el, close, done };
  };
  GL.toast = (text, o = {}) => {
    let box = $('#toasts');
    if (!box) document.body.append(box = GL.h('div#toasts', { 'aria-live': 'polite' }));
    const t = GL.h('div.toast', { style: { '--hue': o.hue || 'var(--gold)' } }, o.icon && GL.icon(o.icon), GL.h('span', { html: GL.rich(text) }));
    if (q.length < 6) q.push({ t, box, ms: o.ms || 2600 });
    GL.toast.next();
  };
  // Two at a time, and never over a question that is still open: those wait until it is answered.
  const q = GL.toast.q = [], shown = GL.toast.shown = new Set(), open = () => GL.nowSpark && !GL.nowSpark.over && !GL.nowSpark.o.quick;
  const leave = x => { clearTimeout(x.id); shown.delete(x); x.t.classList.add('out'); setTimeout(() => { x.t.remove(); GL.toast.next(); }, 300); };
  GL.toast.next = () => { while (q.length && shown.size < 2 && !open()) { const x = q.shift(); x.at = performance.now(); x.t.classList.remove('out'); x.box.append(x.t); shown.add(x); x.id = setTimeout(() => leave(x), x.ms / GL.speed); } };
  GL.toast.hush = () => { if (open()) for (const x of [...shown]) { if (performance.now() - x.at > 1100 / GL.speed) leave(x); else { clearTimeout(x.id); shown.delete(x); x.t.remove(); q.unshift(x); } } };
  // control hints along the bottom edge, shown only for keyboard and gamepad
  GL.hints = (host, list) => {
    const bar = GL.h('div.hints');
    const draw = () => bar.replaceChildren(...list.map(([k, p, label]) => GL.h('span', null, GL.h(`kbd.${GL.mode === 'pad' ? 'pad' : 'key'}`, null, GL.mode === 'pad' ? p : k), label)));
    draw();
    host.append(bar);
    return GL.on('input', draw);
  };
  GL.btn = (label, onclick, cls = 'main', icon) => GL.h(`button.btn.${cls}`, { onclick: e => { GL.snd('tap'); onclick(e); } }, icon && GL.icon(icon), label && GL.h('span', null, label));
})(globalThis.GL || (globalThis.GL = {}));
