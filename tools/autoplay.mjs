/**
 * Full-run autoplay: plays four stages through the real UI paths (buttons, relic cards)
 * and the QA click hook for unit moves. Headless by default.
 *   node tools/autoplay.mjs [--headed]
 */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.env.KC_URL || 'http://127.0.0.1:5174/';
const headed = process.argv.includes('--headed');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const OUT = resolve('.tmp/shots');

const state = (page) => page.evaluate(() => window.__kc.state());

async function shot(page, name) {
  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: resolve(OUT, `run-${name}.png`) });
  console.log('  shot', name);
}

/** Real pointer click on a board tile, through the canvas handler. */
async function clickCell(page, x, y) {
  const p = await page.evaluate((cx, cy) => window.__kc.cellCenter(cx, cy), x, y);
  await page.mouse.click(Math.round(p.x), Math.round(p.y));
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
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto(`${BASE}?qa=1&stage=1&begin=1&fast=1`, { waitUntil: 'networkidle2' });
  await sleep(1400);

  try {
    // Real pointer input: select a white unit on the chess board.
    let s = await state(page);
    const bishop = (await page.evaluate(() => window.__kc.units())).find((u) => u.kind === 'bishop' && u.side === 'white');
    await clickCell(page, bishop.x, bishop.y);
    await sleep(200);
    const afterClick = await page.evaluate(() => ({ sel: window.__kc.selected(), moves: window.__kc.moves().length }));
    console.log('pointer select:', JSON.stringify(afterClick));
    await clickCell(page, 3, 5); // walk the bishop: no capture, keeps chess mode
    await sleep(2600);
    s = await state(page);
    console.log('after 1 chess move:', JSON.stringify(s));

    for (let stage = 1; stage <= 4; stage++) {
      console.log(`\n== stage ${stage} ==`);
      let guard = 0;
      let played = 0;
      while (guard++ < 80) {
        s = await state(page);
        if (s.phase !== 'battle') break;
        played += await page.evaluate(() => window.__kc.auto(8));
        await sleep(150);
        s = await state(page);
        if (s.phase !== 'battle') break;
      }
      s = await state(page);
      console.log('  phase', s.phase, 'alive', s.alive, 'turn', s.turn, 'player actions', played);
      if (s.phase === 'defeat') {
        await shot(page, `stage${stage}-defeat`);
        await page.click('#btn-retry');
        await sleep(600);
        await page.click('#btn-begin');
        await sleep(600);
        stage--;
        continue;
      }
      if (s.phase === 'victory') {
        await shot(page, `stage${stage}-victory`);
        break;
      }
      if (s.phase !== 'relic') {
        console.log('  STAGE DID NOT CLEAR, phase', s.phase);
        await shot(page, `stage${stage}-stuck`);
        break;
      }
      await shot(page, `stage${stage}-relic`);
      const cards = await page.$$('.relic-card');
      if (!cards.length) {
        console.log('  NO RELIC CARDS');
        break;
      }
      await cards[0].click();
      await sleep(800);
      await page.click('#btn-begin');
      await sleep(700);
      s = await state(page);
      console.log('  next stage state', JSON.stringify(s));
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${errors.length} console errors`);
  if (errors.length) {
    console.log(errors.slice(0, 8).join('\n'));
    process.exitCode = 1;
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
