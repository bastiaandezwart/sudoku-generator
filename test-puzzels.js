// Tests voor de andere puzzels van Puzzelpret (puzzels.js). Uitvoeren met: node test-puzzels.js
// Elke puzzel moet precies één oplossing hebben (los nagerekend met brute kracht)
// en op te lossen zijn met de regels van de eigen oplosser, zonder gokken.
'use strict';
const assert = require('assert');
const P = require('./puzzels.js');

const SEEDS = 30;
let checked = 0;

function perms(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  arr.forEach((x, i) => perms(arr.slice(0, i).concat(arr.slice(i + 1))).forEach((p) => out.push([x].concat(p))));
  return out;
}

// ---------------------------------------------------------------- torens
function towerSolutions(p, limit) {
  const n = p.n, lines = P.towerLines(n);
  const rows = perms(Array.from({ length: n }, (_, i) => i + 1));
  const grid = new Array(n * n).fill(0);
  let count = 0;
  (function rec(r) {
    if (count >= limit) return;
    if (r === n) {
      if (lines.every((ln, k) => !p.clueList[k] || P.visible(ln.cells.map((i) => grid[i])) === p.clueList[k])) count++;
      return;
    }
    for (const row of rows) {
      let ok = true;
      for (let c = 0; c < n && ok; c++) {
        const g = p.givens[r * n + c];
        if (g && g !== row[c]) ok = false;
        for (let rr = 0; rr < r && ok; rr++) if (grid[rr * n + c] === row[c]) ok = false;
      }
      if (!ok) continue;
      row.forEach((v, c) => { grid[r * n + c] = v; });
      rec(r + 1);
    }
    row0Reset(r);
  })(0);
  function row0Reset(r) { for (let c = 0; c < n; c++) grid[r * n + c] = 0; }
  return count;
}

for (const level of P.LEVELS) {
  for (let seed = 1; seed <= SEEDS; seed++) {
    const p = P.generate('torens', level, seed);
    const where = p.code;
    const n = p.n;
    assert.strictEqual(n, level === 'moeilijk' ? 5 : 4, where);
    for (let k = 0; k < n; k++) {
      const row = p.solution.slice(k * n, k * n + n), col = p.solution.filter((_, i) => i % n === k);
      assert.strictEqual(new Set(row).size, n, 'rij dubbel ' + where);
      assert.strictEqual(new Set(col).size, n, 'kolom dubbel ' + where);
    }
    P.towerLines(n).forEach((ln, k) => {
      if (p.clueList[k]) assert.strictEqual(P.visible(ln.cells.map((i) => p.solution[i])), p.clueList[k], 'randgetal klopt niet ' + where);
    });
    p.givens.forEach((v, i) => { if (v) assert.strictEqual(v, p.solution[i], where); });
    assert.strictEqual(towerSolutions(p, 2), 1, 'niet uniek ' + where);
    const mode = level === 'makkelijk' ? 'simpel' : 'slim';
    const res = P.solveTowers(n, p.clueList, p.givens, mode);
    assert.ok(res.solved, 'niet oplosbaar zonder gokken ' + where);
    if (level === 'makkelijk') {
      assert.strictEqual(p.clueList.filter(Boolean).length, 4 * n, where);
      assert.strictEqual(p.givens.filter(Boolean).length, 3, where);
    } else {
      assert.ok(p.clueList.filter(Boolean).length >= (level === 'moeilijk' ? 9 : 8), 'te weinig randgetallen ' + where);
    }
    checked++;
  }
}

// ---------------------------------------------------------------- logigram
for (const level of P.LEVELS) {
  let linkedCount = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const p = P.generate('logigram', level, seed);
    const where = p.code;
    const k = p.people.length, nCats = p.cats.length;
    assert.strictEqual(k, level === 'moeilijk' ? 4 : 3, where);
    assert.strictEqual(nCats, level === 'makkelijk' ? 1 : 2, where);
    assert.strictEqual(new Set(p.people).size, k, 'dubbele naam ' + where);
    // Brute kracht: alle verdelingen langs, alleen de echte oplossing past bij alle aanwijzingen.
    const owner = (sol, c, i) => sol[c].indexOf(i);
    const holds = (cl, sol) => {
      switch (cl.t) {
        case 'is': return sol[cl.c][cl.p] === cl.i;
        case 'not': return sol[cl.c][cl.p] !== cl.i;
        case 'nor': return sol[cl.c][cl.p] !== cl.i && sol[cl.c][cl.q] !== cl.i;
        case 'or': return sol[cl.c][cl.p] === cl.i || sol[cl.c][cl.q] === cl.i;
        case 'link': return owner(sol, cl.c, cl.i) === owner(sol, cl.d, cl.j);
        case 'unlink': return owner(sol, cl.c, cl.i) !== owner(sol, cl.d, cl.j);
      }
      throw new Error('onbekend ' + cl.t);
    };
    const all = perms(Array.from({ length: k }, (_, i) => i));
    let fits = 0;
    const combos = nCats === 1 ? all.map((a) => [a]) : [].concat(...all.map((a) => all.map((b) => [a, b])));
    for (const sol of combos) if (p.clues.every((cl) => holds(cl, sol))) {
      fits++;
      assert.deepStrictEqual(sol, p.solution, 'andere oplossing past ' + where);
    }
    assert.strictEqual(fits, 1, 'niet uniek ' + where);
    const res = P.solveLogi(k, nCats, p.clues);
    assert.ok(res.solved, 'niet oplosbaar zonder gokken ' + where);
    res.m.forEach((g, c) => g.forEach((row, pp) => assert.strictEqual(row.indexOf(2), p.solution[c][pp], where)));
    p.clues.forEach((cl) => {
      assert.ok(cl.text && /[.]$/.test(cl.text) && !/undefined/.test(cl.text), 'rare zin ' + where + ': ' + cl.text);
      if (level === 'makkelijk') assert.notStrictEqual(cl.t, 'is', 'makkelijk mag het antwoord niet voorzeggen ' + where);
    });
    if (p.clues.some((cl) => cl.t === 'link' || cl.t === 'unlink')) linkedCount++;
    checked++;
  }
  if (level !== 'makkelijk') assert.ok(linkedCount >= SEEDS * 0.9, 'te weinig aanwijzingen die twee soorten verbinden: ' + level);
}

