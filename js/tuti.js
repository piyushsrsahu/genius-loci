// Tuti, the parrot who has read every book here. Online she thinks with Claude; offline she recites from the palace.
(function (GL) {
  const { h, icon, rich } = GL;
  const ART = `<svg viewBox="0 0 120 120" aria-hidden="true"><path fill="#1c5a43" d="M44 118C30 92 34 56 58 40c8-22 44-22 47 3 1 9-3 15-9 18 4 24-10 44-30 57z"/><path fill="#2f8f63" d="M50 118c-8-24-4-52 14-66 6-22 38-22 40-3 1 8-4 13-11 15 2 22-10 42-28 54z"/><path fill="#46b57f" d="M58 100c-3-20 2-34 14-42 4 14 0 32-14 42z"/><path fill="#dc3f2f" d="M96 40c13-3 20 5 17 19-3-6-9-8-17-7z"/><path fill="#8f2417" d="M98 53c7 0 10 3 9 9-5-1-8-4-9-9z"/><path fill="none" stroke="#1a1410" stroke-width="3" d="M66 62c8 6 20 7 29 2"/><path fill="none" stroke="#f0998a" stroke-width="3" d="M65 66c8 7 21 8 31 2"/><circle cx="86" cy="43" r="6.500" fill="#fff3cc"/><circle cx="87.500" cy="43" r="3.200" fill="#1a1410"/><path fill="none" stroke="#1a1410" stroke-width="1.600" d="M78 34c5-4 12-4 16 0"/></svg>`;
  GL.tutiArt = ART;
  let sample; // undefined until asked, then the function or null
  const brain = async () => { if (sample === undefined) { try { sample = globalThis.claude && claude.use ? await Promise.race([claude.use('sample'), new Promise(r => setTimeout(() => r(null), 9000))]) : null; } catch { sample = null; } } return sample; };
  GL.brain = brain;
  const plain = s => String(s || '').replace(/<[^>]+>/g, '');
  const notes = id => { const r = GL.rooms[id], w = GL.wings[r.wing]; return `Room: ${r.name} (${w.subject}, floor ${r.floor}).\nGist: ${r.g}\nLesson: ${(r.t || []).join('\n')}\nFormulas: ${(r.f || []).join(' ; ')}\nExam answer: ${r.e}\nCommon trap: ${r.w}`; };
  const right = s => (!s ? '' : s.t === 'judge' ? (s.a ? 'True' : 'False') : s.t === 'spot' ? `The wrong line is: ${s.l[s.b]}` : s.t === 'match' ? s.p.map(p => p.join(' = ')).join('; ') : s.t === 'bins' ? Object.entries(s.b).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ') : [].concat(s.a).join(' then '));
  const RULES = `You are Tuti, a witty old parrot in a study game for a third-year computer science student in India (AKTU, B.Tech AI/ML). You explain exactly, with a small concrete example where it helps, and never pad. Under 170 words unless they ask for a full exam answer. Plain paragraphs. You may use **bold** for key terms, \`code\`, and maths as $...$ using only simple TeX (\\frac, \\sqrt, ^, _, \\sum, Greek letters, bmatrix). No headings, no tables, no HTML. If something is uncertain or outside the notes, say so plainly. Never claim a past paper contained something unless the notes say it did.`;

  // Offline: honest recitation from the palace
  function recite(kind, id, text, spec) {
    const r = id && GL.rooms[id], s = spec && spec.s, i = spec && spec.inst;
    if (kind === 'why' && (s || i)) return `${s ? `The answer was: **${right(s)}**\n\n` : ''}${s ? s.y : i.y}${r ? `\n\nThe usual trap here: ${r.w}` : ''}`;
    if (r && kind === 'simple') return `${r.g}\n\n*Picture it:* ${r.h}`;
    if (r && kind === 'example') return (r.t || []).find(t => /\d/.test(t)) || (r.t || [])[1] || r.g;
    if (r && kind === 'exam') return `${r.e}\n\n**The trap:** ${r.w}`;
    if (r && kind === 'link') return [...r.links].map(x => { const b = GL.bridgeOf(id, x); return b ? `**${GL.rooms[x].name}** (${GL.wings[GL.rooms[x].wing].short}): ${b.why}` : ''; }).filter(Boolean).join('\n\n') || 'This room has no bridge to another subject yet. Its neighbours on the same floor are the place to look.';
    const hits = GL.search(text, 3);
    return hits.length ? `I am offline, so I can only recite. These rooms come closest.\n\n${hits.map(x => `**${GL.rooms[x].name}.** ${GL.rooms[x].g}`).join('\n\n')}` : 'I am offline, and nothing in the palace matches that. Try a key term, like *deadlock* or *eigenvalue*.';
  }

  GL.ask = (id, spec) => {
    const r = id && GL.rooms[id], log = [], s = spec && spec.s, inst = spec && spec.inst, talk = h('div.talk', { 'aria-live': 'polite' });
    let ctl = null, busy = false;
    const say = (who, text) => { const p = h(`div.line.${who}`, { html: who === 'me' ? GL.esc(text) : paras(text) }); talk.append(p); p.scrollIntoView({ block: 'nearest' }); return p; };
    const paras = t => String(t).split('```').map((x, i) => (i % 2 ? `<pre class="code">${GL.esc(x.replace(/^[\w+-]*\n/, '').trimEnd())}</pre>` : prose(x))).join('');
    const prose = t => t.replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => `$$${m}$$`).replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => `$${m}$`).trim().split(/\n\s*\n/).filter(Boolean).map(p => `<p>${p.split('\n').map(l => rich(l.replace(/^#+\s*/, '').replace(/^\s*[-*]\s+/, '· '))).join('<br>')}</p>`).join('');
    async function ask(text, kind) {
      if (busy || !text.trim()) return;
      busy = true; GL.snd('tap'); say('me', text); inp.value = '';
      const box = say('her', '...'), b = await brain();
      if (!b) { box.innerHTML = paras(recite(kind, id, text, spec)); busy = false; return; }
      log.push({ role: 'user', content: text });
      const ctx = [RULES, r ? notes(id) : `Most relevant notes from the palace:\n${GL.search(text, 3).map(notes).join('\n\n')}`, s ? `The student just got this question wrong.\nQuestion: ${s.q || (s.c || []).join(' ')}\nRight answer: ${right(s)}\nWhy: ${s.y}` : inst ? `The student just got this puzzle wrong: ${spec.g.name}. Why: ${plain(inst.y)}` : ''].filter(Boolean).join('\n\n');
      ctl = new AbortController();
      try {
        const a = await b([{ role: 'user', content: `${ctx}\n\nTheir message: ${log[0].content}` }, ...log.slice(1)], { cache: false, signal: ctl.signal, onText: ({ text: t }) => { box.innerHTML = paras(t); box.scrollIntoView({ block: 'end' }); } });
        box.innerHTML = paras(a.text); log.push({ role: 'assistant', content: a.text });
      } catch (e) {
        log.pop();
        if (e.code === 'not_granted') sample = null;
        box.innerHTML = paras(e.code === 'rate_limited' ? `Too many questions at once. Give me a minute.\n\n${recite(kind, id, text, spec)}` : recite(kind, id, text, spec));
      }
      busy = false;
    }
    const quick = r ? [[s || inst ? 'Why was I wrong?' : 'Explain it simply', s || inst ? 'why' : 'simple'], ['Give me an example', 'example'], ['How do I write it in the exam?', 'exam'], ['Where else does this idea appear?', 'link']] : [['What should I learn next?', 'next']];
    const inp = h('input.find', { type: 'text', placeholder: r ? `Ask about ${r.name.toLowerCase()}` : 'Ask me anything you are studying', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ask(inp.value); } } });
    const next = () => { const w = GL.myWings().map(x => [x, GL.ready(x)]).sort((a, b) => a[1] - b[1])[0][0], ids = GL.cram(w, 3); say('me', 'What should I learn next?'); say('her', `Your weakest subject right now is **${GL.wings[w].subject}**. These three rooms are worth the most marks there:\n\n${ids.map(x => `**${GL.rooms[x].name}.** ${GL.rooms[x].g}`).join('\n\n')}`); };
    const m = GL.modal({
      cls: 'tuti', body: h('div', null, h('div.beak', null, h('span', { html: ART }), h('div', null, h('h2', null, 'Tuti'), h('p', null, r ? `On ${r.name}.` : 'I have read every book in this palace, and understood most of them.'))), talk,
        h('div.names', { style: { 'justify-content': 'flex-start' } }, quick.map(([t, k]) => h('button.chip', { onclick: () => (k === 'next' ? next() : ask(t, k)) }, t))), h('div.askrow', null, inp, GL.btn('Ask', () => ask(inp.value), 'main'))),
      actions: [{ label: 'Close', cls: 'quiet' }], key: k => k === 'Enter' && document.activeElement === inp,
    });
    m.done.then(() => ctl && ctl.abort());
    if (GL.mode !== 'touch') inp.focus();
    return m;
  };
})(globalThis.GL);
