// Sommen in Puzzelpret: tegel staat meteen open (zonder vrijspeelfeest), verhaaltje met plaatjes (★),
// tienveld (★★), cijfers tot 20 met een gat (★★★), fout → tip, Help mij (meetellen, dan aanwijzen),
// 10 goed → sticker op de sommenbladzijde, voortgang blijft na herladen, ouderscherm.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '.';
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/kids.html');
  await p.waitForTimeout(600);
  const bubble = () => p.evaluate(() => document.getElementById('bubble').textContent.trim());
  // Het antwoord lezen we uit de som op het scherm: "3+2=?" of "4+?=7".
  const answer = () => p.evaluate(() => {
    const t = document.querySelector('.sm-sum').textContent.replace(/\s/g, '').replace('−', '-');
    let m = /^(\d+)([+-])(\d+)=\?$/.exec(t); if (m) return m[2] === '+' ? +m[1] + +m[3] : m[1] - m[3];
    m = /^(\d+)\+\?=(\d+)$/.exec(t); if (m) return m[2] - m[1];
    throw new Error('som niet gelezen: ' + t);
  });
  const sumText = () => p.evaluate(() => document.querySelector('.sm-sum').textContent.replace(/\s/g, ''));
  const tapAnswer = async (n) => { await p.click('.sm-key[data-n="' + n + '"]'); await p.waitForTimeout(1250); };

  const tiles = await p.$$eval('#modes .mode', bs => bs.map(x => x.textContent.trim() + (x.classList.contains('locked') ? '🔒' : '')));
  console.log('tegels:', tiles.join(' | '), '| vrijspeelfeest:', await p.isVisible('#unlock'));
  await p.click('.mode[data-mode="sommen"]');
  await p.waitForSelector('.sm-card');
  console.log('★ intro:', await bubble());
  console.log('★ som:', await sumText(), '| verhaal:', await p.textContent('.sm-story'), '| knoppen:', await p.locator('.sm-key').count());
  await p.locator('#alt').screenshot({ path: out + '/s1-makkelijk.png' });

  // Fout: een getal kleiner dan het eerste getal bij erbij
  const a1 = await answer();
  const wrong = a1 === 0 ? 1 : 0;
  await p.click('.sm-key[data-n="' + wrong + '"]'); await p.waitForTimeout(200);
  console.log('fout:', await bubble(), '| knop vaag:', await p.$eval('.sm-key[data-n="' + wrong + '"]', x => x.classList.contains('tried')));
  // Help 1: meetellen, Help 2: aanwijzen
  await p.click('#hint'); await p.waitForTimeout(300);
  console.log('hulp 1:', await bubble(), '| telrondjes:', await p.locator('.sm-pics .cnt').count());
  await p.waitForTimeout(2200);
  await p.locator('#alt').screenshot({ path: out + '/s2-meetellen.png' });
  await p.click('#hint'); await p.waitForTimeout(200);
  console.log('hulp 2:', await bubble(), '| knop licht op:', await p.$eval('.sm-key.show', x => x.dataset.n));
  await tapAnswer(a1);
  if ((await sumText()).includes('−')) { await p.click('#hint'); await p.waitForTimeout(2000); await p.locator('#alt').screenshot({ path: out + '/s1b-eraf.png' }); }
  console.log('na goed: stip 1 =', await p.$eval('.sm-dots li', x => x.className + ' ' + x.textContent), '| som 2:', await sumText());

  // Twee goed, dan herladen: voortgang blijft
  await tapAnswer(await answer()); await tapAnswer(await answer());
  const before = await sumText();
  await p.reload(); await p.waitForSelector('.sm-card'); await p.waitForTimeout(400);
  console.log('herladen: zelfde som =', (await sumText()) === before, '| klaar:', await p.locator('.sm-dots li.ok, .sm-dots li.slip, .sm-dots li.help').count(), '| uiltje:', await bubble());

  // De rest goed → feest en sticker
  for (let k = 3; k < 10; k++) await tapAnswer(await answer());
  await p.waitForSelector('#party:not([hidden])', { timeout: 5000 });
  console.log('feest:', await p.textContent('#party-sticker-text'), '|', await p.getAttribute('#party-stars', 'aria-label'));
  await p.click('#stick');
  await p.waitForTimeout(6000);
  console.log('boek:', await p.textContent('#page-label'), '| op de bladzijde:', await p.evaluate(() => [...document.querySelectorAll('.page.game-sommen .slot .sticker')].map(x => x.textContent).join(' ')), '| delen:', await p.$$eval('#book-sizes button', bs => bs.map(x => x.textContent.trim()).join(' | ')));

  // ★★: tienveld
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.click('#levels [data-level="gemiddeld"]'); await p.waitForTimeout(700);
  console.log('★★ som:', await sumText(), '| vraag:', await p.textContent('.sm-ask'), '| tienveld:', await p.locator('.sm-frame').count(), '| knoppen:', await p.locator('.sm-key').count());
  await p.locator('#alt').screenshot({ path: out + '/s3-gemiddeld.png' });
  // ★★: vriendjes van 10 (a + ? = 10) in het tienveld
  for (let k = 0; k < 9 && !(await sumText()).endsWith('?=10'); k++) await tapAnswer(await answer());
  const t10 = await sumText();
  await p.click('.sm-key[data-n="' + (await answer() === 9 ? 8 : 9) + '"]'); await p.waitForTimeout(200);
  console.log('★★ vriendje:', t10, '| vraag:', await p.textContent('.sm-ask'), '| lege vakjes:', await p.locator('.sm-cell.q').count(), '| uiltje bij fout:', await bubble());
  await p.locator('#alt').screenshot({ path: out + '/s3b-vriendjes.png' });
  // ★★★: cijfers; tienveld pas bij hulp; zoek een som met een gat
  await p.click('#levels [data-level="moeilijk"]'); await p.waitForTimeout(400);
  if (await p.isVisible('#ask-yes')) { await p.click('#ask-yes'); await p.waitForTimeout(700); }
  console.log('★★★ som:', await sumText(), '| tienveld zonder hulp:', await p.locator('.sm-frame').count());
  let found = false;
  for (let k = 0; k < 10 && !found; k++) {
    if ((await sumText()).includes('?=')) { found = true; break; }
    await tapAnswer(await answer());
  }
  await p.click('#hint'); await p.waitForTimeout(2600);
  console.log('★★★ gat gevonden:', found, (await sumText()), '| hulp:', await bubble(), '| tienveld met hulp:', await p.locator('.sm-frame').count(), '| lege rondjes:', await p.locator('.sm-cell.q').count());
  await p.locator('#alt').screenshot({ path: out + '/s4-moeilijk-hulp.png' });
  // ★★★ tot 20: 21 knoppen, twee tienvelden bij hulp
  const maxKey = await p.$$eval('.sm-key', bs => Math.max(...bs.map(x => +x.dataset.n)));
  await tapAnswer(await answer());
  for (let k = 0; k < 10 && !(await p.locator('.sm-dots li.now').count() === 0); k++) {
    if (!(await sumText()).includes('?=')) break;
    await tapAnswer(await answer());
  }
  await p.click('#hint'); await p.waitForTimeout(5500);
  console.log('★★★ tot', maxKey, '| knoppen:', await p.locator('.sm-key').count(), '| tienvelden met hulp:', await p.locator('.sm-frame').count(), '| som:', await sumText());
  await p.locator('#alt').screenshot({ path: out + '/s5-tot20-hulp.png' });

  // Ouderscherm: sommen staan bij de resultaten, niet bij de sloten
  await p.click('#parent-open');
  const [x, y] = (await p.textContent('#gate-q')).split('×').map(v => parseInt(v));
  await p.fill('#gate-input', String(x * y)); await p.click('#gate-form button');
  await p.waitForSelector('#parent-body:not([hidden])');
  console.log('ouders: slot voor sommen =', await p.locator('#gl-sommen').count(), '| rapport:', (await p.$$eval('#rp-sommen .game-row b', bs => bs.map(x => x.textContent))).join(', '),
    '| demo zonder sommen-vrijspeel:', !(await p.$$eval('#demo-page option', os => os.map(o => o.value))).includes('unlock:sommen'));
  await p.click('#parent-close');
  console.log('scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth), '| errors', errs);
  await b.close();
})();
