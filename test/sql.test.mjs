// node test/sql.test.mjs : checks the SQL engine against SQLite on the same data (macOS and most Linux systems have sqlite3)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx = { GL: {} }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../js/sql.js', import.meta.url), 'utf8'), ctx);
const db = {
  s: { cols: ['id', 'name', 'city', 'age'], rows: [[1, 'Asha', 'Kashi', 20], [2, 'Ravi', 'Pune', 22], [3, 'Meera', 'Kashi', null], [4, 'Kabir', null, 25], [5, 'Zoya', 'Agra', 22]] },
  c: { cols: ['cid', 'title', 'cr'], rows: [[10, 'DBMS', 4], [11, 'AI', 4], [12, 'Maths', 3]] },
  e: { cols: ['id', 'cid', 'marks'], rows: [[1, 10, 70], [1, 11, 55], [1, 12, 90], [2, 10, 40], [2, 12, null], [3, 11, 88], [5, 10, 70], [5, 11, 61]] },
};
const qs = `SELECT * FROM s|SELECT name FROM s WHERE city = 'Kashi'|SELECT name FROM s WHERE city <> 'Kashi'|SELECT name FROM s WHERE age IS NULL OR city IS NULL|SELECT DISTINCT age FROM s ORDER BY age DESC|SELECT s.name, c.title, e.marks FROM s, e, c WHERE s.id = e.id AND e.cid = c.cid ORDER BY s.name, c.title|SELECT name, title FROM s JOIN e ON s.id = e.id JOIN c ON c.cid = e.cid WHERE marks >= 60|SELECT name FROM s LEFT JOIN e ON s.id = e.id WHERE e.id IS NULL|SELECT * FROM s NATURAL JOIN e|SELECT city, COUNT(*) FROM s GROUP BY city|SELECT cid, AVG(marks), COUNT(marks), COUNT(*) FROM e GROUP BY cid HAVING COUNT(*) > 1 ORDER BY 1|SELECT name FROM s WHERE id IN (SELECT id FROM e WHERE cid = 10)|SELECT name FROM s WHERE id NOT IN (SELECT id FROM e)|SELECT name FROM s x WHERE NOT EXISTS (SELECT * FROM c WHERE NOT EXISTS (SELECT * FROM e WHERE e.id = x.id AND e.cid = c.cid))|SELECT name FROM s WHERE age = (SELECT MAX(age) FROM s)|SELECT name FROM s WHERE age BETWEEN 21 AND 24|SELECT name FROM s WHERE name LIKE '%a'|SELECT name FROM s WHERE name LIKE '_a%'|SELECT id FROM s EXCEPT SELECT id FROM e|SELECT id FROM s INTERSECT SELECT id FROM e|SELECT city FROM s UNION SELECT title FROM c|SELECT id FROM s UNION ALL SELECT id FROM e|SELECT MAX(marks) - MIN(marks) FROM e|SELECT COUNT(*), SUM(marks) FROM e WHERE marks > 1000|SELECT a.name AS x, b.name AS y FROM s a JOIN s b ON a.city = b.city AND a.id < b.id|SELECT id, SUM(marks) t FROM e GROUP BY id ORDER BY t DESC, id LIMIT 2|SELECT name FROM s WHERE NOT (age > 21)|SELECT cid FROM e GROUP BY cid HAVING AVG(marks) >= 60|SELECT t.n FROM (SELECT id, COUNT(*) AS n FROM e GROUP BY id) t WHERE t.n > 1|SELECT s.city, COUNT(DISTINCT e.cid) FROM s JOIN e ON s.id = e.id GROUP BY s.city|SELECT name FROM s WHERE id IN (1, 3, 9) AND age IS NOT NULL|SELECT title FROM c c1 WHERE cr > (SELECT AVG(cr) FROM c)|SELECT e1.id FROM e e1 WHERE e1.marks = (SELECT MAX(e2.marks) FROM e e2 WHERE e2.cid = e1.cid)`.split('|');
const lit = v => (v == null ? 'NULL' : typeof v === 'number' ? v : `'${v}'`);
const setup = Object.entries(db).map(([t, d]) => `CREATE TABLE ${t}(${d.cols.join(',')});${d.rows.map(r => `INSERT INTO ${t} VALUES(${r.map(lit)});`).join('')}`).join('');
let fails = 0;
const out = execFileSync('sqlite3', ['-json', ':memory:', setup + qs.map((q, i) => `SELECT '#${i}' AS mark;${q};`).join('')], { encoding: 'utf8' });
const parts = {}; let cur; for (const block of out.trim().split(/\n(?=\[)/)) { const j = JSON.parse(block); if (j[0] && j[0].mark) { cur = j[0].mark; parts[cur] = []; } else parts[cur] = j; }
qs.forEach((q, i) => {
  let a; try { a = ctx.GL.sql(db, q); } catch (e) { console.log('FAIL', q, '\n  threw', e.message); fails++; return; }
  const want = parts[`#${i}`].map(r => Object.values(r)), norm = r => JSON.stringify([...r].map(x => (typeof x === 'number' ? Math.round(x * 1e3) / 1e3 : x)));
  let x = a.rows.map(norm), y = want.map(norm); if (!a.ordered) { x.sort(); y.sort(); }
  if (JSON.stringify(x) !== JSON.stringify(y)) { fails++; console.log('FAIL', q, '\n  got ', x.join(' '), '\n  want', y.join(' ')); }
});
for (const [q, re] of [["SELECT nme FROM s", /no column/], ["SELECT name FROM t", /no table/], ["SELECT name FROM s WHERE COUNT(*) > 1", /HAVING/], ["SELECT name, COUNT(*) FROM s GROUP BY city", /GROUP BY/], ["SELECT id FROM s, e", /more than one table/], ["SELECT name FROM s WHERE", /stops/], ["SELECT name s WHERE", /FROM/], ["SELECT name FROM s WHERE id = (SELECT id FROM e)", /more than one row/]]) { let m = ''; try { ctx.GL.sql(db, q); } catch (e) { m = e.message; } if (!re.test(m)) { fails++; console.log('FAIL error for', q, '->', m || 'no error'); } }
console.log(fails ? `${fails} failed` : `sql: ${qs.length} queries match SQLite, 8 errors are explained`);
process.exit(fails ? 1 : 0);
