/**
 * Headless and headed Chrome playtest harness.
 *   npm run playtest            headless, screenshots into .tmp/shots
 *   npm run playtest -- --headed
 * Uses the system Chrome through puppeteer-core (no bundled browser download).
 *
 * One page is reused for every scenario: headless Chrome stops compositing the DOM
 * layer of background tabs, so a second tab screenshots without the HUD panels.
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.env.KC_URL || 'http://127.0.0.1:5174/';
const OUT = resolve('.tmp/shots');
const headed = process.argv.includes('--headed');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const logs = [];

async function shot(page, name) {
  await mkdir(OUT, { recursive: true });
  await sleep(120);
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });
  console.log('shot', name);
}

const main = async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.KC_CHROME || '/usr/bin/google-chrome',
    headless: headed ? false : 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', '--mute-audio'],
    defaultViewport: null,
  });
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    logs.push(m.text());
    if (m.type() === 'error') errors.push(m.text());
  });
  const go = async (query = '', width = 1280, height = 720) => {
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`${BASE}?qa=1${query}`, { waitUntil: 'networkidle2' });
    await sleep(1300);
  };

  try {
    // 1. The boring front door.
    await go();
    await shot(page, '01-title');
    // Stage one opens straight on the board: there is no intro card to click through.
    await page.click('#btn-new');
    await sleep(700);
    await shot(page, '02-intro');
    await sleep(400);
    await shot(page, '03-chess');

    // 2. Bishop c4 takes f7: the first capture cracks the board.
    await page.evaluate(() => {
      const b = window.__kc.units().find((u) => u.kind === 'bishop' && u.side === 'white');
      if (b) void window.__kc.clickCell(b.x, b.y);
    });
    await sleep(400);
    await shot(page, '04-selected');
    await page.evaluate(() => void window.__kc.clickCell(5, 1));
    await sleep(700);
    await shot(page, '05-reveal-flash');
    await sleep(900);
    await shot(page, '06-reveal-card');
    await sleep(2600);
    await shot(page, '07-kingdoms');
    console.log('state after reveal', JSON.stringify(await page.evaluate(() => window.__kc.state())));

    // 3. The AI drives the player army so a mid-fight frame is captured.
    await page.evaluate(() => window.__kc.auto(5));
    await shot(page, '08-midfight');
    console.log('midfight', JSON.stringify(await page.evaluate(() => window.__kc.state())));

    // 4. Relic choice, defeat and victory.
    await go('&stage=1&begin=1');
    await page.evaluate(() => window.__kc.win());
    await sleep(500);
    await shot(page, '09-relic');
    await page.evaluate(() => document.querySelectorAll('.relic-card')[0].click());
    await sleep(600);
    await shot(page, '09b-map');

    await go('&stage=2&begin=1');
    await page.evaluate(() => window.__kc.lose());
    await sleep(400);
    await shot(page, '10-defeat');

    await go('&stage=4&begin=1');
    await page.evaluate(() => window.__kc.win());
    await sleep(400);
    await shot(page, '11-victory');

    // 5. Later stages and the phone layout.
    await go('&stage=2&begin=1');
    await shot(page, '12-stage2');
    await go('&stage=3&begin=1');
    await shot(page, '13-stage3');
    await go('&stage=4&begin=1');
    await shot(page, '14-stage4');
    await go('&stage=2&begin=1', 390, 844);
    await shot(page, '15-phone');
    await go('&stage=3&begin=1', 390, 844);
    await shot(page, '16-phone-stage3');
    await go('&stage=4&begin=1', 390, 844);
    await shot(page, '17-phone-stage4');
  } finally {
    await browser.close();
  }
  console.log(`\n${logs.length} console lines, ${errors.length} errors`);
  if (errors.length) {
    console.log(errors.slice(0, 10).join('\n'));
    process.exitCode = 1;
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
