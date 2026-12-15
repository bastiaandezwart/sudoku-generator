const { chromium } = require('playwright');
// Een bladzijde vol maken: 24 van de 25 stickers klaarzetten, een puzzel oplossen, de laatste plakken.
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 800 } });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + process.cwd() + '/kids.html');
  await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  const set = await p.evaluate(() => {
    // de set staat in de pagina; lees hem uit de geestjes op de 4×4 ★-bladzijde
    return [...document.querySelectorAll('.page[data-page="1"] .slot')].map(s => s.dataset.s);
  });
  const missing = set[7];
  const st = set.filter(s => s !== missing).map(s => ({ s, level: 'makkelijk', size: 4, t: 1 }));
  await p.evaluate((st) => { const v = JSON.parse(localStorage.getItem('puzzelpret:v1')); v.stickers = st; localStorage.setItem('puzzelpret:v1', JSON.stringify(v)); }, st);
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  async function win() {
    const g = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('puzzelpret:v1')).game.code.split('-'); return Sudoku.generate(+c[0], c[1], +c[2]); });
    for (let i = 0; i < g.puzzle.length; i++) if (!g.puzzle[i]) { await p.click(`.cell[data-index="${i}"]`); await p.click(`.pick >> nth=${g.solution[i] - 1}`); }
    await p.waitForSelector('#party:not([hidden])');
    return p.evaluate(() => document.getElementById('party-sticker').firstChild.textContent);
  }
  const got = await win();
  console.log('ontbrekende sticker:', missing, '| gekregen:', got, '| juist:', got === missing);
  await p.waitForTimeout(3300);
  await p.click('#stick');
  await p.waitForSelector('#mega:not([hidden])', { timeout: 10000 });
  console.log('feest zichtbaar | titel:', (await p.textContent('#mega-title')).replace(/\s+/g, ' '), '| sub:', await p.textContent('#mega-sub'));
  await p.waitForTimeout(2200);
  console.log('deeltjes na 2 s:', await p.getAttribute('#mega-canvas', 'data-n'));
  await p.screenshot({ path: out + '/mega-2s.png' });
  await p.waitForTimeout(5000);
  console.log('deeltjes in de finale:', await p.getAttribute('#mega-canvas', 'data-n'));
  await p.screenshot({ path: out + '/mega-finale.png' });
  await p.click('#mega-close');
  console.log('na sluiten: feest weg =', await p.isHidden('#mega'), '| uiltje:', await p.textContent('#bubble'));
  console.log('Vol-knop op de bladzijde:', await p.locator('.page[data-page="1"] .full-chip').count());
  await p.click('#book-next-puzzle'); await p.waitForTimeout(500);
  // dubbele sticker op een volle bladzijde: geen nieuw feest
  await win(); await p.waitForTimeout(3300); await p.click('#stick');
  await p.waitForSelector('#book-after:not([hidden])', { timeout: 10000 }); await p.waitForTimeout(1500);
  console.log('dubbele sticker start geen feest:', await p.isHidden('#mega'));
  // nog eens afspelen via de knop
  await p.locator('.page[data-page="1"] .full-chip').click(); await p.waitForTimeout(400);
  console.log('Vol-knop speelt feest af:', await p.isVisible('#mega'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  console.log('Escape sluit:', await p.isHidden('#mega'), '| scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  console.log('errors', errs); await b.close();
})();
