/**
 * Edge-flow checks through the real UI: forced reveal, end turn, defeat retry, save continue.
 *   node tools/edge-check.mjs
 */
import puppeteer from 'puppeteer-core';

const BASE = process.env.KC_URL || 'http://127.0.0.1:5174/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let failed = 0;
const check = (name, ok, extra = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
};
const state = (page) => page.evaluate(() => window.__kc.state());

const main = async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.KC_CHROME || '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio'],
    defaultViewport: null,
  });
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.setViewport({ width: 1280, height: 720 });
  const go = async (q) => {
    await page.goto(`${BASE}?qa=1${q}`, { waitUntil: 'networkidle2' });
    await sleep(1300);
  };

  try {
    // A. Four quiet player moves force the reveal. From the opening position, play whatever the
    // first piece with a free square can play, so the test does not depend on one line of chess.
    await go('&stage=1&begin=1');
    for (let i = 0; i < 4; i++) {
      const pick = await page.evaluate(() => {
        for (const u of window.__kc.units().filter((v) => v.alive && v.side === 'white')) {
          window.__kc.clickCell(u.x, u.y);
          if (window.__kc.selected() !== u.id) continue;
          const opts = window.__kc.moves();
          const m = opts.find((o) => o.kind === 'empty') ?? opts[0];
          if (m) return { fx: u.x, fy: u.y, tx: m.x, ty: m.y };
        }
        return null;
      });
      if (!pick) break;
      await page.evaluate((p) => window.__kc.clickCell(p.fx, p.fy).then(() => window.__kc.clickCell(p.tx, p.ty)), pick);
      await sleep(2600);
    }
    let s = await state(page);
    check('forced reveal after four quiet moves', s.mode === 'kingdoms', `${s.mode}, turn ${s.turn}, actions ${s.actions}`);

    // B. End Turn hands the turn over and comes back.
    await page.click('#hud-end');
    await sleep(3200);
    s = await state(page);
    check('end turn returns control to white', s.turn === 'white' && s.phase === 'battle', `${s.turn}/${s.phase}`);

    // C. A dead king ends the run; a new run starts on the first board in battle.
    await go('&stage=2&begin=1');
    const before = await state(page);
    await page.evaluate(() => window.__kc.lose());
    await sleep(400);
    check('defeat screen shows', (await page.evaluate(() => document.querySelector('.screen.active')?.id)) === 'screen-defeat');
    await page.click('#btn-retry');
    await sleep(900);
    s = await state(page);
    check('new run opens stage one in battle', s.stage === 0 && s.phase === 'battle', `${s.stage}/${s.phase}`);
    check('new run carries a full army', s.alive >= before.alive, `${s.alive}/${before.alive}`);

    // D. Win stage one, reload, continue into stage two with the relic.
    await go('&stage=1&begin=1');
    await page.evaluate(() => window.__kc.win());
    await sleep(500);
    await page.evaluate(() => document.querySelectorAll('.relic-card')[0].click());
    await sleep(900);
    s = await state(page);
    check('the relic pick opens the campaign map', s.phase === 'map' && s.stage === 1, `${s.phase} stage ${s.stage}`);
    check('the stage card is gone', (await page.evaluate(() => !!document.getElementById('screen-intro'))) === false);
    await page.click('.map-node.next');
    await sleep(1200);
    s = await state(page);
    check('the map node starts the next board', s.phase === 'battle' && s.stage === 1, `${s.phase} stage ${s.stage}`);
    await page.goto(`${BASE}?qa=1`, { waitUntil: 'networkidle2' });
    await sleep(1200);
    const hasContinue = await page.evaluate(() => getComputedStyle(document.getElementById('btn-continue')).display !== 'none');
    check('continue button is offered after a win', hasContinue);
    await page.click('#btn-continue');
    await sleep(800);
    s = await state(page);
    check('continue opens the map at the saved stage', s.phase === 'map' && s.stage === 1, `${s.phase} stage ${s.stage}`);
    await page.click('.map-node.next');
    await sleep(1200);
    s = await state(page);
    check('the saved board starts from the map', s.phase === 'battle' && s.stage === 1, `${s.phase} stage ${s.stage}`);
  } finally {
    await browser.close();
  }
  console.log(`\n${errors.length} console errors`);
  if (errors.length) console.log(errors.slice(0, 6).join('\n'));
  process.exit(failed === 0 && errors.length === 0 ? 0 : 1);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
