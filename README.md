# Genius Loci

A game that teaches a whole engineering semester. You keep a memory palace on a lake, under a black hole called Lethe. Every window is one concept. Learn it and the window lights up; forget it and the light fades.

![The palace, partly lit](docs/pictures/palace.jpg)

Six subjects, all inside one palace: DBMS, Artificial Intelligence, Design and Analysis of Algorithms, Data Analytics, Cloud Computing and Engineering Mathematics I.

## Ways to play

- **Night Run.** A card roguelike. Play up to three rooms at a time, answer their questions, and let lenses multiply the light. Five floors, eleven guardians that change the rules, four levels of darkness.
- **Chambers.** Fifteen hand-built puzzle rooms with 122 levels: schedule transactions, prune a game tree, reason through a Wumpus cave, rotate a search tree, slice a volume.
- **Trials.** 377 past exam questions in 23 papers. Build an answer from its marking points, or write it and have it marked point by point.
- **Blitz.** Quick questions, three lives, faster and faster.
- **Lamps.** The daily review. It brings back whatever is about to fade.
- **Palace.** All 318 lessons, floor by floor, with a test at the end of each floor.

![A hand of cards on a night run](docs/pictures/night.jpg)
![Cutting branches in Pruner's Court](docs/pictures/chamber.jpg)
![A marked answer](docs/pictures/trial.jpg)

## Run it

Open `index.html` in a browser. There is nothing to install or build. It works with mouse, touch, keyboard and gamepad, on a laptop or a phone.

Played as a claude.ai artifact it can do three more things: keep your progress on every device, answer questions through Tuti the parrot, and mark written answers. Opened as a file, progress stays in the browser and written answers are marked by you against the scheme.

## How it works

Plain scripts on one global, `GL`. No libraries.

| Where | What |
| --- | --- |
| `data/` | The content. One file per floor (`db1.js` to `ma5.js`) and one of past questions per subject. |
| `js/plan.js` | The floor plan: wings, floors, rooms, and the bridges between subjects. |
| `js/sparks.js`, `js/spk*.js` | The question types, and 157 puzzle makers that never run out. |
| `js/run.js`, `js/lenses.js` | The night run and its rules. The rules use no page, so they can be simulated. |
| `js/chambers/` | One file per chamber. |
| `js/palace.js` | The sky and the palace. A shader follows light around the black hole. |
| `js/save.js` | Memory, spaced review, saving and merging two devices. |
| `js/tex.js`, `js/sql.js` | Small engines for formulas (TeX to MathML) and SQL. |
| `docs/` | `DESIGN.md` explains the design, `CONTENT.md` how to write a room. |

Each correct answer makes a memory last longer, more so when it had almost faded. A window's brightness is the estimated chance that you still remember it.

## Tests

They need Node 22 and Google Chrome, and drive the real game in a hidden window. The answer check also needs Python 3.

```bash
npm test
```

| Command | Checks |
| --- | --- |
| `node tools/check.mjs all` | Every lesson, question, formula and picture |
| `node test/answers.test.mjs` | Puzzle answers, solved again by separate Python code |
| `node test/sparks.test.mjs`, `chambers`, `screens` | Every puzzle, level and screen (`PHONE=1` for phone size) |
| `node test/hands.test.mjs` | The whole game with only a keyboard, and only a gamepad |
| `node test/night.test.mjs` | A bot plays whole nights and closes the game at bad moments |
| `node test/online.test.mjs` | Two devices sharing one save, going offline, starting over |
| `node tools/sim.mjs 50 midnight` | Win rates, for balance |

## About the questions

The past questions follow AKTU papers. Their wording is tidied, and the marking points are model answers, not an official scheme.
