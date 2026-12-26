// Generated sparks for Design and Analysis of Algorithms.
(function (GL) {
  const { h } = GL, P = GL.puz, spark = GL.spark, { until, range, sum } = P;
  const some = (r, n, lo = 1, hi = 60) => r.sample(range(lo, hi), n), list = a => `[${a.join(', ')}]`;

  // ---- growth and recurrences ----
  const GROW = ['\\log\\log n', '\\log n', '\\sqrt{n}', 'n', 'n\\log n', 'n\\sqrt{n}', 'n^2', 'n^2\\log n', 'n^3', '2^n', '3^n', 'n!', 'n^n'];
  spark({ id: 'grow', rooms: ['al/growth', 'al/analysis'], verb: 'Slowest growth first', time: [18, 24, 30], gen(r, v) {
    const at = v === 1 ? r.sample([0, 1, 3, 4, 6, 8, 9, 11], 4) : v === 2 ? r.sample(range(0, 12), 4) : (k => range(k, k + 3))(r.int(1, 9));
    return { k: 'order', q: 'Order these by growth, slowest first.', a: at.sort((a, b) => a - b).map(i => `$${GROW[i]}$`), y: 'Any power of $\\log n$ loses to any power of $n$, any power of $n$ loses to $2^n$, and $n!$ beats every fixed base.' };
  } });
  spark({ id: 'master', rooms: ['al/master', 'al/recur'], verb: 'Master method', time: [22, 28, 34], quick: [1], gen(r, v) {
    const pow = k => (k === 0 ? '' : k === 1 ? 'n' : `n^{${k}}`), F = (k, p) => [pow(k), p ? (p > 1 ? `\\log^{${p}} n` : '\\log n') : ''].filter(Boolean).join(' ') || '1';
    let a, b, c, k, p = v === 3 && r.chance(0.6) ? 1 : 0, kind, top;
    if (v > 1 && r.chance(0.45)) { [a, b] = r.pick([[3, 2], [5, 2], [7, 2], [2, 3], [8, 3], [3, 4]]); c = Math.log(a) / Math.log(b); kind = r.pick([1, 3]); k = kind === 1 ? Math.floor(c) : Math.ceil(c); top = `n^{\\log_{${b}} ${a}}`; }
    else { b = r.pick([2, 2, 3, 4]); c = r.pick(v === 1 ? [1, 2] : [0, 1, 2]); a = b ** c; kind = r.pick(c ? [1, 2, 3] : [2, 3]); k = c + kind - 2; top = pow(c) || '1'; }
    const ans = kind === 1 ? top : F(k, kind === 2 ? p + 1 : p), all = [top, `${top === '1' ? '' : `${top} `}\\log n`, F(k, p), F(k, p + 1), F(k + 1, 0), F(k + 1, 1), F(k + 2, 0)];
    return P.pick(r, `$T(n) = ${a > 1 ? a : ''}T(n/${b}) + ${F(k, p)}$. How does $T(n)$ grow?`, `$\\Theta(${ans})$`, all.map(x => `$\\Theta(${x})$`), `$n^{\\log_{${b}} ${a}} = ${top}$ against $f(n) = ${F(k, p)}$. ${['The leaves win: $f$ is smaller by a power of $n$.', 'Every level costs about the same, so one more $\\log n$ appears.', 'The root wins: $f$ is larger by a power of $n$.'][kind - 1]}`);
  } });

  // ---- sorting ----
  const lomuto = A => { A = A.slice(); const n = A.length - 1, x = A[n]; let i = -1; for (let j = 0; j < n; j++) if (A[j] <= x) { i++; [A[i], A[j]] = [A[j], A[i]]; } [A[i + 1], A[n]] = [A[n], A[i + 1]]; return [A, i + 1]; };
  spark({ id: 'part', rooms: ['al/quick'], verb: 'Partition', time: [14, 34, 42], gen(r, v) {
    return until(() => {
      const A = some(r, v === 1 ? 7 : v === 2 ? 6 : 7), [B, p] = lomuto(A), x = A[A.length - 1]; if (p < 1 || p > A.length - 2) return null;
      if (v === 1) return { k: 'tap', n: A.length, q: `The last element, **${x}**, is the pivot. Tap the place where it lands after one partition.`, a: [p], draw: st => P.strip(st.end ? B : A, st, { idx: 1, hot: i => (st.end ? i === p : i === A.length - 1) }), y: `${p} of the others are smaller than ${x}, so it lands in place ${p + 1}, and never moves again.` };
      const small = A.filter(y => y < x), big = A.slice(0, -1).filter(y => y > x), bad = [[...small, x, ...big], A.slice().sort((a, b) => a - b), [...small.slice().reverse(), x, ...big], [...small, ...big, x], [...big, x, ...small]].map(list).filter(s => s !== list(B));
      if (new Set(bad).size < 3) return null;
      return P.pick(r, 'Lomuto partition, last element as pivot. What does the array become?', list(B), bad, `Walk left to right and swap every element $\\le ${x}$ to the front part. Last, swap the pivot in after them.`, { fig: () => P.strip(A, null, { hot: i => i === A.length - 1 }) });
    });
  } });
  const sift = (A, i, n = A.length) => { const path = []; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < n && A[c] > A[m]) m = c; if (m === i) return path; [A[i], A[m]] = [A[m], A[i]]; path.push(m); i = m; } };
  const build = A => { A = A.slice(); for (let i = (A.length >> 1) - 1; i >= 0; i--) sift(A, i); return A; };
  const heapFig = (A, st, cur) => { const D = Math.floor(Math.log2(A.length)), W = 440, N = A.map((x, i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d; return { x: ((k + 0.5) * W) / 2 ** d, y: 26 + d * 66, t: x, cls: i === cur ? 'on' : st ? st.cls(i) : '', on: st && !st.end ? () => st.tap(i) : null }; }); return GL.graph(W, 56 + D * 66, N, A.slice(1).map((x, i) => ({ a: i >> 1, b: i + 1 })), { r: 21 }); };
  spark({ id: 'heap', rooms: ['al/heap'], verb: 'Let it sink', time: [18, 24, 45], gen(r, v) {
    if (v === 3) return until(() => { const A = some(r, 6), B = build(A), up = []; A.forEach(x => { up.push(x); for (let i = up.length - 1; i && up[(i - 1) >> 1] < up[i]; i = (i - 1) >> 1) [up[i], up[(i - 1) >> 1]] = [up[(i - 1) >> 1], up[i]]; }); const one = A.slice(); sift(one, 0); const down = A.slice().sort((a, b) => b - a), sw = B.slice(); [sw[1], sw[2]] = [sw[2], sw[1]]; const bad = [up, one, down, sw].map(list).filter(s => s !== list(B)); return new Set(bad).size < 3 ? null : P.pick(r, 'BUILD-MAX-HEAP runs on this array. What is the result?', list(B), bad, 'Sink every node that has children, starting with the last one and ending at the root. That is $O(n)$ in total, less than inserting one by one.', { fig: () => P.strip(A, null, { idx: 1 }) }); });
    return until(() => {
      const A = build(some(r, v === 1 ? 7 : 11, 10, 60)); A[0] = r.int(1, 24); if (A.slice(1).includes(A[0])) return null; const path = sift(A.slice(), 0); if (path.length < v + 1) return null;
      return { k: 'seq', n: A.length, path, q: `The root of this max-heap was replaced by **${A[0]}**. Let it sink: tap each child it swaps with.`, draw: st => { const B = A.slice(); let i = 0; (st.end ? path : st.sel).forEach(m => { [B[i], B[m]] = [B[m], B[i]]; i = m; }); return heapFig(B, st, i); }, slip: 'It must trade places with the larger child.', y: 'Always swap with the **larger** child, or that child would end up below a smaller parent. At most $\\log_2 n$ swaps.' };
    });
  } });
  spark({ id: 'merge', rooms: ['al/merge'], verb: 'Count the comparisons', v: [1, 2], time: [22, 30], gen(r, v) {
    const n = v + 2, S = some(r, 2 * n, 1, 40), A = S.slice(0, n).sort((a, b) => a - b), B = S.slice(n).sort((a, b) => a - b); let i = 0, j = 0, c = 0; while (i < n && j < n) { c++; if (A[i] < B[j]) i++; else j++; }
    return P.pick(r, `Merge ${list(A)} with ${list(B)}. How many comparisons are made?`, c, [2 * n - 1, n, c + 1, 2 * n], `Each comparison places one element. When one list runs out, the last ${2 * n - c} go down without a comparison. The worst case is ${2 * n - 1}.`);
  } });
  spark({ id: 'count', rooms: ['al/linear'], verb: 'Counting sort', time: [20, 24, 36], gen(r, v) {
    if (v === 3) return until(() => { const A = some(r, 6, 11, 98), by = f => A.slice().sort((a, b) => f(a) - f(b)), a = by(x => x % 10), bad = [by(x => Math.floor(x / 10)), by(x => x), A.slice().reverse().sort((p, q) => (p % 10) - (q % 10))].map(list).filter(s => s !== list(a)); return new Set(bad).size < 3 ? null : P.pick(r, 'Radix sort runs its **first** pass on this array. What does it become?', list(a), bad, 'It starts with the units digit, and the pass must be **stable**: equal digits keep their order. Only then does the tens pass finish the job.', { fig: () => P.strip(A) }); });
    const A = Array.from({ length: 8 }, () => r.int(0, 4)), x = r.int(1, 4), C = k => A.filter(y => y <= k).length, has = A.includes(x);
    if (v === 1 || !has) return P.pick(r, `Counting sort has added up its counts. What is $C[${x}]$?`, C(x), [A.filter(y => y === x).length, C(x - 1), C(x) - 1], `$C[${x}]$ counts the elements that are $\\le ${x}$.`, { fig: () => P.strip(A) });
    return { k: 'tap', n: 8, a: [C(x) - 1], q: `Counting sort fills the output from the back of the input. Where does the **last ${x}** go?`, draw: st => h('div', { style: { display: 'grid', gap: '12px' } }, P.strip(A, null, { hot: i => i === A.lastIndexOf(x) }), P.strip(st.end ? A.slice().sort() : A.map(() => ''), st, { idx: 1 })), y: `$C[${x}] = ${C(x)}$ elements are $\\le ${x}$, so it goes to place ${C(x)}. Then $C[${x}]$ drops by one, and that keeps equal elements in order.` };
  } });
  spark({ id: 'shell', rooms: ['al/shell'], verb: 'One gap pass', v: [2], time: 36, gen: r => until(() => {
    const A = some(r, 8, 1, 50), pass = g => { const B = A.slice(); for (let i = g; i < 8; i++) for (let j = i; j >= g && B[j - g] > B[j]; j -= g) [B[j], B[j - g]] = [B[j - g], B[j]]; return B; }, g = r.pick([3, 4]), a = list(pass(g)), bad = [pass(2), pass(7 - g), pass(1), pass(5)].map(list).filter(s => s !== a);
    return new Set(bad).size < 3 ? null : P.pick(r, `Shell sort makes its pass with gap **${g}**. What comes out?`, a, bad, `Elements ${g} apart form little lists, and each is insertion-sorted by itself. Far elements move far in one step.`, { fig: () => P.strip(A, null, { idx: 1 }) });
  }) });

  // ---- trees ----
  spark({ id: 'rbcase', rooms: ['al/rbinsert', 'al/rbtree'], verb: 'Which repair?', v: [1, 2], time: [14, 12], quick: true, gen(r, v) {
    const uncle = r.chance(0.4), left = r.chance(0.5), bend = r.chance(0.5), calm = v === 2 && r.chance(0.2), O = ['Recolour, then look two levels up', 'One rotation, then recolour', 'Two rotations, then recolour', 'Nothing: all rules hold'], a = calm ? 3 : uncle ? 0 : bend ? 2 : 1, m = x => (left ? x : 300 - x), nil = !uncle && r.chance(0.5);
    const fig = () => GL.graph(300, 196, [{ x: 150, y: 26, t: 'G', fill: '#0a1b1f' }, { x: m(86), y: 92, t: 'P', fill: calm ? '#0a1b1f' : '#c93a29' }, { x: m(214), y: 92, t: nil ? 'nil' : 'U', fill: uncle ? '#c93a29' : '#0a1b1f' }, { x: m(bend ? 126 : 46), y: 160, t: 'new', fill: '#c93a29', r: 23 }], [{ a: 0, b: 1 }, { a: 0, b: 2 }, { a: 1, b: 3 }], { r: 21 });
    return P.pick(r, 'A new red node has arrived. What repairs the tree?', O[a], O, ['A red uncle: turn parent and uncle black and the grandparent red. The trouble may climb.', 'Black uncle, straight line: rotate the parent up and swap colours.', 'Black uncle, bent line: first straighten the bend, then rotate the line.', 'The parent is black, so no red node has a red child.'][a], { fig });
  } });
  spark({ id: 'btree', rooms: ['al/btreeops', 'al/btree'], verb: 'Split the node', time: [14, 16, 30], quick: [1, 2], gen(r, v) {
    if (v === 3) { const t = r.pick([2, 3, 4]), H = r.pick([1, 2]), most = r.chance(0.5), a = most ? (2 * t) ** (H + 1) - 1 : 2 * t ** H - 1; return P.num(`A B-tree has minimum degree $t = ${t}$ and height $${H}$, with the root at height 0. At ${most ? 'most' : 'least'} how many keys can it hold?`, a, most ? `Every node is full: $(2t)^{h+1} - 1 = ${a}$.` : `One key in the root, then $t - 1$ keys in every other node: $2t^h - 1 = ${a}$.`); }
    const five = some(r, 5, 5, 80).sort((a, b) => a - b), mid = five[2];
    if (v === 2) return { k: 'tap', n: 5, a: [2], q: 'Minimum degree 3, so this node is full. CLRS splits it before going down. Tap the key that moves up.', draw: st => P.strip(five, st), y: `The median, **${mid}**, moves into the parent. Two nodes with $t - 1 = 2$ keys each remain.` };
    const k = r.pick(five), old = five.filter(x => x !== k);
    return { k: 'tap', n: 5, a: [2], q: `Order 5: at most 4 keys in a node. **${k}** arrives in the full leaf ${list(old)}. Which key moves up?`, draw: st => P.strip(five, st), y: `Put ${k} in its place, then lift the middle key: **${mid}**.` };
  } });
  spark({ id: 'binom', rooms: ['al/binomial', 'al/fibheap'], verb: 'Read it in binary', v: [1, 2], time: [16, 20], quick: true, gen(r, v) {
    const T = n => P.list(range(0, 5).filter(i => (n >> i) & 1).map(i => `$B_${i}$`)), n = r.int(5, 27), m = r.int(3, 14), N = v === 1 ? n : n + m;
    return P.pick(r, v === 1 ? `A binomial heap holds **${n}** keys. Which trees are in it?` : `Binomial heaps with **${n}** and **${m}** keys are united. Which trees remain?`, T(N), [T(N ^ 1), T(N ^ 2), T(N ^ 4), T(n | m), T(N + 4)], `${N} is ${N.toString(2)} in binary, and each 1 is one tree.${v === 2 ? ' Uniting heaps is binary addition: two trees of one size link and carry.' : ''}`);
  } });
  const WORDS = 'car cart care cat dog do dot door bear bee bell bid bull buy sell stock stop sun sum set seat tree trie try'.split(' ');
  spark({ id: 'trie', rooms: ['al/trie'], verb: 'Count the nodes', v: [2, 3], time: [32, 45], gen(r, v) {
    const w = until(() => { const s = r.sample(WORDS, v + 1); return new Set(s.map(x => x[0])).size < s.length ? s : null; }), pre = new Set(w.flatMap(x => range(1, x.length).map(i => x.slice(0, i))));
    return P.num(`How many nodes does a plain trie for these words have, counting the root?`, pre.size + 1, `Count different prefixes: ${pre.size} of them, and the root makes ${pre.size + 1}. Without sharing you would need ${sum(w.map(x => x.length)) + 1}.`, { fig: () => P.strip(w, null, { w: 86 }) });
  } });

  // ---- graphs ----
  spark({ id: 'dijkstra', rooms: ['al/dijkstra'], verb: 'Dijkstra', time: [24, 32, 45], gen(r, v) {
    return until(() => {
      const N = P.net(r, v + 4, { drop: 1 }), run = k => { const d = Array(N.n).fill(Infinity), done = []; d[0] = 0; while (done.length < k) { const open = range(0, N.n - 1).filter(x => !done.includes(x)), m = Math.min(...open.map(x => d[x])), c = open.filter(x => d[x] === m); if (c.length > 1) return null; done.push(c[0]); N.near(c[0]).forEach(({ v: q, w }) => { if (!done.includes(q)) d[q] = Math.min(d[q], d[c[0]] + w); }); } return { d, done }; }, R = run(N.n); if (!R) return null;
      return { k: 'seq', n: N.n, path: R.done.slice(1), names: N.names, q: 'Dijkstra starts at **A**. Tap the vertices in the order they become final.', tip: v < 3 ? 'The numbers below are the best distances known so far.' : 'No distances this time. Keep them in your head.', draw: st => { const now = run(st.sel.length + 1); return P.netFig(N, st, { cls: i => (i === 0 ? 'done' : st.cls(i)), sub: i => (st.end ? R.d[i] : v < 3 ? (now.d[i] === Infinity ? '∞' : now.d[i]) : '') }); }, slip: 'Another vertex is nearer.', y: `Final distances: ${N.names.map((x, i) => `${x} ${R.d[i]}`).join(', ')}. The nearest open vertex can never improve, as long as no edge is negative.` };
    });
  } });
  const spanning = (id, room, verb, q, pickNext, y) => spark({ id, rooms: [room], verb, time: [22, 30, 40], gen(r, v) {
    const N = P.net(r, v + 4), path = []; while (path.length < N.n - 1) path.push(pickNext(N, path));
    return { k: 'seq', n: N.E.length, path, q, draw: st => P.netFig(N, st, { edges: 1 }), slip: 'There is a lighter edge that is allowed.', y: `${y} Total weight **${sum(path.map(i => N.E[i].w))}**.` };
  } });
  const cheap = (N, ok) => N.E.map((e, i) => i).filter(ok).sort((a, b) => N.E[a].w - N.E[b].w)[0];
  spanning('kruskal', 'al/kruskal', 'Kruskal', 'Kruskal builds the minimum spanning tree. Tap its edges in order.', (N, path) => { const g = range(0, N.n - 1); path.forEach(i => { const a = g[N.E[i].a], b = g[N.E[i].b]; g.forEach((x, k) => { if (x === a) g[k] = b; }); }); return cheap(N, i => g[N.E[i].a] !== g[N.E[i].b]); }, 'Always the lightest edge that closes no cycle, wherever it is.');
  spanning('prim', 'al/prim', 'Prim', 'Prim grows a tree from **A**. Tap the edges in the order they join.', (N, path) => { const S = new Set([0]); path.forEach(i => { S.add(N.E[i].a); S.add(N.E[i].b); }); return cheap(N, i => S.has(N.E[i].a) !== S.has(N.E[i].b)); }, 'Always the lightest edge that leaves the tree.');
  spark({ id: 'bellman', rooms: ['al/bellman'], verb: 'Relax', time: [14, 40, 14], quick: [1, 3], gen(r, v) {
    if (v === 1) { const u = r.int(1, 9), w = r.pick([-4, -3, -2, 1, 2, 3, 5]), d = r.int(1, 12), a = Math.min(d, u + w); return P.pick(r, `$d[u] = ${u}$, $d[v] = ${d}$, and the edge $u \\to v$ weighs $${w}$. What is $d[v]$ after relaxing it?`, a, [d, u + w, u, d + w], `$\\min(${d},\\ ${u} ${w < 0 ? '-' : '+'} ${Math.abs(w)}) = ${a}$.`); }
    if (v === 3) { const n = r.pick([3, 4]), w = until(() => { const a = Array.from({ length: n }, () => r.int(-6, 6)); return a.every(Boolean) && Math.abs(sum(a)) < 4 && a.some(x => x < 0) ? a : null; }), s = sum(w); return P.judge(`The cycle ${w.map((x, i) => `${'ABCD'[i]} → ${'ABCD'[(i + 1) % n]} (${x})`).join(', ')} makes Bellman-Ford report failure.`, s < 0, `The weights add up to ${s}. ${s < 0 ? 'Every round trip gets cheaper, so shortest paths do not exist.' : 'A cycle that is not negative does no harm.'}`); }
    return until(() => {
      const E = r.sample([[0, 1], [0, 2], [1, 2], [2, 1], [1, 3], [2, 3], [3, 1]], 5).map(([a, b]) => [a, b, r.pick([-2, -1, 2, 3, 4, 5, 6, 7])]), pass = k => { const d = [0, Infinity, Infinity, Infinity]; while (k--) E.forEach(([a, b, w]) => { if (d[a] + w < d[b]) d[b] = d[a] + w; }); return d; }, one = pass(1), end = pass(3); if (one.some(x => x === Infinity) || pass(4).join() !== end.join()) return null; const t = until(i => (one[(i % 3) + 1] !== end[(i % 3) + 1] ? (i % 3) + 1 : i > 3 ? 3 : 0), 9);
      return P.pick(r, `Bellman-Ford from **A** relaxes the edges in exactly this order. What is $d[${'ABCD'[t]}]$ after the **first** pass?`, one[t], [end[t], one[t] + 1, one[1], one[2]], `After pass one: ${one.map((x, i) => `${'ABCD'[i]} ${x}`).join(', ')}. In the end: ${end.join(', ')}. Improvements inside one pass already count.`, { fig: () => P.strip(E.map(([a, b, w]) => `${'ABCD'[a]}→${'ABCD'[b]} ${w}`), null, { w: 84 }) });
    });
  } });
  spark({ id: 'floyd', rooms: ['al/floyd', 'al/warshall'], verb: 'Through one more vertex', time: [22, 26, 40], gen(r, v) {
    return until(() => {
      const n = 4, D = range(0, 3).map(i => range(0, 3).map(j => (i === j ? 0 : r.chance(0.25) ? Infinity : r.int(1, 9)))), k = r.i(4), better = [], sh = x => (x === Infinity ? '∞' : x); D.forEach((row, i) => row.forEach((x, j) => { if (D[i][k] + D[k][j] < x) better.push(i * n + j); }));
      const base = { rows: [1, 2, 3, 4], cols: [1, 2, 3, 4], hot: (i, j) => i === k || j === k }, y = `New $d_{ij} = \\min(d_{ij},\\ d_{i${k + 1}} + d_{${k + 1}j})$. Only row and column ${k + 1} are needed, and they do not change.`;
      if (v === 3) return better.length < 1 || better.length > 4 ? null : { k: 'many', n: 16, a: better, q: `Floyd-Warshall now allows vertex **${k + 1}** as a stop. Tap every distance that improves.`, draw: st => P.grid(D.map((row, i) => row.map((x, j) => (st.end && better.includes(i * n + j) ? D[i][k] + D[k][j] : sh(x)))), { ...base, st, live: (i, j) => i !== j && i !== k && j !== k }), y };
      const c = r.pick(range(0, 15).filter(q => { const i = q >> 2, j = q % 4; return i !== j && i !== k && j !== k; })), i = c >> 2, j = c % 4, s = D[i][k] + D[k][j], a = Math.min(D[i][j], s); if (a === Infinity || (v === 2 && !better.includes(c))) return null;
      return P.pick(r, `Floyd-Warshall now allows vertex **${k + 1}** as a stop. The marked distance is $${D[i][j] === Infinity ? '\\infty' : D[i][j]}$. What does it become?`, a, [D[i][j], s, D[i][k], D[k][j]].filter(x => x !== Infinity), y, { fig: () => P.grid(D.map((row, a2) => row.map((x, b) => (a2 === i && b === j ? '?' : sh(x)))), base) });
    });
  } });
  spark({ id: 'hamilton', rooms: ['al/hamilton'], verb: 'Close the loop', v: [2, 3], time: [28, 36], gen(r, v) {
    const N = P.net(r, v + 5, { drop: 1 }), adj = range(0, N.n - 1).map(i => N.near(i).map(e => e.v)), can = p => (p.length === N.n ? adj[p[p.length - 1]].includes(0) : adj[p[p.length - 1]].some(x => !p.includes(x) && can([...p, x])));
    if (!can([0])) return this.gen(r, v);
    return { k: 'seq', n: N.n, len: N.n - 1, next: s => adj[s.length ? s[s.length - 1] : 0].filter(x => x && !s.includes(x) && can([0, ...s, x])), names: N.names, q: 'Start at **A**, visit every vertex once, and be able to step back to A.', draw: st => P.netFig(N, st, { plain: 1, cls: i => (i ? st.cls(i) : 'on'), ecls: e => { const p = [0, ...st.sel, ...(st.sel.length === N.n - 1 ? [0] : [])]; return p.some((x, i) => i && ((p[i - 1] === e.a && x === e.b) || (p[i - 1] === e.b && x === e.a))) ? 'hot' : ''; } }), slip: 'From there the loop cannot be closed.', y: 'A vertex with only two edges forces both of them. Beyond such tricks nothing much better than backtracking is known: the problem is NP-complete.' };
  } });
  spark({ id: 'hull', rooms: ['al/hull'], verb: 'Stretch a rubber band', time: [18, 24, 30], gen(r, v) {
    return until(() => {
      const n = 5 + v * 3, X = []; for (let t = 0; t < 400 && X.length < n; t++) { const p = { x: r.int(30, 400), y: r.int(25, 225) }; if (X.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 48)) X.push(p); } if (X.length < n) return null;
      const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), H = []; let c = range(0, n - 1).sort((a, b) => X[a].x - X[b].x)[0]; const s0 = c; do { H.push(c); let nx = (c + 1) % n; for (let i = 0; i < n; i++) if (cr(X[c], X[nx], X[i]) < 0) nx = i; c = nx; } while (c !== s0 && H.length <= n);
      if (H.length < 4 || H.length > n - 2 || range(0, n - 1).some(i => H.some((a, k) => { const b = H[(k + 1) % H.length]; return i !== a && i !== b && Math.abs(cr(X[a], X[b], X[i])) / Math.hypot(X[a].x - X[b].x, X[a].y - X[b].y) < 9; }))) return null;
      return { k: 'many', n, a: H, q: 'Tap every point on the convex hull.', draw: st => { const g = GL.graph(430, 250, X.map((p, i) => ({ ...p, t: '', r: 11, cls: st.cls(i), on: st.end ? null : () => st.tap(i) })), st.end ? H.map((a, k) => ({ a, b: H[(k + 1) % H.length], cls: 'hot' })) : [], { r: 11 }); GL.$$('.tap', g).forEach((e, i) => e.prepend(GL.s('circle', { cx: X[i].x, cy: X[i].y, r: 24, fill: 'transparent' }))); return g; }, y: `The hull has ${H.length} corners. Graham scan walks around it and throws out every point where it would turn right.` };
    });
  } });
  spark({ id: 'colour', rooms: ['al/coloring'], verb: 'Colour the map', time: [26, 32, 40], gen: (r, v) => ({ N: P.net(r, v + 4, { drop: v }), y: 'Start with the vertex that has the most neighbours. Backtracking tries a colour and steps back as soon as two neighbours clash.' }), play(ui, p) {
    const { N } = p, C = ['#e9b44c', '#dc3f2f', '#6db7e8', '#8fcf9b'], bad = c => N.E.some(e => c[e.a] >= 0 && c[e.a] === c[e.b]), find = (k, c = []) => (c.length === N.n ? c : range(0, k - 1).map(x => { const d = [...c, x]; return N.E.some(e => e.a < d.length && e.b < d.length && d[e.a] === d[e.b]) ? null : find(k, d); }).find(Boolean));
    const k = [2, 3, 4].find(x => find(x)), sol = find(k), c = Array(N.n).fill(-1), box = h('div.puz'), tip = h('p.tip', null, 'Tap a vertex to change its colour.'); let slips = 0;
    ui.ask(`Neighbours must differ. Use at most **${k}** colours.`);
    const paint = () => box.replaceChildren(P.netFig(N, { cls: () => '', num: () => '', end: ui.over, tap }, { plain: 1, fill: i => (c[i] < 0 ? null : C[c[i]]), ecls: e => (c[e.a] >= 0 && c[e.a] === c[e.b] ? 'bad' : '') })), check = () => { if (ui.over) return; if (!c.includes(-1) && !bad(c)) ui.answer(true, { flaw: slips > 0 }); else if (slips++) ui.answer(false); else { GL.snd('bad'); tip.textContent = c.includes(-1) ? 'Some vertices have no colour yet.' : 'Two neighbours share a colour.'; } };
    function tap(i) { if (ui.over) return; c[i] = c[i] >= k - 1 ? 0 : c[i] + 1; GL.snd('place', c[i]); paint(); if (!c.includes(-1) && !bad(c)) ui.answer(true, { flaw: slips > 0 }); }
    ui.el.append(box, tip, h('div.puzgo', null, h('button.btn.quiet', { onclick: check }, 'Check'))); paint(); ui.reveal = () => { sol.forEach((x, i) => (c[i] = x)); paint(); }; ui.solve = () => { sol.forEach((x, i) => (c[i] = x)); check(); }; ui.flub = () => { check(); check(); };
  } });

  // ---- dynamic programming and greedy ----
  spark({ id: 'chain', rooms: ['al/chain', 'al/dp'], verb: 'Matrix chain', time: [26, 45, 80], gen(r, v) {
    const d = r.sample([2, 3, 4, 5, 6, 10], v === 3 ? 5 : 4), names = [...'ABCD'].slice(0, d.length - 1), dims = names.map((x, i) => `$${x}$ is $${d[i]} \\times ${d[i + 1]}$`).join(', ');
    const best = (i, j) => (i === j ? { c: 0, s: names[i] } : range(i, j - 1).map(k => { const L = best(i, k), R = best(k + 1, j); return { c: L.c + R.c + d[i] * d[k + 1] * d[j + 1], s: `(${L.s}${R.s})` }; }).sort((a, b) => a.c - b.c)[0]);
    if (v === 1) { const a = d[0] * d[1] * d[2] + d[0] * d[2] * d[3], b = d[1] * d[2] * d[3] + d[0] * d[1] * d[3]; return P.pick(r, `${dims}. How many multiplications does $(AB)C$ need?`, a, [b, d[0] * d[1] * d[2], a + d[1], d[0] * d[1] * d[2] * d[3]], `$${d[0]}\\cdot${d[1]}\\cdot${d[2]} + ${d[0]}\\cdot${d[2]}\\cdot${d[3]} = ${a}$. The other order, $A(BC)$, needs ${b}.`); }
    const B = best(0, names.length - 1); return P.num(`${dims}. What is the **smallest** number of multiplications for the whole product?`, B.c, `$${B.s.slice(1, -1)}$ needs ${B.c}. Order changes the cost, never the result.`);
  } });
  spark({ id: 'knap', rooms: ['al/knapsack', 'al/dp'], verb: 'Pack the bag', time: [26, 45, 60], gen(r, v) {
    const W = v === 1 ? 7 : r.int(8, 12);
    return until(() => {
      const I = range(1, v === 1 ? 3 : v + 2).map(() => ({ w: r.int(1, v === 1 ? 4 : 7), c: r.int(2, 15) }));
      if (v === 1) { const row = k => range(0, W).map(c => Math.max(...range(0, (1 << k) - 1).map(m => { const S = I.slice(0, k).filter((x, i) => (m >> i) & 1); return sum(S.map(x => x.w)) <= c ? sum(S.map(x => x.c)) : 0; }))), a = row(2), b = row(3), { w, c } = I[2], at = r.int(w, W); if (a[at] === c + a[at - w] || new Set(a).size < 3) return null; return P.pick(r, `Item 3 weighs **${w}** and is worth **${c}**. What belongs in the marked cell?`, b[at], [a[at], c + a[at - w], a[at] + c, a[at - w]], `Leave it: ${a[at]}. Take it: ${c} plus the cell above, ${w} to the left, ${a[at - w]}. The larger is ${b[at]}.`, { fig: () => P.grid([a, b.map((x, i) => (i === at ? '?' : i < at ? x : ''))], { rows: ['items 1-2', 'items 1-3'], cols: range(0, W), hot: (i, j) => i === 0 && (j === at || j === at - w) }) }); }
      const all = range(1, (1 << I.length) - 1).map(m => range(0, I.length - 1).filter(i => (m >> i) & 1)).filter(s => sum(s.map(i => I[i].w)) <= W).map(s => ({ s, c: sum(s.map(i => I[i].c)) })).sort((a, b) => b.c - a.c); if (all.length < 4 || all[0].c === all[1].c) return null;
      let left = W; const g = range(0, I.length - 1).sort((a, b) => I[b].c / I[b].w - I[a].c / I[a].w).filter(i => I[i].w <= left && ((left -= I[i].w), true)), gv = sum(g.map(i => I[i].c)); if ((v === 3) !== gv < all[0].c) return null;
      return { k: 'many', n: I.length, a: all[0].s, q: `The bag carries **${W} kg**. Pack the most valuable load.`, note: s => `${sum(s.map(i => I[i].w))} of ${W} kg, worth ₹${sum(s.map(i => I[i].c))}`, done: 'Close the bag', draw: st => P.chips(I.map(x => `${x.w} kg, ₹${x.c}`), st), y: `The best load is worth ₹${all[0].c}. ${gv < all[0].c ? `Greedy by value per kilo reaches only ₹${gv}: with whole items it can fail.` : 'Here greedy by value per kilo finds it too, but that is luck.'}` };
    });
  } });
  spark({ id: 'frac', rooms: ['al/fracknap', 'al/greedy'], verb: 'Cut the last item', v: [1, 2], time: [40, 55], gen: (r, v) => until(() => {
    const n = v + 2, q = r.sample(range(2, 9), n), I = q.map(x => { const w = r.int(2, 8); return { w, c: w * x, x }; }), W = r.int(6, 14), O = I.slice().sort((a, b) => b.x - a.x); let left = W, val = 0, cut = null; O.forEach(i => { const t = Math.min(left, i.w); if (t && t < i.w) cut = [t, i]; val += t * i.x; left -= t; }); if (left || !cut) return null;
    return P.num(`You may cut items. The bag carries **${W} kg**. What is the best total value?`, val, `By value per kilo: ${O.map(i => i.x).join(', ')}. The last item taken is cut: ${cut[0]} of its ${cut[1].w} kg. With fractions greedy is always optimal.`, { fig: () => P.strip(I.map(i => `${i.w} kg ₹${i.c}`), null, { w: 104 }) });
  }) });
  const lcs = (a, b) => { const L = range(0, a.length).map(() => Array(b.length + 1).fill('')); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) L[i][j] = a[i - 1] === b[j - 1] ? L[i - 1][j - 1] + a[i - 1] : L[i - 1][j].length >= L[i][j - 1].length ? L[i - 1][j] : L[i][j - 1]; return L[a.length][b.length]; };
  spark({ id: 'lcs', rooms: ['al/lcs', 'al/dp'], verb: 'Longest common subsequence', time: [14, 50, 70], quick: [1], gen(r, v) {
    if (v === 1) { const d = r.int(1, 4), u = d + r.i(2), l = d + r.i(2), same = r.chance(0.5), a = r.pick([...'ABCD']), b = same ? a : r.pick([...'ABCD'].filter(x => x !== a)), ans = same ? d + 1 : Math.max(u, l); return P.pick(r, `The letters are **${a}** and **${b}**. What goes in the marked cell?`, ans, [d + 1, Math.max(u, l), Math.max(u, l) + 1, d], same ? `Equal letters: diagonal plus one, ${d} + 1.` : `Different letters: the larger of above, ${u}, and left, ${l}.`, { fig: () => P.grid([[d, u], [l, '?']], { rows: ['', a], cols: ['', b] }) }); }
    return until(() => { const w = () => Array.from({ length: v + 3 }, () => r.pick([...'ABCD'])).join(''), a = w(), b = w(), L = lcs(a, b); return L.length < 2 || L.length > v + 1 ? null : P.num('How long is the longest common subsequence of these two?', L.length, `For example **${L}**. Letters may be skipped, but never swapped.`, { fig: () => h('div', { style: { display: 'grid', gap: '6px' } }, P.strip([...a]), P.strip([...b])) }); });
  } });
  spark({ id: 'relia', rooms: ['al/reliability'], verb: 'Add spares', v: [1, 2], time: [20, 34], gen(r, v) {
    const p = r.pick([0.8, 0.9, 0.7]), m = r.pick([2, 3]), one = 1 - (1 - p) ** m; if (v === 1) return P.pick(r, `One device works with chance ${p}. A stage has **${m}** copies side by side. How reliable is the stage?`, P.round(one, 3), [P.round(p ** m, 3), P.round(p * m, 3), P.round(1 - p ** m, 3), p], `It fails only if all fail: $1 - ${P.round(1 - p)}^${m} = ${P.round(one, 3)}$.`);
    const q = r.pick([0.9, 0.8, 0.5].filter(x => x !== p)); return P.num(`Stage 1 has ${m} copies of a device that works with chance ${p}. Stage 2 has 2 copies of one with chance ${q}. How reliable is the whole system?`, P.round(one * (1 - (1 - q) ** 2), 4), `Copies: $1 - (1-r)^m$. Stages in a row multiply: $${P.round(one, 3)} \\times ${P.round(1 - (1 - q) ** 2, 3)}$.`, { d: 2 });
  } });
  spark({ id: 'talks', rooms: ['al/greedy'], verb: 'Fit in the most', time: [22, 28, 34], gen(r, v) {
    return until(() => {
      const n = v + 4, A = range(1, n).map(() => { const s = r.int(0, 15); return [s, s + r.int(2, 7)]; }), O = range(0, n - 1).sort((a, b) => A[a][1] - A[b][1]), pick = []; let t = 0; O.forEach(i => { if (A[i][0] >= t) { pick.push(i); t = A[i][1]; } }); const by = f => { const c = []; range(0, n - 1).sort((a, b) => f(A[a]) - f(A[b])).forEach(i => { if (c.every(j => A[i][0] >= A[j][1] || A[j][0] >= A[i][1])) c.push(i); }); return c.length; }; if (pick.length < 3 || (v > 1 && by(x => x[0]) === pick.length)) return null;
      const X = u => 14 + u * 18; return { k: 'many', n, a: pick, ok: s => s.length === pick.length && s.every(i => s.every(j => i === j || A[i][0] >= A[j][1] || A[j][0] >= A[i][1])), slip: 'More talks fit, or two of yours overlap.', q: 'One hall. Choose as many talks as possible, with no overlap.', draw: st => P.svg(430, n * 34 + 8, A.map(([a, b], i) => { const g = GL.s('g', { class: 'tap', onclick: () => st.tap(i) }); g.append(GL.s('rect', { x: 0, y: i * 34, width: 430, height: 34, fill: 'transparent' }), GL.s('rect', { class: `n ${st.cls(i)}`, x: X(a), y: i * 34 + 6, width: (b - a) * 18, height: 24, rx: 5 })); return g; })), y: `${pick.length} fit. Always take the talk that **ends first**: it leaves the most room for the rest.` };
    });
  } });
  spark({ id: 'subset', rooms: ['al/subsets'], verb: 'Hit the sum', time: [18, 26, 34], gen(r, v) {
    const n = v + 4, A = some(r, n, 2, 12 + v * 6), s = r.sample(range(0, n - 1), r.int(2, v + 1)), T = sum(s.map(i => A[i]));
    return { k: 'many', n, a: s, q: `Tap numbers that add up to exactly **${T}**.`, ok: x => sum(x.map(i => A[i])) === T, done: 'Check', slip: 'Not that sum yet. One more try.', note: v < 3 ? x => `Sum so far: ${sum(x.map(i => A[i]))}` : null, draw: st => P.strip(A, st), y: `For example ${s.map(i => A[i]).join(' + ')} = ${T}. Backtracking cuts a branch once the sum is too large, or can no longer be reached.` };
  } });
  const board = (n, st, Q, row, o = {}) => h('div.strip.board', { style: { 'grid-template-columns': `repeat(${n}, minmax(0, ${n > 6 ? 44 : 52}px))` } }, range(0, n * n - 1).map(i => { const y = Math.floor(i / n), x = i % n, q = Q[y] === x, live = !st.end && (row == null ? y >= o.from : y === row); return h(`${live ? 'button' : 'div'}.cell${(x + y) % 2 ? '.alt' : ''}${st.cls(i) ? `.${st.cls(i)}` : ''}${y === row ? '.lit' : ''}`, { onclick: live ? () => st.tap(i) : null, 'aria-label': `row ${y + 1}, column ${x + 1}` }, q || (st.sel.includes(i) && row == null) ? '♛' : ''); }));
  const safe = (Q, x) => Q.every((c, i) => c !== x && Math.abs(c - x) !== Q.length - i), fits = (Q, n) => Q.length === n || range(0, n - 1).some(x => safe(Q, x) && fits([...Q, x], n));
  spark({ id: 'queens', rooms: ['al/queens'], verb: 'No queen attacks', time: [16, 24, 45], quick: [1], gen(r, v) {
    const [n, k] = v === 3 ? r.pick([[6, 2], [7, 3], [8, 4]]) : [[5, 2], [7, 3]][v - 1];
    return until(() => {
      const Q = []; while (Q.length < k) { const c = range(0, n - 1).filter(x => safe(Q, x)); if (!c.length) return null; Q.push(r.pick(c)); } const free = range(0, n - 1).filter(x => safe(Q, x)), y = 'A queen strikes along rows, columns and diagonals. Two queens share a diagonal when their row distance equals their column distance.';
      if (v === 3) return !fits(Q, n) ? null : { k: 'seq', n: n * n, len: n - k, next: s => { const q = [...Q, ...s.map(i => i % n)]; return range(0, n - 1).filter(x => safe(q, x) && fits([...q, x], n)).map(x => q.length * n + x); }, q: 'Finish the board: one queen in each row, from the top, and none attacks another.', draw: st => board(n, st, Q, null, { from: k + st.sel.length }), slip: 'That square is attacked, or leads into a dead end.', y };
      if (!free.length || free.length > n - 3) return null; return { k: v === 1 ? 'tap' : 'many', n: n * n, a: free.map(x => k * n + x), q: v === 1 ? 'Tap a safe square in the lit row.' : 'Tap **every** safe square in the lit row.', draw: st => board(n, st, Q, k), y };
    });
  } });
  spark({ id: 'reduce', rooms: ['al/bnb', 'al/tsp'], verb: 'Lower bound', v: [2, 3], time: [60, 80], gen(r, v) {
    const n = v + 1, M = range(1, n).map((a, i) => range(1, n).map((b, j) => (i === j ? Infinity : r.int(2, 19)))), R = M.map(x => Math.min(...x)), N = M.map((x, i) => x.map(y => y - R[i])), C = range(0, n - 1).map(j => Math.min(...N.map(x => x[j])));
    return P.num('Branch and bound for the travelling salesman: **reduce** this cost matrix. What is the lower bound?', sum(R) + sum(C), `Row minima ${R.join(' + ')} = ${sum(R)}. Then column minima ${C.join(' + ')} = ${sum(C)}. Every tour leaves and enters each city once, so it costs at least the sum.`, { fig: () => P.grid(M.map(x => x.map(y => (y === Infinity ? '∞' : y)))) });
  } });

  // ---- strings and the rest ----
  const pi = s => { const a = [0]; for (let i = 1, k = 0; i < s.length; i++) { while (k && s[k] !== s[i]) k = a[k - 1]; if (s[k] === s[i]) k++; a.push(k); } return a; };
  const word = (r, n, L = 'ab') => until(() => { const s = Array.from({ length: n }, () => r.pick([...L])).join(''), a = pi(s); return Math.max(...a) >= 2 ? s : null; });
  spark({ id: 'kmp', rooms: ['al/kmp'], verb: 'Prefix function', time: [18, 24, 26], quick: [1], gen(r, v) {
    const s = word(r, [5, 7, 8][v - 1], r.pick(['ab', 'ab', 'abc'])), a = pi(s), i = v === 1 ? s.length - 1 : r.int(3, s.length - (v === 3 ? 2 : 1)), sub = s.slice(0, i + 1), y = a[i] ? `The longest proper prefix of \`${sub}\` that is also its suffix is \`${sub.slice(0, a[i])}\`.` : `No proper prefix of \`${sub}\` is also its suffix.`;
    if (v < 3) return P.pick(r, `What is the prefix function $\\pi$ at the marked letter?`, a[i], [a[i] + 1, a[i - 1], a[i] - 1].filter(x => x >= 0), y, { fig: () => P.strip([...s], null, { idx: 1, hot: k => k === i }) });
    return P.pick(r, `**${i + 1}** letters of the pattern match, and the next one fails. How many of them stay matched when KMP shifts?`, a[i], [a[i] + 1, i, 0, a[i - 1]], `${y} So ${a[i]} letters need not be read again: the text pointer never goes back.`, { fig: () => P.strip([...s], null, { idx: 1, dim: k => k > i }) });
  } });
  spark({ id: 'delta', rooms: ['al/automata'], verb: 'Next state', v: [1, 2], time: [18, 24], quick: true, gen(r, v) {
    const s = word(r, v + 4), q = r.int(1, s.length - 1), c = r.chance(0.65) ? (s[q] === 'a' ? 'b' : 'a') : s[q], t = s.slice(0, q) + c; let k = Math.min(s.length, t.length); while (!t.endsWith(s.slice(0, k))) k--;
    return P.pick(r, `The matching automaton for \`${s}\` is in state **${q}** and reads \`${c}\`. Where does it go?`, k, [q + 1, 0, q, q - 1], `It has now seen \`${t}\`. The longest prefix of the pattern that ends there has length ${k}.`);
  } });
  spark({ id: 'rabin', rooms: ['al/rabinkarp'], verb: 'Rabin-Karp', time: [26, 50, 45], gen(r, v) {
    const q = r.pick([7, 11, 13]);
    if (v === 1) { const p = r.int(100, 999); return P.pick(r, `The pattern is ${p} and $q = ${q}$. What is its hash, $${p} \\bmod ${q}$?`, p % q, [Math.floor(p / q) % 10, (p % q) + 1, (p + 3) % q], `$${p} = ${q} \\cdot ${Math.floor(p / q)} + ${p % q}$.`); }
    if (v === 3) { const w = r.int(100, 999), n = r.int(0, 9), H = 100 % q, a = Math.floor(w / 100), t = w % q, nx = ((w % 100) * 10 + n) % q; return P.num(`$q = ${q}$. The window ${w} has hash ${t}. The digit ${a} leaves on the left and ${n} enters on the right. What is the new hash?`, nx, `$10\\,(t - ${a} \\cdot ${H}) + ${n} \\bmod ${q}$, with $100 \\bmod ${q} = ${H}$. The new window is ${(w % 100) * 10 + n}, and constant work was enough.`); }
    return until(() => { const T = Array.from({ length: 9 }, () => r.int(1, 9)), wins = range(0, 7).map(i => T[i] * 10 + T[i + 1]), p = r.pick(wins), hit = wins.filter(x => x % q === p % q), s = hit.filter(x => x !== p).length; return !s || s > 4 ? null : P.num(`The pattern is **${p}** and $q = ${q}$. How many **spurious hits** appear in this text?`, s, `The hash is ${p % q}. These windows share it: ${hit.join(', ')}. Those that are not ${p} are false alarms, found only by comparing letters.`, { fig: () => P.strip(T) }); });
  } });
  spark({ id: 'strassen', rooms: ['al/strassen'], verb: 'Seven, not eight', v: [1, 2], time: [16, 18], quick: true, gen(r, v) {
    const k = r.int(v, v + 2), n = 2 ** k; if (v === 2 && r.chance(0.4)) return P.pick(r, `Strassen needed **${7 ** k}** multiplications of single numbers. How large were the matrices?`, `$${n} \\times ${n}$`, [`$${2 * n} \\times ${2 * n}$`, `$${n / 2} \\times ${n / 2}$`, '$7 \\times 7$', '$49 \\times 49$'], `$${7 ** k} = 7^{${k}}$: ${k} levels of halving, so $n = 2^{${k}} = ${n}$.`); return P.pick(r, `Strassen multiplies two $${n} \\times ${n}$ matrices, all the way down to single numbers. How many multiplications?`, 7 ** k, [8 ** k, 7 * k, n ** 2, 7 ** (k + 1), 4 ** k], `Each level needs 7 half-size products: $7^{${k}} = ${7 ** k}$. The plain method needs $8^{${k}} = ${8 ** k}$.`);
  } });
  spark({ id: 'walk', rooms: ['al/tspapprox', 'al/approx'], verb: 'Walk around the tree', v: [2], time: 26, gen(r) {
    const N = P.net(r, 7), t = [0], T = []; while (t.length < N.n) { const e = N.E.filter(x => t.includes(x.a) !== t.includes(x.b)).sort((a, b) => a.w - b.w)[0]; T.push(e); t.push(t.includes(e.a) ? e.b : e.a); } N.E = T; const path = [], go = (x, p) => { path.push(x); N.near(x).forEach(e => { if (e.v !== p) go(e.v, x); }); }; go(0, -1);
    return { k: 'seq', n: N.n, path: path.slice(1), names: N.names, q: 'This is the minimum spanning tree. Tap the tour of the 2-approximation: a **preorder walk** from A, earlier letters first.', draw: st => P.netFig(N, st, { plain: 1, cls: i => (i ? st.cls(i) : 'done') }), y: 'Walking around the tree uses every edge twice. Skipping visited cities is never longer when the triangle inequality holds. So the tour is at most twice the best.' };
  } });
})(globalThis.GL);
