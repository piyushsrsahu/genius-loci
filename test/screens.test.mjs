// node test/screens.test.mjs [part,part] : everything outside the night run, through the real screens
// parts: text written papers marking drills blitz saves tuti    PHONE=1 for a phone
import { open } from './chrome.mjs';
const phone = process.env.PHONE, only = process.argv[2] && process.argv[2].split(',');
const size = phone ? { w: 390, h: 844, dpr: 2, touch: true, gl: false } : { w: 1280, h: 800, gl: false };
let bad = 0;
const parts = {};
const START = `await GL.loaded; GL.strict = 1; GL.speed = 40; GL.S.oath = 1; GL.S.calling = GL.S.calling || 'geometer'; GL.S.set.sound = 0; GL.S.set.music = 0; GL.mode = '${phone ? 'touch' : 'mouse'}';
  window.sleep = ms => new Promise(r => setTimeout(r, ms));
  window.until = async (f, ms = 6000) => { const t = performance.now(); while (performance.now() - t < ms) { const x = f(); if (x) return x; await sleep(4); } return null; };
  window.btn = (re, root = document) => [...root.querySelectorAll('button')].find(b => re.test(b.textContent) && !b.disabled && !b.closest('.out'));
  window.press = async (re, root) => { const b = await until(() => btn(re, root || document)); if (!b) throw new Error('no button ' + re + ' on ' + GL.at().id); b.click(); return b; };
  window.out = []; window.want = (ok, name, got) => { if (!ok) out.push(name + (got === undefined ? '' : ': ' + JSON.stringify(got).slice(0, 220))); };
  window.fits = name => { for (const e of document.querySelectorAll('.screen, .modal .sheet')) if (e.scrollWidth > e.clientWidth + 1) { const R = e.getBoundingClientRect().right, d = [...e.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > R + 1 && !x.closest('.claim')).pop(); if (d || !e.querySelector('.claim')) want(false, name + ' is too wide by ' + (e.scrollWidth - e.clientWidth), d && (d.className.baseVal ?? d.className) + ' ' + d.textContent.slice(0, 60)); } };
  window.go = async (id, p = {}, o = {}) => { const same = GL.at().id === id && document.querySelector('.screen'); await until(() => { GL.go(id, p, { cut: true, ...o }); return GL.at().id === id && document.querySelector('.s-' + id) && document.querySelector('.screen') !== same; }); await sleep(10); };`;

