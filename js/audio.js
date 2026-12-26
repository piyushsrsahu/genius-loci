// Every sound is made here, live. The music is a slow generative raga: each wing has its own scale.
(function (GL) {
  // scale steps in semitones above Sa
  const RAGA = {
    home: ['Bageshri', [0, 2, 3, 5, 7, 9, 10]], db: ['Bhairav', [0, 1, 4, 5, 7, 8, 11]], cc: ['Desh', [0, 2, 4, 5, 7, 9, 10]],
    ma: ['Yaman', [0, 2, 4, 6, 7, 9, 11]], ai: ['Charukeshi', [0, 2, 4, 5, 7, 8, 10]], da: ['Malkauns', [0, 3, 5, 8, 10]], al: ['Marwa', [0, 1, 4, 6, 9, 11]],
  };
  const SA = 146.83; // D3
  let ctx, master, sfx, mus, verb, ks = {};
  const hz = (deg, oct = 0, r = mood.scale) => { const n = r.length, o = Math.floor(deg / n); return SA * Math.pow(2, (r[((deg % n) + n) % n] + 12 * (o + oct)) / 12); };
  const mood = { id: 'home', scale: RAGA.home[1], level: 0, on: false };

  function boot() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.connect(ctx.destination);
    sfx = ctx.createGain(); mus = ctx.createGain(); sfx.connect(master); mus.connect(master);
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    verb = ctx.createConvolver(); verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.34; verb.connect(wet); wet.connect(master);
    GL.volume();
    if (mood.want) GL.music.start();
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, boot, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  GL.volume = () => { if (!ctx) return; const s = GL.S.set; sfx.gain.value = s.sound * 0.9; mus.gain.setTargetAtTime(s.music * 0.55, ctx.currentTime, 0.2); };

  function tone(f, t, d, { type = 'sine', g = 0.2, to, out = sfx, wet = 0, a = 0.004 } = {}) {
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); v.connect(out);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; v.connect(w); w.connect(verb); }
    o.start(t); o.stop(t + d + 0.02);
  }
  function noise(t, d, { g = 0.2, f = 1200, q = 0.8, type = 'bandpass', to, out = sfx } = {}) {
    const n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), v = ctx.createGain();
    s.buffer = b; flt.type = type; flt.frequency.setValueAtTime(f, t); flt.Q.value = q;
    if (to) flt.frequency.exponentialRampToValueAtTime(to, t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(flt); flt.connect(v); v.connect(out); s.start(t);
  }
  // plucked string (Karplus-Strong), cached per pitch
  function pluck(f, t, { g = 0.3, out = sfx, wet = 0.5, damp = 0.996, dur = 2 } = {}) {
    const key = `${f.toFixed(1)}|${damp}|${dur}`;
    if (!ks[key]) {
      const sr = ctx.sampleRate, n = Math.floor(sr * dur), b = ctx.createBuffer(1, n, sr), x = b.getChannelData(0), p = Math.round(sr / f);
      for (let i = 0; i < p; i++) x[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin((Math.PI * i) / p));
      for (let i = p; i < n; i++) x[i] = damp * 0.5 * (x[i - p] + x[i - p + 1 < 0 ? 0 : i - p + 1]);
      for (let i = n - 2000; i < n; i++) x[i] *= (n - i) / 2000;
      ks[key] = b;
    }
    const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = ks[key]; v.gain.value = g;
    s.connect(v); v.connect(out);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; v.connect(w); w.connect(verb); }
    s.start(t);
  }

  const FX = {
    hover: t => tone(1250, t, 0.035, { g: 0.018 }),
    focus: t => tone(980, t, 0.05, { g: 0.05, type: 'triangle' }),
    tap: t => { tone(620, t, 0.07, { g: 0.12, type: 'triangle', to: 420 }); noise(t, 0.03, { g: 0.05, f: 3000 }); },
    back: t => tone(420, t, 0.1, { g: 0.1, type: 'triangle', to: 260 }),
    open: t => { tone(330, t, 0.16, { g: 0.07, type: 'triangle', to: 520 }); noise(t, 0.16, { g: 0.04, f: 900, to: 2600 }); },
    wipe: t => noise(t, 0.42, { g: 0.1, f: 400, to: 5200, q: 0.5 }),
    flip: t => noise(t, 0.09, { g: 0.12, f: 2200, to: 900 }),
    draw: (t, n = 0) => noise(t + n * 0.05, 0.08, { g: 0.1, f: 1700 + n * 180, to: 700 }),
    place: t => { tone(240, t, 0.08, { g: 0.14, type: 'triangle', to: 170 }); noise(t, 0.04, { g: 0.07, f: 1500 }); },
    tick: t => tone(1500, t, 0.03, { g: 0.05, type: 'square' }),
    ok: (t, n = 0) => { pluck(hz(n % 12, 1), t, { g: 0.42 }); pluck(hz((n % 12) + 2, 1), t + 0.07, { g: 0.3 }); },
    perfect: (t, n = 0) => { [0, 2, 4, 6].forEach((d, i) => pluck(hz((n % 8) + d, 1), t + i * 0.055, { g: 0.34 })); tone(hz((n % 8) + 7, 2), t + 0.2, 0.5, { g: 0.05, wet: 1 }); },
    bad: t => { tone(196, t, 0.3, { g: 0.2, type: 'sawtooth', to: 92 }); tone(207, t, 0.3, { g: 0.1, type: 'sawtooth', to: 97 }); },
    lens: (t, n = 0) => { tone(hz(n, 2), t, 0.5, { g: 0.13, wet: 0.7 }); tone(hz(n, 3), t, 0.25, { g: 0.05 }); },
    count: (t, n = 0) => tone(hz(n % 24, 1), t, 0.06, { g: 0.08, type: 'triangle' }),
    hit: (t, n = 1) => { tone(110, t, 0.5, { g: 0.5, to: 34 }); noise(t, 0.35, { g: 0.2 + 0.08 * n, f: 700, to: 90, type: 'lowpass' }); tone(hz(0, 1), t, 1.1, { g: 0.1, wet: 1 }); },
    coin: (t, n = 0) => { tone(1320 + 60 * n, t, 0.07, { g: 0.07, type: 'square' }); tone(1760 + 60 * n, t + 0.06, 0.2, { g: 0.06, type: 'square' }); },
    buy: t => { FX.coin(t); FX.place(t + 0.05); },
    miss: t => { noise(t, 0.5, { g: 0.12, f: 500, to: 120, type: 'lowpass' }); FX.bad(t); },
    light: t => { [0, 2, 4, 7].forEach((d, i) => pluck(hz(d, 1), t + i * 0.1, { g: 0.3 })); noise(t, 0.6, { g: 0.05, f: 300, to: 4000 }); },
    win: t => [0, 2, 4, 6, 7, 9, 11, 14].forEach((d, i) => pluck(hz(d, 1), t + i * 0.09, { g: 0.36 })),
    lose: t => [7, 5, 3, 1, 0].forEach((d, i) => pluck(hz(d, 0), t + i * 0.2, { g: 0.36 })),
    guard: t => { tone(55, t, 1.6, { g: 0.5, type: 'sawtooth', to: 41 }); noise(t, 1.4, { g: 0.12, f: 120, to: 900 }); tone(hz(1), t + 0.2, 1.4, { g: 0.1, wet: 1 }); },
  };
  GL.snd = (name, n) => { if (!ctx || ctx.state !== 'running' || !GL.S.set.sound || !FX[name]) return; try { FX[name](ctx.currentTime + 0.002, n); } catch { /* a missed click is fine */ } };

  // ---- music -----------------------------------------------------------------
  const BEAT = 0.42;
  let timer, at = 0, beat = 0, walk = 4;
  const r = Math.random;
  function drum(kind, t, g = 1) {
    if (kind === 'ge') tone(92, t, 0.34, { g: 0.34 * g, to: 58, out: mus });
    if (kind === 'na') { tone(410, t, 0.1, { g: 0.1 * g, type: 'triangle', to: 380, out: mus }); noise(t, 0.05, { g: 0.05 * g, f: 2600, out: mus }); }
    if (kind === 'ti') noise(t, 0.03, { g: 0.05 * g, f: 3800, out: mus });
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    if (at < ctx.currentTime) at = ctx.currentTime + 0.06;
    while (at < ctx.currentTime + 0.35) {
      const L = mood.level, b = beat % 16, sc = mood.scale;
      // tanpura: Pa Sa Sa Sa, always there
      if (b % 4 === 0) { const n = [sc.includes(7) ? 7 : 5, 12, 12, 0][b / 4]; pluck(SA / 2 * Math.pow(2, n / 12), at, { g: 0.2, out: mus, wet: 0.7, damp: 0.9985, dur: 4 }); }
      if (b === 0) { tone(SA / 2, at, BEAT * 16, { g: 0.05, out: mus, a: 2 }); tone(hz(L > 1 ? 4 : 2), at, BEAT * 15, { g: 0.022, out: mus, a: 3, type: 'triangle', wet: 0.6 }); }
      // the melody wanders by steps and rests a lot
      if (r() < [0.2, 0.34, 0.42, 0.5][L] && beat % 2 === 0) {
        walk = GL.clamp(walk + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)], -1, sc.length * 2);
        pluck(hz(walk, 1), at, { g: 0.13 + 0.03 * L, out: mus, wet: 0.9, damp: 0.994 });
        if (r() < 0.3) pluck(hz(walk + 1, 1), at + BEAT / 2, { g: 0.08, out: mus, wet: 0.9, damp: 0.994 });
      }
      if (L >= 1 && b % 8 === 0) tone(hz(0, -1), at, BEAT * 3.4, { g: 0.15, out: mus, a: 0.03, type: 'triangle' });
      if (L >= 2) { const p = ['ge', 'ti', 'na', 'ti', 'ti', 'ge', 'na', 'ti'][beat % 8]; drum(p, at, 0.8); if (r() < 0.25) drum('ti', at + BEAT / 2, 0.7); }
      // full intensity: a running sequence
      if (L >= 3) for (let k = 0; k < 4; k++) tone(hz([0, 2, 4, 6, 7, 6, 4, 2][(beat * 4 + k) % 8] + (b > 7 ? 1 : 0), 0), at + (k * BEAT) / 4, 0.1, { g: 0.035, type: 'sawtooth', out: mus });
      at += BEAT; beat++;
    }
  }
  GL.music = {
    start() { mood.want = true; if (!ctx || timer) return; at = 0; timer = setInterval(schedule, 120); },
    stop() { mood.want = false; clearInterval(timer); timer = null; },
    mood(id, level = 0) { const m = RAGA[id] || RAGA.home; mood.id = id; mood.scale = m[1]; mood.level = GL.clamp(level, 0, 3); this.start(); },
    level(n) { mood.level = GL.clamp(n, 0, 3); },
    name: id => (RAGA[id || mood.id] || RAGA.home)[0],
  };
})(globalThis.GL);
