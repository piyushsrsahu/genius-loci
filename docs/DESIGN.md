# Genius Loci: design

A game that teaches a third-year CSE (AI/ML) student a whole semester: DBMS, AI, DAA, Data Analytics, Cloud and Engineering Maths I. It has to be fun first (holidays, lazy nights), and it has to really help in the AKTU exams. The player dropped Mechanical and Constitution on purpose.

The bar the player set: polished like a modern console game, a world you want to role-play in, every level of difficulty, makes you sharp.

*Genius loci* is the spirit of a place. The *method of loci* is the memory palace. The game is both.

## The world

- A palace in orbit around a black hole called **Lethe**, which swallows memories. 6 wings (subjects), 5 floors each (units), 318 windows (rooms, one per concept).
- A window lights when you learn its concept. Its brightness is your real, estimated recall, so the palace dims as you forget and brightens when you review. Forgetting is the enemy.
- You are the **Lamplighter**. Your guide is **Tuti**, a brass parrot who repeats things it once heard (a stochastic parrot, after the *Tutinama*, tales told by a parrot night after night). Dry, vain, kind. Short lines. In the online version Tuti can really answer, through Claude.
- On the central gate stands a **prism**. White light goes in, six colours come out, one to each wing, in the order of *The Dark Side of the Moon* sleeve: red DBMS, orange Cloud, yellow Maths, green AI, blue Data, violet DAA. Each ray is as bright as that wing. All six at full strength make white light.
- Architecture: Awadhi and Pahari miniature painting. Ivory stucco, scalloped arches, domes and chhatris, jali screens, stepwell, Jantar Mantar shapes, a labyrinth of arches. Not neon sci-fi.
- **Callings**: at the start you choose who you are. Each has a cloak, a mask, a creed, a passive power and a first lens.
  - *Archivist* (red): "Nothing is ever lost." The first miss at each door is rolled back.
  - *Skywright* (orange): "There is always more sky." Hand of 6.
  - *Geometer* (yellow): "Everything has a shape." Figures start one level higher.
  - *Oracle* (green): "I have seen your next move." One wrong option is already struck out on every choice.
  - *Diviner* (blue): "The river remembers." Three rewards to choose from, not two.
  - *Wayfarer* (violet): "There is a shorter way." One more lighting per door.
- **Ranks** come from real recall, not hours played: Ember, Wick, Lamplighter, Keeper, Luminary, Prism, Genius Loci. A shareable **scholar card** shows calling, rank, spectrum and best night.

## Look

- Night is deep teal `#0b2024` to `#12343a`, never black. Stucco ivory `#f1e4c8`, ink `#1a1410`, marigold `#eda323`, sindoor `#d8452e`. Wing colours live in `js/plan.js` as pigments.
- Type: `Rozha One` for titles, `Anek Latin` for everything else, `JetBrains Mono` for code. Fallbacks must look fine offline.
- Console feel: a cinematic title, a big typographic menu over the living palace, the camera drifting to whatever is selected, sound on every focus change, control hints along the bottom, quick wipes between screens. Everything works with keyboard arrows, a gamepad (A choose, B back), mouse and thumb.
- Menus and panels are dark ink with fine ivory filigree and big ivory type. **Cards are ivory tarot cards**: a scalloped arch with a night scene and a sigil generated from the room's id, so all 318 are different and worth collecting. Light is the main actor in every effect.
- Signature moment: the **optical bench**. The lenses you own sit in a row. When a hand scores, a beam of coloured light passes through each lens in turn, each adds its bit with a rising note, and the beam strikes the dark.
- Works at 360 px wide with a thumb and on a laptop with a keyboard (1-5 choose, space or enter confirm). Reduced motion respected.

## Code

Plain classic scripts on one global `GL`, no build, no libraries, opens from `file://`. Order in `index.html`: `tex, plan, core, audio, save, fx, sparks, spk-*, lenses, run, blitz, study, trial, chambers/*, palace, tuti, app`, then `data/*`.

| Piece | API |
| --- | --- |
| `core.js` | `GL.h(tag.class, props, ...kids)`, `GL.rng(seed)` with `.f() .i(n) .pick .shuffle .chance`, `GL.on/emit`, `GL.go(screen, params)`, `GL.screen(id, fn(host, params) => cleanup)`, `GL.modal`, `GL.toast`, `GL.wait(ms)`, `GL.drag` |
| `audio.js` | `GL.snd(name, n)`, `GL.music.mood(wing, 0..3)`, `GL.music.stop()` |
| `save.js` | `GL.S` the saved state, `GL.save()`, `GL.light(room)` 0..1, `GL.grade(room, ok, fast)`, `GL.due()`, cloud sync through `claude.use('db')` at `data/users/<id>` when online |
| `fx.js` | `GL.fx.burst(x, y, hue)`, `.shake(n)`, `.num(x, y, text)`, `.beam(...)` |
| `sparks.js` | `GL.spark({ id, wing, rooms, name, verb, time: [s1, s2, s3], quick, gen(r, lv), play(ui, inst, done), solve(ui, inst) })`; `GL.playSpark(host, spec, opts) => Promise<{ ok, fast, score }>`; authored types from CONTENT.md are built-in sparks |
| `chambers/*` | `GL.chamber({ id, wing, name, blurb, rooms, levels, open(host, ctx) => cleanup })`, `ctx = { level, best, finish({ stars, note }), exit() }` |