// Nothing typed or generated may turn into live HTML
parts.text = `
  GL.strict = 0; for (const [x, y] of [['a \\u0024\\\\foo + 1\\u0024 b', 'foo'], ['\\u0024\\\\frac{1\\u0024', 'frac{1'], ['\\u0024\\\\overset{a}{b} \\\\boxed{7}\\u0024', '7']]) want(GL.rich(x).replace(/<[^>]+>/g, '').includes(y), 'a formula it cannot read is still shown', GL.rich(x));
  const OK = new Set('MATH MROW MI MO MN MFRAC MSQRT MROOT MSUP MSUB MSUBSUP MUNDER MOVER MUNDEROVER MTABLE MTR MTD MTEXT MSPACE MSTYLE MPADDED CODE B STRONG I EM BR WBR SPAN P'.split(' ')), AT = /^(class|display|form|stretchy|fence|separator|width|lspace|rspace|mathvariant|accent|accentunder|displaystyle|scriptlevel|columnalign|columnspacing|rowspacing|columnlines|linethickness|minsize|maxsize|movablelimits|largeop|symmetric)$/;
  const evil = ['<img src=x onerror=alert(1)>', '<script>alert(1)</script>', '<svg onload=alert(1)>', '"><img src=x onerror=alert(1)>', "' onmouseover='x", 'javascript:alert(1)', '&lt;img src=x onerror=1&gt;', '\\u00010\\u0002', '</math><img src=x onerror=1>', '<style>*{display:none}</style>'];
  const wraps = [x => x, x => '\`' + x + '\`', x => '$' + x + '$', x => '$$' + x + '$$', x => '**' + x + '**', x => '*' + x + '*', x => '$\\\\text{' + x + '}$', x => '$\\\\mathrm{' + x + '}$', x => '$\\\\frac{' + x + '}{2}$', x => '$\\\\' + x + '$', x => '[a](' + x + ')', x => '\`**' + x + '$\`$' + x, x => '$\\\\begin{bmatrix}' + x + '\\\\\\\\ 1\\\\end{bmatrix}$', x => '# ' + x + '\\n- ' + x];
  let n = 0;
  for (const e of evil) for (const w of wraps) { n++; const t = document.createElement('template'); let html; try { html = GL.rich(w(e)); } catch (x) { want(false, 'rich threw on ' + w(e), x.message); continue; } t.innerHTML = html; for (const el of t.content.querySelectorAll('*')) { want(OK.has(el.tagName.toUpperCase()), 'a tag got through from ' + w(e), el.outerHTML.slice(0, 90)); for (const a of el.attributes) want(AT.test(a.name), 'an attribute got through from ' + w(e), a.name); } }
  const L = 'abcd<>\\"\\'&$*\`\\\\{}^_ 01=/()[]\\n'; const r = GL.rng('fuzz'); for (let k = 0; k < 6000; k++) { n++; const s = Array.from({ length: r.int(1, 30) }, () => L[r.i(L.length)]).join(''); let html; try { html = GL.rich(s); } catch (x) { want(false, 'rich threw on ' + s, x.message); continue; } const t = document.createElement('template'); t.innerHTML = html; for (const el of t.content.querySelectorAll('*')) { if (!OK.has(el.tagName.toUpperCase())) want(false, 'fuzz let a tag through: ' + s, el.outerHTML.slice(0, 90)); for (const a of el.attributes) if (!AT.test(a.name)) want(false, 'fuzz let an attribute through: ' + s, a.name); } }
  return n + ' hostile texts stay text';`;

// Every written question can be answered right and wrong
for (const [i, name] of ['written1', 'written2', 'written3'].entries()) parts[name] = `
  GL.speed = 4000; let n = 0; document.querySelector('.screen').innerHTML = '<div class="drill"><div class="stagebox"></div></div>'; const box = document.querySelector('.stagebox');
  const ids = GL.roomIds.filter((x, k) => k % 3 === ${i});
  for (const id of ids) for (const [k, s] of (GL.rooms[id].s || []).entries()) for (const ok of [true, false]) {
    n++; const at = id + ' s' + k + ' ' + s.t; let u;
    try { const p = GL.playSpark(box, { room: id, key: 's' + k, v: s.v, s }, { auto: false }); u = GL.nowSpark; ok ? u.solve() : u.flub(); const b = await until(() => box.querySelector('.foot .btn.main'), 1500); if (!b) { want(false, at + (ok ? ' solve' : ' flub') + ' never ends', u.over); GL.nowSpark = null; continue; }
      const R = box.getBoundingClientRect().right + 4, far = [...box.querySelectorAll('.spark *')].find(e => e.getBoundingClientRect().right > R && !e.closest('svg') && !e.closest('pre') && !e.closest('.claim')); if (far) want(false, at + ' too wide', far.className + ' ' + far.textContent.slice(0, 60));
      const h1 = box.querySelector('.verdict').textContent.trim(); want(h1.length > 12, at + ' explains nothing', h1); b.click(); const o = await p; want(o.ok === ok, at + (ok ? ' solve came out wrong' : ' flub came out right'), o); } catch (e) { want(false, at + ' threw', e.message); GL.nowSpark = null; }
  }
  return n + ' answers to written questions';`;

