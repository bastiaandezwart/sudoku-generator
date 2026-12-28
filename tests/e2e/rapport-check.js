// Ouderscherm: een rapport per puzzel, met tabbladen. Met nep-gegevens (sommen met typische fouten,
// torenpuzzels die steeds beter gaan, een nonogram zonder genoeg gegevens) en daarna een echt rekenrondje.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  const DAY = 86400000, now = Date.now();
  // Sommen ★★: eraf gaat slechter, vaak 1 ernaast, min-som opgeteld, sommige vriendjes van 10 nog niet.
  const sums = [];
  for (let r = 0; r < 4; r++) {
    const s = [];
    s.push(['p', 3, 4, 0, [], 3000], ['p', 5, 2, 0, [], 2500], ['p', 2, 6, 1, [7], 9000], ['p', 4, 4, 0, [], 3500]);
    s.push(['m', 7, 3, 1, [5], 11000], ['m', 6, 2, 1, [8], 12000], ['m', 9, 4, 2, [6, 13], 20000], ['m', 5, 1, 0, [], 4000]);
    s.push(['t', 7, 3, r < 2 ? 1 : 0, r < 2 ? [4] : [], 6000], ['t', 5, 5, 0, [], 2000]);
    sums.push(s);
  }
  const games = sums.map((s, r) => ({ g: 'sommen', level: 'gemiddeld', code: 'sommen-gemiddeld-' + r, start: now - (5 - r) * DAY, end: now - (5 - r) * DAY + 300000, solved: true,
    mistakes: s.reduce((t, x) => t + x[4].length, 0), hints: s.filter(x => x[3] === 2).length, sums: s }));
  for (let r = 0; r < 6; r++) games.push({ g: 'torens', level: 'makkelijk', code: 'torens-makkelijk-' + r, start: now - (8 - r) * DAY, end: now - (8 - r) * DAY + (r < 3 ? 400000 : 150000), solved: true, mistakes: r < 3 ? 3 : 0, hints: r < 2 ? 1 : 0 });
  games.push({ g: 'torens', level: 'makkelijk', code: 'torens-makkelijk-9', start: now - DAY, end: now - DAY + 50000, solved: false, mistakes: 1, hints: 0 });
  games.push({ g: 'nonogram', level: 'makkelijk', code: 'nonogram-makkelijk-1', start: now - 2 * DAY, end: 0, solved: false, mistakes: 0, hints: 0 });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript((g) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('puzzelpret:extra', JSON.stringify({ games: g })); localStorage.setItem('puzzelpret:v1', JSON.stringify({ settings: { altLevel: { sommen: 'gemiddeld', torens: 'makkelijk' }, gameLocks: { torens: 'open', nonogram: 'open' }, announced: { torens: 1, nonogram: 1, logigram: 1 } } })); sessionStorage.setItem('seeded', '1'); } }, games);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/kids.html'); await p.waitForTimeout(600);
  const openParent = async () => {
    await p.click('#parent-open');
    const [x, y] = (await p.textContent('#gate-q')).split('×').map(v => parseInt(v));
    await p.fill('#gate-input', String(x * y)); await p.click('#gate-form button');
    await p.waitForSelector('#parent-body:not([hidden])');
  };
  await openParent();
  console.log('ondertitel:', await p.textContent('#parent-sub'));
  console.log('tabbladen:', (await p.$$eval('.rp-tab', bs => bs.map(x => x.textContent + (x.getAttribute('aria-selected') === 'true' ? '*' : '')))).join(' | '));
  console.log('zichtbare panelen:', await p.$$eval('.rp-panel', ps => ps.filter(x => !x.hidden).map(x => x.id).join(',')), '| instellingen blijven zichtbaar:', await p.isVisible('.settings-box'));
  const panel = async (g) => {
    await p.click('#rp-tab-' + g); await p.waitForTimeout(150);
    const t = await p.$eval('#rp-' + g, el => ({
      verdict: el.querySelector('.verdict-title') && el.querySelector('.verdict-title').textContent.trim(),
      vtext: el.querySelector('.verdict p') && el.querySelector('.verdict p').textContent.trim(),
      tiles: [...el.querySelectorAll('.tile')].map(x => x.textContent.trim()).join(' · '),
      sections: [...el.querySelectorAll('h3')].map(x => x.textContent).join(' · '),
      notes: [...el.querySelectorAll('section:not(.tips) .notes-list li')].map(x => x.textContent),
      tips: [...el.querySelectorAll('.tips li')].map(x => x.textContent),
      rows: [...el.querySelectorAll('.game-row .game-meta')].map(x => x.textContent.replace(/\s+/g, ' ')),
      table: [...el.querySelectorAll('.rp-table tbody tr')].map(x => x.textContent.replace(/\s+/g, ' ')),
    }));
    console.log('\n== ' + g); Object.entries(t).forEach(([k, v]) => console.log('  ' + k + ':', Array.isArray(v) ? '\n    - ' + v.join('\n    - ') : v));
    await p.locator('#rp-' + g).screenshot({ path: out + '/rapport-' + g + '.png' });
  };
  await p.setViewportSize({ width: 390, height: 3600 }); // hele paneel in beeld voor de schermafdrukken
  await panel('sommen'); await panel('torens'); await panel('nonogram'); await panel('sudoku');
  // pijltjestoetsen
  await p.focus('#rp-tab-sudoku'); await p.keyboard.press('ArrowRight');
  console.log('\npijltje rechts →', await p.evaluate(() => document.activeElement.dataset.tab), '| te breed:', await p.evaluate(() => { const c = document.querySelector('.parent-card'), r = c.getBoundingClientRect();
    return [...c.querySelectorAll('*')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > r.right + 1).map(e => e.tagName + '.' + e.className).slice(0, 5); }));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click('#rp-tab-sommen'); await p.evaluate(() => document.querySelector('.parent-overlay').scrollTo(0, 0));
  await p.screenshot({ path: out + '/rapport-scherm.png' });
  console.log('maten:', await p.evaluate(() => ['.parent-overlay', '.parent-card', '#parent-body', '.rp-tabs', '#rp-sommen'].map(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return s + ' ' + Math.round(r.left) + '-' + Math.round(r.right) + ' sw' + e.scrollWidth; }).join(' | ')));
  await p.click('#parent-close');

  // Echt rekenrondje: elke som wordt vastgelegd
  await p.click('.mode[data-mode="sommen"]'); await p.waitForSelector('.sm-card');
  const answer = () => p.evaluate(() => {
    const t = document.querySelector('.sm-sum').textContent.replace(/\s/g, '').replace('−', '-');
    let m = /^(\d+)([+-])(\d+)=\?$/.exec(t); if (m) return m[2] === '+' ? +m[1] + +m[3] : m[1] - m[3];
    m = /^(\d+)\+\?=(\d+)$/.exec(t); return m[2] - m[1];
  });
  for (let k = 0; k < 10; k++) {
    const a = await answer();
    if (k === 1) { await p.click('.sm-key[data-n="' + (a === 10 ? 9 : a + 1) + '"]'); await p.waitForTimeout(100); }
    await p.click('.sm-key[data-n="' + a + '"]'); await p.waitForTimeout(1200);
  }
  await p.waitForSelector('#party:not([hidden])'); await p.click('#stick'); await p.waitForTimeout(5000);
  const rec = await p.evaluate(() => JSON.parse(localStorage.getItem('puzzelpret:extra')).games.filter(x => x.g === 'sommen').pop());
  console.log('echt rondje vastgelegd:', rec.sums.length, 'sommen | som 2:', JSON.stringify(rec.sums[1]), '| opgelost:', rec.solved);
  await p.evaluate(() => window.scrollTo(0, 0));
  await openParent();
  console.log('geopend op tab:', await p.$eval('.rp-tab[aria-selected="true"]', x => x.textContent), '|', await p.textContent('#rp-sommen .verdict p'));
  console.log('errors', errs);
  await b.close();
})();
