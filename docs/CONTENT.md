# Writing content for Genius Loci

Genius Loci is a game that teaches a third-year CSE (AI/ML) student everything in their semester. The world is a memory palace orbiting a black hole. Each **room** is one concept. The player meets a room, learns it from a few short lines and a picture, then plays fast **sparks** (small challenges) about it, for weeks, in many game modes. The player will sit AKTU exams (70 marks: 2-mark and 7-mark questions), so exam use matters as much as delight.

The room ids and names are fixed in `js/plan.js`. You fill them in. You never add, rename or skip a room.

## Voice

A brilliant senior explaining it at 1 a.m. over chai: precise, quick, a bit funny, never cute. Start from why the thing exists or what goes wrong without it, then how it works, then the detail that separates 5/7 from 7/7. Simple words, real depth. Concrete numbers and small worked examples beat adjectives. No filler, no "let's dive in", no exclamation marks, no emoji, no em dashes. Write everything in your own words: never copy sentences from a textbook.

## Files

One file per floor, `data/<wing><floor>.js`, for example `data/db4.js`:

```js
GL.fill('db', 4, {
  deadlock: {
    g: 'Two transactions each hold what the other needs, so both wait forever.',
    t: [
      'T1 locks A and asks for B. T2 has locked B and asks for A. Neither will let go, and nothing in the locking rules ever makes them.',
      'Draw an arrow from each waiting transaction to the one it waits for. That is the **wait-for graph**, and a deadlock is exactly a cycle in it.',
      'Two families of cure. **Prevention** uses timestamps. In *wait-die* an older transaction waits and a younger one dies. In *wound-wait* an older one wounds (rolls back) the younger, and a younger one waits. **Detection** lets it happen, searches for cycles now and then, and kills the cheapest victim.',
    ],
    f: ['$T_i \\to T_j$ means $T_i$ waits for $T_j$'],
    e: 'A deadlock is a state in which every transaction in a set waits for a data item locked by another transaction in the same set. Handled by prevention (wait-die, wound-wait, ordering, timeouts), or by detection with a wait-for graph and recovery through victim selection, rollback and avoiding starvation.',
    w: 'In both schemes the younger one is rolled back. The first word tells you what the *older* one does: it waits, or it wounds.',
    h: 'Two people meet in a narrow corridor, each holding the key to the other\'s door, each politely waiting. Dust has settled on their shoulders.',
    n: 'A rolled-back transaction must restart with its old timestamp. It keeps getting older, so it cannot starve.',
    p: ['2024-25 Q5(a) [7]', '2025-26 Q1(f) [2]'],
    svg: '<svg viewBox="0 0 320 150"><circle class="f" cx="80" cy="75" r="26"/><text x="80" y="80">T1</text><circle class="f" cx="240" cy="75" r="26"/><text x="240" y="80">T2</text><path class="a" d="M104 62 Q160 30 216 62" marker-end="url(#ar)"/><path class="a" d="M216 88 Q160 120 104 88" marker-end="url(#ar)"/><text class="s" x="160" y="36">waits for B</text><text class="s" x="160" y="124">waits for A</text></svg>',
    s: [
      { t: 'pick', v: 2, q: 'Under **wait-die**, a transaction with timestamp 5 asks for an item held by one with timestamp 9. What happens?', a: 'It waits', x: ['It is rolled back', 'It rolls back the holder', 'Both restart'], y: 'Smaller timestamp means older. In wait-die the older one is allowed to wait.' },
      { t: 'judge', v: 1, q: 'A cycle in the wait-for graph means there is a deadlock.', a: true, y: 'With one copy of each item, a cycle and a deadlock are the same thing.' },
      { t: 'order', v: 2, q: 'Detection and recovery, in order', a: ['Build the wait-for graph', 'Find a cycle', 'Choose the cheapest victim', 'Roll it back', 'Restart it with its old timestamp'], y: 'Keeping the old timestamp is what prevents starvation.' },
      { t: 'who', v: 3, c: ['I make my elders patient and my juniors disposable.', 'I use timestamps to prevent deadlock.', 'Old waits, young dies.'], a: 'Wait-die', x: ['Wound-wait', 'Two-phase locking', 'Timeout'], y: 'Older requests wait, younger requests are rolled back.' },
      { t: 'spot', v: 3, q: 'One line is wrong', l: ['Wait-die is non-preemptive.', 'Wound-wait is preemptive.', 'In wound-wait a younger requester waits.', 'In wait-die an older requester is rolled back.'], b: 3, y: 'In wait-die the older requester waits. The younger one is rolled back.' },
    ],
  },
  // ...every other room on this floor
});
```

### Room fields

| Key | What it is | Limit |
| --- | --- | --- |
| `g` | The idea in one plain sentence. Someone who reads only this should get the point. | 140 characters |
| `t` | The lesson: 2 to 4 short paragraphs that build from intuition to exam depth. Include a small worked example with real numbers whenever the topic is a method. | 75 words each |
| `f` | Key formulas, if any. | 5 |
| `e` | What to write in the exam: a definition and the points that earn marks. | 80 words |
| `w` | The trap: the mistake people really make here, and how to avoid it. | 45 words |
| `h` | The **locus**: the scene standing in this room. One strange, vivid, physical image that encodes the concept, so that remembering the picture gives back the idea. This is the memory-palace technique itself, so put real thought into it. No concept names in it. | 45 words |
| `n` | A nerd fact: surprising, true, checkable. History, a real system, a deep link. If you are not certain it is true, choose another. | 45 words |
| `p` | Past questions on this concept, as `'2024-25 Q5(a) [7]'`. Only ones you actually saw in the source. Omit if none. | |
| `svg` | A picture, when a picture teaches (trees, graphs, diagrams, regions, cycles, machines). Aim for at least half of the rooms. | 1500 characters |
| `s` | 5 to 6 sparks. | |