// Sit every past paper from start to end, and a mock for each subject
parts.papers = `
  let n = 0; const sum = [];
  for (const w of GL.wingIds) for (const y of [...new Set(GL.pyqs[w].map(q => q.y)), 'mock']) {
    await go('trials', { wing: w, year: y }); if (GL.S.paper) { GL.S.paper = null; } fits('trials ' + w);
    await press(y === 'mock' ? /^Mixed mock/ : /^Sit /).catch(e => (y === 'mock' ? null : Promise.reject(e))); if (y === 'mock' && GL.at().id !== 'paper' && !await until(() => GL.at().id === 'paper', 400)) continue;
    await until(() => GL.at().id === 'paper' && document.querySelector('.qlist')); fits('paper ' + w + ' ' + y); n++;
    const P = GL.S.paper, qs = P.ids.map(id => GL.pyqs[w][+id.split(':')[1]]), nums = qs.map(q => q.q), S = k => qs.filter(q => q.q.startsWith(k + '('));
    const most = S(1).reduce((a, q) => a + q.m, 0) + S(2).slice(0, 3).reduce((a, q) => a + q.m, 0) + [3, 4, 5, 6, 7].reduce((a, k) => a + (S(k)[0] ? S(k)[0].m : 0), 0);
    want(nums.every(x => /^[1-7]\\([a-j]\\)$/.test(x)) && new Set(nums).size === nums.length, w + ' ' + y + ' question numbers', nums.join(' ')); sum.push(w + ' ' + y + ' ' + most);
    want(document.querySelectorAll('.qrow').length === qs.length, w + ' ' + y + ' rows', document.querySelectorAll('.qrow').length);
    const full = n % 2 === 1; // every other paper is left half done
    for (const [k, q] of qs.entries()) { if (!full && k % 3) continue; const row = [...document.querySelectorAll('.qrow')].find(r => r.querySelector('b').textContent === q.q); row.click(); await until(() => document.querySelector('.traypts'));
      if (k === 1) { await press(/^All questions/); await until(() => document.querySelector('.qlist')); [...document.querySelectorAll('.qrow')].find(r => r.querySelector('b').textContent === q.q).click(); await until(() => document.querySelector('.traypts')); }
      for (const t of q.k) { const h = GL.rich(t), d = document.createElement('div'); d.innerHTML = h; const b = [...document.querySelectorAll('.traypt:not(.used)')].find(x => x.innerHTML === d.innerHTML); if (!b) { want(false, w + ' ' + y + ' ' + q.q + ' has no tray card for', t); continue; } b.click(); }
      if (k < 3) fits('question ' + q.id); await press(/^Hand it in/); await press(/^Back to the paper/); await until(() => document.querySelector('.qlist')); want(P.done[q.id] === q.m, w + ' ' + y + ' ' + q.q + ' perfect answer marked', P.done[q.id] + '/' + q.m); }
    await press(/^Hand in the paper/); const t = (await until(() => document.querySelector('.mid h2'))).textContent; fits('result'); if (full) want(t === most + ' out of ' + most && (most === 70 || (w === 'al' && most === 100)), w + ' ' + y + ' perfect paper gives', t); want(!GL.S.paper, 'the desk is clear', 1);
  }
  want(GL.S.papers.length === Math.min(40, n), 'papers remembered', GL.S.papers.length);
  // time runs out, in the list and while away
  await go('trials', { wing: 'db' }); await press(/^Sit /); await until(() => GL.at().id === 'paper'); GL.S.paper.end = Date.now() - 5; want(await until(() => /out of 70/.test((document.querySelector('.mid h2') || {}).textContent), 3000), 'time up in the list');
  await go('trials', { wing: 'db' }); await press(/^Sit /); await until(() => GL.at().id === 'paper'); await go('home'); GL.S.paper.end = Date.now() - 5; await go('paper'); want(await until(() => /out of 70/.test((document.querySelector('.mid h2') || {}).textContent), 3000), 'time up while away'); await sleep(1100); want(document.querySelector('.clock').textContent === '', 'the clock is gone', document.querySelector('.clock').textContent);
  return n + ' papers sat';`;

