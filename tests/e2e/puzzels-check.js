// Andere puzzels: slot, vrijspelen, nonogram / logigram / torenpuzzel oplossen, stickers, ouderscherm.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + process.cwd() + '/kids.html');
  await p.evaluate(() => { localStorage.clear(); });
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  const bubble = () => p.textContent('#bubble');
  const modes = () => p.$$eval('.mode', bs => bs.map(x => x.textContent.trim() + (x.classList.contains('locked') ? ' [slot]' : '')).join(' | '));

  // 1. Alles op slot
  console.log('tegels zonder stickers:', await modes());
  await p.click('.mode[data-mode="torens"]');
  console.log('tik op slot:', await bubble());
  await p.screenshot({ path: out + '/p1-slot.png' });

  // 2. Tien 6×6 ★★-sudoku's: nonogram en logigram gaan open, torens nog niet
  await p.evaluate(() => {
    const set = ['🐋', '🦈', '🦀', '🐡', '🦑', '🦞', '🐚', '🐊', '🐘', '🦛'];
    localStorage.setItem('puzzelpret:v1', JSON.stringify({ stickers: set.map(s => ({ s, level: 'gemiddeld', size: 6, t: 1 })) }));
  });
  await p.reload(); await p.waitForSelector('#unlock:not([hidden])');
  console.log('vrijgespeeld:', await p.textContent('#unlock-text'));
  await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/p2-vrijgespeeld.png' });
  await p.click('#unlock-go');
  await p.waitForSelector('.ng');
  console.log('tegels:', await modes());
  console.log('modus:', await p.evaluate(() => document.body.dataset.mode), '| uiltje:', await bubble());

  async function stick() {
    await p.waitForSelector('#party:not([hidden])', { timeout: 5000 });
    const info = { tekst: await p.textContent('#party-text'), sticker: await p.textContent('#party-sticker-text'), cls: await p.getAttribute('#party-sticker', 'class') };
    await p.waitForTimeout(1200);
    await p.click('#stick');
    await p.waitForSelector('#book-after:not([hidden])', { timeout: 9000 });
    info.boek = await p.textContent('#page-label');
    return info;
  }
  const code = (g) => p.evaluate((g) => JSON.parse(localStorage.getItem('puzzelpret:v1')).alt[g].code, g);
  const gen = (g) => p.evaluate((c) => { const x = Puzzels.parseCode(c); return Puzzels.generate(x.game, x.level, x.seed); }, g);

  // 3. Nonogram: half kleuren (met één fout en een veeg), screenshot, dan afmaken
  let pz = await gen(await code('nonogram'));
  console.log('nonogram:', pz.name, pz.rows + '×' + pz.cols, 'gegeven:', pz.givens.filter(Boolean).length);
  const fills = pz.solution.map((v, i) => v && !pz.givens[i] ? i : -1).filter(i => i >= 0);
  const empty = pz.solution.findIndex((v, i) => !v && !pz.givens[i]);
  await p.click(`.ng-cell[data-i="${empty}"]`);
  console.log('fout gekleurd:', await bubble(), '| rood:', await p.locator('.ng-cell.wrong').count());
  await p.click(`.ng-cell[data-i="${empty}"]`); // weer weg
  // vegen over de eerste rij met gekleurde vakjes
  const r0 = pz.rowClues.findIndex(c => c[0] === pz.cols);
  if (r0 >= 0) {
    await p.locator('.ng').scrollIntoViewIfNeeded();
    const a = await p.locator(`.ng-cell[data-i="${r0 * pz.cols}"]`).boundingBox(), z = await p.locator(`.ng-cell[data-i="${r0 * pz.cols + pz.cols - 1}"]`).boundingBox();
    await p.mouse.move(a.x + 5, a.y + 5); await p.mouse.down(); await p.mouse.move(z.x + 5, z.y + 5, { steps: 8 }); await p.mouse.up();
    console.log('geveegd rij', r0, '->', await p.locator('.ng-rc.done').count(), 'rijen klaar');
  }
  for (const i of fills.slice(0, Math.floor(fills.length / 2))) if (!(await p.getAttribute(`.ng-cell[data-i="${i}"]`, 'class')).includes(' f')) await p.click(`.ng-cell[data-i="${i}"]`);
  await p.click('.tool[data-tool="2"]'); await p.click(`.ng-cell[data-i="${empty}"]`);
  await p.click('#hint'); console.log('hulp:', await bubble());
  await p.screenshot({ path: out + '/p3-nonogram.png', fullPage: true });
  await p.click('.tool[data-tool="1"]');
  for (const i of fills) if (!(await p.getAttribute(`.ng-cell[data-i="${i}"]`, 'class')).includes(' f')) await p.click(`.ng-cell[data-i="${i}"]`);
  await p.waitForTimeout(700);
  console.log('onthuld:', await bubble());
  await p.screenshot({ path: out + '/p4-nonogram-af.png' });
  console.log('nonogram gewonnen:', JSON.stringify(await stick()));

  // 4. Logigram (het feestje komt na het plakken)
  await p.waitForSelector('#unlock:not([hidden])', { timeout: 5000 });
  console.log('tweede feestje:', await p.textContent('#unlock-text'));
  await p.click('#unlock-go'); await p.waitForSelector('.lg');
  pz = await gen(await code('logigram'));
  console.log('logigram:', pz.people.join(', '), '|', pz.clues.map(c => c.text).join(' / '));
  // eerst een paar ✘ met de juiste aanwijzing, dan één foute ✔
  const nots = pz.clues.filter(c => c.t === 'not');
  for (const cl of nots) await p.click(`.lg-cell[data-c="${cl.c}"][data-p="${cl.p}"][data-i="${cl.i}"]`);
  await p.click('.lg-clue >> nth=0');
  await p.click('.tool[data-tool="2"]');
  const wrongI = (pz.solution[0][0] + 1) % pz.people.length;
  await p.click(`.lg-cell[data-c="0"][data-p="0"][data-i="${wrongI}"]`);
  console.log('foute ✔:', await bubble());
  await p.screenshot({ path: out + '/p5-logigram.png', fullPage: true });
  await p.click(`.lg-cell[data-c="0"][data-p="0"][data-i="${wrongI}"]`); // weer weg
  for (let c = 0; c < pz.cats.length; c++) for (let q = 0; q < pz.people.length; q++) await p.click(`.lg-cell[data-c="${c}"][data-p="${q}"][data-i="${pz.solution[c][q]}"]`);
  console.log('logigram gewonnen:', JSON.stringify(await stick()));

  // 5. Torenpuzzel: ouder zet hem open
  await p.waitForTimeout(2200);
  const gate = async () => { await p.click('#parent-open'); const q = await p.textContent('#gate-q'); const [x, y] = q.split('×').map(Number); await p.fill('#gate-input', String(x * y)); await p.click('#gate-form button'); };
  await gate();
  await p.selectOption('#gl-torens', 'open');
  console.log('ouder:', await p.textContent('#game-lock-saved'));
  await p.evaluate(() => document.querySelector('.game-locks').scrollIntoView());
  await p.screenshot({ path: out + '/p6-ouder-slot.png' });
  await p.evaluate(() => document.querySelector('#parent-body section').scrollIntoView());
  await p.screenshot({ path: out + '/p7-ouder-overzicht.png' });
  await p.click('#parent-close');
  await p.waitForSelector('#unlock:not([hidden])', { timeout: 3000 });
  await p.click('#unlock-go'); await p.waitForSelector('.tw-board');
  pz = await gen(await code('torens'));
  console.log('torens:', pz.n + '×' + pz.n, JSON.stringify(pz.clues));
  const opens = pz.solution.map((v, i) => pz.givens[i] ? -1 : i).filter(i => i >= 0);
  // één foute toren
  const i0 = opens[0], bad = pz.solution[i0] % pz.n + 1;
  await p.click(`.tw-cell[data-i="${i0}"]`); await p.click(`.tw-pick[data-v="${bad}"]`);
  console.log('foute toren:', await bubble());
  for (const i of opens.slice(1, 6)) { await p.click(`.tw-cell[data-i="${i}"]`); await p.click(`.tw-pick[data-v="${pz.solution[i]}"]`); }
  await p.click('.tw-clue[data-li] >> nth=0');
  await p.screenshot({ path: out + '/p8-torens.png', fullPage: true });
  for (const i of opens) { await p.click(`.tw-cell[data-i="${i}"]`); await p.click(`.tw-pick[data-v="${pz.solution[i]}"]`); }
  console.log('torens gewonnen:', JSON.stringify(await stick()));
  await p.waitForTimeout(1200);
  console.log('boekdelen:', (await p.locator('#book-sizes button').allTextContents()).join(' | '));
  await p.screenshot({ path: out + '/p9-boek.png', fullPage: true });

  // 6. Terug naar sudoku en weer naar torens: spel blijft bewaard; herladen ook
  await p.click('.mode[data-mode="sudoku"]');
  console.log('sudoku zichtbaar:', await p.isVisible('#board'), '| torens verborgen:', !(await p.isVisible('.tw-board')));
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  await p.click('.mode[data-mode="nonogram"]');
  console.log('na herladen nonogram:', await bubble());
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:v1')));
  console.log('stickers:', st.stickers.filter(x => x.game).map(x => x.game + ':' + x.s).join(' '), '| log:', await p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:extra')).games.map(g => g.g + (g.solved ? '✓' : '') + ' f' + g.mistakes + ' h' + g.hints).join(', ')));
  console.log('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  console.log('errors', errs);
  await b.close();
})();