`solve` performs the right moves on the real UI, so tests can play every spark in a headless browser.

## Memory model

Per room: `s` stability in days, `d` last seen (ms), `n` right, `m` wrong, `lv` 0 to 5. Recall `R = 0.9^(days / s)`. First success sets `s = 1` (0.6 if slow). Later successes multiply `s` by `1 + 1.6 * (1 - R) * 5` capped at 2.6, or 1.12 if seen the same day. A miss sets `s = max(0.4, 0.35 s)`. Window brightness is `R * (0.4 + 0.12 lv)`.

## Night Run (the main game)

Balatro's shape, with knowledge as the cards.

- Choose a calling, the wings to include and a tier: **Dusk** (gentle), **Midnight** (normal), **Eclipse** (hard), **Event Horizon** (cruel, exam-hard sparks). Tiers change targets, timers and spark levels. Deck of 20 rooms: due ones, weak ones, high-weight ones, a few new.
- 5 floors of 3 doors: small, big, guardian. Each door has a darkness target. You have 4 **lightings** and 3 **redraws**, a hand of 5. Lose a door and lose a flame (3 flames).
- Pick 1 to 3 cards. Each opens a spark. The cards you solve form a **figure**:

| Figure | Rule | Lumens x Focus |
| --- | --- | --- |
| Glint | one room | 10 x 1 |
| Pair | two of one wing | 20 x 2 |
| Thread | two linked rooms | 30 x 3 |
| Triad | three of one wing | 40 x 3 |
| Storey | three of one floor | 55 x 4 |
| Bridge | two linked rooms in different wings | 60 x 5 |
| Path | three rooms joined by links | 80 x 6 |
| White light | three different wings, all joined by links | 120 x 9 |

- Each solved card adds lumens by level (10, 20, 35), up to half again for speed, more if its window had dimmed. Score = lumens x focus, after lenses. A bridge shows its one-line reason, which is the best teaching moment in the game.
- **Lenses** (5 slots) are the jokers. Each one behaves like the theorem it is named after. **Charts** level up a figure. **Oils** are one-use.
- Between doors choose one of two rewards. After a guardian comes the bazaar. New rooms can be learned there and join the deck.
- **Guardians** bend a rule: the Phantom (a card vanishes on second look), Deadlock (two lenses wait on each other), the Wumpus, NP-Hard (the target grows), Thundering Herd (less time), Singular Matrix (no multiplying lenses), Cold Start (timers begin half spent), Starvation (no redraws), Overfitting (no wing twice in a row), the Examiner (past papers only), and Lethe last.

## Other modes

- **Blitz**: quick sparks, three lives, faster and faster. For lazy days.
- **Lamps**: five calm minutes on whatever is dimming. No timer.
- **Wings**: the study path. Floor by floor: read the room, meet its locus, play its sparks, then the floor's guardian.
- **Chambers**: big hand-built games, one idea each (list below).
- **Trials**: real past papers. Build the model answer from marking points, or write it and have it marked (Claude online, checklist offline). A readiness score per subject, weighted by what gets asked.
- **Codex**: every room, searchable, with bridges. **Ask Tuti** anywhere online.

## Chambers

Ashes of Nalanda (SQL detective with a real SQL engine), The Conductor (interleave transactions), Normal Surgery (decompose tables), The Wumpus Below (logic dungeon), Pruner's Court (minimax and alpha-beta), Bhulbhulaiya (shortest paths and spanning trees in a labyrinth), The Vault (knapsack, branch and bound), Rotations (red-black and B-trees by hand), The River (stream algorithms), Cluster Garden (k-means, PCA), Nimbus (run a cloud), Echelon (row reduction), Field Pilot (gradient, divergence, curl), The Slicer (change of order), Eigenlens (find the vectors that do not turn).

## Rules for the work

- Finish and polish what exists before adding more. Test by playing, on a phone size and a laptop size.
- Every generated question must compute its own answer. Every fact gets a second pair of eyes.
- No guilt, no streak punishment, no dark patterns. It should be hard to put down because it is good.
