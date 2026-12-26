// node test/night.test.mjs : a bot plays whole nights through the real buttons, and reloads the page now and then
// N=nights per browser, SEED=other nights, ACC=share of sparks it solves, TIER=dusk|midnight|eclipse|horizon, PHONE=1, SHOTS=dir for one picture of every kind of screen
import { open } from './chrome.mjs';
const { SHOTS: shots, PHONE: phone } = process.env, N = +(process.env.N || 1), SEED = +(process.env.SEED || 0), ACC = (process.env.ACC || '0.95,0.8,0.5').split(','), TIER = (process.env.TIER || 'dusk,midnight,eclipse').split(',');
const seen = new Set(), notes = []; let bad = 0;
const say = m => { if (!notes.includes(m)) { notes.push(m); bad++; console.log(m); } };

const BOT = `
  GL.look = () => { // a short name for the screen in front, for the pictures
    const m = GL.$$('.modal:not(.out)').pop(), run = GL.S.run.live, h2 = e => ((e && GL.$('h2', e)) || {}).textContent || '';
    if (m) return 'modal ' + h2(m); if (GL.$('.glance')) return 'glance'; if (GL.nowSpark) return ''; if (GL.$('.tallys')) return 'dawn ' + h2(GL.$('.screen')); if (!run || !GL.nowRun || GL.nowRun.busy) return '';
    return run.phase === 'play' ? 'table ' + (run.guard ? 'guardian' : run.curse ? 'curse' : 'door') : run.phase + ' ' + (h2(GL.$('.stagebox')).replace(/: .*/, '') || 'x');
  };
  GL.bot = (acc, seed) => {
    const r = GL.rng('bot' + seed), $ = GL.$, $$ = GL.$$, click = e => { if (!e) return 0; e.click(); return 1; }, any = l => l.length ? click(r.pick(l)) : 0;
    const wide = () => { const s = [...document.querySelectorAll('.screen, .stagebox, .over, .modal .sheet')].find(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !/hidden|clip/.test(getComputedStyle(e).overflowX)); if (!s) return ''; const R = s.getBoundingClientRect().right, d = [...s.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > R + 1).pop(); return s.className + ' +' + (s.scrollWidth - s.clientWidth) + (d ? ' by ' + d.tagName + '.' + (d.className.baseVal ?? d.className) + ' ' + (d.closest('p,button,div') || d).textContent.slice(0, 90) : ''); };
    const best = run => { const H = run.hand.filter(i => !(run.hid || []).includes(i)), L = H.length ? H : run.hand; let top = null; const go = (s, k) => { if (s.length) { const c = s.map(i => GL.cardOf(run, i)), f = GL.figure(run, c), v = f.lum * f.foc * (1 + s.length * 0.2); if (!top || v > top.v) top = { v, s: s.slice() }; } if (s.length < 3) for (let j = k; j < L.length; j++) go([...s, L[j]], j + 1); }; go([], 0); return top; };
    let polished = 0, lit = null;
    return () => { // one step; says what it saw
      const m = $$('.modal:not(.out)').pop(), run = GL.S.run.live, at = GL.nowRun, scr = $('.screen');
      const out = (kind, act) => { const w = wide(); return { kind, w, act: act ? act() : 0 }; };
      if (m) { const t = ($('h2', m) || {}).textContent || '?'; return out('modal ' + t, () => click($('[data-first]', m) || $('button', m))); }
      if ($('.glance')) return out('glance', () => click($('.glance .btn.main')));
      const u = GL.nowSpark; if (u && !u.over) return out('spark', () => { r.chance(acc) ? u.solve() : u.flub(); return 1; });
      if ($('.over .foot .btn.main')) return out('verdict', () => click($('.over .foot .btn.main')));
      if (!at) return out($('.tallys') ? 'dawn' : 'other');
      if (at.busy || !run) return { kind: '', w: '', act: 0 };
      if (lit && run.phase === 'play' && run.used === lit.used + 1 && run.floor * 3 + run.door === lit.door) { // the lit cards are gone and new ones came
        const l = lit; lit = null; const back = l.s.filter(i => run.hand.includes(i)), want = Math.min(GL.handSize(run), run.deck.length);
        if (back.length && l.deck > want + 3) return { kind: 'LIT CARD STILL IN HAND', w: '', act: 0 };
        if (run.hand.length !== want || new Set(run.hand).size !== run.hand.length) return { kind: 'HAND OF ' + run.hand.length + ', NOT ' + want, w: '', act: 0 };
      } else if (lit && !at.busy) lit = null;
      if (run.phase === 'play') { if (run.oils.length && r.chance(0.3)) return out('use oil', () => { click($('.oil')); return 1; }); const b = best(run); if (!b) return { kind: 'EMPTY HAND', w: '', act: 0 }; if (run.redraws && b.v < 120 && r.chance(0.6)) return out('table redraw', () => { run.hand.filter(i => !b.s.includes(i)).slice(0, 3).forEach(at.pick); at.redraw(); return 1; }); return out('table', () => { b.s.forEach(at.pick); lit = { s: b.s, n: run.hand.length, used: run.used, door: run.floor * 3 + run.door, deck: run.deck.length }; at.light(); return 1; }); }
      if (run.phase === 'choose') return out('doors', () => any($$('.door')));
      const title = ($('.stagebox h2') || {}).textContent || '';
      if (run.phase === 'reward') return out('reward ' + title, () => { const l = [...$$('.offers button'), ...$$('.offers .card')].filter(e => !e.disabled); return l.length && r.chance(0.9) ? any(l) : click($('.stagebox .btn.main') || $('.stagebox .btn')); });
      if (run.phase === 'shop') { const l = $$('.offer:not(.sold):not(.dear) button'), extra = $$('.shop ~ .names .btn'); if (!$('.shop')) return out('shop ' + title, () => { const c = $$('.stagebox .card'); return c.length && r.chance(0.8) ? any(c) : click($$('.stagebox .btn').pop()); }); if (polished++ < 60 && r.chance(0.7) && (l.length || extra.length)) return out('shop', () => (l.length && r.chance(0.75) ? any(l) : any(extra))); return out('shop', () => click($('.stagebox > .mid > .btn.main'))); }
      return { kind: 'LOST in ' + run.phase, w: '', act: 0 };
    };
  }; return 1`;