// ---------------------------------------------------------------- nonogram
const seenPics = {};
for (const level of P.LEVELS) {
  const pics = P.PICTURES[level];
  pics.forEach((pic) => {
    assert.ok(pic.rows.every((r) => r.length === pic.rows[0].length && /^[#.]+$/.test(r)), 'plaatje niet recht: ' + pic.name);
  });
  for (let seed = 0; seed < pics.length * 2; seed++) {
    const p = P.generate('nonogram', level, seed);
    const where = p.code + ' (' + p.name + ')';
    assert.strictEqual(p.solution.length, p.rows * p.cols, where);
    for (let r = 0; r < p.rows; r++) assert.deepStrictEqual(P.lineClue(p.solution.slice(r * p.cols, r * p.cols + p.cols)), p.rowClues[r], where);
    for (let c = 0; c < p.cols; c++) assert.deepStrictEqual(P.lineClue(p.solution.filter((_, i) => i % p.cols === c)), p.colClues[c], where);
    const known = p.givens.map((g) => (g === 1 ? 1 : g === 2 ? 0 : -1));
    known.forEach((v, i) => { if (v !== -1) assert.strictEqual(v, p.solution[i], 'gegeven vakje klopt niet ' + where); });
    const res = P.solveNono(p.rowClues, p.colClues, known);
    assert.ok(res.solved, 'niet oplosbaar zonder gokken ' + where);
    assert.deepStrictEqual(res.grid, p.solution, where);
    assert.ok(p.givens.filter(Boolean).length <= 3, 'te veel voorgekleurde vakjes ' + where);
    seenPics[level + p.name] = true;
    checked++;
  }
  assert.strictEqual(pics.length * 1, Object.keys(seenPics).filter((k) => k.startsWith(level)).length, 'niet alle plaatjes komen voor: ' + level);
}

// ---------------------------------------------------------------- sommen
for (const level of P.LEVELS) {
  const cfg = P.SOM_SETUP[level];
  for (let seed = 0; seed < 60; seed++) {
    const p = P.generate('sommen', level, seed);
    const where = p.code;
    assert.strictEqual(p.items.length, 10, 'geen 10 sommen ' + where);
    assert.strictEqual(p.max, cfg.max, where);
    const keys = new Set();
    p.items.forEach((it) => {
      const res = it.op === '+' ? it.a + it.b : it.a - it.b;
      assert.ok(it.a >= 1 && it.b >= 0 && it.a <= cfg.max && it.b <= cfg.max, 'getal buiten bereik ' + where);
      assert.ok(res >= 0 && res <= cfg.max, 'uitkomst buiten bereik ' + where + ' ' + JSON.stringify(it));
      if (it.missing) { assert.strictEqual(it.op, '+'); assert.strictEqual(it.c, res); assert.strictEqual(it.ans, it.b); }
      else { assert.strictEqual(it.ans, res, where); assert.strictEqual(it.c, res); }
      if (!cfg.nul) assert.ok(res >= 1 && it.b >= 1, 'nul of +0 op ' + level + ' ' + where);
      assert.ok(it.thing && it.thing.length, 'geen plaatje ' + where);
      keys.add(it.op + it.a + ',' + it.b + (it.missing ? '?' : ''));
    });
    assert.strictEqual(keys.size, 10, 'dubbele som ' + where);
    assert.strictEqual(p.items.filter((it) => it.op === '+' && !it.missing).length, cfg.plus, where);
    assert.strictEqual(p.items.filter((it) => it.op === '-').length, cfg.min, where);
    assert.strictEqual(p.items.filter((it) => it.missing && !it.tien).length, cfg.gat, where);
    assert.strictEqual(p.items.filter((it) => it.tien).length, cfg.tien, where);
    assert.ok(p.items.every((it) => !it.tien || (it.missing && it.c === 10)), 'vriendje van 10 klopt niet ' + where);
    assert.ok(p.items.every((it) => !it.missing || it.tien || it.c !== 10), 'gat op 10 zonder vriendje ' + where);
    assert.ok(p.items[0].op === '+' && !p.items[0].missing, 'begint niet met een erbij-som ' + where);
    assert.ok(p.items.filter((it) => it.op === '-' && it.ans === 0).length <= 1, 'te vaak een uitkomst 0 ' + where);
    assert.ok(p.items.every((it) => it.b <= 10), 'te tellen deel groter dan 10 ' + where);
    checked++;
  }
}

// Zelfde code → zelfde puzzel, en de code is terug te lezen.
for (const game of P.GAMES) {
  assert.deepStrictEqual(P.generate(game, 'moeilijk', 777), P.generate(game, 'moeilijk', 777), 'niet deterministisch: ' + game);
  assert.deepStrictEqual(P.parseCode(P.generate(game, 'gemiddeld', 31).code), { game: game, level: 'gemiddeld', seed: 31 });
}
assert.strictEqual(P.parseCode('4-makkelijk-3'), null);
assert.strictEqual(P.parseCode('torens-expert-3'), null);

console.log('OK: ' + checked + ' puzzels gecontroleerd (torens, logigram, nonogram: uniek en zonder gokken op te lossen; sommen: juist en binnen bereik).');
