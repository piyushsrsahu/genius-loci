// The sky and the lake palace. A shader bends light around the black hole; the palace is painted on a canvas and lit from your memory.
(function (GL) {
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
  const blend = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  const ORDER = ['al', 'da', 'ai', 'ma', 'cc', 'db']; // violet bends most, red least
  const L = { towers: [], prism: [0, 0], W: 0, H: 0, hz: 0, wide: true };

  // ---- painting --------------------------------------------------------------------------
  function plan(W, H) {
    const wide = W > H * 1.05;
    Object.assign(L, { W, H, wide, hz: Math.round(H * (wide ? 0.8 : 0.47)) });
    const x0 = wide ? W * 0.36 : W * 0.02, x1 = wide ? W * 0.985 : W * 0.985, gw = (x1 - x0) * (wide ? 0.13 : 0.15), top = L.hz * (wide ? 0.72 : 0.6);
    const tw = (x1 - x0 - gw) / 6, hs = [0.72, 0.78, 0.84, 0.9, 0.95, 1];
    L.gate = { x: x0, w: gw, h: top * 0.46 };
    L.towers = ORDER.map((id, i) => { const h = top * hs[i], w = tw * 0.92; return { id, x: x0 + gw + tw * i + (tw - w) / 2, w, h, y: L.hz - h, tip: [x0 + gw + tw * (i + 0.5), L.hz - h - 2] }; });
    const ps = wide ? Math.min(64, H * 0.075) : W * 0.1;
    L.prism = [x0 + gw / 2, wide ? Math.min(L.hz - top * 0.86, H * 0.3) : L.hz - top * 0.92]; L.ps = ps;
    L.bh = wide ? [W * 0.74, H * 0.155, Math.min(W * 0.03, H * 0.052)] : [W * 0.66, H * 0.1, W * 0.052];
  }
  const foil = (g, x, y, w, h) => { // a scalloped arch, feet at y
    const t = y - h, r = w / 2, c = x + r, s = h - r * 1.25;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s);
    g.quadraticCurveTo(x - w * 0.05, t + r * 0.72, x + w * 0.16, t + r * 0.55); g.quadraticCurveTo(x + w * 0.2, t + r * 0.2, c - w * 0.09, t + r * 0.16); g.lineTo(c, t); g.lineTo(c + w * 0.09, t + r * 0.16);
    g.quadraticCurveTo(x + w * 0.8, t + r * 0.2, x + w * 0.84, t + r * 0.55); g.quadraticCurveTo(x + w * 1.05, t + r * 0.72, x + w, y - s); g.lineTo(x + w, y); g.closePath();
  };
  function dome(g, cx, y, w, h, col, dark, gold) {
    const r = w / 2;
    g.beginPath(); g.moveTo(cx - r * 0.8, y); g.bezierCurveTo(cx - r * 1.25, y - h * 0.3, cx - r * 0.8, y - h * 0.62, cx - r * 0.18, y - h * 0.82); g.quadraticCurveTo(cx - r * 0.03, y - h * 0.9, cx, y - h);
    g.quadraticCurveTo(cx + r * 0.03, y - h * 0.9, cx + r * 0.18, y - h * 0.82); g.bezierCurveTo(cx + r * 0.8, y - h * 0.62, cx + r * 1.25, y - h * 0.3, cx + r * 0.8, y); g.closePath();
    const gr = g.createLinearGradient(cx - r, 0, cx + r, 0); gr.addColorStop(0, css(blend(col, dark, 0.45))); gr.addColorStop(0.62, css(col)); gr.addColorStop(0.86, css(blend(col, [255, 226, 160], 0.5))); gr.addColorStop(1, css(blend(col, dark, 0.2)));
    g.fillStyle = gr; g.fill(); g.strokeStyle = css(dark, 0.8); g.lineWidth = Math.max(0.6, w * 0.018); g.stroke();
    if (w > 16) { g.save(); g.clip(); g.strokeStyle = css(dark, 0.28); g.lineWidth = 0.8; for (const k of [-0.55, -0.2, 0.2, 0.55]) { g.beginPath(); g.moveTo(cx + k * r * 1.5, y); g.quadraticCurveTo(cx + k * r * 2, y - h * 0.5, cx, y - h * 0.95); g.stroke(); } g.restore(); }
    g.strokeStyle = gold; g.fillStyle = gold; g.lineWidth = Math.max(0.8, w * 0.03);
    g.beginPath(); g.moveTo(cx, y - h * 0.97); g.lineTo(cx, y - h * 1.2); g.stroke();
    for (const [k, q] of [[1.02, 0.055], [1.1, 0.038]]) { g.beginPath(); g.arc(cx, y - h * k, Math.max(0.8, w * q), 0, TAU); g.fill(); }
  }
  function chhatri(g, cx, y, w, col, dark, gold) { // a small domed kiosk
    const h = w * 0.62;
    g.strokeStyle = css(blend(col, dark, 0.2)); g.lineWidth = Math.max(0.8, w * 0.1);
    for (const k of [-0.36, 0, 0.36]) { g.beginPath(); g.moveTo(cx + k * w, y); g.lineTo(cx + k * w, y - h); g.stroke(); }
    g.fillStyle = css(blend(col, dark, 0.35)); g.beginPath(); g.moveTo(cx - w * 0.66, y - h + w * 0.09); g.lineTo(cx - w * 0.42, y - h - w * 0.07); g.lineTo(cx + w * 0.42, y - h - w * 0.07); g.lineTo(cx + w * 0.66, y - h + w * 0.09); g.closePath(); g.fill();
    dome(g, cx, y - h - w * 0.05, w * 0.8, w * 0.72, col, dark, gold);
  }
  const NIGHT = [22, 58, 64], IVORY = [236, 222, 192], INK = [9, 26, 30], GOLD = '#d9a441';
  function tower(g, e, t, D) {
    const W = GL.wings[t.id], hue = rgb(W.hue), col = blend(blend(IVORY, hue, 0.36), NIGHT, 0.36), dark = blend(INK, hue, 0.08), gold = GOLD;
    const cx = t.x + t.w / 2, bh = t.h * 0.62, th = bh / 5;
    for (let i = 0; i < 5; i++) {
      const w = t.w * (0.98 - 0.035 * i), x = cx - w / 2, y = L.hz - th * i, top = y - th;
      const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, css(blend(col, dark, 0.46))); gr.addColorStop(0.55, css(blend(col, dark, 0.1))); gr.addColorStop(0.9, css(blend(col, [255, 222, 150], 0.28))); gr.addColorStop(1, css(blend(col, dark, 0.3)));
      g.fillStyle = gr; g.fillRect(x, top, w, th + 0.5);
      // frieze and eave
      g.fillStyle = css(blend(col, hue, 0.35), 0.85); g.fillRect(x, top + th * 0.05, w, th * 0.1);
      g.fillStyle = css(blend(col, [255, 240, 200], 0.35)); g.fillRect(x - w * 0.025, top - th * 0.02, w * 1.05, Math.max(1, th * 0.05));
      g.fillStyle = css(dark, 0.42); g.beginPath(); g.moveTo(x - w * 0.045, top + th * 0.25); g.lineTo(x, top + th * 0.14); g.lineTo(x + w, top + th * 0.14); g.lineTo(x + w * 1.045, top + th * 0.25); g.closePath(); g.fill();
      const rooms = W.floors[i].rooms, n = rooms.length, pad = w * 0.045, cell = (w - 2 * pad) / n, ww = cell * 0.64, wh = Math.min(th * 0.56, ww * 2.3);
      rooms.forEach((id, k) => {
        const wx = x + pad + cell * k + (cell - ww) / 2, wy = y - th * 0.1, lit = GL.light(id);
        foil(g, wx, wy, ww, wh); g.fillStyle = css(blend([8, 24, 28], [255, 206, 112], lit * 0.75)); g.fill();
        if (D > 1 || ww > 5) { g.strokeStyle = css(dark, 0.55); g.lineWidth = Math.max(0.4, ww * 0.07); g.stroke(); }
        if (lit > 0.01) {
          const c = blend([255, 190, 88], hue, 0.16), r = Math.max(ww * 1.9, 3.5);
          const q = e.createRadialGradient(wx + ww / 2, wy - wh / 2, 0, wx + ww / 2, wy - wh / 2, r); q.addColorStop(0, css(c, 0.75 * lit)); q.addColorStop(0.35, css(c, 0.32 * lit)); q.addColorStop(1, css(c, 0));
          e.fillStyle = q; e.fillRect(wx - r, wy - wh / 2 - r, r * 2 + ww, r * 2);
          foil(e, wx, wy, ww, wh); e.fillStyle = css(blend(c, [255, 232, 170], 0.42), Math.min(0.95, lit * 1.1)); e.fill();
        }
      });
      // battlements
      const m = Math.max(5, Math.round(w / Math.max(4, th * 0.15)));
      g.fillStyle = css(blend(col, dark, 0.14)); for (let k = 0; k < m; k++) { const bx = x + (w / m) * (k + 0.5), bw = (w / m) * 0.62; g.beginPath(); g.moveTo(bx - bw / 2, top); g.lineTo(bx - bw / 2, top - th * 0.05); g.quadraticCurveTo(bx, top - th * 0.15, bx + bw / 2, top - th * 0.05); g.lineTo(bx + bw / 2, top); g.closePath(); g.fill(); }
    }
    const y = L.hz - bh, k5 = t.w * 0.1;
    // corner turrets the whole height, each with its own little dome
    for (const q of [-1, 1]) {
      const tx = cx + q * t.w * 0.455, th2 = bh + t.h * 0.05, gr = g.createLinearGradient(tx - k5 / 2, 0, tx + k5 / 2, 0);
      gr.addColorStop(0, css(blend(col, dark, 0.4))); gr.addColorStop(0.6, css(blend(col, [255, 240, 205], 0.12))); gr.addColorStop(1, css(blend(col, dark, 0.28)));
      g.fillStyle = gr; g.fillRect(tx - k5 / 2, L.hz - th2, k5, th2);
      g.fillStyle = css(blend(col, hue, 0.45)); for (let i = 0; i <= 5; i++) g.fillRect(tx - k5 * 0.6, L.hz - th * i - th * 0.1, k5 * 1.2, Math.max(1, th * 0.07));
      chhatri(g, tx, L.hz - th2, k5 * 1.35, col, dark, gold);
    }
    // the drum, its arcade, and one great dome
    const dw = t.w * 0.56, dh = t.h * 0.055;
    g.fillStyle = css(blend(col, dark, 0.2)); g.fillRect(cx - dw / 2, y - dh, dw, dh + 1); g.fillStyle = css(dark, 0.55); for (let i = 0; i < 7; i++) { foil(g, cx - dw / 2 + (dw / 7) * (i + 0.2), y - dh * 0.08, (dw / 7) * 0.6, dh * 0.7); g.fill(); }
    chhatri(g, cx - t.w * 0.335, y - th * 0.04, t.w * 0.13, col, dark, gold); chhatri(g, cx + t.w * 0.335, y - th * 0.04, t.w * 0.13, col, dark, gold);
    dome(g, cx, y - dh, t.w * 0.6, t.h * 0.27, blend(col, hue, 0.34), dark, gold);
    t.box = [t.x, L.hz - t.h, t.w, t.h];
  }
  function gate(g, e) {
    const G = L.gate, col = blend(IVORY, NIGHT, 0.32), dark = INK, x = G.x, y = L.hz, w = G.w, h = G.h, cx = x + w / 2;
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, css(blend(col, dark, 0.42))); gr.addColorStop(0.7, css(col)); gr.addColorStop(1, css(blend(col, dark, 0.25)));
    g.fillStyle = gr; g.fillRect(x, y - h, w, h);
    g.strokeStyle = GOLD; g.lineWidth = 1; g.strokeRect(x + w * 0.07, y - h * 0.94, w * 0.86, h * 0.94);
    foil(g, x + w * 0.17, y, w * 0.66, h * 0.8); g.fillStyle = css([9, 30, 35]); g.fill(); g.strokeStyle = css(blend(col, [255, 230, 170], 0.5)); g.lineWidth = Math.max(1, w * 0.025); g.stroke();
    foil(g, x + w * 0.29, y, w * 0.42, h * 0.52); g.fillStyle = css([60, 40, 22]); g.fill();
    foil(e, x + w * 0.29, y, w * 0.42, h * 0.52); const q = e.createLinearGradient(0, y - h * 0.5, 0, y); q.addColorStop(0, 'rgba(255,196,96,.2)'); q.addColorStop(1, 'rgba(255,214,130,.95)'); e.fillStyle = q; e.fill();
    chhatri(g, x + w * 0.13, y - h, w * 0.24, col, dark, GOLD); chhatri(g, x + w * 0.87, y - h, w * 0.24, col, dark, GOLD);
    g.fillStyle = css(blend(col, dark, 0.15)); g.beginPath(); g.moveTo(cx - w * 0.13, y - h); g.quadraticCurveTo(cx - w * 0.03, y - h * 1.08, cx - w * 0.05, y - h * 1.13); g.lineTo(cx + w * 0.05, y - h * 1.13); g.quadraticCurveTo(cx + w * 0.03, y - h * 1.08, cx + w * 0.13, y - h); g.closePath(); g.fill();
    // the prism
    const [px, py] = L.prism, s = L.ps, tri = c => { c.beginPath(); c.moveTo(px, py - s * 0.58); c.lineTo(px + s * 0.62, py + s * 0.48); c.lineTo(px - s * 0.62, py + s * 0.48); c.closePath(); };
    tri(g); const pg = g.createLinearGradient(px - s * 0.6, py, px + s * 0.6, py); pg.addColorStop(0, 'rgba(196,226,226,.5)'); pg.addColorStop(0.5, 'rgba(24,62,70,.72)'); pg.addColorStop(1, 'rgba(214,232,228,.4)'); g.fillStyle = pg; g.fill();
    tri(e); e.strokeStyle = 'rgba(236,250,246,.95)'; e.lineJoin = 'round'; e.lineWidth = Math.max(1.4, s * 0.035); e.stroke(); e.lineWidth = s * 0.14; e.strokeStyle = 'rgba(190,230,232,.12)'; e.stroke();
  }
  function hills(g, W, y) { // three folds of Pahari hills, then trees
    const r = GL.rng('hills');
    [[0.2, [27, 74, 80]], [0.13, [21, 62, 68]], [0.07, [16, 50, 56]]].forEach(([k, c]) => {
      const h = L.hz * k; g.fillStyle = css(c); g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, y - h * (0.45 + 0.3 * Math.sin(x / (W * 0.09) + k * 40) + 0.25 * Math.sin(x / (W * 0.037) + k * 90)));
      g.lineTo(W, y); g.fill();
    });
    for (let i = 0; i < W / 26; i++) { const x = r.f() * W, s = L.hz * (0.03 + r.f() * 0.05); g.fillStyle = css([12 + r.i(8), 40 + r.i(14), 42 + r.i(10)]); g.beginPath(); if (r.chance(0.55)) { g.moveTo(x, y - s * 2.1); g.quadraticCurveTo(x + s * 0.42, y - s * 0.8, x + s * 0.2, y); g.lineTo(x - s * 0.2, y); g.quadraticCurveTo(x - s * 0.42, y - s * 0.8, x, y - s * 2.1); } else { for (const [a, b, q] of [[0, 0.9, 0.62], [-0.5, 0.6, 0.45], [0.5, 0.6, 0.45]]) { g.moveTo(x + a * s + q * s, y - b * s); g.arc(x + a * s, y - b * s, q * s, 0, TAU); } } g.fill(); }
  }
  let base, glow;
  function paint() {
    const { W, H } = L, D = Math.min(devicePixelRatio || 1, W > 1000 ? 1.6 : 2);
    base = base || document.createElement('canvas'); glow = glow || document.createElement('canvas');
    for (const c of [base, glow]) { c.width = Math.round(W * D); c.height = Math.round(L.hz * D); }
    const g = base.getContext('2d'), e = glow.getContext('2d');
    g.setTransform(D, 0, 0, D, 0, 0); e.setTransform(D, 0, 0, D, 0, 0); e.fillStyle = '#000'; e.fillRect(0, 0, W, H); e.globalCompositeOperation = 'lighter';
    hills(g, W, L.hz);
    const x0 = L.gate.x - W * 0.02, x1 = W;
    L.towers.forEach(t => tower(g, e, t, D)); gate(g, e);
    // the ghats: steps down to the water
    for (let i = 0; i < 3; i++) { g.fillStyle = css(blend(blend(IVORY, NIGHT, 0.45), INK, 0.12 + 0.14 * i)); g.fillRect(x0 - i * W * 0.007, L.hz - L.hz * 0.011 * (3 - i), x1 - x0 + i * W * 0.014, L.hz * 0.011 + 1); }
    for (let i = 0; i < 26; i++) { const x = mix(x0, x1, i / 25), q = e.createRadialGradient(x, L.hz - 3, 0, x, L.hz - 3, 9); q.addColorStop(0, 'rgba(255,190,90,.8)'); q.addColorStop(1, 'rgba(255,170,70,0)'); e.fillStyle = q; e.fillRect(x - 9, L.hz - 12, 18, 12); }
  }

  // ---- shaders ------------------------------------------------------------------------------
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  // Pass 1: photons near a Schwarzschild black hole, a = -3/2 h^2 r / r^5 with the horizon at r = 1
  const HOLE = `precision highp float;varying vec2 v;uniform float t;
  float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  void main(){
    vec2 q=(v-.5)*19.;float D=13.,inc=.155;vec3 pos=vec3(0.,0.,-D),dir=normalize(vec3(q/D,1.));
    float c=cos(inc),s=sin(inc);pos=vec3(pos.x,-s*pos.z,c*pos.z);dir=vec3(dir.x,c*dir.y-s*dir.z,s*dir.y+c*dir.z);
    float tl=.2;pos.xy=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*pos.xy;dir.xy=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*dir.xy;
    vec3 hv=cross(pos,dir);float h2=dot(hv,hv);vec3 col=vec3(0.);float a=0.,near=1e3;
    for(int i=0;i<110;i++){
      float r2=dot(pos,pos),r=sqrt(r2);near=min(near,r);if(r<1.){a=1.;break;}if(r>D+3.)break;
      float dt=clamp(r*.09,.045,.7);vec3 old=pos;dir-=1.5*h2*pos/(r2*r2*r)*dt;pos+=dir*dt;
      if(old.y*pos.y<0.&&a<.98){
        float k=old.y/(old.y-pos.y);vec3 hit=mix(old,pos,k);float R=length(hit.xz);
        if(R>2.05&&R<8.2){
          float w=t*1.9/pow(R,1.5),an=atan(hit.z,hit.x)+w;
          float x=(R-2.05)/6.15,n=ns(vec2(R*4.2,an*2.6+R*1.7))*.55+ns(vec2(R*11.,an*5.))*.45;
          float band=.5+.5*sin(R*8.5+n*2.2),tone=pow(1.-x,1.35)*(.55+.75*n);tone=mix(tone,floor(tone*5.+.5)/5.,.55);
          vec3 leaf=mix(vec3(.78,.17,.08),vec3(1.,.68,.25),smoothstep(.02,.5,tone));leaf=mix(leaf,vec3(1.,.95,.8),smoothstep(.62,1.15,tone));leaf*=.72+.28*smoothstep(.12,.5,band);
          vec3 tan_=normalize(vec3(hit.z,0.,-hit.x));float dop=1.+.62*dot(tan_,normalize(dir))*inversesqrt(R*.5);
          float al=smoothstep(2.05,2.5,R)*(1.-smoothstep(5.2,8.2,R))*(.62+.38*n);
          col+=(1.-a)*al*leaf*(.22+.92*tone)*mix(1.,dop*dop,.6)*.92;a+=(1.-a)*al;
        }
      }
    }
    float ring=exp(-pow((near-1.52)*5.,2.))*.12;col+=vec3(1.,.86,.6)*ring*(1.-a);
    gl_FragColor=vec4(col,a);
  }`;
  const VIEW = `precision highp float;varying vec2 v;uniform sampler2D hole,pal,lit;uniform vec2 res;uniform vec3 cam,bh;uniform float hz,t,intro,px;uniform vec2 pr;uniform vec2 tip[6];uniform vec3 hue[6];uniform float ray[6];
  float h1(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5453);}
  float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,e=p-a;return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.));}
  vec3 beam(vec3 sky,float d,vec3 c,float k){float q=exp(-d*d/(px*px*3.2));return mix(sky,c*(.35+k),q*min(1.,.25+k))+c*k*(exp(-d/(px*6.))*.24+exp(-d/(px*30.))*.08);}
  vec3 scene(vec2 p,float still){
    float y=p.y/hz;vec3 sky=mix(vec3(.016,.066,.078),vec3(.075,.235,.255),pow(clamp(y,0.,1.),1.7));sky+=vec3(.2,.13,.05)*pow(clamp(y,0.,1.),9.)*.55;
    vec2 d=p-bh.xy;float r=length(d),re=bh.z*2.35;sky+=vec3(.36,.16,.05)*exp(-r/(bh.z*3.6))*.6;
    // stars, pushed outwards by the lens
    vec2 q=bh.xy+d*(1.-re*re/max(r*r,re*re*.2));
    for(int k=0;k<2;k++){float s=k==0?34.:71.;vec2 g=q/s+float(k)*7.3,i=floor(g),f=fract(g)-.5;float h=h1(i+float(k)*31.);if(h>.72){vec2 o=(vec2(h1(i+3.1),h1(i+5.7))-.5)*.7;float m=length(f-o)*s,z=(h-.72)/.28;float tw=.65+.35*sin(t*(1.+z*2.)+h*90.);sky+=mix(vec3(.95,.9,.78),vec3(1.,.76,.42),step(.8,h1(i+9.2)))*exp(-m*m/(.35+z*z*1.4))*tw*(.35+.65*z)*(1.-.6*pow(clamp(y,0.,1.),2.));}}
    vec2 u=d/(bh.z*19.)+.5;u.y=1.-u.y;
    if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec4 h=texture2D(hole,u);float ed=smoothstep(0.,.06,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));sky=sky*(1.-h.a*ed)+h.rgb*ed;}
    vec2 w=vec2(p.x/res.x,p.y/hz);vec3 L=vec3(0.);
    if(w.y<1.&&w.x>0.&&w.x<1.){vec2 z=vec2(w.x,1.-w.y);vec4 b=texture2D(pal,z);sky=mix(sky,b.rgb/max(b.a,.001),b.a);float fl=.93+.07*sin(t*1.9+p.x*.11+sin(p.y*.09)*3.);L=texture2D(lit,z).rgb*fl;}
    sky=1.-(1.-sky)*(1.-L);
    float go=clamp(intro*3.,0.,1.);vec2 a0=vec2(-40.,pr.y+res.y*.055);vec2 face=pr+vec2(-px*6.,px*3.);
    sky=beam(sky,seg(p,a0,mix(a0,face,go)),vec3(1.,.97,.9),.95);
    float g2=clamp(intro*3.-1.,0.,1.);if(g2>0.)for(int i=0;i<6;i++){vec2 s=pr+vec2(px*7.,-px*3.+float(5-i)*-px*.9);vec2 e=mix(s,tip[i],g2);float dd=seg(p,s,e);sky=beam(sky,dd,hue[i],.2+.85*ray[i]);sky+=hue[i]*exp(-length(p-tip[i])/(px*9.))*ray[i]*g2*.9;}
    return sky;
  }
  void main(){
    vec2 s=vec2(v.x,1.-v.y)*res;vec2 p=(s-res*.5)/cam.z+cam.xy;vec3 c;
    if(p.y<hz)c=scene(p,1.);
    else{
      float k=(p.y-hz)/(res.y-hz+1.);float rip=sin(p.y*.55-t*1.5+sin(p.x*.012+t*.3)*2.)*(.7+k*4.)+sin(p.y*1.35+t*2.1+p.x*.03)*(.4+k*2.);
      vec2 m=vec2(p.x+rip,hz-(p.y-hz)*1.06-1.);c=scene(m,0.)*mix(.8,.5,k);c=mix(c,vec3(.012,.07,.082),.12+.4*k);
      float ln=smoothstep(.93,1.,sin(p.y*(.62-.3*k)+sin(p.x*.02+floor(p.y/9.)*1.3)*1.2+t*.5))*smoothstep(0.,.1,k);c+=vec3(.5,.62,.56)*ln*.05;
      c+=vec3(1.,.85,.55)*exp(-(p.y-hz)/2.2)*.18;
    }
    float vg=1.-.42*pow(length((v-.5)*vec2(1.05,1.15))*1.18,3.);c*=vg;c+=(h1(v*res+t)-.5)*.012;
    gl_FragColor=vec4(pow(max(c,0.),vec3(.94)),1.);
  }`;

  // ---- drawing --------------------------------------------------------------------------------
  let g, A, B, fb, buf, tex = {}, alive = false, on = true, cam = { x: 0, y: 0, z: 1 }, to = { x: 0, y: 0, z: 1 }, t0 = performance.now(), intro = 1, introAt = 0, up = false, last = 0, rays = [0, 0, 0, 0, 0, 0], N = 512;
  function prog(fs) {
    const p = g.createProgram();
    for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); }
    g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = g.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function texture(k, src, w, h) {
    tex[k] = tex[k] || g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex[k]);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, src ? 1 : 0); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
  }
  function start() {
    const cv = GL.$('#sky');
    if (!cv.wired) {
      cv.wired = true;
      cv.addEventListener('webglcontextcreationerror', e => { GL.skyError = e.statusMessage; });
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); GL.skyError = 'the graphics were reset'; g = null; up = false; cv.classList.remove('up'); size(); later(); });
      cv.addEventListener('webglcontextrestored', start);
    }
    try {
      tex = {};
      g = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!g) throw new Error('no webgl');
      A = prog(HOLE); B = prog(VIEW);
      buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      N = GL.phone() ? 360 : 620; texture('hole', null, N, N); fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex.hole, 0);
    } catch (e) { GL.skyError = GL.skyError || e.message; g = null; later(); }
    size();
  }
  // A browser may refuse WebGL for a while, for example after a graphics reset. Until it agrees, a painting hangs in the window.
  const WAIT = [4, 20, 60, 130, 300]; let tries = 0;
  function later() { if (tries < WAIT.length) setTimeout(() => { if (g) return; const old = GL.$('#sky'), cv = old.cloneNode(); cv.classList.remove('up'); old.replaceWith(cv); start(); }, WAIT[tries++] * 1000); }
  function size() {
    const cv = GL.$('#sky'), D = Math.min(devicePixelRatio || 1, GL.phone() ? 1.7 : 1.35);
    plan(innerWidth, innerHeight);
    cv.width = Math.round(innerWidth * D); cv.height = Math.round(innerHeight * D);
    if (!to.key) { cam = { x: L.W / 2, y: L.H / 2, z: 1 }; to = { ...cam }; } else GL.palace.focus(to.key, true);
    refresh();
  }
  function refresh() {
    paint(); rays = ORDER.map(w => Math.min(1, GL.ray(w) * 1.05));
    if (g) { texture('pal', base); texture('lit', glow); } else still();
    kick();
  }
  // The same sky as a still picture: the shader's light paths, followed once per pixel in plain code
  let hole;
  function holeArt(n = L.wide ? 520 : 340) {
    if (hole) return hole;
    hole = document.createElement('canvas'); hole.width = hole.height = n;
    const c = hole.getContext('2d'), im = c.createImageData(n, n), D = 13, ci = Math.cos(0.155), si = Math.sin(0.155), ct = Math.cos(0.2), st = Math.sin(0.2);
    const h1 = (x, y) => { const q = Math.sin(x * 41.3 + y * 289.1) * 43758.5453; return q - Math.floor(q); }, ss = (a, b, x) => { const t = GL.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, k = y - j; f *= f * (3 - 2 * f); k *= k * (3 - 2 * k); return mix(mix(h1(i, j), h1(i + 1, j), f), mix(h1(i, j + 1), h1(i + 1, j + 1), f), k); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * 19 / D, v = (0.5 - (j + 0.5) / n) * 19 / D, l = Math.hypot(u, v, 1), a1 = (ci * v - si) / l;
      let x = st * si * D, y = ct * si * D, z = -ci * D, dx = ct * (u / l) + st * a1, dy = ct * a1 - st * (u / l), dz = (si * v + ci) / l;
      const h2 = (y * dz - z * dy) ** 2 + (z * dx - x * dz) ** 2 + (x * dy - y * dx) ** 2; let R = 0, G = 0, B = 0, a = 0, near = 1e3;
      for (let k = 0; k < 110; k++) {
        const r2 = x * x + y * y + z * z, r = Math.sqrt(r2); near = Math.min(near, r); if (r < 1) { a = 1; break; } if (r > D + 3) break;
        const dt = GL.clamp(r * 0.09, 0.045, 0.7), f = 1.5 * h2 / (r2 * r2 * r) * dt, ox = x, oy = y, oz = z; dx -= f * x; dy -= f * y; dz -= f * z; x += dx * dt; y += dy * dt; z += dz * dt;
        if (oy * y >= 0 || a >= 0.98) continue;
        const q = oy / (oy - y), hx = mix(ox, x, q), hz = mix(oz, z, q), d = Math.hypot(hx, hz); if (d < 2.05 || d > 8.2) continue;
        const an = Math.atan2(hz, hx) + 76 / d ** 1.5, m = (d - 2.05) / 6.15, w = ns(d * 4.2, an * 2.6 + d * 1.7) * 0.55 + ns(d * 11, an * 5) * 0.45; let tone = (1 - m) ** 1.35 * (0.55 + 0.75 * w); tone = mix(tone, Math.floor(tone * 5 + 0.5) / 5, 0.55);
        const p = ss(0.02, 0.5, tone), e = ss(0.62, 1.15, tone), leaf = [[0.78, 1, 1], [0.17, 0.68, 0.95], [0.08, 0.25, 0.8]].map(([A, B, C]) => mix(mix(A, B, p), C, e)), dop = 1 + 0.62 * ((hz * dx - hx * dz) / d / Math.hypot(dx, dy, dz)) / Math.sqrt(d * 0.5);
        const al = ss(2.05, 2.5, d) * (1 - ss(5.2, 8.2, d)) * (0.62 + 0.38 * w), b = (1 - a) * al * (0.72 + 0.28 * ss(0.12, 0.5, 0.5 + 0.5 * Math.sin(d * 8.5 + w * 2.2))) * (0.22 + 0.92 * tone) * mix(1, dop * dop, 0.6) * 0.92; R += b * leaf[0]; G += b * leaf[1]; B += b * leaf[2]; a += (1 - a) * al;
      }
      const ring = Math.exp(-(((near - 1.52) * 5) ** 2)) * 0.12 * (1 - a), o = (j * n + i) * 4, edge = ss(0, 0.06, Math.min(i, j, n - i, n - j) / n); R += ring; G += ring * 0.86; B += ring * 0.6;
      const top = Math.min(1, Math.max(a, R, G, B)); im.data.set([R, G, B].map(q => (255 * Math.min(1, q)) / (top || 1)).concat(255 * top * edge), o);
    }
    c.putImageData(im, 0, 0); return hole;
  }
  function still() {
    let cv = GL.$('#still'); if (!cv) { cv = GL.h('canvas#still', { 'aria-hidden': 'true' }); GL.$('#sky').after(cv); }
    const { W, H, hz, bh: [bx, by, bz], prism: [px, py] } = L, D = (devicePixelRatio || 1) > 1.4 ? 2 : 1, c = cv.getContext('2d'), r = GL.rng('stars'), u = L.wide ? 1.35 : 1;
    cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
    const wash = (q, stops, ...at) => { stops.forEach(([k, col]) => q.addColorStop(k, col)); c.fillStyle = q; c.fillRect(...at); };
    wash(c.createLinearGradient(0, 0, 0, hz), [[0, '#051417'], [0.5, '#0b2226'], [0.8, '#153639'], [1, '#34544e']], 0, 0, W, hz + 1);
    for (let i = 0; i < (W * hz) / 3400; i++) { const x = r.f() * W, y = r.f() * hz, z = r.f() ** 1.6; c.globalAlpha = (0.4 + 0.6 * z) * (1 - (0.55 * y) / hz); c.fillStyle = r.chance(0.2) ? '#ffc26b' : '#f2e6c7'; c.beginPath(); c.arc(x, y, 0.62 + 0.75 * z, 0, TAU); c.fill(); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; wash(c.createRadialGradient(bx, by, 0, bx, by, bz * 13), [[0, 'rgb(55,24,8)'], [0.28, 'rgb(20,9,3)'], [0.6, 'rgb(6,3,1)'], [1, '#000']], 0, 0, W, hz);
    c.globalCompositeOperation = 'source-over'; c.drawImage(holeArt(), bx - 9.5 * bz, by - 9.5 * bz, 19 * bz, 19 * bz); c.drawImage(base, 0, 0, W, hz); c.globalCompositeOperation = 'screen'; c.drawImage(glow, 0, 0, W, hz);
    c.lineCap = 'round';
    const ray = (x0, y0, x1, y1, col, k) => { const line = (w, a, op) => { c.globalCompositeOperation = op; c.lineWidth = w * u; c.strokeStyle = css(col, a); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }; for (const [w, a] of [[52, 0.02], [30, 0.03], [17, 0.05], [9, 0.09]]) line(w, a * k, 'lighter'); line(3, Math.min(1, 0.25 + k), 'source-over'); };
    ray(-40, py + H * 0.055, px - 6 * u, py + 3 * u, [255, 247, 230], 0.95);
    L.towers.forEach((t, i) => ray(px + 7 * u, py - 3 * u - (5 - i) * 0.9 * u, ...t.tip, rgb(GL.wings[t.id].hue), 0.2 + 0.8 * rays[i]));
    // the lake: every line of water shows the palace a little shifted
    const top = document.createElement('canvas'); top.width = W * D; top.height = Math.ceil(hz * D); top.getContext('2d').drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-over';
    for (let y = hz; y < H; y++) { const k = (y - hz) / (H - hz), my = hz - (y - hz) * 1.06 - 2; if (my < 0) break; c.drawImage(top, 0, Math.round(my) * D, W * D, D, Math.sin(y * 0.55) * (0.7 + 4 * k) + Math.sin(y * 1.35) * (0.4 + 2 * k), y, W, 1.5); }
    wash(c.createLinearGradient(0, hz, 0, H), [[0, 'rgba(3,18,21,.3)'], [1, 'rgba(3,18,21,.76)']], 0, hz, W, H - hz); wash(c.createLinearGradient(0, hz, 0, hz + 7), [[0, 'rgba(255,217,140,.2)'], [1, 'rgba(255,217,140,0)']], 0, hz, W, 7);
    const far = Math.hypot(W, H) / 2; wash(c.createRadialGradient(W / 2, H / 2, far * 0.45, W / 2, H / 2, far), [[0, 'rgba(2,8,9,0)'], [1, 'rgba(2,8,9,.5)']], 0, 0, W, H);
    aim(); cv.classList.add('up');
  }
  const aim = () => { const cv = GL.$('#still'); if (g || !cv) return; cam = { ...to }; cv.style.transform = `translate(${L.W / 2 - to.x * to.z}px, ${L.H / 2 - to.y * to.z}px) scale(${to.z})`; };
  const calmT = () => (GL.calm() ? 40 : (performance.now() - t0) / 1000 + 40);
  function draw(now) {
    if (!g) return;
    const t = calmT(), D = g.canvas.width / L.W;
    if (introAt && !up) introAt = performance.now(); // the light starts with the first picture, however long the shaders took
    if (introAt) { intro = Math.min(1, (performance.now() - introAt) / 2600); if (intro >= 1) introAt = 0; }
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, N, N); g.useProgram(A.p); g.uniform1f(A.u.t, t); g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, g.canvas.width, g.canvas.height); g.useProgram(B.p);
    ['hole', 'pal', 'lit'].forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tex[k]); g.uniform1i(B.u[k], i); }); g.activeTexture(g.TEXTURE0);
    g.uniform2f(B.u.res, L.W, L.H); g.uniform3f(B.u.cam, cam.x, cam.y, cam.z); g.uniform3f(B.u.bh, ...L.bh); g.uniform1f(B.u.hz, L.hz); g.uniform1f(B.u.t, t); g.uniform1f(B.u.intro, intro); g.uniform1f(B.u.px, L.wide ? 1.35 : 1); g.uniform2f(B.u.pr, ...L.prism);
    g.uniform2fv(B.u.tip, L.towers.flatMap(x => x.tip)); g.uniform3fv(B.u.hue, ORDER.flatMap(w => rgb(GL.wings[w].hue).map(x => (x / 255) ** 1.15))); g.uniform1fv(B.u.ray, rays);
    g.drawArrays(g.TRIANGLES, 0, 3); show();
  }
  const show = () => { // fade in, never a black screen; the painting goes once the real sky is up
    if (up) return; up = true;
    requestAnimationFrame(() => { GL.$('#sky').classList.add('up'); setTimeout(() => { const old = GL.$('#still'); if (up && old) old.remove(); }, 1100); });
  };
  function loop(now) {
    const moving = Math.abs(cam.x - to.x) + Math.abs(cam.y - to.y) > 0.4 || Math.abs(cam.z - to.z) > 0.002 || introAt;
    if (!on && !moving) { alive = false; draw(now); return; }
    requestAnimationFrame(loop);
    if (document.hidden || now - last < (moving ? 15 : 32)) return; // 60 fps while the camera moves, 30 at rest
    const k = 1 - Math.exp(-(Math.min(80, now - last) / 1000) * 3.4); last = now;
    for (const a of ['x', 'y', 'z']) cam[a] = GL.calm() ? to[a] : mix(cam[a], to[a], k);
    draw(now);
  }
  function kick() { if (!alive && g) { alive = true; last = performance.now() - 40; requestAnimationFrame(loop); } }

  GL.palace = {
    L, refresh, order: ORDER,
    live(x) { on = x; kick(); },
    intro() { if (GL.calm()) return; intro = 0; introAt = performance.now(); kick(); },
    // look at a tower ('db'), the 'gate', the 'hole', or the whole view
    focus(key, now) {
      const c = [L.W / 2, L.H / 2], t = L.towers.find(x => x.id === key);
      const [x, y, z] = t ? [mix(c[0], t.x + t.w / 2, L.wide ? 0.55 : 0.8), mix(c[1], L.hz - t.h * 0.5, 0.55), L.wide ? 1.35 : 1.6] : key === 'gate' ? [mix(c[0], L.prism[0], 0.4), mix(c[1], L.prism[1], 0.45), 1.24] : key === 'hole' ? [mix(c[0], L.bh[0], 0.4), mix(c[1], L.bh[1], 0.45), 1.3] : key === 'lake' ? [c[0], c[1] + L.H * 0.05, 1.1] : [...c, 1];
      const hw = L.W / 2 / z, hh = L.H / 2 / z;
      to = { x: GL.clamp(x, hw, L.W - hw), y: GL.clamp(y, hh, L.H - hh), z, key: key || 'all' };
      if (now) cam = { ...to }; kick(); aim();
    },
    at(px, py) { const x = (px - L.W / 2) / cam.z + cam.x, y = (py - L.H / 2) / cam.z + cam.y; const t = L.towers.find(k => x > k.x && x < k.x + k.w && y > L.hz - k.h && y < L.hz); return t && t.id; },
    start,
  };
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(size, 120); });
})(globalThis.GL);
