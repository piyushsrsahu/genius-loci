// Drawn in code: the six callings, the guardians, and the lenses on the bench.
(function (GL) {
  const { h } = GL;
  let uid = 0;
  const wrap = (box, inner, cls) => `<svg viewBox="${box}" class="${cls}" aria-hidden="true">${inner}</svg>`;

  // ---- callings: hooded lamplighters, one mask each -------------------------------
  const MASK = {
    // a keyhole face
    archivist: '<path class="mk" d="M100 46C76 46 68 68 69 92C70 116 84 134 100 138C116 134 130 116 131 92C132 68 124 46 100 46Z"/><path class="mi" d="M100 78a9 9 0 0 1 5 16.500l4 20h-18l4-20A9 9 0 0 1 100 78Z"/><path class="ml" d="M78 70Q100 58 122 70M80 122Q100 132 120 122"/>',
    // a bird that has been above the clouds
    skywright: '<path class="mk" d="M66 74C78 50 122 50 134 74C130 88 122 94 114 97L100 146L86 97C78 94 70 88 66 74Z"/><path class="mi" d="M78 76q8-8 16 1q-8 8-16-1ZM106 77q8-9 16-1q-8 9-16 1Z"/><path class="ml" d="M100 98v34M74 64Q100 48 126 64"/>',
    // triangle and circle
    geometer: '<path class="mk" d="M100 42L136 112L100 140L64 112Z"/><circle class="mi" cx="100" cy="94" r="12"/><circle class="mk" cx="100" cy="94" r="4.500"/><path class="ml" d="M100 42V82M64 112L89 99M136 112L111 99M100 106V140"/>',
    // three eyes
    oracle: '<path class="mk" d="M100 46C74 46 66 70 68 94C70 118 86 132 100 140C114 132 130 118 132 94C134 70 126 46 100 46Z"/><path class="mi" d="M76 98q9-9 18 0q-9 9-18 0ZM106 98q9-9 18 0q-9 9-18 0ZM100 60q9 9 0 18q-9-9 0-18Z"/><path class="ml" d="M88 120Q100 126 112 120"/>',
    // a river for a face
    diviner: '<path class="mk" d="M100 46C74 46 67 72 69 96C71 118 86 134 100 138C114 134 129 118 131 96C133 72 126 46 100 46Z"/><path class="ml" d="M72 72q14-9 28 0t28 0M70 86q15-9 30 0t30 0M71 114q14-8 29 0t29 0M78 127q11-6 22 0t22 0"/><path class="mi" d="M77 100h16v4H77zM107 100h16v4h-16z"/>',
    // a labyrinth
    wayfarer: '<circle class="mk" cx="100" cy="92" r="42"/><path class="ml big" d="M100 134V122A30 30 0 1 1 130 92M100 122A30 30 0 0 0 126 107M100 74A18 18 0 1 0 118 92M118 92A18 18 0 0 1 100 110M100 74V62"/><circle class="mi" cx="100" cy="92" r="6"/>',
  };
  GL.avatar = (id, cls = '') => {
    const c = GL.CALL[id], hue = GL.wings[c.wing].hue, u = `av${++uid}`;
    const rays = Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, r = i % 2 ? 72 : 80; return `M${(100 + 62 * Math.cos(a)).toFixed(1)} ${(88 + 62 * Math.sin(a)).toFixed(1)}L${(100 + r * Math.cos(a)).toFixed(1)} ${(88 + r * Math.sin(a)).toFixed(1)}`; }).join('');
    return wrap('0 0 200 240', `<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hue}"/><stop offset="1" stop-color="${hue}" stop-opacity=".35"/></linearGradient><radialGradient id="${u}l"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#f3c65f" stop-opacity=".75"/><stop offset="1" stop-color="#f3c65f" stop-opacity="0"/></radialGradient></defs>
      <circle class="halo" cx="100" cy="88" r="56"/><path class="rays" d="${rays}"/>
      <path d="M100 14C56 14 40 58 43 102C28 126 14 186 10 240H190C186 186 172 126 157 102C160 58 144 14 100 14Z" fill="url(#${u})"/>
      <path class="trim" d="M100 26C66 26 53 62 56 100C58 128 78 150 100 158C122 150 142 128 144 100C147 62 134 26 100 26Z"/>
      <path class="fold" d="M100 158V240M70 146C54 172 48 206 46 240M130 146C146 172 152 206 154 240"/>
      ${MASK[id]}
      <circle cx="100" cy="196" r="40" fill="url(#${u}l)"/><path class="lamp" d="M91 206v-13q0-7 9-14q9 7 9 14v13zM89 206h22v4H89zM100 172v7"/>`, `avatar ${cls}`);
  };

  // ---- guardians --------------------------------------------------------------------
  const G = {
    phantom: '<path d="M60 150V74a40 40 0 0 1 80 0v76l-13-12-13 12-14-12-14 12-13-12z"/><path class="t" d="M150 156V84M50 156V84"/><circle class="x" cx="86" cy="80" r="6"/><circle class="x" cx="114" cy="80" r="6"/>',
    starvation: '<path d="M54 96h92c0 34-20 52-46 52S54 130 54 96z"/><path class="t" d="M44 96h112M76 148l-6 12h60l-6-12M80 78q-6-8 0-16M100 78q-6-8 0-16M120 78q-6-8 0-16"/>',
    herd: '<path d="M44 128q4-34 34-34h30l16-14 6 12q12 4 14 16l-10 6-8-3v40h-10v-24H80v24H70v-26q-14 2-16 26"/><path class="t" d="M26 142h18M20 122h16M28 102h18M150 74l-6-16M134 70l-2-14"/>',
    wumpus: '<path d="M42 120q8-56 58-56t58 56q-8 34-58 34t-58-34z"/><path class="x" d="M74 104l18 8-18 8zM126 104l-18 8 18 8z"/><path d="M66 134l8-8 8 8 9-8 9 8 9-8 9 8 8-8 8 8"/><path class="t" d="M58 78L46 54l24 12M142 78l12-24-24 12"/>',
    singular: '<path d="M64 56H52v100h12M136 56h12v100h-12"/><path d="M74 78h52M74 106h52M74 134h52"/><path class="x" d="M96 74h8v8h-8zM96 102h8v8h-8zM96 130h8v8h-8z"/><path class="t" d="M34 160L166 50"/>',
    deadlock: '<path d="M46 98h44v40H46zM110 74h44v40h-44z"/><path d="M56 98V84a12 12 0 0 1 24 0v14M120 74V60a12 12 0 0 1 24 0v14"/><path class="t" d="M90 126q24 6 38-12M110 86q-22-8-36 12"/><circle class="x" cx="68" cy="116" r="4"/><circle class="x" cx="132" cy="92" r="4"/>',
    cold: '<path d="M100 48v112M52 76l96 56M148 76l-96 56"/><path class="t" d="M88 58l12 12 12-12M88 150l12-12 12 12M56 92l16-5-4-16M144 116l-16 5 4 16M132 71l-4 16 16 5M68 137l4-16-16-5"/>',
    nphard: '<path d="M54 62L146 78L128 150L62 138L112 104L54 62M146 78L62 138M128 150L112 104"/><circle class="x" cx="54" cy="62" r="6"/><circle class="x" cx="146" cy="78" r="6"/><circle class="x" cx="128" cy="150" r="6"/><circle class="x" cx="62" cy="138" r="6"/><circle class="x" cx="112" cy="104" r="6"/>',
    overfitting: '<path d="M40 130C50 60 60 60 66 100S78 150 86 104 98 52 106 98s16 60 24 14 14-40 28-46"/><path class="t" d="M40 138L160 82"/><circle class="x" cx="54" cy="78" r="4"/><circle class="x" cx="78" cy="132" r="4"/><circle class="x" cx="98" cy="72" r="4"/><circle class="x" cx="120" cy="138" r="4"/><circle class="x" cx="146" cy="74" r="4"/>',
    examiner: '<path d="M62 48h62l18 18v96H62z"/><path d="M124 48v18h18"/><path class="t" d="M76 84h50M76 100h50M76 116h34"/><circle class="x" cx="122" cy="138" r="12"/><path d="M54 40l16 16M146 170l-14-22"/>',
    lethe: '<circle class="v" cx="100" cy="102" r="26"/><ellipse cx="100" cy="102" rx="66" ry="17" transform="rotate(-14 100 102)"/><path d="M66 92a36 36 0 0 1 68-4"/><path class="t" d="M40 128q60 22 122-34M36 112q-8-6 4-14"/>',
  };
  GL.guardArt = id => wrap('0 0 200 210', `<path class="frame" d="M22 206V90A20 20 0 0 1 36 58A22 22 0 0 1 62 30A24 24 0 0 1 90 14Q97 12 100 4Q103 12 110 14A24 24 0 0 1 138 30A22 22 0 0 1 164 58A20 20 0 0 1 178 90V206Z"/><g class="g">${G[id]}</g>`, 'guardart');

  // ---- lenses: glass on a brass stand -------------------------------------------------
  const MARK = {
    greedy: 'max', dnc: '½', pivot: '?', heapify: '△', backtrack: '↩', doubling: '2ⁿ', fib: 'φ', memo: 'M', atom: '0|1', wal: '↺', twopl: '∧', join: '⋈', cross: '×', index: 'B+', normal: 'NF', ckpt: '✓', trigger: '!',
    astar: 'A*', prune: 'αβ', anneal: 'T°', hill: '▲', unify: '≡', prior: 'P(H)', maximin: 'min', epsilon: 'ε', bloom: '¬', clt: 'μ', kmeans: 'k', pca: 'PC1', overfit: '∿', dropout: '∅', boost: '↑', reservoir: 'n+1', decay: '⅓',
    autoscale: '⇅', paygo: 'Rs', elastic: '↔', hyper: '▣', reduce: 'M/R', nines: '9s', faas: 'f()', edge: '»', eigen: 'λ', gradient: '∇', gamma: 'Γ', taylor: 'xⁿ', det: '|A|', stokes: '∮', integral: '∫', lagrange: '∇=λ',
  };
  GL.lensArt = id => {
    const L = GL.LENS[id], hue = GL.wings[L.wing].hue, u = `ln${++uid}`, m = MARK[id], fs = m.length > 3 ? 14 : m.length > 2 ? 17 : m.length > 1 ? 21 : 30;
    return wrap('0 0 64 100', `<defs><radialGradient id="${u}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="${hue}" stop-opacity=".62"/><stop offset="1" stop-color="${hue}" stop-opacity=".9"/></radialGradient></defs>
      <path class="stand" d="M32 84v8M20 96q12-6 24 0"/><ellipse cx="32" cy="45" rx="25" ry="39" fill="url(#${u})"/><ellipse class="rim r${L.rar}" cx="32" cy="45" rx="25" ry="39"/><path class="shine" d="M17 28q4-13 13-16"/><text x="32" y="46" style="font-size:${fs}px">${m}</text>`, 'lensart');
  };
  const RAR = ['', 'common', 'uncommon', 'rare', 'legendary'];
  GL.lensEl = (l, o = {}) => {
    const L = GL.LENS[l.id];
    return h(`button.lens${o.big ? '.big' : ''}`, { style: { '--hue': GL.wings[L.wing].hue }, 'aria-label': `${L.name}: ${L.say}`, onclick: o.onclick, title: '' },
      h('span.glass', { html: GL.lensArt(l.id) }), h('span.now', null, L.now && !o.big ? L.now(l, o.run || {}) : ''),
      o.big ? h('span.txt', null, h('b', null, L.name), h('span.eff', { html: GL.rich(L.say) }), h('i', null, L.idea), h('small', null, `${GL.wings[L.wing].short} · ${RAR[L.rar]}`)) : '');
  };
})(globalThis.GL);
