// A small SQL engine: enough of the language for every query in the syllabus, with three-valued logic and kind errors.
(function (GL) {
  const KEY = new Set('SELECT DISTINCT FROM WHERE GROUP BY HAVING ORDER LIMIT AS AND OR NOT IN BETWEEN LIKE IS NULL EXISTS JOIN INNER LEFT RIGHT FULL OUTER NATURAL CROSS ON USING UNION ALL INTERSECT EXCEPT MINUS ASC DESC ANY SOME'.split(' '));
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);
  const bad = m => { throw new Error(m); };
  function lex(src) {
    const out = [], re = /\s+|--[^\n]*|('(?:[^']|'')*')|(\d+(?:\.\d+)?)|([A-Za-z_][\w]*)|(<>|!=|<=|>=|[=<>+\-*/(),.;])/y;
    while (re.lastIndex < src.length) {
      const at = re.lastIndex, m = re.exec(src);
      if (!m) bad(src[at] === "'" ? 'A text value is missing its closing quote.' : `I do not understand \`${src[at]}\`.${/[“”‘’"]/.test(src[at]) ? " Use straight single quotes: 'Kashi'." : ''}`);
      if (m[1]) out.push({ k: 'str', v: m[1].slice(1, -1).replace(/''/g, "'") }); else if (m[2]) out.push({ k: 'num', v: +m[2] });
      else if (m[3]) { const u = m[3].toUpperCase(); out.push(KEY.has(u) ? { k: 'key', v: u } : { k: 'id', v: m[3] }); } else if (m[4] && m[4] !== ';') out.push({ k: 'op', v: m[4] === '!=' ? '<>' : m[4] });
    }
    return out;
  }
  function parse(src) {
    const T = lex(src); let p = 0;
    if (!T.length) bad('Write a query first.');
    const at = v => T[p] && T[p].k !== 'str' && T[p].v === v, take = v => (at(v) ? (p++, true) : false), show = t => (t ? `\`${t.v}\`` : 'the end');
    const need = (v, w) => { if (!take(v)) bad(`I expected \`${v}\` ${w || ''} but found ${show(T[p])}.`.replace(/ {2}/g, ' ')); };
    const name = w => { const t = T[p]; if (!t || t.k !== 'id') bad(`I expected ${w} but found ${show(t)}.`); p++; return t.v; };
    const list = f => { const a = [f()]; while (take(',')) a.push(f()); return a; };
    function query() {
      let q = select();
      for (;;) {
        const op = ['UNION', 'INTERSECT', 'EXCEPT', 'MINUS'].find(at); if (!op) break;
        p++; const every = take('ALL'); q = { t: 'set', op: op === 'MINUS' ? 'EXCEPT' : op, all: every, a: q, b: select() };
      }
      if (take('ORDER')) { need('BY', 'after ORDER'); q.order = list(() => { const e = expr(); const d = take('DESC'); if (!d) take('ASC'); return { e, d }; }); }
      if (take('LIMIT')) { const t = T[p++]; if (!t || t.k !== 'num') bad('LIMIT needs a number.'); q.limit = t.v; }
      return q;
    }
    function select() {
      if (take('(')) { const q = query(); need(')'); return q; }
      need('SELECT', 'to start the query');
      const q = { t: 'sel', distinct: take('DISTINCT') }; take('ALL');
      q.items = list(() => {
        if (take('*')) return { star: true };
        if (T[p] && T[p].k === 'id' && T[p + 1] && T[p + 1].v === '.' && T[p + 2] && T[p + 2].v === '*') { const of = T[p].v; p += 3; return { star: true, of }; }
        const e = expr(); return { e, as: take('AS') ? name('a name after AS') : T[p] && T[p].k === 'id' ? name('a name') : null };
      });
      need('FROM', 'after the columns'); q.from = from();
      if (take('WHERE')) q.where = expr();
      if (take('GROUP')) { need('BY', 'after GROUP'); q.group = list(expr); }
      if (take('HAVING')) q.having = expr();
      if (at('WHERE')) bad('WHERE has to come before GROUP BY and HAVING.');
      return q;
    }
    function ref() {
      let r;
      if (take('(')) { r = { q: query() }; need(')'); } else r = { name: name('a table name') };
      if (take('AS')) r.as = name('a name after AS'); else if (T[p] && T[p].k === 'id') r.as = T[p++].v;
      if (r.q && !r.as) bad('A query inside FROM needs a name after it.');
      return r;
    }
    function from() {
      let a = ref();
      for (;;) {
        if (take(',')) { a = { j: 'CROSS', a, b: ref() }; continue; }
        const natural = take('NATURAL'), kind = ['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS'].find(at); if (kind) p++; if (kind && kind !== 'INNER' && kind !== 'CROSS') take('OUTER');
        if (!take('JOIN')) { if (natural || kind) bad(`I expected \`JOIN\` but found ${show(T[p])}.`); return a; }
        const j = { j: kind || 'INNER', a, b: ref(), natural };
        if (!natural && j.j !== 'CROSS') { if (take('ON')) j.on = expr(); else if (take('USING')) { need('('); j.using = list(() => name('a column')); need(')'); } else bad('A JOIN needs ON and a condition.'); }
        a = j;
      }
    }
    const bin = (sub, ops) => () => { let a = sub(); for (;;) { const o = ops.find(at); if (!o) return a; p++; a = { t: 'bin', o, a, b: sub() }; } };
    const not = () => (take('NOT') ? { t: 'not', a: not() } : cmp());
    const and = bin(not, ['AND']), expr = bin(and, ['OR']), mul = bin(() => unary(), ['*', '/']), add = bin(mul, ['+', '-']);
    function cmp() {
      if (at('EXISTS')) { p++; need('('); const q = query(); need(')'); return { t: 'exists', q }; }
      const a = add(), o = ['=', '<>', '<', '>', '<=', '>='].find(at);
      if (o) { p++; const m = ['ALL', 'ANY', 'SOME'].find(at); if (m) { p++; need('('); const q = query(); need(')'); return { t: 'quant', o, a, q, all: m === 'ALL' }; } return { t: 'bin', o, a, b: add() }; }
      if (take('IS')) { const n = take('NOT'); need('NULL', 'after IS'); return { t: 'null', a, n }; }
      const n = take('NOT');
      if (take('IN')) { need('(', 'after IN'); const r = at('SELECT') ? { t: 'in', a, q: query(), n } : { t: 'in', a, l: list(add), n }; need(')'); return r; }
      if (take('BETWEEN')) { const lo = add(); need('AND', 'in BETWEEN'); return { t: 'between', a, lo, hi: add(), n }; }
      if (take('LIKE')) return { t: 'like', a, b: add(), n };
      if (n) bad('NOT here must be followed by IN, BETWEEN or LIKE.');
      return a;
    }
    function unary() {
      if (take('-')) return { t: 'bin', o: '-', a: { t: 'val', v: 0 }, b: unary() };
      const t = T[p]; if (!t) bad('The query stops in the middle of a condition.');
      if (t.k === 'num' || t.k === 'str') { p++; return { t: 'val', v: t.v }; }
      if (take('NULL')) return { t: 'val', v: null };
      if (take('(')) { if (at('SELECT')) { const q = query(); need(')'); return { t: 'scalar', q }; } const e = expr(); need(')'); return e; }
      if (t.k !== 'id') bad(`I did not expect ${show(t)} here.`);
      p++;
      if (take('(')) { const f = t.v.toUpperCase(); if (!AGG.has(f) && !['UPPER', 'LOWER', 'LENGTH', 'ROUND', 'ABS'].includes(f)) bad(`I do not know a function called ${t.v}.`); if (take('*')) { need(')'); return { t: 'fn', f, star: true }; } const d = take('DISTINCT'), a = expr(); if (take(',')) add(); need(')'); return { t: 'fn', f, d, a }; }
      if (take('.')) return { t: 'col', of: t.v, name: name('a column name') };
      return { t: 'col', name: t.v };
    }
    const q = query(); if (p < T.length) bad(`I did not expect ${show(T[p])} here.`);
    return q;
  }

  const low = s => s.toLowerCase(), key = r => JSON.stringify(r), and3 = (a, b) => (a === false || b === false ? false : a == null || b == null ? null : true), or3 = (a, b) => (a === true || b === true ? true : a == null || b == null ? null : false), not3 = a => (a == null ? null : !a);
  function compare(o, a, b) {
    if (a == null || b == null) return null;
    if (typeof a !== typeof b) { a = String(a); b = String(b); }
    return o === '=' ? a === b : o === '<>' ? a !== b : o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : a >= b;
  }
  const hasAgg = e => !!e && typeof e === 'object' && ((e.t === 'fn' && AGG.has(e.f)) || ['a', 'b', 'lo', 'hi'].some(k => hasAgg(e[k])) || (e.l || []).some(hasAgg));

  // A source is { cols: [{ of, name, hide }], rows: [[...]] }
  function source(db, f, outer) {
    if (!f.j) {
      if (f.q) { const r = run(db, f.q, outer); return { cols: r.cols.map(name => ({ of: f.as, name })), rows: r.rows }; }
      const t = Object.keys(db).find(k => low(k) === low(f.name)); if (!t) bad(`There is no table called \`${f.name}\`. The tables are ${Object.keys(db).join(', ')}.`);
      return { cols: db[t].cols.map(name => ({ of: f.as || t, name })), rows: db[t].rows };
    }
    const A = source(db, f.a, outer), B = source(db, f.b, outer), cols = [...A.cols, ...B.cols.map(c => ({ ...c }))], rows = [], n = A.cols.length;
    const seen = B.cols.find(c => A.cols.some(d => low(d.of) === low(c.of) && f.b.j == null)); if (seen) bad(`\`${seen.of}\` appears twice. Give each copy its own short name, like ${seen.of} a, ${seen.of} b.`);
    let pairs = null;
    if (f.natural || f.using) { pairs = B.cols.map((c, i) => [A.cols.findIndex(d => !d.hide && low(d.name) === low(c.name)), i]).filter(x => x[0] >= 0 && (!f.using || f.using.some(u => low(u) === low(B.cols[x[1]].name)))); pairs.forEach(([, i]) => (cols[n + i].hide = true)); }
    const ok = r => (pairs ? pairs.every(([i, j]) => compare('=', r[i], r[n + j]) === true) : f.on ? ev(db, f.on, { cols, row: r, outer }) === true : true), hitB = new Set();
    for (const a of A.rows) { let hit = false; B.rows.forEach((b, j) => { const r = [...a, ...b]; if (ok(r)) { rows.push(r); hit = true; hitB.add(j); } }); if (!hit && (f.j === 'LEFT' || f.j === 'FULL')) rows.push([...a, ...B.cols.map(() => null)]); }
    if (f.j === 'RIGHT' || f.j === 'FULL') B.rows.forEach((b, j) => { if (!hitB.has(j)) { const r = [...A.cols.map(() => null), ...b]; if (pairs) pairs.forEach(([i, k]) => (r[i] = b[k])); rows.push(r); } });
    return { cols, rows };
  }
  function column(e, env) {
    for (let s = env; s; s = s.outer) {
      const hits = s.cols.map((c, i) => [c, i]).filter(([c]) => low(c.name) === low(e.name) && (e.of ? low(c.of) === low(e.of) : !c.hide));
      if (hits.length > 1) bad(`\`${e.name}\` is in more than one table. Say which, like ${hits[0][0].of}.${e.name}.`);
      if (hits.length) return s.row ? s.row[hits[0][1]] : null;
    }
    const names = [...new Set(env.cols.map(c => c.name))]; bad(e.of && !env.cols.some(c => low(c.of) === low(e.of)) ? `Nothing in FROM is called \`${e.of}\`.` : `There is no column \`${e.name}\`. Here you have ${names.join(', ')}.`);
  }
  function ev(db, e, env) {
    const go = x => ev(db, x, env), sub = q => run(db, q, env);
    switch (e.t) {
      case 'val': return e.v;
      case 'col': return column(e, env);
      case 'not': return not3(go(e.a));
      case 'null': { const v = go(e.a) == null; return e.n ? !v : v; }
      case 'exists': return sub(e.q).rows.length > 0;
      case 'scalar': { const r = sub(e.q); if (r.cols.length !== 1) bad('A subquery used as a value must return one column.'); if (r.rows.length > 1) bad('That subquery returned more than one row. Use IN instead of =.'); return r.rows.length ? r.rows[0][0] : null; }
      case 'between': { const v = go(e.a), x = and3(compare('>=', v, go(e.lo)), compare('<=', v, go(e.hi))); return e.n ? not3(x) : x; }
      case 'like': { const a = go(e.a), b = go(e.b); if (a == null || b == null) return null; const x = new RegExp(`^${String(b).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.')}$`, 'i').test(String(a)); return e.n ? !x : x; }
      case 'in': { const v = go(e.a); let vs; if (e.q) { const r = sub(e.q); if (r.cols.length !== 1) bad('The subquery after IN must return one column.'); vs = r.rows.map(x => x[0]); } else vs = e.l.map(go); const x = vs.reduce((s, y) => or3(s, compare('=', v, y)), false); return e.n ? not3(x) : x; }
      case 'quant': { const v = go(e.a), vs = sub(e.q).rows.map(x => compare(e.o, v, x[0])); return e.all ? vs.reduce(and3, true) : vs.reduce(or3, false); }
      case 'fn': {
        if (AGG.has(e.f)) {
          if (!env.group) bad(`${e.f} works on groups, so it cannot stand in WHERE. Use HAVING, or a subquery.`);
          if (e.star) { if (e.f !== 'COUNT') bad(`${e.f}(*) means nothing. Name a column.`); return env.group.length; }
          let vs = env.group.map(row => ev(db, e.a, { cols: env.cols, row, outer: env.outer })).filter(x => x != null); if (e.d) vs = [...new Set(vs)];
          if (e.f === 'COUNT') return vs.length; if (!vs.length) return null;
          const s = vs.reduce((a, b) => a + +b, 0);
          return e.f === 'SUM' ? s : e.f === 'AVG' ? Math.round((s / vs.length) * 1e4) / 1e4 : vs.reduce((a, b) => ((e.f === 'MIN' ? b < a : b > a) ? b : a));
        }
        const v = go(e.a); if (v == null) return null;
        return e.f === 'UPPER' ? String(v).toUpperCase() : e.f === 'LOWER' ? low(String(v)) : e.f === 'LENGTH' ? String(v).length : e.f === 'ROUND' ? Math.round(v) : Math.abs(v);
      }
      default: {
        if (e.o === 'AND') return and3(go(e.a), go(e.b)); if (e.o === 'OR') return or3(go(e.a), go(e.b));
        const a = go(e.a), b = go(e.b);
        if ('+-*/'.includes(e.o)) { if (a == null || b == null) return null; return e.o === '+' ? +a + +b : e.o === '-' ? a - b : e.o === '*' ? a * b : b === 0 ? null : a / b; }
        return compare(e.o, a, b);
      }
    }
  }
  const title = e => (e.t === 'col' ? e.name : e.t === 'fn' ? `${e.f.toLowerCase()}(${e.star ? '*' : `${e.d ? 'distinct ' : ''}${title(e.a)}`})` : e.t === 'val' ? String(e.v) : 'value');
  function run(db, q, outer) {
    let cols, rows, envs = null;
    if (q.t === 'set') {
      const a = run(db, q.a, outer), b = run(db, q.b, outer); if (a.cols.length !== b.cols.length) bad(`Both sides of ${q.op} need the same number of columns.`);
      cols = a.cols; const ks = r => new Set(r.rows.map(key)), kb = ks(b), uniq = r => [...new Map(r.map(x => [key(x), x])).values()];
      rows = q.op === 'UNION' ? (q.all ? [...a.rows, ...b.rows] : uniq([...a.rows, ...b.rows])) : uniq(a.rows.filter(x => kb.has(key(x)) === (q.op === 'INTERSECT')));
    } else {
      const s = source(db, q.from, outer), base = { cols: s.cols, outer }; let rs = s.rows;
      if (q.where) { if (hasAgg(q.where)) bad('An aggregate like COUNT cannot stand in WHERE, because WHERE runs before grouping. Use HAVING.'); if (!rs.length) ev(db, q.where, { ...base, row: null }); rs = rs.filter(row => ev(db, q.where, { ...base, row }) === true); }
      const items = q.items.flatMap(it => { if (!it.star) return [it]; const cs = s.cols.map((c, i) => [c, i]).filter(([c]) => (it.of ? low(c.of) === low(it.of) : !c.hide)); if (!cs.length) bad(`Nothing in FROM is called \`${it.of}\`.`); return cs.map(([c]) => ({ e: { t: 'col', name: c.name, of: c.of }, as: c.name })); });
      cols = items.map(it => it.as || title(it.e));
      const grouped = q.group || q.having || items.some(it => hasAgg(it.e)) || (q.order || []).some(o => hasAgg(o.e));
      if (grouped) {
        const gs = new Map(), G = q.group || [];
        const loose = e => (!e || typeof e !== 'object' || (e.t === 'fn' && AGG.has(e.f)) ? null : G.some(g => key({ ...g, of: 0 }) === key({ ...e, of: 0 })) ? null : e.t === 'col' ? e.name : ['a', 'b'].map(k => loose(e[k])).find(Boolean) || null);
        for (const it of items) { const c = loose(it.e); if (c) bad(`\`${c}\` is not inside an aggregate and not in GROUP BY, so a group has no single value for it.`); }
        for (const row of rs) { const k = key(G.map(g => ev(db, g, { ...base, row }))); if (!gs.has(k)) gs.set(k, []); gs.get(k).push(row); }
        if (!G.length && !gs.size) gs.set('', []);
        envs = [...gs.values()].map(group => ({ ...base, row: group[0] || s.cols.map(() => null), group })); if (q.having) envs = envs.filter(en => ev(db, q.having, en) === true);
      } else { envs = rs.map(row => ({ ...base, row })); if (!rs.length) items.forEach(it => ev(db, it.e, { ...base, row: null })); }
      rows = envs.map(en => items.map(it => ev(db, it.e, en)));
      if (q.distinct) { const seen = new Set(), keep = rows.map(r => { const k = key(r); return seen.has(k) ? false : (seen.add(k), true); }); rows = rows.filter((r, i) => keep[i]); envs = envs.filter((r, i) => keep[i]); }
    }
    if (q.order) {
      const val = (o, i) => { if (o.e.t === 'val' && typeof o.e.v === 'number') return rows[i][o.e.v - 1]; const c = o.e.t === 'col' && !o.e.of ? cols.findIndex(x => low(x) === low(o.e.name)) : -1; return c >= 0 ? rows[i][c] : envs ? ev(db, o.e, envs[i]) : bad('After a set operation, ORDER BY can only use the output columns.'); };
      const ks = rows.map((r, i) => q.order.map(o => val(o, i))), ix = rows.map((r, i) => i);
      ix.sort((x, y) => { for (let k = 0; k < q.order.length; k++) { const a = ks[x][k], b = ks[y][k]; if (a === b) continue; const c = a == null ? -1 : b == null ? 1 : a < b ? -1 : 1; return q.order[k].d ? -c : c; } return x - y; });
      rows = ix.map(i => rows[i]);
    }
    if (q.limit != null) rows = rows.slice(0, q.limit);
    return { cols, rows };
  }
  GL.sql = (db, text) => { const q = parse(text); return { ...run(db, q, null), ordered: !!q.order }; };
  GL.sameRows = (a, b, ordered) => { if (a.rows.length !== b.rows.length || a.cols.length !== b.cols.length) return false; const f = r => key(r.map(x => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x))), x = a.rows.map(f), y = b.rows.map(f); if (!ordered) { x.sort(); y.sort(); } return x.every((v, i) => v === y[i]); };
})(globalThis.GL);