// Building, writing, marking by hand, and marking by an examiner that may say anything
parts.marking = `
  const q = GL.pyqs.db.find(x => x.m === 7 && x.k.length >= 5 && x.z.length), each = q.m / q.k.length, near = (a, b) => Math.abs(a - b) < 0.26;
  const openQ = async () => { await go('question', { id: q.id }, { replace: true }); await until(() => document.querySelector('.traypts')); };
  const tap = t => { const d = document.createElement('div'); d.innerHTML = GL.rich(t); [...document.querySelectorAll('.traypt')].find(x => x.innerHTML === d.innerHTML).click(); };
  const got = async () => { await until(() => document.querySelector('.sum.done')); return GL.S.trials[q.id].got; };
  await openQ(); q.k.slice(0, 2).forEach(tap); tap(q.z[0]); await press(/^Hand it in/); let g = await got(); want(near(g, 2 * each - each / 2), 'two right and one wrong', g); want(document.querySelectorAll('.pt.no').length === 1 && document.querySelectorAll('.pt.gap').length === q.k.length - 2, 'pen marks'); fits('marked');
  await openQ(); [...q.k].reverse().forEach(tap); await press(/^Hand it in/); g = await got(); want(g < q.m && g >= q.m - 1.01, 'right points in the wrong order', g);
  await openQ(); await press(/^Read the answer/); want(document.querySelectorAll('.pt').length === q.k.length, 'the model answer'); await press(/^Now build it/); await press(/^Write it/); fits('write'); const ta = document.querySelector('textarea'); ta.value = 'short'; ta.oninput(); await press(/^Have it marked/); want(document.querySelector('textarea'), 'a short answer is not marked');
  await press(/^I wrote it on paper/); await until(() => document.querySelector('.pt.check')); [...document.querySelectorAll('.pt.check')].slice(0, 1)[0].click(); [...document.querySelectorAll('.pt.check')][1].click(); await press(/^Add up my marks/); g = await got(); want(near(g, 2 * each), 'marking myself', g);
  const LONG = 'A long enough answer <img src=x onerror=window.pwned=1> with some words in it.';
  const examiner = async (reply, name, check) => { GL.brain = async () => ({ json: async () => { if (reply instanceof Error) throw reply; return reply; } }); await openQ(); await press(/^Write it/); const a = document.querySelector('textarea'); a.value = LONG; a.oninput(); await press(/^Have it marked/); await check(name); };
  await examiner({ points: q.k.map((k, i) => ({ i, got: i ? 0.5 : 1, why: '<img src=x onerror=window.pwned=1> fine' })), note: '**Good** <img src=x onerror=window.pwned=1>' }, 'an examiner', async nm => { g = await got(); want(near(g, each * (1 + (q.k.length - 1) / 2)), nm, g); want(!document.querySelector('.desk img') && !window.pwned, 'the examiner cannot write HTML'); });
  await examiner({ points: [{ i: '0', got: '1' }, { i: 99, got: 5 }, { i: 1, got: 'lots' }, { i: 2, got: 77 }] }, 'a sloppy examiner', async nm => { g = await got(); want(near(g, 2 * each), nm, g); });
  await examiner({}, 'an empty reply', async nm => { g = await got(); want(g === 0, nm, g); });
  for (const code of ['rate_limited', 'not_granted', 'x']) await examiner(Object.assign(new Error('no'), { code }), 'a failing examiner ' + code, async nm => { want(await until(() => document.querySelector('.pt.check')), nm + ' hands over to me'); });
  GL.brain = async () => null; await openQ(); await press(/^Write it/); const a = document.querySelector('textarea'); a.value = LONG; a.oninput(); await press(/^Have it marked/); want(await until(() => document.querySelector('.pt.check')), 'offline hands over to me');
  want(document.querySelector('.under').textContent.includes('<img') && !document.querySelector('.under img'), 'my own words stay words'); return 'marking: build, write, by hand, by examiner, failures';`;

