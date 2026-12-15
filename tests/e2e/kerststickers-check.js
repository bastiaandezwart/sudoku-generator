// Kerststickers: met de kerstplaatjes verdien je een kerststicker voor de kerstbladzijde (🎄-tabblad).
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 });
  // Klok op 15 december: het kerstthema bestaat alleen in de kersttijd.
  await ctx.addInitScript(() => {
    const D = Date, off = new D('2026-12-15T10:00:00').getTime() - D.now();
    window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])); } static now() { return D.now() + off; } };
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/kids.html');
  // Begin met één gewone sticker, één kerststicker en een kapotte kerststicker (geen kerst-emoji).
  await p.evaluate(() => localStorage.setItem('puzzelpret:v1', JSON.stringify({ settings: { theme: 'kerst' }, stickers: [
    { s: '🐞', level: 'makkelijk', size: 4 }, { s: '🎅', level: 'gemiddeld', size: 6, set: 'kerst' }, { s: '🐞', level: 'makkelijk', size: 4, set: 'kerst' } ] })));
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  const kept = () => p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:v1')).stickers.map(x => x.s + (x.set ? ':' + x.set : '')).join(' '));
  console.log('bewaard na laden:', await kept());
  console.log('tabbladen:', (await p.locator('.book-tab').allTextContents()).join(' | '));
  async function win() {
    const g = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('puzzelpret:v1')).game.code.split('-'); return Sudoku.generate(+c[0], c[1], +c[2]); });
    for (let i = 0; i < g.puzzle.length; i++) if (!g.puzzle[i]) { await p.click(`.cell[data-index="${i}"]`); await p.click(`.pick >> nth=${g.solution[i] - 1}`); }
    await p.waitForSelector('#party:not([hidden])');
    const info = { uiltje: await p.textContent('#bubble'), tekst: await p.textContent('#party-sticker-text'), cls: await p.getAttribute('#party-sticker', 'class') };
    await p.waitForTimeout(1500);
    if (out && !win.shot) { win.shot = 1; await p.screenshot({ path: out + '/kerststicker-feest.png' }); }
    await p.waitForTimeout(1800);
    await p.click('#stick');
    await p.waitForSelector('#book-after:not([hidden])', { timeout: 9000 });
    info.label = await p.textContent('#page-label'); info.na = await p.textContent('#book-after-text');
    return info;
  }
  console.log('kerst gewonnen:', JSON.stringify(await win()));
  console.log('stickers:', await kept());
  await p.waitForTimeout(1300);
  await p.screenshot({ path: out + '/kerstbladzijde.png', fullPage: true });
  console.log('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  // Tabbladen: ★ gaat naar 4×4 ★, 🎄 terug naar kerst
  await p.click('.book-tab[data-level="makkelijk"]'); await p.waitForTimeout(1300);
  console.log('na ★:', await p.textContent('#page-label'));
  await p.click('.book-tab[data-level="kerst"]'); await p.waitForTimeout(1300);
  console.log('na 🎄:', await p.textContent('#page-label'), '| maatknoppen aan:', await p.locator('#book-sizes button[aria-pressed="true"]').count());
  await p.click('#book-sizes button[data-size="6"]'); await p.waitForTimeout(1500);
  console.log('6×6 vanaf kerst:', await p.textContent('#page-label'));
  await p.click('.book-tab[data-level="kerst"]'); await p.waitForTimeout(1500);
  await p.click('.book-tab[data-level="gemiddeld"]'); await p.waitForTimeout(1500);
  console.log('kerst -> ★★ (kwam van 6×6):', await p.textContent('#page-label'));
  // Gewoon thema: weer een gewone sticker
  await p.click('#theme-dieren'); await p.click('#size-4'); await p.waitForTimeout(600);
  const w2 = await win();
  console.log('dieren gewonnen:', w2.tekst, '|', w2.label);
  // Bijna volle kerstbladzijde: de 25e geeft het grote feest
  await p.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('puzzelpret:v1'));
    const all = ['🎄', '🎅', '🤶', '⛄', '☃️', '⛷️', '🔔', '🕯️', '❄️', '🧦', '🧣', '🧤', '👼', '🌲', '🏔️', '🍊', '🥛', '🎿', '⛸️', '🌨️', '🥶', '🏂', '🐻‍❄️', '☕', '🎶'];
    const have = new Set(d.stickers.filter(x => x.set === 'kerst').map(x => x.s));
    const miss = all.filter(s => !have.has(s));
    miss.slice(1).forEach(s => d.stickers.push({ s, level: 'makkelijk', size: 4, set: 'kerst', t: 1 }));
    d.settings.theme = 'kerst'; d.game = null;
    localStorage.setItem('puzzelpret:v1', JSON.stringify(d));
  });
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  await win().catch(() => {});
  await p.waitForSelector('#mega:not([hidden])', { timeout: 6000 }).catch(() => {});
  console.log('groot feest:', await p.isVisible('#mega'), '|', await p.textContent('#mega-sub'));
  await p.click('#mega-close'); await p.waitForTimeout(300);
  console.log('na feest:', await p.textContent('#bubble'));
  console.log('Vol-knop op kerstbladzijde:', await p.locator('.page.lvl-kerst .full-chip').count());
  console.log('errors', errs);
  await b.close();
})();
