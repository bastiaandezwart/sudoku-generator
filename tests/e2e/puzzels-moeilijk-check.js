// De andere puzzels op ★★★ (5×5 torens, logigram met twee rasters, nonogram tot 10×10) op een smalle telefoon
// en op een breed scherm: past alles, en is het op te lossen met de hulpknop?
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[360, 760], [1000, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + process.cwd() + '/kids.html');
    for (const g of ['torens', 'logigram', 'nonogram']) {
      await p.evaluate((g) => localStorage.setItem('puzzelpret:v1', JSON.stringify({ settings: {
        mode: g, altLevel: { [g]: 'moeilijk' }, gameLocks: { torens: 'open', logigram: 'open', nonogram: 'open' }, announced: { torens: 1, logigram: 1, nonogram: 1 },
        nonoSeen: { moeilijk: [0, 1, 2, 3, 4, 5, 6, 7, 8] } } })), g);
      await p.reload(); await p.waitForSelector('.alt-' + g);
      const info = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, alt: Math.round(document.getElementById('alt').getBoundingClientRect().width) }));
      await p.locator('#alt').screenshot({ path: `${out}/m-${g}-${w}.png` });
      // Met alleen de hulpknop helemaal oplossen
      let n = 0;
      while (await p.isHidden('#party') && await p.isEnabled('#hint') && n < 120) { await p.click('#hint'); n++; if (g === 'nonogram') await p.waitForTimeout(20); }
      await p.waitForSelector('#party:not([hidden])', { timeout: 4000 });
      console.log(w + 'px', g, JSON.stringify(info), '| hulp tot opgelost:', n, '|', await p.textContent('#party-sticker-text'));
    }
    await ctx.close();
  }
  console.log('errors', errs);
  await b.close();
})();