// Practice rows, floor tests, seals, lamps, search
parts.drills = `
  const play = async f => { let n = 0; for (;;) { const e = await until(() => document.querySelector('.glance .btn.main') || (GL.nowSpark && !GL.nowSpark.over) || document.querySelector('.spark .foot .btn.main') || document.querySelector('.drill .tallys')); if (!e) throw new Error('the drill is stuck'); if (document.querySelector('.drill .tallys')) return n; const g = document.querySelector('.glance .btn.main'); if (g) { g.click(); await until(() => !g.isConnected); continue; } if (GL.nowSpark && !GL.nowSpark.over) { f(n++) ? GL.nowSpark.solve() : GL.nowSpark.flub(); continue; } const b = document.querySelector('.spark .foot .btn.main'); if (b) { b.click(); await until(() => !b.isConnected, 1500); } } };
  const h2 = () => document.querySelector('.drill .mid h2').textContent, big = () => document.querySelector('.drill .tallys b').textContent;
  await go('wing', { wing: 'ai' }); fits('wing'); await press(/^Learn 4 new/); await until(() => GL.at().id === 'drill'); let n = await play(() => true); want(n === 8 && big() === '8 / 8' && h2() === 'Every one of them, lit', 'learn four new', [n, big(), h2()]); fits('drill end'); want(GL.lit('ai').length === 4, 'four rooms lit', GL.lit('ai').length);
  const ids = GL.wings.ai.floors[1].rooms.slice(0, 5); await go('drill', { ids, title: 'x' }); n = await play(k => k > 1); want(n === 7 && big() === '3 / 5' && h2() === 'Brighter than before', 'missed ones come back', [n, big(), h2()]); await press(/^Again/); await until(() => !document.querySelector('.drill .tallys')); n = await play(() => true); want(n === 5, 'again', n); await press(/^Done/);
  await go('wing', { wing: 'ai' }); await press(/^Floor test/); await until(() => GL.at().id === 'drill'); n = await play(k => k > 1); want(h2() === 'The seal is yours' && Object.keys(GL.S.seals).length === 1, 'two misses still pass', [n, h2()]);
  await go('wing', { wing: 'ai' }); want(document.querySelector('.seal'), 'the seal shows'); await go('drill', { ids: GL.wings.db.floors[0].rooms.slice(0, 9), title: 't', test: 2, v: [2, 3], seal: 'db1' }); n = await play(k => k > 2); want(n === 3 && h2() === 'Not tonight' && !GL.S.seals.db1, 'three misses end it', [n, h2()]);
  for (const id of GL.lit()) { GL.S.rooms[id].d -= 9 * 864e5; } await go('lamps'); fits('lamps'); const due = GL.due().length; want(due > 5, 'rooms fade', due); await press(/^Relight/); await until(() => GL.at().id === 'drill'); await play(() => true); want(GL.due().length === Math.max(0, due - 12), 'relit', GL.due().length); await go('lamps'); await press(/^Learn three new/); await until(() => GL.at().id === 'drill'); n = await play(() => true); want(n === 6, 'three new rooms', n);
  for (const [s, id] of [['deadlock', 'db/deadlock'], ['eigen', 'ma/'], ['what is the difference between bfs and dfs', 'a'], ['zzzz', '']]) { const f = GL.search(s); want(id ? f.length && f[0].startsWith(id) : !f.length, 'search ' + s, f.slice(0, 3)); }
  await go('codex'); fits('codex'); for (const t of ['Asked most', 'Fading', 'Unlit', 'Lit', 'Everything']) { await press(new RegExp('^' + t)); await sleep(20); fits('codex ' + t); } want(document.querySelectorAll('.hit').length === 80, 'the codex lists rooms', document.querySelectorAll('.hit').length);
  for (const id of GL.roomIds) { const e = GL.roomSheet(id, () => {}); want(e.textContent.length > 300, id + ' has a page', e.textContent.length); }
  await go('home'); for (const id of GL.roomIds.filter((x, i) => i % ${phone ? 4 : 9} === 0)) { const m = GL.peek(id); fits('room ' + id); m.close(); await until(() => !document.querySelector('.modal')); }
  return 'drills, floor tests, lamps, codex and room pages';`;

