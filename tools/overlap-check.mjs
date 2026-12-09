// HUD overlap check against the built app, at a narrow and a wide viewport.
// Usage: node tools/overlap-check.mjs   (expects dist/ from `npm run build`)
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = Number(process.env.KC_PORT ?? 4331);
const BASE = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEWPORTS = [
  { name: 'wide 1280x720', width: 1280, height: 720 },
  { name: 'phone portrait 390x844', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'phone portrait 390x700', width: 390, height: 700, isMobile: true, hasTouch: true },
  { name: 'phone landscape 844x390', width: 844, height: 390, isMobile: true, hasTouch: true },
];

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
  if (!ok) failures++;
};

const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT)], { stdio: 'ignore', detached: true });
const stop = () => {
  try {
    process.kill(-server.pid, 'SIGKILL');
  } catch {
    server.kill('SIGKILL');
  }
};
process.on('exit', stop);

// Wait until the preview server answers with THIS app, not whatever else owns a port.
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  try {
    const r = await fetch(BASE);
    up = r.ok && (await r.text()).includes('id="board"');
  } catch {
    /* not up yet */
  }
  if (!up) await sleep(250);
}
if (!up) {
  console.log(`FAIL  preview server never started on ${BASE}`);
  stop();
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--mute-audio'],
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

const waitForKc = async () => {
  for (let i = 0; i < 80; i++) {
    if (await page.evaluate(() => typeof window.__kc !== 'undefined')) return;
    await sleep(150);
  }
  throw new Error(`app never exposed __kc: ${errors.slice(0, 2).join(' | ')}`);
};

/** Every visible HUD box, in CSS px, including the canvas minimap. */
const boxes = () =>
  page.evaluate(() => {
    const out = [];
    const add = (name, el) => {
      if (!el) return;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      out.push({ name, x: r.x, y: r.y, w: r.width, h: r.height });
    };
    add('tools', document.querySelector('.hud-tools'));
    add('steps', document.querySelector('.hud-steps'));
    add('note', document.getElementById('turn-note'));
    add('end-turn', document.getElementById('hud-end'));
    add('toast', document.getElementById('toast'));
    const m = window.__kc.minimapRect();
    if (m.w > 0) out.push({ name: 'minimap', ...m });
    return out;
  });

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const vp of VIEWPORTS) {
  await page.setViewport({ width: vp.width, height: vp.height, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
  await page.goto(`${BASE}?qa=1&stage=2&begin=1&fast=1`, { waitUntil: 'networkidle2' });
  await waitForKc();
  await sleep(700);

  let list = await boxes();
  const pairs = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (hit(list[i], list[j])) pairs.push(`${list[i].name} x ${list[j].name}`);
    }
  }
  check(`${vp.name}: HUD boxes found`, list.length >= 4, list.map((b) => b.name).join(','));
  check(`${vp.name}: no HUD overlaps`, pairs.length === 0, pairs.join(' | '));
  const outside = list.filter((b) => b.x < -1 || b.y < -1 || b.x + b.w > vp.width + 1 || b.y + b.h > vp.height + 1);
  check(`${vp.name}: every HUD box inside the screen`, outside.length === 0, outside.map((b) => `${b.name}@${Math.round(b.x)},${Math.round(b.y)}`).join(','));

  // The longest turn line the HUD can hold, plus a staged long toast, must not touch the tools.
  await page.evaluate(() => {
    const turn = document.getElementById('hud-turn');
    if (turn) turn.textContent = 'THE THRONE · 12 ACTIONS';
    const t = document.getElementById('toast');
    if (t) {
      t.textContent = 'STAGE 4 · THE THRONE';
      t.classList.add('on');
    }
  });
  await sleep(200);
  list = await boxes();
  const status = list.find((b) => b.name === 'status');
  const tools = list.find((b) => b.name === 'tools');
  check(`${vp.name}: long turn text clears the tools`, !status || !tools || !hit(status, tools), status ? `${Math.round(status.w)}px wide` : 'no status');
  const toast = list.find((b) => b.name === 'toast');
  const end = list.find((b) => b.name === 'end-turn');
  const mini = list.find((b) => b.name === 'minimap');
  check(`${vp.name}: toast clears the button and the map`, !toast || ((!end || !hit(toast, end)) && (!mini || !hit(toast, mini))), toast ? `toast ${Math.round(toast.w)}x${Math.round(toast.h)}` : 'toast hidden');
  check(`${vp.name}: minimap clears the button`, !mini || !end || !hit(mini, end), mini ? `map ${Math.round(mini.w)}x${Math.round(mini.h)}` : 'no map');

  // Neither turn button may sit on top of a piece.
  const covered = await page.evaluate(() => {
    const hit2 = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const bad = [];
    for (const id of ['hud-end', 'hud-guard']) {
      const el = document.getElementById(id);
      if (!el || getComputedStyle(el).display === 'none') continue;
      const box = el.getBoundingClientRect();
      const r = { x: box.x, y: box.y, w: box.width, h: box.height };
      for (const u of window.__kc.units()) {
        if (!u.alive) continue;
        const art = window.__kc.artRect(u.id);
        // A piece the band clips away draws nothing, so it cannot sit under a button.
        if (art && art.h > 0 && hit2(art, r)) bad.push(`${id}:${u.kind}@${u.x},${u.y}`);
      }
    }
    return bad;
  });
  check(`${vp.name}: no piece under a turn button`, covered.length === 0, covered.join(','));
}

