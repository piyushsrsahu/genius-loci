// Light: embers, beams, shake and floating numbers, on one canvas above everything.
(function (GL) {
  let cv, g, W, H, D, live = false;
  const dots = [], beams = [];
  function size() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }
  function boot() { cv = GL.h('canvas#fx', { 'aria-hidden': 'true' }); document.body.append(cv); g = cv.getContext('2d'); size(); addEventListener('resize', size); }
  const rgb = {};
  const hex = h => rgb[h] || (rgb[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(','));

  function loop() {
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i]; b.t += 1 / 60 / b.dur;
      if (b.t >= 1) { beams.splice(i, 1); continue; }
      const head = Math.min(1, b.t * 2.2), tail = Math.max(0, b.t * 2.2 - 1.2), a = b.t < 0.55 ? 1 : (1 - b.t) / 0.45;
      const x1 = GL.lerp(b.x1, b.x2, tail), y1 = GL.lerp(b.y1, b.y2, tail), x2 = GL.lerp(b.x1, b.x2, head), y2 = GL.lerp(b.y1, b.y2, head);
      for (const [w, o] of [[b.w * 4, 0.1], [b.w * 1.8, 0.28], [b.w * 0.6, 0.95]]) {
        g.strokeStyle = `rgba(${o > 0.9 ? '255,250,236' : hex(b.hue)},${o * a})`; g.lineWidth = w; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      }
    }
    for (let i = dots.length - 1; i >= 0; i--) {
      const p = dots[i]; p.t += 1 / 60;
      if (p.t >= p.life) { dots.splice(i, 1); continue; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.gy; p.x += p.vx; p.y += p.vy;
      const k = 1 - p.t / p.life, s = p.r * (0.4 + 0.6 * k);
      g.fillStyle = `rgba(${hex(p.hue)},${0.22 * k})`; g.beginPath(); g.arc(p.x, p.y, s * 3, 0, 7); g.fill();
      g.fillStyle = `rgba(255,244,220,${0.9 * k})`; g.beginPath(); g.arc(p.x, p.y, s, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    if (dots.length || beams.length) requestAnimationFrame(loop); else { live = false; g.clearRect(0, 0, W, H); }
  }
  const wake = () => { if (!cv) boot(); if (!live) { live = true; requestAnimationFrame(loop); } };
  const xy = e => { if (e instanceof Element) { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; } return e; };

  GL.fx = {
    xy,
    burst(at, hue = '#f2bb2e', n = 22, o = {}) {
      if (GL.calm()) n = Math.min(n, 5);
      const [x, y] = xy(at);
      for (let i = 0; i < n && dots.length < 420; i++) {
        const a = Math.random() * 6.283, v = (o.v || 5) * (0.25 + Math.random());
        dots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 1), gy: o.gy ?? 0.09, drag: 0.955, r: 0.8 + Math.random() * (o.r || 2), life: 0.45 + Math.random() * (o.life || 0.7), t: 0, hue });
      }
      wake();
    },
    embers(at, hue, n = 10) { this.burst(at, hue, n, { v: 1.6, gy: -0.035, life: 1.6, r: 1.6 }); },
    beam(a, b, hue = '#f1e4c8', o = {}) { const [x1, y1] = xy(a), [x2, y2] = xy(b); beams.push({ x1, y1, x2, y2, hue, w: o.w || 4, dur: (o.dur || 0.45) / GL.speed, t: 0 }); wake(); },
    shake(n = 6) {
      if (GL.calm()) return;
      const s = GL.$('#stage');
      s.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - 0.5) * n * (1 - i / 9) * 2}px,${(Math.random() - 0.5) * n * (1 - i / 9) * 2}px)` })), { duration: 260 });
    },
    num(at, text, cls = '') {
      const [x, y] = xy(at), e = GL.h(`div.fly.${cls || 'l'}`, { style: { left: `${x}px`, top: `${y}px` } }, text);
      document.body.append(e);
      setTimeout(() => e.remove(), 900 / GL.speed);
    },
    flash(hue = '#f1e4c8', a = 0.35) { if (GL.calm()) return; const e = GL.h('div.flash', { style: { background: hue, '--a': a } }); document.body.append(e); setTimeout(() => e.remove(), 420); },
  };
})(globalThis.GL);
