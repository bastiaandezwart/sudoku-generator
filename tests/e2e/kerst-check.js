// Kerstthema: decembertip van het uiltje, kerstplaatjes, sneeuw, kerstmuts en de tekst bij winnen.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  // Klok op 15 december, zodat de decembertip altijd te zien is.
  await ctx.addInitScript(() => {
    const D = Date, fixed = new D('2026-12-15T10:00:00').getTime(), off = fixed - D.now();
    window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])); } static now() { return D.now() + off; } };
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/kids.html');
  await p.evaluate(() => localStorage.clear());
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  console.log('decembertip:', await p.textContent('#bubble'));
  console.log('thema-knoppen:', (await p.locator('#themes .choice').allTextContents()).join(' | '));
  await p.screenshot({ path: out + '/kerst-0-tip.png' });
  await p.click('#ask-kerst'); await p.waitForTimeout(600);
  console.log('na Ja, kerst!:', await p.textContent('#bubble'));
  console.log('body.kerst:', await p.evaluate(() => document.body.classList.contains('kerst')),
    '| vlokken:', await p.locator('#snow canvas').count() + ' sneeuwcanvas',
    '| muts zichtbaar:', await p.isVisible('.owl .hat'),
    '| palet:', (await p.locator('.pick').allTextContents()).join(' '));
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:v1')).settings.theme);
  console.log('opgeslagen thema:', saved);
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/kerst-1-telefoon.png' });
  // herladen: blijft kerst, geen decembertip meer
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  console.log('na herladen: kerst =', await p.evaluate(() => document.body.classList.contains('kerst')), '| uiltje:', await p.textContent('#bubble'));
  // oplossen
  const g = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('puzzelpret:v1')).game.code.split('-'); return Sudoku.generate(+c[0], c[1], +c[2]); });
  for (let i = 0; i < g.puzzle.length; i++) if (!g.puzzle[i]) { await p.click(`.cell[data-index="${i}"]`); await p.click(`.pick >> nth=${g.solution[i] - 1}`); }
  await p.waitForSelector('#party:not([hidden])');
  console.log('winnen:', await p.textContent('#bubble'));
  await p.click('#stick');
  await p.waitForSelector('#book-after:not([hidden])', { timeout: 9000 });
  // terug naar dieren: geen sneeuw en geen muts
  await p.click('#theme-dieren'); await p.waitForTimeout(300);
  console.log('dieren: kerst =', await p.evaluate(() => document.body.classList.contains('kerst')), '| vlokken:', await p.locator('#snow canvas').count() + ' sneeuwcanvas', '| muts:', await p.isVisible('.owl .hat'));
  // breed scherm
  await p.click('#theme-kerst'); await p.setViewportSize({ width: 1100, height: 900 }); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/kerst-2-breed.png' });
  // minder beweging: geen sneeuw
  await p.emulateMedia({ reducedMotion: 'reduce' });
  console.log('minder beweging: sneeuw zichtbaar =', await p.isVisible('#snow'));
  console.log('errors', errs);
  await b.close();
})();
