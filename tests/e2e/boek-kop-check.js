// De kop van elke stickerbladzijde (bijv. "🏰 Torenpuzzel ★★ Gemiddeld 0 van de 25") moet netjes blijven
// op smalle telefoons: de teller op één regel, niets buiten de bladzijde.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = []; let bad = 0;
  for (const w of [320, 360, 390, 768]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: w === 360 ? 2 : 1 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => localStorage.setItem('puzzelpret:v1', JSON.stringify({ settings: {
      gameLocks: { torens: 'open', logigram: 'open', nonogram: 'open' }, announced: { torens: 1, logigram: 1, nonogram: 1 } }, stickers: [] })));
    await p.goto('file://' + process.cwd() + '/kids.html');
    await p.waitForTimeout(500);
    const res = await p.evaluate(() => [...document.querySelectorAll('.page .page-head')].map(h => {
      const page = h.closest('.page').getBoundingClientRect(), t = h.querySelector('.tally'), tr = t.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(t).fontSize) * 1.7;
      const out = [...h.children].some(c => { const r = c.getBoundingClientRect(); return r.right > page.right - 4 || r.left < page.left; });
      return { kop: h.textContent.replace(/\s+/g, ' ').trim(), tellerEenRegel: tr.height <= lh, binnen: !out, regels: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).fontSize) / 1.3) };
    }));
    const wrong = res.filter(r => !r.tellerEenRegel || !r.binnen);
    bad += wrong.length;
    console.log(w + 'px:', res.length, 'bladzijden,', wrong.length, 'fout', wrong.length ? JSON.stringify(wrong) : '', '| twee regels:', res.filter(r => r.regels > 1).map(r => r.kop).join(' / ') || 'geen');
    if (w === 360) {
      await p.click('#book-sizes button[data-sec="nonogram"]');
      await p.waitForTimeout(400);
      await p.waitForTimeout(500); await p.click('#page-next'); await p.waitForTimeout(1200);
      console.log('  bladzijde:', await p.textContent('#page-label'));
      await p.locator('#book').screenshot({ path: out + '/boek-kop.png' });
    }
    await ctx.close();
  }
  console.log(bad ? 'FOUT' : 'OK', '| errors', errs);
  await b.close();
})();