async function worker(w) {
  const p = await open(phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1280, h: 800 });
  const setup = () => p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 9; GL.S.oath = 1; GL.S.set.sound = 0; GL.S.set.music = 0; GL.S.calling = GL.S.calling || Object.keys(GL.CALL)[${w}]; ${BOT}`);
  await setup();
  for (let n = 0; n < N; n++) {
    const tier = TIER[(w + n) % TIER.length], acc = +ACC[(w + n) % ACC.length], call = (w * 2 + n) % 6;
    await p.eval(`GL.S.run.live = GL.newRun({ calling: Object.keys(GL.CALL)[${call}], tier: '${tier}', wings: GL.wingIds, seed: ${1000 * w + n + 7 + SEED * 31} }); GL.S.run.n++; GL.go('run', {}, { replace: true, cut: true }); GL.step = GL.bot(${acc}, ${w * 100 + n + SEED * 7}); return 1`);
    let idle = 0, steps = 0, reloads = 0, end = '', last = '';
    for (; steps < 4000; steps++) {
      let s; if (shots) { const k = await p.eval('GL.look()').catch(() => ''); if (k && !seen.has(k)) { seen.add(k); await p.eval('GL.speed = 1; return 1'); await p.sleep(700); await p.shot(`${shots}/${phone ? 'm-' : ''}n-${k.replace(/[^a-z0-9]+/gi, '-').slice(0, 44)}.jpg`); await p.eval('GL.speed = 9; return 1'); } }
      try { s = await p.eval('GL.step()'); } catch (e) { say(`${tier} THREW after ${last}: ${e.message.split('\n').slice(0, 3).join(' ')}`); break; }
      if (s.w) say(`too wide: ${s.kind}: ${s.w}`);
      if (/^(LOST|EMPTY|LIT|HAND)/.test(s.kind)) { say(`${tier}: ${s.kind}, after ${last}`); break; }
      if (s.kind) last = s.kind;
      if (s.kind === 'dawn') { end = 'dawn'; break; }
      idle = s.act ? 0 : idle + 1;
      if (idle > 260) { say(`${tier}: stuck after ${last}: ${await p.eval('return JSON.stringify({ phase: GL.S.run.live && GL.S.run.live.phase, busy: GL.nowRun && GL.nowRun.busy, over: !!GL.$(".over"), spark: !!GL.nowSpark })')}`); break; }
      if (s.act && reloads < 3 && steps > 25 && steps % 97 === 0 && await p.eval('return !GL.nowRun || !GL.nowRun.busy || !!GL.nowSpark && !GL.nowSpark.over')) { // the player closes the tab in the middle of things
        reloads++; const before = await p.eval(`GL.save(true); const r = GL.S.run.live; return r && JSON.stringify([r.floor, r.door, r.coins, r.flames, r.score, r.lenses.length, r.deck.length])`);
        await p.go(p.home); await setup(); const after = await p.eval(`const r = GL.S.run.live; return r && JSON.stringify([r.floor, r.door, r.coins, r.flames, r.score, r.lenses.length, r.deck.length])`);
        if (before && before !== after) say(`reload changed the night after ${last}: ${before} became ${after}`);
        if (after) await p.eval(`GL.go('run', {}, { replace: true, cut: true }); GL.step = GL.bot(${acc}, ${w * 100 + n + 50 + SEED * 7}); return 1`); else { end = 'over at reload'; break; }
      }
      await p.sleep(s.act ? 12 : 25);
    }
    if (end === 'dawn') console.log(tier.padEnd(9), `solves ${acc}`.padEnd(12), await p.eval(`const t = [...document.querySelectorAll('.tallys b')].map(b => b.textContent); return document.querySelector('.screen h2').textContent + ': ' + t.join(', ') + ' (doors, sparks, rooms, best, minutes)'`), `${steps} steps, ${reloads} reloads`);
    else if (end) console.log(tier, end); else if (steps >= 4000) say(`${tier}: never ended, last ${last}`);
  }
  const errs = [...p.logs, ...await p.eval('GL.errors')]; if (errs.length) say([...new Set(errs)].slice(0, 6).join('\n'));
  await p.close();
}

// Closing the game at the worst moments
async function awkward() {
  const p = await open(phone ? { w: 390, h: 844, dpr: 2, touch: true, gl: false } : { w: 1280, h: 800, gl: false });
  const setup = () => p.eval(`await GL.loaded; GL.strict = 1; GL.speed = 9; GL.S.oath = 1; GL.S.seen.table = 1; GL.S.set.sound = 0; GL.S.set.music = 0; ${BOT}`);
  const until = async (js, ms = 9000) => { for (let t = 0; t < ms; t += 25) { if (await p.eval(`return !!(${js})`)) return true; await p.sleep(25); } return false; };
  const state = () => p.eval(`const r = GL.S.run.live; return r && { phase: r.phase, flames: r.flames, coins: r.coins, used: r.used, hand: r.hand.length, want: Math.min(GL.handSize(r), r.deck.length), doors: r.doors || 0, score: r.score }`);
  const night = tweak => p.eval(`GL.speed = 9; const c = 'cartographer' in GL.CALL ? 'cartographer' : Object.keys(GL.CALL).find(k => k !== 'archivist'); GL.S.calling = c; const r = GL.S.run.live = GL.newRun({ calling: c, tier: 'midnight', wings: GL.wingIds, seed: 5 }); GL.startDoor(r, { r: ['coins'] }); ${tweak}; GL.go('run', {}, { replace: true, cut: true }); return 1`);
  const lightOne = async ok => { if (!await until('GL.nowRun && !GL.nowRun.busy && GL.$(".hand .card")')) return say('awkward: the table never opened'); await p.eval('GL.nowRun.pick(GL.S.run.live.hand[0]); GL.nowRun.light(); return 1'); await until('GL.$(".glance .btn.main") || GL.nowSpark'); await p.eval('const g = GL.$(".glance .btn.main"); if (g) g.click(); return 1'); await until('GL.nowSpark && !GL.nowSpark.over'); await p.eval(`GL.nowSpark.${ok ? 'solve' : 'flub'}(); const next = () => GL.$(".over .foot .btn.main"); for (let i = 0; i < 1500 && !next(); i++) await new Promise(r => setTimeout(r, 5)); GL.speed = 1; const n = GL.S.run.live.used; next().click(); while (GL.S.run.live && GL.S.run.live.used === n && !GL.S.run.live.fell) await new Promise(r => setTimeout(r, 5)); return 1`); };
  const reopen = async () => { await p.eval('GL.save(true); return 1'); await p.go(p.home); await setup(); await p.eval(`GL.go('run', {}, { replace: true, cut: true }); return 1`); await p.sleep(500); };
  const want = (name, ok, got) => { if (!ok) say(`awkward: ${name}: ${JSON.stringify(got)}`); };
  await setup();
  await night('r.target = 1; r.coins = 0'); await lightOne(true); await reopen(); let s = await state();
  want('closed while winning', s.phase === 'reward' && s.doors === 1 && s.coins > 0 && s.coins < 12, s);
  await p.eval(`const b = GL.$('.stagebox .btn.main'); GL.go('run', {}, { replace: true, cut: true }); return 1`); await p.sleep(400); let t = await state(); want('nine coins only once', t.coins === s.coins, [s, t]);
  await p.eval(`GL.$('.stagebox .btn.main').click(); return 1`); await p.sleep(200); t = await state(); want('nine coins taken', t.coins === s.coins + 9 && t.phase === 'choose', [s, t]);
  await night('r.target = 1e6'); await lightOne(true); await reopen(); s = await state(); want('closed while the light was counting', s.phase === 'play' && s.used === 1 && s.hand === s.want, s);
  await night('r.target = 1e6; r.used = GL.lightings(r) - 1'); await lightOne(false); await until('GL.S.run.live.fell'); await reopen(); s = await state(); want('closed while losing a door', s.flames === 2, s);
  want('the door holds after reopening', await until(`(GL.$('.modal h2') || {}).textContent === 'The door holds'`), s); await p.eval(`GL.$('.modal .btn').click(); return 1`); await p.sleep(400); s = await state(); want('a fresh try', s.phase === 'play' && s.used === 0 && s.flames === 2 && s.hand === s.want, s);
  await night('r.target = 1e6; r.used = GL.lightings(r); r.flames = 0; r.fell = true'); want('the last flame ends the night', await until(`GL.$('.tallys')`), await state());
  await night('r.target = 1e6'); await until('GL.nowRun && !GL.nowRun.busy && GL.$(".hand .card")'); await p.eval('GL.nowRun.pick(GL.S.run.live.hand[0]); GL.nowRun.light(); return 1'); await until('GL.$(".glance .btn.main") || GL.nowSpark'); await p.eval('const g = GL.$(".glance .btn.main"); if (g) g.click(); return 1'); await until('GL.nowSpark'); await p.eval(`GL.home(); GL.toast('hello'); return 1`); want('a toast after walking out of a question', await until(`!GL.nowSpark && [...document.querySelectorAll('.toast')].some(t => /hello/.test(t.textContent))`, 3000), 0);
  await night(`r.phase = 'shop'; r.door = 2; r.coins = 9; r.shop = { items: GL.stock(r), cost: 2, taught: false }`); await p.sleep(300);
  const free = `[...document.querySelectorAll('.names .btn')].find(b => /free/.test(b.textContent))`;
  await p.eval(`${free}.click(); return 1`); await p.sleep(100); const a = await p.eval('return GL.S.run.live.shop.offer.join()'); await p.eval(`[...document.querySelectorAll('.stagebox .btn')].pop().click(); return 1`); await p.sleep(100);
  want('the free room is still there after going back', await p.eval(`return !!${free}`), 0); await p.eval(`${free}.click(); return 1`); await p.sleep(400); want('the same rooms on offer', a === await p.eval('return GL.S.run.live.shop.offer.join()'), a);
  await p.eval(`GL.$('.stagebox .card').click(); return 1`); await until('GL.$(".glance .btn.main")'); await p.eval('GL.$(".glance .btn.main").click(); return 1'); await p.sleep(200); want('only one free room', await p.eval(`return !${free} && GL.S.run.live.phase === 'shop'`), 0);
  const errs = [...p.logs, ...await p.eval('GL.errors')]; if (errs.length) say('awkward: ' + [...new Set(errs)].slice(0, 6).join('\n'));
  await p.close(); console.log('closing at awkward moments: done');
}
await Promise.all([...[0, 1, 2].map(worker), awkward()]);
console.log(bad ? `${bad} to look at` : 'every night can be played to its end');
process.exit(bad ? 1 : 0);