// A piece's marker, its clickable cell and its artwork must agree.
await page.setViewport({ width: 1280, height: 720 });
await page.goto(`${BASE}?qa=1&stage=2&begin=1&fast=1`, { waitUntil: 'networkidle2' });
await waitForKc();
await sleep(700);
const align = await page.evaluate(() => {
  const out = [];
  for (const u of window.__kc.units().filter((v) => v.alive && v.side === 'white')) {
    const c = window.__kc.cellCenter(u.x, u.y);
    const r = window.__kc.artRect(u.id);
    out.push({ kind: u.kind, dx: r.x + r.w / 2 - c.x });
  }
  return out;
});
const offCentre = align.filter((a) => Math.abs(a.dx) > 1);
check('markers: art centred on its cell', offCentre.length === 0, offCentre.map((a) => `${a.kind} ${a.dx.toFixed(1)}px`).join(','));

const clicks = await page.evaluate(async () => {
  // Take a piece with no piece in the tile above, so its head is the only art there.
  const white = window.__kc.units().filter((v) => v.alive && v.side === 'white');
  const u = white.find((v) => window.__kc.unitAt(v.x, v.y - 1) === null) ?? white[0];
  const r = window.__kc.artRect(u.id);
  const point = { x: r.x + r.w / 2, y: r.y + 3 }; // top of the head, one tile above the feet
  const cell = window.__kc.cellCenter(u.x, u.y);
  const hitUnit = window.__kc.unitAtPoint(point.x, point.y);
  void cell;
  return { id: u.id, hitUnit, point };
});
check('markers: a click on the sprite head finds the piece', clicks.hitUnit === clicks.id, `${clicks.hitUnit} vs ${clicks.id}`);

// ---------- phone: the chess board fits, and touch plays a move ----------
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`${BASE}?qa=1&stage=1&begin=1&fast=1`, { waitUntil: 'networkidle2' });
await waitForKc();
await sleep(600);
const fit = await page.evaluate(() => {
  const c = window.__kc.cam();
  return { x: c.x, y: c.y, w: 8 * c.cell * 1.2, h: 8 * c.cell, W: innerWidth, H: innerHeight };
});
check(
  'phone: chess board fits the screen',
  fit.x >= 0 && fit.y >= 0 && fit.x + fit.w <= fit.W + 1 && fit.y + fit.h <= fit.H + 1,
  `${Math.round(fit.w)}x${Math.round(fit.h)} in ${fit.W}x${fit.H}`,
);

await page.goto(`${BASE}?qa=1&stage=2&begin=1&fast=1`, { waitUntil: 'networkidle2' });
await waitForKc();
await sleep(900);
const piece = await page.evaluate(() => {
  const W = innerWidth;
  const H = innerHeight;
  const onScreen = (r) => r.x > 6 && r.y > 6 && r.x + r.w < W - 6 && r.y + r.h < H - 110;
  const cands = window.__kc.units().filter((u) => u.alive && u.side === 'white' && onScreen(window.__kc.artRect(u.id)));
  const u = cands.find((v) => v.kind === 'pawn') ?? cands[0];
  if (!u) return null;
  const r = window.__kc.artRect(u.id);
  return { id: u.id, x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h * 0.65) };
});
check('phone: a white piece is on screen to tap', !!piece);
if (piece) {
  const posOf = (id) => page.evaluate((i) => {
    const u = window.__kc.units().find((v) => v.id === i);
    return `${u.x},${u.y}`;
  }, id);
  await page.touchscreen.tap(piece.x, piece.y);
  await sleep(250);
  check('phone: one tap selects the piece', (await page.evaluate(() => window.__kc.selected())) === piece.id);

  const target = await page.evaluate(() => {
    const W = innerWidth;
    const H = innerHeight;
    for (const m of window.__kc.moves()) {
      const c = window.__kc.cellCenter(m.x, m.y);
      if (c.x > 12 && c.x < W - 12 && c.y > 12 && c.y < H - 110) return c;
    }
    return null;
  });
  check('phone: the piece has a move inside the screen', !!target);
  if (target) {
    const before = await posOf(piece.id);
    await page.touchscreen.tap(target.x, target.y);
    await sleep(250);
    const previewed = await page.evaluate(() => window.__kc.selected());
    const still = await posOf(piece.id);
    check('phone: first tap on a target previews it, no move yet', previewed === piece.id && still === before, `${before} -> ${still}`);
    await page.touchscreen.tap(target.x, target.y);
    await sleep(1600);
    const moved = await posOf(piece.id);
    check('phone: second tap plays the move', moved !== before, `${before} -> ${moved}`);
  }

  // Two fingers must zoom the board, so a small screen can buy bigger tap targets.
  const cdp = await page.createCDPSession();
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const cell = () => page.evaluate(() => window.__kc.cam().cell);
  const start = await cell();
  await touch('touchStart', [{ x: 150, y: 400, id: 1 }, { x: 240, y: 400, id: 2 }]);
  await sleep(60);
  await touch('touchMove', [{ x: 110, y: 400, id: 1 }, { x: 280, y: 400, id: 2 }]);
  await sleep(120);
  await touch('touchEnd', []);
  await sleep(200);
  const spread = await cell();
  check('phone: pinch out zooms in', spread > start, `${start} -> ${spread} px per tile`);

  await touch('touchStart', [{ x: 110, y: 400, id: 3 }, { x: 280, y: 400, id: 4 }]);
  await sleep(60);
  await touch('touchMove', [{ x: 190, y: 400, id: 3 }, { x: 200, y: 400, id: 4 }]);
  await sleep(120);
  await touch('touchEnd', []);
  await sleep(200);
  const pinched = await cell();
  check('phone: pinch in zooms out', pinched < spread, `${spread} -> ${pinched} px per tile`);
}

check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
stop();
console.log(failures ? `\n${failures} FAILED` : '\nLAYOUT OK');
process.exit(failures ? 1 : 0);