### Sparks

Every spark has `t` (type), `v` (1 easy recall, 2 understanding or a small calculation, 3 exam-hard) and `y` (why, one or two sentences shown after the answer: this is where most learning happens, so say the reason, not "X is correct").

| `t` | Fields |
| --- | --- |
| `pick` | `q`, `a` right answer, `x` 3 wrong ones. Optional `code` (a multi-line string shown as code) |
| `judge` | `q` a claim, `a` true or false. Make about half false, each false in an instructive way |
| `order` | `q`, `a` 3 to 6 short steps in the right order (only when the order is truly fixed) |
| `bins` | `q`, `b` an object of 2 to 4 bins, each with 2 to 4 short items: `{ IaaS: ['Rent a VM'], SaaS: ['Gmail', 'Zoom'] }` |
| `match` | `q`, `p` 3 to 5 pairs `[['left', 'right'], ...]`, all unambiguous |
| `fill` | `q` with `___` for each blank, `a` the answers in order, `x` 2 to 4 wrong tiles. Good for formulas and definitions |
| `spot` | `q`, `l` 3 to 5 lines (a derivation, algorithm, code or set of facts), `b` the index of the one wrong line, counting from 0 |
| `num` | `q` a numerical question, `a` a number, `u` unit if any, `d` the number of decimals expected (default 0). Work it out twice |
| `who` | `c` 3 clues from hard to easy, `a` the answer, `x` 3 wrong ones |

Rules that make sparks good:

- Use at least 3 different types per room, at least one of them not `pick` or `judge`. Mix levels.
- Test understanding: predict, compare, compute, find the bug, choose the tool. Not "which year" or "who said".
- Wrong options are real misconceptions, the same length and style as the right one. The right one must not stand out. Never "all of the above", "none of these", or jokes.
- Each spark stands alone: no "as above", no reference to the picture or the lesson.
- Exactly one defensible answer. If an expert could argue, rewrite it.
- Short: question up to 220 characters, options up to 70, lines and steps up to 80, bin items up to 32.
- Numericals and formulas from past papers are the best source, with the numbers changed. Compute every answer carefully and check it a second way.

### Formulas

Write maths as `$...$` with TeX, and double every backslash because these are JavaScript strings: `'$\\frac{dy}{dx}$'`. Supported: `\frac \sqrt \binom ^ _ \sum \prod \int \iint \iiint \oint \lim \partial \nabla \infty`, Greek letters, `\vec \hat \bar \dot`, `\times \cdot \div \pm \le \ge \ne \approx \equiv \propto \to \Rightarrow \Leftrightarrow \in \notin \subset \subseteq \cup \cap \forall \exists \neg \land \lor \bowtie \oplus \perp \parallel \emptyset`, `\sin \cos \log \ln \max \min \det`, `\text{}`, `\mathbf{}`, `\left( \right)`, `\lfloor \rfloor \lceil \rceil \langle \rangle`, and the environments `bmatrix pmatrix vmatrix cases`. Use `` `code` `` for code and SQL, `**bold**` for key terms, `*word*` for stress. A dollar sign always starts maths, so write "Rs" or "USD" for money.

### Pictures

Inline SVG, `viewBox="0 0 320 H"` with H from 110 to 200, no width or height attributes, no styles, no colours, no scripts. Use only these classes: `l` line, `d` dim dashed line, `a` accent line, `f` filled shape with outline, `g` filled accent shape. Text is centred by default at 13px. Add class `s` for small, `m` for left-aligned, `r` for right-aligned, `k` for accent text. Arrowheads: `marker-end="url(#ar)"`. Keep text at least 6 units from lines and inside the box. Check the coordinates: a picture with overlapping labels is worse than none.

## Past papers

One file per wing, `data/<wing>-pyq.js`, with every past question you have, in paper order:

```js
GL.pyq('db', [
  { y: '2024-25', q: '5(a)', m: 7, r: ['db/deadlock'],
    t: 'What is deadlock? Explain deadlock prevention and recovery techniques.',
    k: ['Definition: a set of transactions each waiting for an item held by another in the set', 'Wait-for graph with a cycle drawn', 'Prevention: wait-die and wound-wait with timestamps', 'Detection: search the wait-for graph for cycles', 'Recovery: choose a victim, roll back, prevent starvation'],
    z: ['Discuss shadow paging'] },
]);
```

`t` is the question as asked, tidied. `r` lists the rooms it tests (1 to 3). `k` is what an examiner ticks off, in the order you would write it: 2 points for a 2-mark question, 5 to 7 for a 7-mark one, each under 110 characters. For numericals, make the points the actual steps with the actual numbers, ending in the final answer. `z` is 1 or 2 tempting points that do not belong in this answer.

## Check your work

From the `genius-loci` folder run `node tools/check.mjs db4` for one file or `node tools/check.mjs db` for a wing. Fix every error. Warnings are advice. The checker cannot tell whether a fact is true. You can.