parts.blitz = `
  const run = async f => { let n = 0; await go('blitz', {}, { replace: true }); for (;;) { const u = await until(() => document.querySelector('.blitz .tallys') || (GL.nowSpark && !GL.nowSpark.over)); if (!u) throw new Error('blitz is stuck after ' + n); if (document.querySelector('.blitz .tallys')) return n; f(n++) ? GL.nowSpark.solve() : GL.nowSpark.flub(); if (!f(n - 1)) { await sleep(20); fits('blitz miss'); } } };
  let n = await run(k => k < 30); fits('blitz end'); want(n === 33 && GL.S.blitz.best === 30, 'thirty right, three wrong', [n, GL.S.blitz.best]);
  n = await run(k => k === 14 ? false : k < 30); want(n >= 32 && GL.S.blitz.best >= 29, 'a flame comes back after twelve in a row', [n, GL.S.blitz.best]);
  n = await run(() => false); want(n === 3 && GL.S.blitz.best >= 29 && GL.S.blitz.n === 3, 'three wrong', [n, GL.S.blitz]); await press(/^Practise what I missed/); want(await until(() => GL.at().id === 'drill'), 'practise the misses'); await go('home'); return 'Blitz';`;

// Two devices, one memory
parts.saves = `
  const c = x => JSON.parse(JSON.stringify(x)), S = GL.S, D = Date.now(); GL.grade('db/deadlock', true); S.seals.db1 = 5; S.papers.push({ w: 'db', t: 'a', s: 50, d: 1 }); S.trials['db:1'] = { m: 7, got: 6, best: 6, n: 1, d: 10 }; S.run.won = { dusk: 2 }; S.run.top = 900; S.blitz = { best: 9, n: 4 };
  const a = c(S), b = c(S); b.rooms['db/deadlock'].d += 1000; b.rooms['db/deadlock'].lv = 3; b.rooms['al/kmp'] = { s: 1, d: D, n: 1, m: 0, lv: 1, up: '' }; b.seals = { ai2: 7 }; b.papers = [{ w: 'ai', t: 'b', s: 60, d: 2 }, ...b.papers]; b.trials['db:1'] = { m: 7, got: 3, best: 3, n: 2, d: 20 }; b.run.won = { dusk: 1, midnight: 1 }; b.blitz.best = 12; b.upd = a.upd + 5;
  for (const m of [GL.merge(a, b), GL.merge(b, a)]) want(m.rooms['db/deadlock'].lv === 3 && m.rooms['al/kmp'] && m.seals.db1 && m.seals.ai2 && m.papers.map(p => p.d).join() === '1,2' && m.trials['db:1'].got === 3 && m.trials['db:1'].best === 6 && m.run.won.dusk === 2 && m.run.won.midnight === 1 && m.run.top === 900 && m.blitz.best === 12, 'merging two devices', { p: m.papers, t: m.trials, r: m.run, b: m.blitz });
  const wiped = c(a); wiped.wiped = b.upd + 10; wiped.upd = b.upd + 11; wiped.rooms = {}; for (const m of [GL.merge(wiped, b), GL.merge(b, wiped)]) want(!Object.keys(m.rooms).length, 'starting over holds on the other device', Object.keys(m.rooms));
  const old = GL.merge({}, { upd: 3 }); want(old.set && old.run && Array.isArray(old.papers), 'an empty save');
  await go('you'); fits('you'); GL.settings(); await press(/^Move my save/); const t = await until(() => document.querySelector('.savebox')), code = t.value; want(code.length > 200, 'a save code'); await press(/^Close/); await until(() => !document.querySelector('.modal'));
  GL.settings(); await press(/^Start over/); await press(/^Keep my palace/); await until(() => !document.querySelector('.modal')); want(GL.lit().length === 1, 'kept'); GL.settings(); await press(/^Start over/); await press(/^Erase it all/); want(await until(() => GL.at().id === 'oath'), 'a new start'); fits('oath'); want(!GL.lit().length && !S.blitz.best && S.set.sound === 0, 'everything out', S.blitz); [...document.querySelectorAll('.call')][2].click(); await press(/^Become the/); await until(() => GL.at().id === 'home');
  await go('you'); GL.settings(); await press(/^Move my save/); const u = await until(() => document.querySelector('.savebox')); u.value = 'rubbish'; await press(/^Load this code/); await until(() => !document.querySelector('.modal')); want(!GL.lit().length, 'rubbish is refused'); GL.settings(); await press(/^Move my save/); const v = await until(() => document.querySelector('.savebox')); v.value = code; await press(/^Load this code/); want(await until(() => GL.lit().length === 1), 'the code brings it back', GL.lit().length);
  // settings do what they say
  await go('home'); GL.settings(); await press(/^Off$/); want(S.set.timers === 0, 'timers off'); await press(/^Calm$/); want(document.body.classList.contains('calm'), 'calm'); await press(/^Full$/); fits('settings'); const w = [...document.querySelectorAll('.set .chip')]; w[0].click(); want(GL.myWings().length === 5, 'five subjects', GL.myWings()); return 'saves and settings';`;

