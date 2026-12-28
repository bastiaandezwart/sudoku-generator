// Het vrijspeelfeest: net zo groot als een volle bladzijde (schermvullend, vuurwerk, slot dat openspringt),
// past op een kleine telefoon, werkt zonder beweging, en is als demo te bekijken in het ouderscherm.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
    // Tien 4×4 ★★-stickers: alleen het nonogram gaat open (het logigram wil 6×6).
  const tenStickers = ['🐳', '🐬', '🦒', '🐧', '🦜', '🐙', '🐨', '🦩', '🐠', '🦋'].map((s, i) => ({ s, level: 'gemiddeld', size: 4, t: 1700000000000 + i }));
  const state = { settings: {}, stickers: tenStickers };
  async function page(opts) {
    const ctx = await b.newContext(Object.assign({ deviceScaleFactor: 2 }, opts));
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(s => { if (!sessionStorage.getItem('x')) { localStorage.setItem('puzzelpret:v1', s); sessionStorage.setItem('x', 1); } }, JSON.stringify(state));
    await p.goto('file://' + process.cwd() + '/kids.html');
    return { p, ctx };
  }

  // 1. Kleine telefoon: eerst rammelt het slot, dan open met vuurwerk
  let { p, ctx } = await page({ viewport: { width: 360, height: 640 } });
  await p.waitForSelector('#unlock:not([hidden])');
  const before = await p.evaluate(() => ({ opened: document.getElementById('unlock').classList.contains('opened'), lock: document.getElementById('unlock-lock').textContent }));
  await p.screenshot({ path: out + '/v1-slot-rammelt.png' });
  await p.waitForSelector('#unlock.opened', { timeout: 3000 });
  await p.waitForTimeout(1600);
  const after = await p.evaluate(() => {
    const u = document.getElementById('unlock'), r = u.getBoundingClientRect(), card = u.querySelector('.mega-card').getBoundingClientRect();
    return { lock: document.getElementById('unlock-lock').textContent, full: [Math.round(r.width), Math.round(r.height)], vuurwerk: +document.getElementById('unlock-canvas').dataset.n,
      titel: document.getElementById('unlock-title').textContent, tekst: document.getElementById('unlock-text').textContent, stickers: document.querySelectorAll('#unlock-stickers span').length,
      kaartBreed: Math.round(card.width), past: u.scrollHeight <= u.clientHeight, sw: document.documentElement.scrollWidth };
  });
  await p.screenshot({ path: out + '/v2-open.png' });
  console.log('voor:', JSON.stringify(before));
  console.log('na:', JSON.stringify(after));
  // Onderaan de knoppen bereikbaar (scrollen als het niet past)
  await p.click('#unlock-later');
  console.log('straks → dicht:', await p.isHidden('#unlock'), '| vuurwerk gestopt:', await p.evaluate(() => +document.getElementById('unlock-canvas').dataset.n === 0), '| uiltje:', await p.evaluate(() => (document.querySelector('.bubble') || {}).textContent || ''));
  await ctx.close();

  // 2. Breed scherm, Probeer het nu!
  ({ p, ctx } = await page({ viewport: { width: 1200, height: 800 } }));
  await p.waitForSelector('#unlock.opened', { timeout: 4000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + '/v3-breed.png' });
  await p.click('#unlock-go');
  console.log('probeer het nu → modus:', await p.evaluate(() => document.body.dataset.mode));
  await p.reload(); await p.waitForTimeout(800);
  console.log('na herladen niet opnieuw:', await p.isHidden('#unlock'));
  await ctx.close();

  // 3. Minder beweging: meteen open, geen vuurwerk; Escape = straks
  ({ p, ctx } = await page({ viewport: { width: 390, height: 760 }, reducedMotion: 'reduce' }));
  await p.waitForSelector('#unlock:not([hidden])');
  console.log('rustig:', JSON.stringify(await p.evaluate(() => ({ opened: document.getElementById('unlock').classList.contains('opened'), vuurwerk: +(document.getElementById('unlock-canvas').dataset.n || 0) }))));
  await p.screenshot({ path: out + '/v4-rustig.png' });
  await p.keyboard.press('Escape');
  console.log('escape → dicht:', await p.isHidden('#unlock'));

  // 4. Demo in het ouderscherm: verandert niets
  const announcedBefore = await p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:v1')).settings.announced);
  await p.click('#parent-open');
  const [a, c] = (await p.textContent('#gate-q')).split('×').map(x => parseInt(x));
  await p.fill('#gate-input', String(a * c)); await p.click('#gate-form button');
  await p.waitForSelector('#demo-page');
  const opts = await p.$$eval('#demo-page optgroup option', os => os.map(o => o.value + '=' + o.textContent));
  console.log('demo-opties:', opts.join(' | '));
  await p.selectOption('#demo-page', 'unlock:torens');
  await p.click('#demo-play');
  await p.waitForSelector('#unlock:not([hidden])');
  console.log('demo:', JSON.stringify(await p.evaluate(() => ({ knop: document.getElementById('unlock-go').textContent, straks: document.getElementById('unlock-later').hidden, tekst: document.getElementById('unlock-text').textContent }))));
  await p.screenshot({ path: out + '/v5-demo.png' });
  await p.click('#unlock-go');
  const after4 = await p.evaluate(() => ({ announced: JSON.parse(localStorage.getItem('puzzelpret:v1')).settings.announced, mode: document.body.dataset.mode || 'sudoku', hidden: document.getElementById('unlock').hidden }));
  console.log('demo veranderde niets:', JSON.stringify(after4.announced) === JSON.stringify(announcedBefore), after4.mode, after4.hidden);
  await ctx.close();
  console.log('errors', errs);
  await b.close();
})();
