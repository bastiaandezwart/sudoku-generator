/*
 * Puzzels voor Puzzelpret naast sudoku: torenpuzzel, logigram en nonogram,
 * en rekenrondjes met sommen (optellen en aftrekken tot 5, 10 of 20, voor groep 2 en 3).
 *
 * Elke puzzel heeft precies één oplossing en is op te lossen door na te denken,
 * zonder te gokken. Dat controleert een eigen oplosser die alleen regels gebruikt
 * die een kind ook kan toepassen. Alles is deterministisch op basis van een seed:
 * de code "torens-moeilijk-4821" geeft altijd dezelfde puzzel.
 *
 * Werkt in de browser (globale `Puzzels`) en in Node (`require('./puzzels.js')`).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Puzzels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const LEVELS = ['makkelijk', 'gemiddeld', 'moeilijk'];
  // Nieuwe spellen achteraan toevoegen: de volgorde zit in de seed, dus anders veranderen bestaande codes.
  const GAMES = ['torens', 'logigram', 'nonogram', 'sommen'];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(game, level, seed) {
    return mulberry32(Math.imul(seed >>> 0, 2654435761) + GAMES.indexOf(game) * 7919 + LEVELS.indexOf(level) * 104729);
  }
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function range(n) { return Array.from({ length: n }, function (_, i) { return i; }); }
  function permutations(n) {
    const out = [];
    (function rec(cur, used) {
      if (cur.length === n) { out.push(cur.slice()); return; }
      for (let v = 1; v <= n; v++) if (!used[v]) { used[v] = true; cur.push(v); rec(cur, used); cur.pop(); used[v] = false; }
    })([], []);
    return out;
  }
  function checkLevel(level) {
    if (LEVELS.indexOf(level) < 0) throw new Error('Onbekend niveau: ' + level);
  }
  function normSeed(seed) {
    if (seed === undefined || seed === null) seed = Math.floor(Math.random() * 1e6);
    return Number(seed) >>> 0;
  }

  // ================================================================ torenpuzzel
  // Een n×n-raster met torens van 1 tot n hoog: elke hoogte één keer per rij en kolom.
  // Een getal aan de rand zegt hoeveel torens je vanaf daar ziet (hoge torens verbergen lagere).

  function visible(line) {
    let max = 0, seen = 0;
    for (const v of line) if (v > max) { max = v; seen++; }
    return seen;
  }

  // De 4n randplekken. Kant: top, bottom, left, right; cells = de vakjes gezien vanaf die plek.
  function towerLines(n) {
    const lines = [];
    for (let k = 0; k < n; k++) lines.push({ side: 'top', k: k, cells: range(n).map(function (r) { return r * n + k; }) });
    for (let k = 0; k < n; k++) lines.push({ side: 'bottom', k: k, cells: range(n).map(function (r) { return (n - 1 - r) * n + k; }) });
    for (let k = 0; k < n; k++) lines.push({ side: 'left', k: k, cells: range(n).map(function (c) { return k * n + c; }) });
    for (let k = 0; k < n; k++) lines.push({ side: 'right', k: k, cells: range(n).map(function (c) { return k * n + (n - 1 - c); }) });
    return lines;
  }

  function randomLatin(n, rng) {
    const grid = new Array(n * n).fill(0);
    (function fill(i) {
      if (i === n * n) return true;
      const r = Math.floor(i / n), c = i % n;
      for (const v of shuffle(range(n).map(function (x) { return x + 1; }), rng)) {
        let ok = true;
        for (let k = 0; k < n && ok; k++) if (grid[r * n + k] === v || grid[k * n + c] === v) ok = false;
        if (!ok) continue;
        grid[i] = v;
        if (fill(i + 1)) return true;
        grid[i] = 0;
      }
      return false;
    })(0);
    return grid;
  }

  const bit = function (v) { return 1 << v; };
  function bitCount(m) { let c = 0; while (m) { m &= m - 1; c++; } return c; }
  function lowBit(m) { let v = 0; while (!(m & 1)) { m >>= 1; v++; } return v; }

  /**
   * Lost een torenpuzzel op met regels die een kind kan leren.
   * mode 'simpel': randregels (1 = hoogste toren vooraan, n = 1..n op een rij,
   *   "een toren dicht bij een groot getal kan niet hoog zijn") plus
   *   "maar één hoogte past" en "deze hoogte past maar op één plek".
   * mode 'slim': daarnaast alle mogelijke rijen en kolommen naast elkaar leggen.
   * clueVals: getal per randplek (volgorde van towerLines), 0 = geen getal.
   * givens: n*n, 0 = leeg. Geeft { solved, cand } terug.
   */
  function solveTowers(n, clueVals, givens, mode) {
    const all = ((1 << (n + 1)) - 1) & ~1;
    const cand = new Array(n * n).fill(all);
    const lines = towerLines(n);
    let broken = false;
    givens.forEach(function (v, i) { if (v) cand[i] = bit(v); });
    lines.forEach(function (ln, li) {
      const c = clueVals[li];
      if (!c) return;
      ln.cells.forEach(function (cell, pos) {
        if (c === 1 && pos === 0) cand[cell] &= bit(n);
        else if (c === n) cand[cell] &= bit(pos + 1);
        else if (c > 1) for (let v = n - c + 2 + pos; v <= n; v++) cand[cell] &= ~bit(v);
      });
    });
    const units = [];
    for (let k = 0; k < n; k++) {
      units.push(range(n).map(function (c) { return k * n + c; }));
      units.push(range(n).map(function (r) { return r * n + k; }));
    }
    const perms = mode === 'slim' ? permutations(n) : null;
    // Rijen en kolommen met hun twee randgetallen (van voor en van achter gezien).
    const both = [];
    for (let k = 0; k < n; k++) {
      both.push({ cells: lines[2 * n + k].cells, a: clueVals[2 * n + k], b: clueVals[3 * n + k] });
      both.push({ cells: lines[k].cells, a: clueVals[k], b: clueVals[n + k] });
    }
    let changed = true;
    while (changed && !broken) {
      changed = false;
      for (const unit of units) {
        for (const i of unit) {
          if (!cand[i]) { broken = true; break; }
          if (bitCount(cand[i]) !== 1) continue;
          for (const j of unit) if (j !== i && (cand[j] & cand[i])) { cand[j] &= ~cand[i]; changed = true; }
        }
        for (let v = 1; v <= n; v++) {
          const where = unit.filter(function (i) { return cand[i] & bit(v); });
          if (!where.length) { broken = true; break; }
          if (where.length === 1 && cand[where[0]] !== bit(v)) { cand[where[0]] = bit(v); changed = true; }
        }
        if (broken) break;
      }
      if (changed || broken || !perms) continue;
      for (const ln of both) {
        if (!ln.a && !ln.b) continue;
        const union = new Array(n).fill(0);
        let any = false;
        for (const p of perms) {
          let ok = true;
          for (let k = 0; k < n && ok; k++) if (!(cand[ln.cells[k]] & bit(p[k]))) ok = false;
          if (!ok) continue;
          if (ln.a && visible(p) !== ln.a) continue;
          if (ln.b && visible(p.slice().reverse()) !== ln.b) continue;
          any = true;
          for (let k = 0; k < n; k++) union[k] |= bit(p[k]);
        }
        if (!any) { broken = true; break; }
        for (let k = 0; k < n; k++) {
          const nc = cand[ln.cells[k]] & union[k];
          if (nc !== cand[ln.cells[k]]) { cand[ln.cells[k]] = nc; changed = true; }
        }
      }
    }
    const solved = !broken && cand.every(function (m) { return bitCount(m) === 1; });
    return { solved: solved, broken: broken, cand: cand };
  }

  function generateTorens(level, seed) {
    checkLevel(level);
    seed = normSeed(seed);
    const rng = makeRng('torens', level, seed);
    // Makkelijk: 4×4, alle randgetallen en 3 torens staan er al; de simpele regels zijn genoeg.
    // Gemiddeld: 4×4 zonder torens, minstens 8 randgetallen; soms moet je rijen uitproberen in je hoofd.
    // Moeilijk: 5×5, minstens 9 randgetallen, liefst een puzzel waar de simpele regels niet genoeg zijn.
    const n = level === 'moeilijk' ? 5 : 4;
    const mode = level === 'makkelijk' ? 'simpel' : 'slim';
    const minClues = level === 'moeilijk' ? 9 : 8;
    const lines = towerLines(n);
    let best = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      const sol = randomLatin(n, rng);
      const clues = lines.map(function (ln) { return visible(ln.cells.map(function (i) { return sol[i]; })); });
      const givens = sol.slice();
      const ok = function () { return solveTowers(n, clues, givens, mode).solved; };
      const keepGivens = level === 'makkelijk' ? 3 : 0;
      let left = n * n;
      for (const i of shuffle(range(n * n), rng)) {
        if (left <= keepGivens) break;
        const v = givens[i];
        givens[i] = 0;
        if (ok()) left--; else givens[i] = v;
      }
      if (level !== 'makkelijk') {
        let count = 4 * n;
        for (const k of shuffle(range(4 * n), rng)) {
          if (count <= minClues) break;
          const v = clues[k];
          clues[k] = 0;
          if (ok()) count--; else clues[k] = v;
        }
      }
      // Moeilijk: liefst een puzzel waar de simpele regels niet genoeg zijn.
      const hard = level !== 'makkelijk' && !solveTowers(n, clues, givens, 'simpel').solved;
      const cand = { sol: sol, clues: clues, givens: givens.slice() };
      if (!best) best = cand;
      if (level === 'makkelijk' || hard) { best = cand; break; }
    }
    const side = function (name) { return range(n).map(function (k) { return best.clues[['top', 'bottom', 'left', 'right'].indexOf(name) * n + k]; }); };
    return {
      game: 'torens', level: level, seed: seed, code: 'torens-' + level + '-' + seed,
      n: n, solution: best.sol, givens: best.givens, clueList: best.clues.slice(),
      clues: { top: side('top'), bottom: side('bottom'), left: side('left'), right: side('right') },
    };
  }

  // ================================================================ logigram
  // Kinderen, elk met een ander huisdier / een andere trui / een andere hobby.
  // Aanwijzingen in gewone zinnen; de puzzel wordt opgelost in een raster met ✔ en ✘.

  const NAMES = ['Sam', 'Lotte', 'Noor', 'Daan', 'Mila', 'Finn', 'Zoë', 'Bram', 'Liv', 'Tijn', 'Fleur', 'Ravi', 'Saar', 'Ayoub'];
  const CATEGORIES = {
    dier: {
      label: 'Huisdier',
      items: [
        { e: '🐱', n: 'poes', lw: 'de' }, { e: '🐶', n: 'hond', lw: 'de' }, { e: '🐰', n: 'konijn', lw: 'het' },
        { e: '🐟', n: 'goudvis', lw: 'de' }, { e: '🐹', n: 'hamster', lw: 'de' }, { e: '🐢', n: 'schildpad', lw: 'de' },
      ],
      has: function (it) { return 'heeft ' + it.lw + ' ' + it.e + ' ' + it.n; },
      not: function (it) { return 'heeft geen ' + it.e + ' ' + it.n; },
      notPl: function (it) { return 'hebben geen ' + it.e + ' ' + it.n; },
      who: function (it) { return 'het kind met ' + it.lw + ' ' + it.e + ' ' + it.n; },
    },
    trui: {
      label: 'Trui',
      items: [
        { e: '🔴', n: 'rode' }, { e: '🔵', n: 'blauwe' }, { e: '🟡', n: 'gele' },
        { e: '🟢', n: 'groene' }, { e: '🟣', n: 'paarse' }, { e: '🟠', n: 'oranje' },
      ],
      has: function (it) { return 'draagt de ' + it.e + ' ' + it.n + ' trui'; },
      not: function (it) { return 'draagt geen ' + it.e + ' ' + it.n + ' trui'; },
      notPl: function (it) { return 'dragen geen ' + it.e + ' ' + it.n + ' trui'; },
      who: function (it) { return 'het kind met de ' + it.e + ' ' + it.n + ' trui'; },
    },
    hobby: {
      label: 'Hobby',
      items: [
        { e: '⚽', n: 'voetbal' }, { e: '🩰', n: 'ballet' }, { e: '🏊', n: 'zwemmen' },
        { e: '🥋', n: 'judo' }, { e: '🤸', n: 'turnen' }, { e: '🏑', n: 'hockey' },
      ],
      has: function (it) { return 'zit op ' + it.e + ' ' + it.n; },
      not: function (it) { return 'zit niet op ' + it.e + ' ' + it.n; },
      notPl: function (it) { return 'zitten niet op ' + it.e + ' ' + it.n; },
      who: function (it) { return 'het kind dat op ' + it.e + ' ' + it.n + ' zit'; },
    },
  };
  const LOGI_SETUP = {
    makkelijk: { people: 3, cats: 1, types: ['not', 'nor', 'or'], maxIs: 0 },
    gemiddeld: { people: 3, cats: 2, types: ['not', 'nor', 'or', 'link', 'unlink', 'is'], maxIs: 1 },
    moeilijk: { people: 4, cats: 2, types: ['not', 'nor', 'or', 'link', 'unlink'], maxIs: 0 },
  };

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /**
   * Lost een logigram op zoals een kind in het raster werkt.
   * m[c][p][i]: 0 = nog niet bekend, 1 = ✘, 2 = ✔. Geeft { solved, m } terug.
   */
  function solveLogi(k, nCats, clues, start) {
    const m = start ? start.map(function (g) { return g.map(function (r) { return r.slice(); }); })
      : range(nCats).map(function () { return range(k).map(function () { return new Array(k).fill(0); }); });
    let changed = true;
    const set = function (c, p, i, v) {
      if (m[c][p][i] === v) return;
      if (m[c][p][i] !== 0) throw new Error('tegenspraak');
      m[c][p][i] = v; changed = true;
    };
    try {
      while (changed) {
        changed = false;
        for (const cl of clues) {
          if (cl.t === 'is') set(cl.c, cl.p, cl.i, 2);
          else if (cl.t === 'not') set(cl.c, cl.p, cl.i, 1);
          else if (cl.t === 'nor') { set(cl.c, cl.p, cl.i, 1); set(cl.c, cl.q, cl.i, 1); }
          else if (cl.t === 'or') {
            for (let p = 0; p < k; p++) if (p !== cl.p && p !== cl.q) set(cl.c, p, cl.i, 1);
            if (m[cl.c][cl.p][cl.i] === 1) set(cl.c, cl.q, cl.i, 2);
            if (m[cl.c][cl.q][cl.i] === 1) set(cl.c, cl.p, cl.i, 2);
          } else if (cl.t === 'link' || cl.t === 'unlink') {
            for (let p = 0; p < k; p++) {
              const a = m[cl.c][p][cl.i], b = m[cl.d][p][cl.j];
              if (cl.t === 'link') {
                if (a) set(cl.d, p, cl.j, a);
                if (b) set(cl.c, p, cl.i, b);
              } else {
                if (a === 2) set(cl.d, p, cl.j, 1);
                if (b === 2) set(cl.c, p, cl.i, 1);
              }
            }
          }
        }
        for (let c = 0; c < nCats; c++) {
          for (let p = 0; p < k; p++) {
            for (let i = 0; i < k; i++) {
              if (m[c][p][i] !== 2) continue;
              for (let x = 0; x < k; x++) { if (x !== i) set(c, p, x, 1); if (x !== p) set(c, x, i, 1); }
            }
            const openRow = range(k).filter(function (i) { return m[c][p][i] !== 1; });
            if (openRow.length === 1) set(c, p, openRow[0], 2);
            if (!openRow.length) throw new Error('tegenspraak');
          }
          for (let i = 0; i < k; i++) {
            const openCol = range(k).filter(function (p) { return m[c][p][i] !== 1; });
            if (openCol.length === 1) set(c, openCol[0], i, 2);
            if (!openCol.length) throw new Error('tegenspraak');
          }
        }
      }
    } catch (e) {
      return { solved: false, broken: true, m: m };
    }
    const solved = m.every(function (g) { return g.every(function (r) { return r.indexOf(2) >= 0; }); });
    return { solved: solved, broken: false, m: m };
  }

  function clueText(cl, people, cats) {
    const it = function (c, i) { return cats[c].items[i]; };
    const def = function (c) { return CATEGORIES[cats[c].key]; };
    switch (cl.t) {
      case 'is': return people[cl.p] + ' ' + def(cl.c).has(it(cl.c, cl.i)) + '.';
      case 'not': return people[cl.p] + ' ' + def(cl.c).not(it(cl.c, cl.i)) + '.';
      case 'nor': return people[cl.p] + ' en ' + people[cl.q] + ' ' + def(cl.c).notPl(it(cl.c, cl.i)) + '.';
      case 'or': return people[cl.p] + ' of ' + people[cl.q] + ' ' + def(cl.c).has(it(cl.c, cl.i)) + '.';
      case 'link': return cap(def(cl.c).who(it(cl.c, cl.i))) + ' ' + def(cl.d).has(it(cl.d, cl.j)) + '.';
      case 'unlink': return cap(def(cl.c).who(it(cl.c, cl.i))) + ' ' + def(cl.d).not(it(cl.d, cl.j)) + '.';
    }
    return '';
  }

  function generateLogigram(level, seed) {
    checkLevel(level);
    seed = normSeed(seed);
    const rng = makeRng('logigram', level, seed);
    const setup = LOGI_SETUP[level];
    const k = setup.people, nCats = setup.cats;
    const people = shuffle(NAMES.slice(), rng).slice(0, k);
    const catKeys = shuffle(Object.keys(CATEGORIES), rng).slice(0, nCats);
    const cats = catKeys.map(function (key) {
      const def = CATEGORIES[key];
      return { key: key, label: def.label, items: shuffle(def.items.slice(), rng).slice(0, k) };
    });
    // De items staan in het raster op volgorde; de oplossing zegt wie wat heeft.
    let best = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      const solution = cats.map(function () { return shuffle(range(k), rng); }); // solution[c][p] = item
      const owner = function (c, i) { return solution[c].indexOf(i); };
      const pool = [];
      const add = function (cl, w) { for (let x = 0; x < w; x++) pool.push(cl); };
      for (let c = 0; c < nCats; c++) {
        for (let p = 0; p < k; p++) {
          for (let i = 0; i < k; i++) {
            if (solution[c][p] === i) { if (setup.types.indexOf('is') >= 0) add({ t: 'is', c: c, p: p, i: i }, 1); }
            else add({ t: 'not', c: c, p: p, i: i }, 2);
          }
        }
        for (let i = 0; i < k; i++) {
          for (let p = 0; p < k; p++) {
            for (let q = p + 1; q < k; q++) {
              const o = owner(c, i);
              if (o === p || o === q) { if (setup.types.indexOf('or') >= 0) add({ t: 'or', c: c, p: p, q: q, i: i }, 1); }
              else if (setup.types.indexOf('nor') >= 0) add({ t: 'nor', c: c, p: p, q: q, i: i }, 1);
            }
          }
        }
      }
      if (nCats === 2) {
        for (let i = 0; i < k; i++) {
          for (let j = 0; j < k; j++) {
            const same = owner(0, i) === owner(1, j);
            const flip = rng() < 0.5;
            const cl = flip ? { c: 1, i: j, d: 0, j: i } : { c: 0, i: i, d: 1, j: j };
            if (same && setup.types.indexOf('link') >= 0) add(Object.assign({ t: 'link' }, cl), 2);
            if (!same && setup.types.indexOf('unlink') >= 0) add(Object.assign({ t: 'unlink' }, cl), 1);
          }
        }
      }
      shuffle(pool, rng);
      const clues = [];
      const seen = new Set();
      let isCount = 0;
      for (const cl of pool) {
        const key = JSON.stringify(cl);
        if (seen.has(key)) continue;
        if (cl.t === 'is' && isCount >= setup.maxIs) continue;
        seen.add(key);
        clues.push(cl);
        if (cl.t === 'is') isCount++;
        if (solveLogi(k, nCats, clues).solved) break;
      }
      if (!solveLogi(k, nCats, clues).solved) continue;
      // Overbodige aanwijzingen weghalen.
      for (let x = clues.length - 1; x >= 0; x--) {
        const without = clues.slice(0, x).concat(clues.slice(x + 1));
        if (solveLogi(k, nCats, without).solved) clues.splice(x, 1);
      }
      // Bij twee soorten: minstens één aanwijzing die ze aan elkaar knoopt.
      const linked = nCats === 1 || clues.some(function (cl) { return cl.t === 'link' || cl.t === 'unlink'; });
      const cand = { solution: solution, clues: shuffle(clues, rng) };
      if (!best || (linked && !best.linked)) { best = cand; best.linked = linked; }
      if (linked) break;
    }
    return {
      game: 'logigram', level: level, seed: seed, code: 'logigram-' + level + '-' + seed,
      people: people, cats: cats, solution: best.solution,
      clues: best.clues.map(function (cl) { return Object.assign({ text: clueText(cl, people, cats) }, cl); }),
    };
  }

  // ================================================================ nonogram
  // Kleur de goede vakjes; de getallen zeggen hoeveel vakjes achter elkaar gekleurd zijn.
  // De plaatjes zijn met de hand getekend. Kan een plaatje niet helemaal met de
  // rij-en-kolomregels opgelost worden, dan staan er een paar vakjes al ingekleurd.

  const PICTURES = {
    makkelijk: [
      { name: 'hartje', e: '❤️', color: '#e2405a', rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
      { name: 'huisje', e: '🏠', color: '#e07a2e', rows: ['..#..', '.###.', '#####', '##.##', '##.##'] },
      { name: 'boom', e: '🌳', color: '#22b48f', rows: ['.###.', '#####', '.###.', '..#..', '..#..'] },
      { name: 'ster', e: '⭐', color: '#e0a400', rows: ['..#..', '#####', '.###.', '.#.#.', '#...#'] },
      { name: 'paddenstoel', e: '🍄', color: '#d6334a', rows: ['.###.', '#####', '#.#.#', '..#..', '.###.'] },
      { name: 'poes', e: '🐱', color: '#8f6cff', rows: ['#...#', '##.##', '#####', '#.#.#', '.###.'] },
      { name: 'bloem', e: '🌷', color: '#ff4f9a', rows: ['#.#.#', '#####', '.###.', '..#..', '.##..'] },
      { name: 'pijl', e: '⬆️', color: '#3fa9f5', rows: ['..#..', '.###.', '#####', '..#..', '..#..'] },
      { name: 'raket', e: '🚀', color: '#3fa9f5', rows: ['..#..', '.###.', '.#.#.', '#####', '#.#.#'] },
      { name: 'paraplu', e: '☂️', color: '#8f6cff', rows: ['.###.', '#####', '..#..', '..#..', '.##..'] },
      { name: 'maan', e: '🌙', color: '#e0a400', rows: ['.###.', '##...', '#....', '##...', '.###.'] },
      { name: 'kroon', e: '👑', color: '#e0a400', rows: ['#.#.#', '#####', '#.#.#', '#####', '.....'] },
    ],
    gemiddeld: [
      { name: 'appel', e: '🍎', color: '#d6334a', rows: ['...##..', '..#....', '.##.##.', '#######', '#######', '.#####.', '..###..'] },
      { name: 'vis', e: '🐟', color: '#3fa9f5', rows: ['..###...#', '.#####.##', '#.#######', '.#####.##', '..###...#'] },
      { name: 'ijsje', e: '🍦', color: '#ff4f9a', rows: ['.####.', '######', '######', '.####.', '.####.', '..##..', '..##..'] },
      { name: 'kroon', e: '👑', color: '#e0a400', rows: ['#..#..#', '##.#.##', '#######', '#.#.#.#', '#######'] },
      { name: 'zon', e: '☀️', color: '#f08a00', rows: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'] },
      { name: 'eend', e: '🦆', color: '#e0a400', rows: ['..##...', '.#.#...', '####...', '..##..#', '..#####', '..#####', '...###.'] },
      { name: 'zeilboot', e: '⛵', color: '#3fa9f5', rows: ['...#...', '...##..', '...###.', '...#...', '#######', '.#####.'] },
      { name: 'mok', e: '☕', color: '#a0522d', rows: ['#####..', '######.', '#####.#', '#####.#', '######.', '#####..', '.###...'] },
      { name: 'bel', e: '🔔', color: '#e0a400', rows: ['...#...', '..###..', '.#####.', '.#####.', '.#####.', '#######', '...#...'] },
      { name: 'robot', e: '🤖', color: '#76699a', rows: ['...#...', '.#####.', '.#.#.#.', '.#####.', '#.###.#', '#.###.#', '..#.#..'] },
      { name: 'spookje', e: '👻', color: '#8f6cff', rows: ['..###..', '.#####.', '##.#.##', '#######', '#######', '#######', '#.#.#.#'] },
    ],
    moeilijk: [
      { name: 'uil', e: '🦉', color: '#a0522d', rows: ['.#......#.', '.########.', '##..##..##', '##..##..##', '##########', '####..####', '##########', '.########.', '..######..', '..#.##.#..'] },
      { name: 'poes', e: '🐱', color: '#f08a00', rows: ['#........#', '##......##', '###....###', '##########', '#..####..#', '#..####..#', '##########', '####..####', '.###..###.', '..######..'] },
      { name: 'raket', e: '🚀', color: '#3fa9f5', rows: ['....##....', '...####...', '...####...', '..######..', '..##..##..', '..##..##..', '..######..', '.########.', '##.####.##', '#..#..#..#'] },
      { name: 'kasteel', e: '🏰', color: '#8f6cff', rows: ['#.#.##.#.#', '##########', '##########', '.########.', '.##.##.##.', '.########.', '.########.', '.###..###.', '.###..###.', '.###..###.'] },
      { name: 'schildpad', e: '🐢', color: '#22b48f', rows: ['...####...', '..######.#', '.#########', '##########', '.########.', '.#.#..#.#.'] },
      { name: 'vlinder', e: '🦋', color: '#ff4f9a', rows: ['##......##', '###.##.###', '##########', '.########.', '....##....', '.########.', '##########', '###.##.###', '##......##'] },
      { name: 'zeilboot', e: '⛵', color: '#3fa9f5', rows: ['....#.....', '....##....', '....###...', '....####..', '....#####.', '....#.....', '##########', '.########.', '..######..'] },
      { name: 'auto', e: '🚗', color: '#d6334a', rows: ['..#####...', '.##.#.##..', '##########', '##########', '.##....##.'] },
      { name: 'paddenstoel', e: '🍄', color: '#d6334a', rows: ['...####...', '.##.##.##.', '##########', '#.######.#', '##########', '...####...', '...####...', '..######..'] },
      { name: 'kerstboom', e: '🎄', color: '#1f8a4c', rows: ['....##....', '...####...', '..######..', '...####...', '..######..', '.########.', '..######..', '.########.', '##########', '....##....'] },
    ],
  };

  function lineClue(cells) {
    const out = [];
    let run = 0;
    for (const v of cells) {
      if (v) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out.length ? out : [0];
  }

  // Alle manieren om de blokken van `clue` in een rij van lengte len te leggen die
  // passen bij wat al bekend is (known: -1 onbekend, 0 leeg, 1 gekleurd).
  // Geeft per vakje terug: kan het leeg zijn, kan het gekleurd zijn.
  function lineOptions(clue, known) {
    const len = known.length;
    const blocks = clue[0] === 0 ? [] : clue;
    const canFill = new Array(len).fill(false), canEmpty = new Array(len).fill(false);
    const memo = new Map();
    // fits(b, pos): kunnen blokken b.. gelegd worden vanaf pos? Vult canFill/canEmpty bij het terugkeren.
    function fits(b, pos) {
      const key = b * 64 + pos;
      if (memo.has(key)) return memo.get(key);
      let ok = false;
      if (b === blocks.length) {
        ok = true;
        for (let x = pos; x < len; x++) if (known[x] === 1) { ok = false; break; }
        if (ok) for (let x = pos; x < len; x++) canEmpty[x] = true;
        memo.set(key, ok);
        return ok;
      }
      const size = blocks[b];
      for (let start = pos; start + size <= len; start++) {
        if (start > pos && known[start - 1] === 1) break; // een gekleurd vakje overgeslagen
        let fit = true;
        for (let x = start; x < start + size; x++) if (known[x] === 0) { fit = false; break; }
        if (!fit) continue;
        const end = start + size;
        if (end < len && known[end] === 1) continue;
        const next = end < len ? end + 1 : end;
        if (fits(b + 1, next)) {
          ok = true;
          for (let x = pos; x < start; x++) canEmpty[x] = true;
          for (let x = start; x < end; x++) canFill[x] = true;
          if (end < len) canEmpty[end] = true;
        }
      }
      memo.set(key, ok);
      return ok;
    }
    const possible = fits(0, 0);
    return { possible: possible, canFill: canFill, canEmpty: canEmpty };
  }

  // Lost een nonogram op met alleen rij- en kolomregels. known: R*C, -1 onbekend.
  // rounds: hoeveel rondes maximaal (Infinity = tot het niet verder kan).
  function solveNono(rowClues, colClues, known, rounds) {
    const R = rowClues.length, C = colClues.length;
    const g = known.slice();
    let changed = true, round = 0, broken = false;
    const deduced = [];
    while (changed && round < (rounds || Infinity) && !broken) {
      changed = false;
      round++;
      const snapshot = g.slice();
      const doLine = function (idx, clue) {
        const opts = lineOptions(clue, idx.map(function (i) { return snapshot[i]; }));
        if (!opts.possible) { broken = true; return; }
        idx.forEach(function (i, x) {
          if (g[i] !== -1) return;
          if (opts.canFill[x] && !opts.canEmpty[x]) { g[i] = 1; changed = true; deduced.push(i); }
          else if (!opts.canFill[x] && opts.canEmpty[x]) { g[i] = 0; changed = true; deduced.push(i); }
        });
      };
      for (let r = 0; r < R && !broken; r++) doLine(range(C).map(function (c) { return r * C + c; }), rowClues[r]);
      for (let c = 0; c < C && !broken; c++) doLine(range(R).map(function (r) { return r * C + c; }), colClues[c]);
    }
    return { solved: !broken && g.every(function (v) { return v !== -1; }), broken: broken, grid: g, deduced: deduced };
  }

  function generateNonogram(level, seed) {
    checkLevel(level);
    seed = normSeed(seed);
    const pics = PICTURES[level];
    const pic = pics[seed % pics.length];
    const mirror = Math.floor(seed / pics.length) % 2 === 1;
    const rows = pic.rows.map(function (r) { return mirror ? r.split('').reverse().join('') : r; });
    const R = rows.length, C = rows[0].length;
    const solution = [];
    rows.forEach(function (r) { r.split('').forEach(function (ch) { solution.push(ch === '#' ? 1 : 0); }); });
    const rowClues = range(R).map(function (r) { return lineClue(solution.slice(r * C, r * C + C)); });
    const colClues = range(C).map(function (c) { return lineClue(range(R).map(function (r) { return solution[r * C + c]; })); });
    // Vakjes die al ingekleurd zijn als de regels alleen niet genoeg zijn.
    const rng = makeRng('nonogram', level, seed);
    const givens = new Array(R * C).fill(-1);
    let res = solveNono(rowClues, colClues, givens);
    while (!res.solved) {
      const open = range(R * C).filter(function (i) { return res.grid[i] === -1 && solution[i] === 1; });
      const pick = open.length ? open[Math.floor(rng() * open.length)] : range(R * C).find(function (i) { return res.grid[i] === -1; });
      givens[pick] = solution[pick];
      res = solveNono(rowClues, colClues, givens);
    }
    return {
      game: 'nonogram', level: level, seed: seed, code: 'nonogram-' + level + '-' + seed,
      name: pic.name, emoji: pic.e, color: pic.color, rows: R, cols: C,
      solution: solution, rowClues: rowClues, colClues: colClues,
      givens: givens.map(function (v) { return v === 1 ? 1 : v === 0 ? 2 : 0; }), // 1 = al gekleurd, 2 = al een kruisje
      pictures: pics.length,
    };
  }

  // ================================================================ sommen
  // Een rekenrondje van 10 sommen. Geen echte puzzel met één oplossing, maar wel deterministisch per seed.
  // ★: erbij en eraf tot 5, met plaatjes en een verhaaltje. ★★: tot 10, in een tienveld (vijfstructuur).
  // ★★★: tot 20 met twee tienvelden, ook over de 10 heen (8 + 5), en een paar sommen met een gat: 9 + ? = 14.
  const SOM_DINGEN = ['🍎', '🍓', '🐤', '🐟', '🎈', '⭐', '🚗', '🌸', '🐞', '🍪', '🧁', '🐸', '🦋', '🍌', '🐱', '🐶', '🌻', '🍒', '🐝', '🍩'];
  // tien: sommen met de vriendjes van 10 (7 + ? = 10), de basis voor "maak eerst de 10 vol".
  // lo: de kleinste uitkomst bij erbij (en het kleinste startgetal bij eraf), zodat er echt iets te rekenen valt.
  const SOM_SETUP = {
    makkelijk: { max: 5, lo: 2, plus: 6, min: 4, gat: 0, tien: 0, nul: false },
    gemiddeld: { max: 10, lo: 4, plus: 4, min: 4, gat: 0, tien: 2, nul: false },
    moeilijk: { max: 20, lo: 8, plus: 3, min: 2, gat: 2, tien: 3, nul: true },
  };
  function generateSommen(level, seed) {
    checkLevel(level);
    seed = normSeed(seed);
    const cfg = SOM_SETUP[level], rng = makeRng('sommen', level, seed);
    const pick = function (lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); };
    const seen = {};
    const items = [];
    function add(make, k) {
      for (let n = 0; n < k; n++) {
        for (let tries = 0; tries < 200; tries++) {
          const it = make();
          const key = it.op + it.a + ',' + it.b + (it.missing ? '?' : '');
          if (seen[key]) continue;
          seen[key] = true;
          items.push(it);
          break;
        }
      }
    }
    // Het deel dat erbij komt, eraf gaat of mist, is hooguit 10: dat blijft te tellen en past in één tienveld.
    const part = function (n) { return pick(1, Math.min(10, n)); };
    let zero = 0;
    // Erbij: niet te klein, zodat er echt iets te rekenen valt.
    add(function () {
      const c = pick(cfg.lo, cfg.max), b = part(c - 1), a = c - b;
      return { a: a, b: b, op: '+', ans: c, c: c, missing: false };
    }, cfg.plus);
    // Eraf: de uitkomst is minstens 1, behalve hooguit één keer bij ★★★ (6 − 6 = 0).
    add(function () {
      const a = pick(Math.max(2, cfg.lo - 1), cfg.max);
      const nul = cfg.nul && !zero && a <= 10 && rng() < 0.15;
      if (nul) zero++;
      const b = nul ? a : part(a - 1);
      return { a: a, b: b, op: '-', ans: a - b, c: a - b, missing: false };
    }, cfg.min);
    // Met een gat: a + ? = c (niet 10: dat zijn de vriendjes hieronder).
    add(function () {
      let c = pick(cfg.lo, cfg.max - 1);
      if (c >= 10) c++;
      const b = part(c - 1), a = c - b;
      return { a: a, b: c - a, op: '+', ans: c - a, c: c, missing: true };
    }, cfg.gat);
    // Vriendjes van 10: a + ? = 10.
    add(function () {
      const a = pick(1, 9);
      return { a: a, b: 10 - a, op: '+', ans: 10 - a, c: 10, missing: true, tien: true };
    }, cfg.tien);
    shuffle(items, rng);
    // Begin met een gewone erbij-som: dat is het fijnste om mee te starten.
    const first = items.findIndex(function (it) { return it.op === '+' && !it.missing; });
    if (first > 0) items.unshift(items.splice(first, 1)[0]);
    const things = shuffle(SOM_DINGEN.slice(), rng);
    items.forEach(function (it, i) { it.thing = things[i % things.length]; });
    return { game: 'sommen', level: level, seed: seed, code: 'sommen-' + level + '-' + seed, max: cfg.max, items: items };
  }

  // ================================================================ algemeen
  function generate(game, level, seed) {
    if (game === 'torens') return generateTorens(level, seed);
    if (game === 'logigram') return generateLogigram(level, seed);
    if (game === 'nonogram') return generateNonogram(level, seed);
    if (game === 'sommen') return generateSommen(level, seed);
    throw new Error('Onbekende puzzel: ' + game);
  }
  function parseCode(code) {
    const m = /^(torens|logigram|nonogram|sommen)-(makkelijk|gemiddeld|moeilijk)-(\d+)$/.exec(String(code || ''));
    return m ? { game: m[1], level: m[2], seed: Number(m[3]) } : null;
  }

  return {
    LEVELS: LEVELS, GAMES: GAMES, CATEGORIES: CATEGORIES, PICTURES: PICTURES, SOM_SETUP: SOM_SETUP,
    generate: generate, parseCode: parseCode,
    visible: visible, towerLines: towerLines, solveTowers: solveTowers,
    solveLogi: solveLogi, lineClue: lineClue, lineOptions: lineOptions, solveNono: solveNono,
  };
});