parts.tuti = `
  await go('home'); let n = 0;
  for (const [i, id] of GL.roomIds.entries()) { if (i % 23) continue; const s = (GL.rooms[id].s || [])[0]; for (const spec of [undefined, { s, room: id }]) { const m = GL.ask(id, spec); const chips = document.querySelectorAll('.modal .names .chip').length; for (let k = 0; k < chips; k++) { document.querySelectorAll('.modal .names .chip')[k].click(); const l = await until(() => { const x = [...document.querySelectorAll('.line.her')].pop(); return x && x.textContent !== '...' && x; }); n++; want(l && l.textContent.length > 25 && !/undefined|NaN|\\[object/.test(l.textContent), id + ' chip ' + k, l && l.textContent); } fits('tuti ' + id); m.close(); await until(() => !document.querySelector('.modal')); } }
  const m = GL.ask(); await press(/^What should I learn/); const inp = document.querySelector('.askrow input'); inp.value = 'explain deadlock <img src=x onerror=1>'; await press(/^Ask$/); await until(() => document.querySelectorAll('.line.her').length === 2 && !/^\\.\\.\\.$/.test([...document.querySelectorAll('.line.her')].pop().textContent)); want(/Deadlock/.test([...document.querySelectorAll('.line.her')].pop().textContent) && !document.querySelector('.talk img'), 'free question', [...document.querySelectorAll('.line.her')].pop().textContent.slice(0, 90)); m.close(); return n + ' offline answers from Tuti';`;

const names = Object.keys(parts).filter(k => !only || only.some(o => k.startsWith(o)));
async function worker() {
  while (names.length) {
    const k = names.shift(), p = await open(size), t = Date.now();
    try { const r = await p.eval(`${START}; try { const did = await (async () => { ${parts[k]} })(); return { did, out, err: GL.errors }; } catch (e) { return { did: 'STOPPED: ' + e.message, out: [...out, 'stopped: ' + e.message], err: GL.errors }; }`);
      const errs = [...new Set([...p.logs, ...r.err])]; bad += r.out.length + errs.length;
      console.log(`${r.out.length + errs.length ? 'LOOK' : 'ok  '} ${r.did} (${((Date.now() - t) / 1000).toFixed(1)} s)`); [...new Set(r.out)].slice(0, 14).forEach(x => console.log('     ' + x)); errs.slice(0, 5).forEach(x => console.log('     error: ' + x));
    } catch (e) { bad++; console.log('LOOK', k, e.message.slice(0, 300)); }
    await p.close();
  }
}
await Promise.all([0, 1, 2, 3].map(worker));
console.log(bad ? `${bad} to look at` : 'every screen does what it says');
process.exit(bad ? 1 : 0);
