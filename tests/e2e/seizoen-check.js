// Kersttijd: het kerstthema is er van 1 december t/m 6 januari. Daarna verborgen;
// de kerstbladzijde blijft alleen als er al kerststickers zijn.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch(); const errs = [];
  async function visit(day, data, shot) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript((iso) => {
      const D = Date, off = new D(iso).getTime() - D.now();
      window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + off])); } static now() { return D.now() + off; } };
    }, day + 'T10:00:00');
    await ctx.addInitScript((d) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('puzzelpret:v1', JSON.stringify(d)); sessionStorage.setItem('seeded', '1'); } }, data);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(day + ': ' + e.message));
    await p.goto('file://' + process.cwd() + '/kids.html');
    await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
    const r = await p.evaluate(() => ({
      knoppen: [...document.querySelectorAll('#themes .choice')].map(b => b.dataset.theme).join(','),
      kolommen: getComputedStyle(document.getElementById('themes')).gridTemplateColumns.split(' ').length,
      thema: JSON.parse(localStorage.getItem('puzzelpret:v1')).settings.theme,
      sneeuw: document.body.classList.contains('kerst'),
      kersttab: !!document.querySelector('.book-tab[data-level="kerst"]'),
      kerstbladzijde: !!document.querySelector('.page.lvl-kerst'),
      tip: !!document.getElementById('ask-kerst'),
      stickers: JSON.parse(localStorage.getItem('puzzelpret:v1')).stickers.length,
    }));
    if (shot && out) await p.screenshot({ path: out + '/' + shot });
    await ctx.close();
    return r;
  }
  const kerstSpeler = { settings: { theme: 'kerst' }, stickers: [] };
  const metStickers = { settings: { theme: 'kerst' }, stickers: [{ s: '🐞', level: 'makkelijk', size: 4 }, { s: '🎅', level: 'makkelijk', size: 4, set: 'kerst' }] };
  console.log('1 dec, dieren   :', JSON.stringify(await visit('2026-12-01', { settings: { theme: 'dieren' }, stickers: [] })));
  console.log('25 dec, dieren  :', JSON.stringify(await visit('2026-12-25', { settings: { theme: 'dieren' }, stickers: [] })));
  console.log('6 jan, kerst    :', JSON.stringify(await visit('2027-01-06', kerstSpeler)));
  console.log('7 jan, kerst    :', JSON.stringify(await visit('2027-01-07', kerstSpeler, 'seizoen-7jan.png')));
  console.log('7 jan, stickers :', JSON.stringify(await visit('2027-01-07', metStickers)));
  console.log('30 nov, dieren  :', JSON.stringify(await visit('2026-11-30', { settings: { theme: 'dieren' }, stickers: [] })));
  console.log('errors', errs);
  await b.close();
})();
