// node test/answers.test.mjs [N] : makes N puzzles of every kind and has separate Python code solve them all again
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = import.meta.dirname, file = join(mkdtempSync(join(tmpdir(), 'loci-')), 'puzzles.json');
const run = (cmd, ...args) => new Promise(res => { const p = spawn(cmd, args); let s = ''; p.stdout.on('data', d => (s += d)); p.stderr.on('data', d => (s += d)); p.on('close', code => res({ code, s })); });
const made = await run('node', join(here, 'answers/dump.mjs'), file, process.argv[2] || '30');
if (made.code) { console.log(made.s); process.exit(1); }
const both = await Promise.all(['computing', 'maths'].map(f => run('python3', join(here, `answers/${f}.py`), file)));
for (const r of both) console.log(r.s.trim().split('\n').filter(l => l !== '{}').join('\n').slice(0, 4000));
process.exit(both.some(r => r.code || /BAD/.test(r.s)) ? 1 : 0);
