// A small TeX subset turned into MathML, so formulas work offline with no library.
(function (root) {
  const SYM = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
    theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
    sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
    infty: '∞', partial: '∂', nabla: '∇', ell: 'ℓ', hbar: 'ℏ', emptyset: '∅', varnothing: '∅', prime: '′',
    degree: '°', angle: '∠', bot: '⊥', top: '⊤', ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
  };
  const OP = {
    times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠',
    approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫', to: '→',
    rightarrow: '→', longrightarrow: '⟶', leftarrow: '←', Rightarrow: '⇒', implies: '⇒', Leftarrow: '⇐',
    leftrightarrow: '↔', Leftrightarrow: '⇔', iff: '⇔', mapsto: '↦', uparrow: '↑', downarrow: '↓', in: '∈',
    notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇', cup: '∪', cap: '∩', setminus: '∖',
    forall: '∀', exists: '∃', neg: '¬', lnot: '¬', land: '∧', wedge: '∧', lor: '∨', vee: '∨', oplus: '⊕',
    otimes: '⊗', circ: '∘', ast: '∗', star: '⋆', bullet: '•', bowtie: '⋈', vdash: '⊢', models: '⊨',
    parallel: '∥', perp: '⊥', mid: '|', therefore: '∴', because: '∵', twoheadrightarrow: '↠', colon: ':',
    lt: '<', gt: '>', triangleq: '≜', succ: '≻', prec: '≺', succeq: '⪰', preceq: '⪯', triangle: '△',
  };
  const FENCE = { lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', lVert: '‖', rVert: '‖', lvert: '|', rvert: '|', langle: '⟨', rangle: '⟩', lbrace: '{', rbrace: '}', vert: '|', Vert: '‖' };
  const BIG = { sum: '∑', prod: '∏', bigcup: '⋃', bigcap: '⋂', bigwedge: '⋀', bigvee: '⋁' };
  const INT = { int: '∫', iint: '∬', iiint: '∭', oint: '∮' };
  const FN = new Set('sin cos tan cot sec csc cosec sinh cosh tanh arcsin arccos arctan log ln lg exp max min sup inf lim det dim ker gcd arg deg Pr'.split(' '));
  const ACC = { hat: 'ˆ', bar: '¯', overline: '‾', vec: '→', dot: '˙', ddot: '¨', tilde: '˜', widehat: '^' };
  // on a single letter the accent is part of the character: Safari floats a separate one far too high
  const MARK = { hat: '\u0302', bar: '\u0304', dot: '\u0307', ddot: '\u0308', tilde: '\u0303' }, slant = a => ({ h: 'ℎ', i: '𝚤', j: '𝚥' })[a] || String.fromCodePoint(0x1d44e + a.charCodeAt(0) - 97);
  const SPACE = { ',': '0.17em', ';': '0.28em', ':': '0.22em', ' ': '0.3em', '!': '0', quad: '1em', qquad: '2em' };
  const BB = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', E: '𝔼', P: 'ℙ' };
  const CAL = { L: 'ℒ', O: '𝒪', F: 'ℱ', P: '𝒫', N: '𝒩', H: 'ℋ', D: '𝒟', S: '𝒮', C: '𝒞', G: '𝒢', T: '𝒯', A: '𝒜', B: 'ℬ' };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function lex(s) {
    const out = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') {
        const m = /^\\([a-zA-Z]+)/.exec(s.slice(i));
        if (m) { out.push({ c: m[1] }); i += m[0].length; } else { out.push({ c: s[i + 1] || ' ' }); i += 2; }
      } else if (/\s/.test(c)) i++;
      else if (/[0-9]/.test(c)) {
        const m = /^[0-9]+(?:[.,][0-9]+)*/.exec(s.slice(i));
        out.push({ n: m[0] }); i += m[0].length;
      } else { out.push({ t: c }); i++; }
    }
    return out;
  }

  // \text and friends need the raw characters, so they are pulled out before lexing
  function protect(s, raw) {
    return s.replace(/\\(text|mathrm|operatorname|mathtt|textbf|textit)\s*\{([^{}]*)\}/g, (_, k, b) => {
      raw.push([k, b]);
      return `\\rawtext{${raw.length - 1}}`;
    });
  }

  function tex(src, block) {
    const raw = [];
    const T = lex(protect(src, raw));
    let p = 0;
    const fail = m => { throw new Error(`TeX: ${m} in "${src}"`); };
    const str = v => (typeof v === 'object' ? v.lim || v.fn : v);
    const row = a => (a.length === 1 ? a[0] : `<mrow>${a.join('')}</mrow>`);
    const mo = (s, x = '') => `<mo${x}>${esc(s)}</mo>`;
    const isT = (t, c) => t && t.t === c;

    function arg() {
      const t = T[p];
      if (!t) fail('missing argument');
      if (isT(t, '{')) { p++; const r = row(list(x => isT(x, '}'))); if (!isT(T[p], '}')) fail('unclosed {'); p++; return r; }
      return str(atom());
    }
    function env(name) {
      const rows = [[[]]];
      for (;;) {
        const t = T[p];
        if (!t) fail('unclosed environment');
        if (t.c === 'end') { p++; arg(); break; }
        if (isT(t, '&')) { p++; rows[rows.length - 1].push([]); continue; }
        if (t.c === '\\') { p++; rows.push([[]]); continue; }
        const r = rows[rows.length - 1];
        r[r.length - 1].push(...list(x => isT(x, '&') || x.c === '\\' || x.c === 'end'));
      }
      if (rows.length > 1 && rows[rows.length - 1].every(c => !c.length)) rows.pop();
      const left = name === 'cases' || name === 'aligned';
      const tb = `<mtable${left ? ' class="ml"' : ''}>${rows.map(r => `<mtr>${r.map(c => `<mtd>${c.join('')}</mtd>`).join('')}</mtr>`).join('')}</mtable>`;
      const f = { bmatrix: '[]', pmatrix: '()', vmatrix: '||', Vmatrix: '‖‖', cases: '{' }[name];
      if (!f) { if (!/^(matrix|aligned|array)$/.test(name)) fail(`environment ${name}`); return tb; }
      return `<mrow>${mo(f[0], ' stretchy="true" fence="true"')}${tb}${f[1] ? mo(f[1], ' stretchy="true" fence="true"') : ''}</mrow>`;
    }
    function fence() {
      const t = T[p++];
      if (!t) fail('missing delimiter');
      if (t.t === '.') return '';
      const ch = t.t || FENCE[t.c] || (t.c === '{' || t.c === '}' || t.c === '|' ? (t.c === '|' ? '‖' : t.c) : null);
      if (!ch) fail(`delimiter \\${t.c}`);
      return mo(ch, ' stretchy="true" fence="true"');
    }
    function atom() {
      const t = T[p++];
      if (t.n) return `<mn>${t.n}</mn>`;
      if (t.t) {
        const c = t.t;
        if (c === '{') { p--; return arg(); }
        if (/[a-zA-Z]/.test(c)) return `<mi>${c}</mi>`;
        if (c === '-') return mo('−');
        if (c === "'") { let q = '′'; while (isT(T[p], "'")) { q += '′'; p++; } return mo(q); }
        if (c === '|') return mo(c, ' stretchy="false" lspace=".1em" rspace=".1em"');
        if ('()[]'.includes(c)) return mo(c, ' stretchy="false"');
        if (c === '}') fail('stray }');
        return mo(c);
      }
      const c = t.c;
      if (SYM[c]) return `<mi${/^[A-Z]/.test(c) ? ' mathvariant="normal"' : ''}>${SYM[c]}</mi>`;
      if (OP[c]) return mo(OP[c]);
      if (FENCE[c]) return mo(FENCE[c], ' stretchy="false"');
      if (BIG[c]) return { lim: mo(BIG[c], ' movablelimits="true"') };
      if (INT[c]) return mo(INT[c]);
      if (FN.has(c)) { const s = `<mi mathvariant="normal">${c}</mi>`; return /^(lim|max|min|sup|inf)$/.test(c) ? { lim: s } : { fn: s }; }
      if (ACC[c]) { const a = arg(), one = MARK[c] && a.match(/^(?:<mrow>)?<mi>([a-zA-Z])<\/mi>(?:<\/mrow>)?$/); return one ? (/[bdfhkltA-Z]/.test(one[1]) ? `<mtext class="tall">${one[1]}${MARK[c]}</mtext>` : `<mi>${slant(one[1])}${MARK[c]}</mi>`) : `<mover accent="true">${a}<mo lspace="0" rspace="0" stretchy="${c === 'overline' || c === 'widehat'}">${ACC[c]}</mo></mover>`; }
      if (SPACE[c]) return `<mspace width="${SPACE[c]}"/>`;
      switch (c) {
        case 'frac': case 'dfrac': case 'tfrac': { const a = arg(); return `<mfrac>${a}${arg()}</mfrac>`; }
        case 'binom': { const a = arg(); return `<mrow>${mo('(')}<mfrac linethickness="0">${a}${arg()}</mfrac>${mo(')')}</mrow>`; }
        case 'sqrt': {
          if (isT(T[p], '[')) { p++; const i = row(list(x => isT(x, ']'))); p++; return `<mroot>${arg()}${i}</mroot>`; }
          return `<msqrt>${arg()}</msqrt>`;
        }
        case 'rawtext': {
          p++; const [k, b] = raw[+T[p++].n]; p++;
          if (k === 'operatorname' || k === 'mathrm') return { fn: `<mi mathvariant="normal">${esc(b)}</mi>` };
          return `<mtext${k === 'mathtt' ? ' class="tt"' : k === 'textbf' ? ' class="tb"' : ''}>${esc(b.replace(/^ | $/g, ' '))}</mtext>`;
        }
        case 'mathbf': case 'boldsymbol': return `<mrow class="mb">${arg()}</mrow>`;
        case 'mathbb': { const k = arg().replace(/<[^>]+>/g, ''); return `<mi mathvariant="normal">${BB[k] || k}</mi>`; }
        case 'mathcal': { const k = arg().replace(/<[^>]+>/g, ''); return `<mi mathvariant="normal">${CAL[k] || k}</mi>`; }
        case 'underline': return `<munder>${arg()}<mo stretchy="true">_</mo></munder>`;
        case 'underbrace': return { lim: `<munder>${arg()}<mo stretchy="true">⏟</mo></munder>` };
        case 'overbrace': return { lim: `<mover>${arg()}<mo stretchy="true">⏞</mo></mover>` };
        case 'xrightarrow': return `<mover><mo stretchy="true">→</mo>${arg()}</mover>`;
        case 'pmod': return `<mrow><mspace width=".4em"/>${mo('(')}<mi>mod</mi><mspace width=".3em"/>${arg()}${mo(')')}</mrow>`;
        case 'bmod': case 'mod': return `<mrow><mspace width=".25em"/><mi>mod</mi><mspace width=".25em"/></mrow>`;
        case 'left': {
          const l = fence(), body = list(x => x.c === 'right');
          if (!T[p]) fail('\\left without \\right');
          p++; return `<mrow>${l}${body.join('')}${fence()}</mrow>`;
        }
        case 'begin': { const n = arg().replace(/<[^>]+>/g, ''); if (n === 'array') arg(); return env(n); }
        case 'displaystyle': case 'limits': case 'textstyle': case 'nonumber': case 'big': case 'Big': case 'bigg': case 'Bigg': case 'bigl': case 'bigr': case 'Bigl': case 'Bigr': return '';
        case 'overset': case 'stackrel': { const a = arg(); return `<mover>${arg()}${a}</mover>`; }
        case 'underset': { const a = arg(); return `<munder>${arg()}${a}</munder>`; }
        case 'boxed': case 'mathit': case 'mathsf': case 'cancel': return arg();
        case 'lvert': case 'rvert': return mo('|', ' stretchy="false"');
        case 'lVert': case 'rVert': return mo('‖', ' stretchy="false"');
        case '{': case '}': case '%': case '#': case '&': case '$': case '_': return mo(c, ' stretchy="false"');
        case '|': return mo('‖', ' stretchy="false"');
        default: return GL.strict ? fail(`\\${c}`) : /^(text|mathrm|operatorname|mathtt|textbf|textit)$/.test(c) ? arg() : `<mi mathvariant="normal">${esc(c)}</mi>`;
      }
    }
    function list(stop) {
      const out = [];
      while (p < T.length && !(stop && stop(T[p]))) {
        let a = isT(T[p], '^') || isT(T[p], '_') ? '<mrow></mrow>' : atom(), lo, hi;
        const big = a.lim, fn = a.fn;
        if (big || fn) a = big || fn;
        while (isT(T[p], '^') || isT(T[p], '_')) {
          const up = T[p++].t === '^', v = arg();
          const s = str(v);
          if (up) hi = s; else lo = s;
        }
        if (lo || hi) {
          const [u, o, uo] = big ? ['munder', 'mover', 'munderover'] : ['msub', 'msup', 'msubsup'];
          a = lo && hi ? `<${uo}>${a}${lo}${hi}</${uo}>` : lo ? `<${u}>${a}${lo}</${u}>` : `<${o}>${a}${hi}</${o}>`;
        }
        // a sign that opens an expression sits tight against it: (-1), x = -2
        if (/^<mo>[−+±∓]</.test(a)) {
          const q = out.filter(x => !x.startsWith('<mspace')).pop();
          const bars = out.filter(x => />\|<\/mo>$/.test(x)).length;
          if (!q || (/^<mo[ >]/.test(q) && (/>\|</.test(q) ? bars % 2 : !/>[)\]}!′⟩⌋⌉‖∞]</.test(q)))) a = a.replace('<mo>', '<mo form="prefix">');
        }
        if (a) out.push(a);
        if ((fn || big === a || (big && big.startsWith('<mi'))) && T[p] && !isT(T[p], '(') && !isT(T[p], ')') && !isT(T[p], '}')) out.push('<mspace width=".17em"/>');
      }
      return out;
    }
    const body = list();
    const parts = block ? [body.map(str)] : split(body.map(str));
    return parts.map(x => `<math${block ? ' display="block"' : ''}><mrow>${x.join('')}</mrow></math>`).join('<wbr>');
  }

  // Browsers do not wrap formulas, so a long one in running text is cut after its operators, the outer ones first
  const seen = x => x.replace(/<[^>]+>/g, '').replace(/&\w+;/g, '.').length;
  function split(body) {
    if (body.reduce((n, x) => n + seen(x), 0) < 22) return [body];
    const out = [[]];
    let deep = 0, n = 0;
    body.forEach((x, i) => {
      const op = /^<mo[^>]*>(.)<\/mo>$/u.exec(x), c = op && op[1];
      if (c && '([{⟨'.includes(c)) deep++;
      if (c && ')]}⟩'.includes(c)) deep--;
      n += seen(x);
      const cut = c && n > (deep ? 14 : 6) && !/form="prefix"/.test(x) && '=≤≥<>≈≡→⇒⇔+−,∧∨'.includes(c) && body.slice(i + 1).reduce((s, y) => s + seen(y), 0) > 3;
      out[out.length - 1].push(cut && c !== ',' ? x.replace('<mo', '<mo form="infix"') : x);
      if (cut) { out.push([]); n = 0; }
    });
    return out;
  }

  // Light markup used by all the content: $math$, $$block$$, `code`, **bold**, *stress*, new lines
  // Formulas in the game's own texts are checked beforehand (GL.strict). In a live answer, one it cannot read is shown as typed.
  const safe = (m, block) => { try { return tex(m, block); } catch (e) { if (GL.strict) throw e; return `<code>${esc(m)}</code>`; } };
  function rich(s) {
    if (s == null) return '';
    const keep = [];
    const hold = h => { keep.push(h); return `\u0001${keep.length - 1}\u0002`; };
    let x = String(s)
      .replace(/`([^`]+)`/g, (_, c) => hold(`<code${c.length < 25 ? ' class="nb"' : ''}>${esc(c)}</code>`))
      .replace(/\$\$([^$]+)\$\$/g, (_, m) => hold(safe(m, true)))
      .replace(/\$([^$]+)\$/g, (_, m) => hold(safe(m)));
    x = esc(x)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>')
      .replace(/\n/g, '<br>');
    return x.replace(/\u0001(\d+)\u0002/g, (_, i) => keep[+i]);
  }

  root.tex = tex;
  root.rich = rich;
  root.esc = s => esc(String(s)).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
})(typeof globalThis.GL === 'object' ? globalThis.GL : (globalThis.GL = {}));
