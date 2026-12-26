// node test/hands.test.mjs [part,part] : the whole game without a mouse. Parts: puzzles written chambers screens keys pad
// Checks that everything you can click can also be focused and reached with the arrows, then plays with real key presses and with a pretend gamepad.
import { open } from './chrome.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null, shots = process.env.SHOTS;
let bad = 0; const say = (id, m) => { bad++; console.log(id.padEnd(16), m); };

// remember who listens for clicks, before any game code runs
const MARK = `{ const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, ...a) { if (t === 'click' && this instanceof Element) this.tapped = 1; return add.call(this, t, ...a); }; }`;
const REACH = `
  window.reach = still => {
    const layer = [...document.querySelectorAll('.modal:not(.out)')].pop() || [...document.querySelectorAll('.over:not(.out)')].pop() || document.querySelector('#stage');
    const name = e => '<' + e.tagName + ' ' + (e.getAttribute('class') || '') + '> ' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30);
    const list = GL.focusables(), lost = [...layer.querySelectorAll('*')].filter(e => e.tapped && !e.matches('.screen') && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !list.includes(e)).map(e => 'cannot be focused: ' + name(e));
    if (still || !list.length) return lost;
    // in a row of buttons, left and right go to the one beside; up and down never jump over a line
    const box = e => e.getBoundingClientRect(), row = (e, f) => { const a = box(e), b = box(f); return Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2; };
    const html = list.filter(e => e instanceof HTMLElement && box(e).top >= 0 && box(e).bottom <= innerHeight);
    const col = (e, f) => { const a = box(e), b = box(f); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > Math.min(a.width, b.width) / 2; };
    for (const e of html) {
      const below = html.filter(f => f !== e && col(e, f) && box(f).top >= box(e).bottom - 1).sort((f, g) => box(f).top - box(g).top)[0];
      if (below) { GL.focus(e); GL.press('ArrowDown'); const n = document.activeElement; if (n !== e && box(n).top > box(below).bottom - 4) lost.push('ArrowDown from ' + name(e) + ' jumps over ' + name(below) + ' to ' + name(n)); }
      const next = html.filter(f => f !== e && f.parentElement === e.parentElement && row(e, f) && box(f).left >= box(e).right - 1).sort((f, g) => box(f).left - box(g).left)[0];
      if (!next || box(next).left - box(e).right > 60) continue;
      for (const [from, k, to] of [[e, 'ArrowRight', next], [next, 'ArrowLeft', e]]) { GL.focus(from); GL.press(k); if (document.activeElement !== to) lost.push(k + ' from ' + name(from) + ' misses ' + name(to) + ' and goes to ' + name(document.activeElement)); }
    }
    const tops = () => [layer, ...layer.querySelectorAll('.screen,.sheet,.stagebox')].map(e => e.scrollTop).join() + (document.activeElement.matches('svg') ? document.activeElement.lastChild.getAttribute('d') : ''), go = k => { const a = document.activeElement; for (let i = 0; i < 40; i++) { const y = tops(); GL.press(k); if (document.activeElement !== a || tops() === y) break; } };
    if (!list.includes(document.activeElement)) GL.press('ArrowDown');
    const seen = new Set([document.activeElement]), todo = [document.activeElement];
    while (todo.length && seen.size < 90) { const e = todo.pop(); for (const k of ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) { GL.focus(e); go(k); const n = document.activeElement; if (!seen.has(n)) { seen.add(n); todo.push(n); } } }
    return seen.size >= 90 ? lost : [...lost, ...list.filter(e => !seen.has(e)).map(e => 'the arrows never get to: ' + name(e))];
  }; GL.S.set.calm = 1; GL.mode = 'keys'; document.documentElement.dataset.input = 'keys'; return 1`;

