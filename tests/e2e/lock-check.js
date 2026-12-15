const { chromium } = require('playwright');
// Ouderinstelling "Fouten meteen laten zien": Evi mag kiezen / altijd aan / altijd uit.
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 820 } });
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + process.cwd() + '/kids.html');
  // gokgegevens klaarzetten, zodat het ouderscherm tips geeft
  const now = Date.now();
  await p.evaluate((now) => { localStorage.clear(); localStorage.setItem('puzzelpret:log', JSON.stringify({ games: [{ code: '4-makkelijk-1', size: 4, level: 'makkelijk', start: now - 9e5, end: now - 8e5, solved: true, fb: 1, moves: 'BBGWGBLGBG'.split('').map((k, i) => [i * 3000, i, 1, k, 3, 0]) }] })); }, now);
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  const toggle = () => p.textContent('#mistake-toggle');
  async function openParent() {
    await p.click('#parent-open');
    const [a, c] = (await p.textContent('#gate-q')).split('×').map(x => parseInt(x));
    await p.fill('#gate-input', String(a * c)); await p.click('#gate-form button');
    await p.waitForSelector('#parent-body:not([hidden])');
  }
  const tipMentionsSetting = () => p.evaluate(() => [...document.querySelectorAll('.tips li')].some(li => li.textContent.includes('Altijd uit')));
  async function wrongMove() {
    const g = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('puzzelpret:v1')).game.code.split('-'); return Sudoku.generate(+c[0], c[1], +c[2]); });
    const vals = await p.evaluate(() => [...document.querySelectorAll('.cell')].reduce((o, c) => (o[c.dataset.index] = c.textContent, o), {}));
    const i = g.puzzle.findIndex((v, k) => !v && !vals[k]);
    const v = g.solution[i] % g.size + 1;
    await p.click(`.cell[data-index="${i}"]`); await p.click(`.pick >> nth=${v - 1}`);
    return p.evaluate((i) => document.querySelector(`.cell[data-index="${i}"]`).classList.contains('wrong'), i);
  }

  console.log('1. standaard: knop =', (await toggle()).trim(), '| fout rood:', await wrongMove());
  await p.click('#mistake-toggle');
  console.log('   Evi zet hem zelf uit: aria-pressed =', await p.getAttribute('#mistake-toggle', 'aria-pressed'));
  await p.click('#mistake-toggle');

  await openParent();
  console.log('2. tip verwijst naar instelling:', await tipMentionsSetting(), '| gekozen:', await p.$eval('input[name="mistakes-lock"]:checked', r => r.value));
  await p.click('label[for="lock-uit"]');
  console.log('   na "Altijd uit":', await p.textContent('#lock-saved'), '| tip nog getoond:', await tipMentionsSetting());
  await p.locator('.settings-box').scrollIntoViewIfNeeded();
  await p.screenshot({ path: out + '/lock-parent.png' });
  await p.click('#parent-close');
  console.log('   knop =', (await toggle()).trim());
  await p.click('#mistake-toggle');
  console.log('   Evi tikt erop -> uiltje:', await p.textContent('#bubble'), '| nog steeds vast:', (await toggle()).includes('🔒'));
  console.log('   fout rood bij "Altijd uit":', await wrongMove());
  await p.locator('.toggles').scrollIntoViewIfNeeded();
  await p.screenshot({ path: out + '/lock-toggle.png' });
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('.cell').length > 0);
  console.log('3. na herladen: knop =', (await toggle()).trim());

  await openParent(); await p.click('label[for="lock-aan"]'); await p.click('#parent-close');
  console.log('4. "Altijd aan": knop =', (await toggle()).trim(), '| fout rood:', await wrongMove());

  await openParent(); await p.click('label[for="lock-kind"]'); await p.click('#parent-close');
  await p.click('#mistake-toggle');
  console.log('5. "Evi mag kiezen": knop =', (await toggle()).trim(), '| Evi kan hem weer omzetten, aria-pressed =', await p.getAttribute('#mistake-toggle', 'aria-pressed'));
  console.log('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth), '| errors', errs);
  await b.close();
})();
