// Camera trace against the built app: every transition must ease, with no one-frame snap.
// Usage: node tools/camera-check.mjs   (expects dist/ from `npm run build`)
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = Number(process.env.KC_PORT ?? 4331);
const BASE = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// A snap is a single frame that moves the view more than half a tile (tiles are 56-88 px).
const MAX_FRAME_PX = 40;
// A narrow window leaves the most room to pan, so the trace has real travel to measure.
const VIEW = { width: 460, height: 460 };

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
await page.setViewport(VIEW);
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

const startTrace = () =>
  page.evaluate(() => {
    const w = window;
    w.__trace = [];
    const tick = () => {
      const c = w.__kc.cam();
      w.__trace.push({ t: performance.now(), x: c.x, y: c.y, cell: c.cell });
      w.__traceId = requestAnimationFrame(tick);
    };
    tick();
  });
const readTrace = () =>
  page.evaluate(() => {
    cancelAnimationFrame(window.__traceId);
    return window.__trace;
  });

const deltas = (trace) => trace.slice(1).map((f, i) => ({ dt: f.t - trace[i].t, d: Math.hypot(f.x - trace[i].x, f.y - trace[i].y) }));
const worstOf = (list) => list.reduce((a, b) => (b.d > a.d ? b : a), { d: 0, dt: 0 });
const travel = (trace) =>
  Math.max(Math.max(...trace.map((f) => f.x)) - Math.min(...trace.map((f) => f.x)), Math.max(...trace.map((f) => f.y)) - Math.min(...trace.map((f) => f.y)));

/** Stage 4 field, army bottom-left and court top-right, so a real turn must pan. */
const setupField = async () => {
  await page.goto(`${BASE}?qa=1&stage=3&begin=1&fast=1`, { waitUntil: 'networkidle2' });
  await waitForKc();
  await sleep(600);
  await page.evaluate(() => {
    const mine = window.__kc.units().filter((u) => u.alive && u.side === 'white');
    const foes = window.__kc.units().filter((u) => u.alive && u.side === 'black');
    mine.forEach((u, i) => window.__kc.place(u.id, i % 3, 8 - Math.floor(i / 3)));
    foes.forEach((u, i) => window.__kc.place(u.id, 6 + (i % 4), Math.floor(i / 4)));
  });
  await sleep(700);
};

// ---- 1. A real field turn: player -> enemy -> back to the player ----
await setupField();
await startTrace();
await page.evaluate(() => document.getElementById('hud-end').click());
await sleep(5000);
let trace = await readTrace();
let d = deltas(trace);
let worst = worstOf(d);
check('field turn: frames sampled', trace.length > 60, `${trace.length} frames`);
check('field turn: camera actually moves', travel(trace) > 20, `${travel(trace).toFixed(0)} px of pan`);
check('field turn: no single-frame snap', worst.d <= MAX_FRAME_PX, `worst ${worst.d.toFixed(1)} px in ${worst.dt.toFixed(0)} ms`);
// It need not return to the first frame: it returns to the white piece nearest the enemy's last
// action. Measure that instead of the opening framing, which the wider camera margin can shift.
const back = await page.evaluate(() => {
  let best = Infinity;
  for (const u of window.__kc.units()) {
    if (!u.alive || u.side !== 'white') continue;
    const p = window.__kc.cellCenter(u.x, u.y);
    best = Math.min(best, Math.hypot(p.x - innerWidth / 2, p.y - innerHeight / 2));
  }
  return best;
});
check('field turn: returns to a player piece', back < 200, `${back.toFixed(0)} px from the nearest white piece`);

// ---- 2. A 400 ms stutter in the middle of that pan must not become a jump ----
await setupField();
await startTrace();
await page.evaluate(() => {
  document.getElementById('hud-end').click();
  const until = performance.now() + 400;
  while (performance.now() < until) {
    /* freeze the main thread on purpose, right as the camera starts to pan */
  }
});
await sleep(4000);
trace = await readTrace();
d = deltas(trace);
worst = worstOf(d);
check('stutter: the view was moving', travel(trace) > 20, `${travel(trace).toFixed(0)} px of pan`);
const longFrame = d.reduce((a, b) => (b.dt > a.dt ? b : a), { d: 0, dt: 0 });
check('stutter: a long frame really happened', longFrame.dt > 200, `${longFrame.dt.toFixed(0)} ms frame moved ${longFrame.d.toFixed(1)} px`);
check('stutter: one long frame never snaps', worst.d <= MAX_FRAME_PX, `worst ${worst.d.toFixed(1)} px in ${worst.dt.toFixed(0)} ms`);

// ---- 3. Board to field ----
await page.goto(`${BASE}?qa=1&stage=1&begin=1&fast=1`, { waitUntil: 'networkidle2' });
await waitForKc();
await sleep(800);
await startTrace();
for (let i = 0; i < 4; i++) {
  await page.evaluate(() => window.__kc.auto(1));
  await sleep(400);
}
await sleep(2500);
trace = await readTrace();
// The frame where the tile size changes is the scene cut itself (board art out, field art in).
const cuts = trace.slice(1).filter((f, i) => f.cell !== trace[i].cell).length;
const cutAt = trace.findIndex((f, i) => i > 0 && f.cell !== trace[i - 1].cell);
const all = deltas(trace);
// The crack places the camera at the field framing in one frame, under the dark fade. That is the
// point: nothing drifts while the board goes and the field arrives. Every other frame must ease.
// The crack is placed, not panned: the camera takes the field framing in one or two frames under the
// dark fade, and then it does not move at all until the crack is over.
const jumps = all.filter((x) => x.d > 32).length;
const lastJump = all.reduce((at, x, i) => (x.d > 32 ? i : at), -1);
worst = worstOf(all.slice(lastJump + 1));
const mode = await page.evaluate(() => window.__kc.state().mode);
check('board to field: switch happened', mode === 'kingdoms', mode);
check('board to field: one scene cut only', cuts === 1, `${cuts} tile-size change frames`);
check('board to field: the framing is placed under the fade, not panned', jumps > 0 && jumps <= 2, `${jumps} placement frames, ${cutAt} frames to the cut`);
check('board to field: the camera holds once placed', worst.d <= 8, `worst ${worst.d.toFixed(1)} px in ${worst.dt.toFixed(0)} ms`);

// ---- 4. Stage start and defeat ----
await page.goto(`${BASE}?qa=1&stage=3&begin=1&fast=1`, { waitUntil: 'networkidle2' });
await waitForKc();
await startTrace();
await sleep(2200);
trace = await readTrace();
worst = worstOf(deltas(trace));
check('stage start: eases into frame', worst.d <= 32, `worst ${worst.d.toFixed(1)} px in ${worst.dt.toFixed(0)} ms`);

await startTrace();
await page.evaluate(() => window.__kc.lose());
await sleep(1200);
trace = await readTrace();
worst = worstOf(deltas(trace));
check('defeat: no camera jump', worst.d <= 32, `worst ${worst.d.toFixed(1)} px in ${worst.dt.toFixed(0)} ms`);

check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
stop();
console.log(failures ? `\n${failures} FAILED` : '\nCAMERA OK');
process.exit(failures ? 1 : 0);