async function start(o = {}) {
  const p = await open({ w: 1280, h: 800, gl: false, url: 'about:blank', ...o });
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: MARK }); await p.go(p.home);
  await p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 8; GL.S.oath = 1; GL.S.calling = 'oracle'; GL.S.set.sound = 0; GL.S.set.music = 0; GL.S.set.timers = 0;
    GL.screen('testing', host => { const box = GL.h('div.setup'); host.append(box); GL.testBox = box; }); return 1`);
  await p.eval(REACH);
  return p;
}
const done = async (p, id) => { const e = [...p.logs, ...await p.eval('GL.errors')]; if (e.length) say(id, [...new Set(e)].slice(0, 5).join('\n')); await p.close(); };

const PARTS = {
  async puzzles() {
    let list; const work = async () => {
      const p = await start(); await p.eval(`GL.go('testing', {}, { cut: true }); return 1`);
      list = list || await p.eval('Object.values(GL.gens).flatMap(g => (g.v || [1, 2, 3]).map(v => [g.id, v]))'); const n = list.length;
      for (let g; (g = list.shift());) for (const m of await p.eval(`const [id, v] = ${JSON.stringify(g)}, g = GL.gens[id], room = g.rooms[0], inst = g.gen(GL.rng('hands${process.env.SEED || ''}' + id + v), v, room); GL.playSpark(GL.testBox, { room, key: 'x', v, g, inst }, { auto: false });
        const at = document.activeElement, first = GL.testBox.contains(at) ? [] : ['nothing is focused at the start']; return [...first, ...reach(inst.k === 'judge')]`).catch(e => ['THREW ' + e.message.split('\n')[0]])) say(`${g[0]} ${g[1]}`, m);
      await done(p, 'puzzles'); return n;
    };
    const [n] = await Promise.all([work(), work()]); console.log(`${n} puzzle levels looked at`);
  },
  async written() {
    const p = await start(); await p.eval(`GL.go('testing', {}, { cut: true }); return 1`);
    for (const m of await p.eval(`const out = [], n = {}; for (const id of GL.roomIds) for (const s of GL.rooms[id].s) { if ((n[s.t] = (n[s.t] || 0) + 1) > 60) continue; GL.playSpark(GL.testBox, { room: id, key: 'x', v: s.v, s }, { auto: false }); if (!GL.testBox.contains(document.activeElement)) out.push([s.t, 'nothing is focused at the start']); for (const m of reach(s.t === 'judge')) out.push([s.t, m]); } return out`)) say(...m);
    // after a miss, both buttons work: go on, and why was I wrong
    for (const m of await p.eval(`const out = [], id = GL.roomIds[0], s = GL.rooms[id].s.find(s => s.t === 'pick'); let asked = 0, r = null; GL.playSpark(GL.testBox, { room: id, key: 'x', v: 1, s }, { auto: false, tools: () => GL.h('button.btn', { onclick: () => asked++ }, 'Why') }).then(x => (r = x)); GL.nowSpark.flub(); await GL.wait(300);
      if (document.activeElement !== GL.$('.foot .btn.main')) out.push('Continue is not focused'); GL.press('ArrowRight'); const b = document.activeElement; if (b.textContent !== 'Why') out.push('no way to the second button'); if (GL.press('Enter')) out.push('Enter on the second button goes on instead'); GL.press('ArrowLeft'); GL.press('Enter'); await GL.wait(100); if (!r) out.push('Enter does not go on'); return out`)) say('answered', m);
    await done(p, 'written'); console.log('written questions looked at');
  },
  async chambers() {
    let list; const work = async () => {
      const p = await start(); list = list || await p.eval('GL.chambers.flatMap(c => c.levels.map((l, i) => [c.id, i]))'); const n = list.length;
      for (let c; (c = list.shift());) {
        await p.eval(`document.querySelectorAll('.modal').forEach(m => m.remove()); GL.go('level', { id: '${c[0]}', i: ${c[1]} }, { cut: true }); return 1`); await p.sleep(90);
        for (const m of await p.eval(`GL.$$('.modal').forEach(m => m.remove()); return reach(${/court|eigenlens|nimbus/.test(c[0])})`).catch(e => ['THREW ' + e.message.split('\n')[0]])) say(`${c[0]} ${c[1] + 1}`, m);
      }
      await done(p, 'chambers'); return n;
    };
    const [n] = await Promise.all([work(), work()]); console.log(`${n} chamber levels looked at`);
  },
  async screens() {
    const p = await start();
    await p.eval(`const now = Date.now(); GL.roomIds.slice(0, 120).forEach((id, i) => { GL.S.rooms[id] = { n: 3, h: 20, t: now - i * 36e5, l: i }; }); GL.S.run.live = GL.newRun({ calling: 'oracle', tier: 'dusk', wings: GL.wingIds, seed: 4 }); return 1`);
    const at = async (name, js, o = {}) => { await p.eval(`GL.$$('.modal').forEach(m => m.remove()); ${js}; return 1`); await p.sleep(o.ms || 160); for (const m of await p.eval(`return reach(${!!o.still})`).catch(e => ['THREW ' + e.message.split('\n')[0]])) say(name, m); };
    for (const s of ['home', 'oath', 'night', 'wings', 'lamps', 'codex', 'trials', 'chambers', 'you', 'paper']) await at(s, `GL.go('${s}', {}, { cut: true })`);
    await at('wing', `GL.go('wing', { wing: 'ma' }, { cut: true })`); await at('chamber', `GL.go('chamber', { id: GL.chambers[2].id }, { cut: true })`); await at('question', `GL.go('question', { id: GL.pyqs.db[0].id }, { cut: true })`);
    await at('room page', `GL.go('home', {}, { cut: true }); GL.peek(GL.roomIds[30])`); await at('settings', `GL.settings()`); await at('Tuti', `GL.ask(GL.roomIds[9])`);
    await at('doors', `GL.go('run', {}, { cut: true })`); await at('table', `GL.S.seen.table = 1; GL.startDoor(GL.S.run.live, { r: ['lens'] }); GL.go('run', {}, { cut: true })`, { ms: 700 });
    await done(p, 'screens'); console.log('screens looked at');
  },
  keys: () => play('keys'), pad: () => play('pad'),
};

// one hand on the keyboard (real events) or on a gamepad (a pretend one), from the title to the end of the first floor
async function play(by) {
  const p = await open({ w: 1280, h: 800 });
  await p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 6; GL.S.set.sound = 0; GL.S.set.music = 0; GL.S.set.timers = 0; GL.S.set.calm = 1;
    if ('${by}' === 'pad') { const b = Array.from({ length: 17 }, () => ({ pressed: false })); window.pad = { axes: [0, 0, 0, 0], buttons: b }; navigator.getGamepads = () => [window.pad]; dispatchEvent(new Event('gamepadconnected')); }
    window.sees = () => { const e = document.activeElement, m = GL.$$('.modal:not(.out)').pop(), run = GL.S.run.live, at = GL.nowRun, u = GL.nowSpark; return { scr: GL.at() && GL.at().id, modal: m && (GL.$('h2', m) || {}).textContent, glance: !!GL.$('.over .glance'), ask: !!u && !u.over, over: !!u && u.over, phase: run && run.phase, busy: at && at.busy, floor: run && run.floor, door: run && run.door, dawn: !!GL.$('.tallys'), hand: run && (run.hand || []).length, picks: GL.$$('.hand .picked, .hand .on').length, focus: e === document.body ? '' : (e.className.baseVal ?? e.className) + ' ' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40) }; };
    // which arrow brings the focus closer to the wanted thing
    window.toward = sel => { const l = GL.focusables(), t = typeof sel === 'string' ? l.find(e => e.matches(sel)) : l[sel % l.length], a = document.activeElement; if (!t) return 'none'; if (t === a) return 'here'; if (!l.includes(a)) return 'ArrowDown'; const A = a.getBoundingClientRect(), B = t.getBoundingClientRect(), dx = B.left + B.width / 2 - A.left - A.width / 2, dy = B.top + B.height / 2 - A.top - A.height / 2; return Math.abs(dy) > 14 && (Math.abs(dy) * 1.4 > Math.abs(dx) || Math.random() < 0.3) ? (dy > 0 ? 'ArrowDown' : 'ArrowUp') : dx > 0 ? 'ArrowRight' : 'ArrowLeft'; }; return 1`);
  const PAD = { Enter: 0, Escape: 1, r: 2, l: 3, ArrowUp: 12, ArrowDown: 13, ArrowLeft: 14, ArrowRight: 15 };
  let presses = 0; const press = async k => { presses++; if (by === 'keys') await p.key(k); else await p.eval(`const b = pad.buttons[${PAD[k]}], f = () => new Promise(r => requestAnimationFrame(r)); b.pressed = true; await f(); await f(); b.pressed = false; await f(); await f(); return 1`); };
  const walk = async (sel, what) => { for (let i = 0; i < 60; i++) { const d = await p.eval(`return toward(${JSON.stringify(sel)})`); if (d === 'here') { await press('Enter'); return true; } if (d === 'none') { await p.sleep(60); continue; } await press(d); } say(by, `cannot walk to ${what || sel}: focus on ${(await p.eval('return sees()')).focus}`); return false; };
  const until = async (js, what, ms = 6000) => { for (let t = 0; t < ms; t += 40) { if (await p.eval(`return !!(${js})`)) return true; await p.sleep(40); } say(by, 'waited for ' + what + ': ' + JSON.stringify(await p.eval('return sees()'))); return false; };
  await p.sleep(400); await press('Enter'); await until(`GL.at().id === 'oath'`, 'the oath');
  await walk('.call:nth-child(4)'); await walk('.btn.main'); await until(`GL.at().id === 'home'`, 'home'); await until(`document.activeElement.closest('.menu')`, 'a focused menu');
  await walk('.menu button:nth-child(4)', 'Palace'); await until(`GL.at().id === 'wings'`, 'the palace'); await walk('.wingc:nth-child(2)'); await until(`GL.at().id === 'wing'`, 'a wing'); await walk('.win', 'a window'); await until(`GL.$('.modal')`, 'a room page'); if (shots) await p.shot(`${shots}/${by}-room.jpg`);
  for (const s of ['wing', 'wings', 'home']) { await press('Escape'); await until(`!GL.$('.modal:not(.out)') && GL.at().id === '${s}'`, 'back to ' + s); await p.sleep(80); }
  await walk('.menu button:nth-child(1)', 'Night Run'); await until(`GL.at().id === 'night'`, 'the night screen'); await walk('.btn.main'); await until(`GL.nowRun`, 'the run');
  let idle = 0, played = 0, asked = 0, last = '', shot = 0;
  for (let i = 0; i < 1500; i++) {
    const s = await p.eval('return sees()'), key = JSON.stringify({ ...s, focus: '' }); idle = key === last ? idle + 1 : 0; last = key;
    if (idle > 90) { say(by, 'stuck: ' + key); break; }
    if (s.dawn || s.floor > 1) break;
    if (s.modal) { await p.sleep(60); await press('Enter'); await p.sleep(60); continue; }
    if (s.ask) { // every third question is really answered with arrows and presses, right or wrong
      if (asked++ % 3) { await p.eval('GL.nowSpark.solve(); return 1'); await p.sleep(60); continue; }
      if (shots && shot++ < 6) await p.shot(`${shots}/${by}-ask-${shot}.jpg`);
      const open = () => p.eval('return !!GL.nowSpark && !GL.nowSpark.over');
      if (await p.eval(`return !!GL.$('.arena .pad')`)) { for (let k = 0; k < 2 && await open(); k++) { if (by === 'keys' && k) { await p.key('8'); await press('Enter'); } else { await walk('.pad .k:nth-child(6)', 'the 5 key'); if (await p.eval(`return GL.$('.numout b').textContent`) !== '5') say(by, 'the 5 was not typed'); await walk('.pad .k.go', 'Check'); } } }
      else if (await p.eval(`return !!GL.$('.arena .step')`)) for (let k = 0; k < 12 && await open(); k++) await walk('.step:not(.on):not(.in):not(.done)', 'a step');
      else if (await p.eval(`return !!GL.$('.t-fill .tile')`)) for (let k = 0; k < 12 && await open(); k++) await walk('.t-fill .tile:not([disabled]):not(.used):not(.gone)', 'a word');
      for (let k = 0; k < 160 && (await p.eval('return !!GL.nowSpark && !GL.nowSpark.over')); k++) { await press(['ArrowDown', 'Enter', 'ArrowRight', 'Enter', 'ArrowDown', 'ArrowLeft', 'Enter', 'ArrowUp'][(k * 5 + i) % 8]); if (k === 159) say(by, 'could not finish: ' + await p.eval(`return GL.$('.spark').className + ' ' + GL.$('.ask, .claim').textContent.slice(0, 90)`)); }
      continue;
    }
    if (s.glance || s.over) { await press('Enter'); await p.sleep(50); continue; }
    if (s.busy || s.phase === undefined) { await p.sleep(50); continue; }
    if (s.phase === 'play') { if (by === 'keys') for (const k of ['1', '2', '3']) await p.key(k); else { for (const n of [1, 3]) await walk(`.hand .card:nth-child(${n})`, 'a card'); if (shots && !played) await p.shot(`${shots}/pad-table.jpg`); } played++; await press('l'); await p.sleep(80); continue; }
    if (s.phase === 'choose') { await walk('.door', 'a door'); await p.sleep(120); continue; }
    if (s.phase === 'reward') { await walk(await p.eval(`return GL.$('.offers button') ? '.offers button' : GL.$('.offers .card') ? '.offers .card' : '.stagebox .btn'`), 'a reward'); await p.sleep(120); continue; }
    if (s.phase === 'shop') { await walk('.stagebox > .mid > .btn.main', 'the way out of the bazaar'); await p.sleep(120); continue; }
    await p.sleep(50);
  }
  const s = await p.eval('return sees()'); if (!(s.dawn || s.floor > 1)) say(by, 'did not finish the floor: ' + JSON.stringify(s));
  await done(p, by); console.log(`${by}: ${presses} presses, ${played} lightings, ${asked} questions, floor 1 ${s.dawn ? 'lost' : 'climbed'}`);
}
await Promise.all(Object.keys(PARTS).filter(k => !only || only.includes(k)).map(k => PARTS[k]().catch(e => say(k, 'THREW ' + e.stack.split('\n').slice(0, 4).join(' ')))));
console.log(bad ? `${bad} to look at` : 'everything can be played without a mouse');
process.exit(bad ? 1 : 0);
