// Browser checks for the two field rules that are easy to break: a guard stops a charge, and a
// returned pawn pops in with its HUD cue. Runs against the built app.
// Usage: npm run build && node tools/behaviour-check.mjs
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = Number(process.env.KC_PORT ?? 4332);
const BASE = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.setViewport({ width: 1280, height: 800 });

const open = async (stage = 2) => {
  await page.goto(`${BASE}?qa=1&stage=${stage}&begin=1&fast=1`, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 80; i++) {
    const ready = await page.evaluate(() => !!window.__kc && window.__kc.state().phase === 'battle');
    if (ready) return;
    await sleep(100);
  }
  throw new Error('battle never started');
};

// ---------- 1. A guard stops a charge ----------
await open(2);
const spot = await page.evaluate(() => {
  const free = (x, y) => {
    const t = window.__kc.tile(x, y);
    return !!t && !t.prop && t.terrain !== 'water' && t.terrain !== 'void' && window.__kc.unitAt(x, y) === null;
  };
  // The whole column between the attacker and the guard must be open, or the charge is not a slide.
  for (let y = 4; y < 16; y++) {
    for (let x = 1; x < 9; x++) {
      if (free(x, y) && free(x, y - 1) && free(x, y - 2) && free(x, y - 3) && free(x, y + 1)) return { x, y };
    }
  }
  return null;
});
check('found open ground for the charge', !!spot, spot ? `${spot.x},${spot.y}` : 'none');

if (spot) {
  const ids = await page.evaluate((s) => {
    const us = window.__kc.units();
    // The King braces: it has the health to survive the charge and stay on screen.
    const w = us.find((u) => u.alive && u.side === 'white' && u.kind === 'king');
    const b = us.find((u) => u.alive && u.side === 'black' && u.kind === 'rook');
    window.__kc.place(w.id, s.x, s.y);
    window.__kc.place(b.id, s.x, s.y - 3);
    return { w: w.id, b: b.id, hp: w.hp };
  }, spot);

  // Brace the white rook with the real button.
  await page.evaluate((s) => window.__kc.clickCell(s.x, s.y), spot);
  await sleep(250);
  await page.click('#hud-guard');
  await sleep(400);
  const braced = await page.evaluate((id) => !!window.__kc.units().find((u) => u.id === id).guard, ids.w);
  check('the GUARD button braces the piece', braced);

  // The shield mark is drawn above the braced piece.
  const shield = await page.evaluate((s) => {
    const c = document.getElementById('board');
    const cam = window.__kc.cam();
    const cell = cam.cell;
    const cx = cam.x + (s.x + 0.5) * cell;
    const cy = cam.y + (s.y + 1) * cell - cell * 0.06 - cell * 1.05 - cell * 0.2;
    const r = c.width / c.clientWidth;
    const d = c.getContext('2d').getImageData(Math.round((cx - cell * 0.13) * r), Math.round(cy * r), 1, 1).data;
    return [d[0], d[1], d[2], d[3]];
  }, spot);
  check('the shield mark is drawn on the braced piece', shield[0] > 200 && shield[1] > 200 && shield[2] > 200, `rgba ${shield.join(',')}`);

  // A charge at the square behind the guard must not happen at all.
  const through = await page.evaluate((a) => window.__kc.act(a.b, a.s.x, a.s.y + 1), { b: ids.b, s: spot });
  const afterThrough = await page.evaluate((id) => window.__kc.units().find((u) => u.id === id), ids.b);
  check('a charge through a guard is refused', through === false && afterThrough.x === spot.x && afterThrough.y === spot.y - 3, `rook at ${afterThrough.x},${afterThrough.y}`);

  // A charge at the guard itself lands, and the guard takes the damage.
  const hit = await page.evaluate((a) => window.__kc.act(a.b, a.s.x, a.s.y), { b: ids.b, s: spot });
  await sleep(120);
  await page.screenshot({ path: '/tmp/kc-guard-charge.png' });
  await sleep(700);
  await page.screenshot({ path: '/tmp/kc-guard-stop.png' });
  const after = await page.evaluate((a) => {
    const w = window.__kc.units().find((u) => u.id === a.w);
    const b = window.__kc.units().find((u) => u.id === a.b);
    return { whp: w.hp, bx: b.x, by: b.y, balive: b.alive };
  }, ids);
  check('the charge lands on the guard and hurts it', hit === true && after.whp < ids.hp, `guard hp ${ids.hp} -> ${after.whp}`);
  // A charge stops on the guard, or on the square just before it when the guard survives. It never
  // reaches the square behind.
  check('the charge stops at the guard, never past it', !after.balive || (after.bx === spot.x && after.by <= spot.y), `attacker at ${after.bx},${after.by}, guard ${spot.x},${spot.y}`);
}

// ---------- 2. A returned pawn pops in ----------
await open(2);
const staged = await page.evaluate(() => {
  const us = window.__kc.units();
  const king = us.find((u) => u.alive && u.side === 'white' && u.kind === 'king');
  const pawns = us
    .filter((u) => u.alive && u.side === 'white' && u.kind === 'pawn')
    .sort((a, b) => Math.abs(a.x - king.x) + Math.abs(a.y - king.y) - (Math.abs(b.x - king.x) + Math.abs(b.y - king.y)));
  const p = pawns[0];
  window.__kc.kill(p.id);
  return { id: p.id, x: p.x, y: p.y, king: king.id };
});
check('a pawn is dead beside the King', !!staged.id, `pawn ${staged.x},${staged.y}`);

const waitWhite = async () => {
  for (let i = 0; i < 120; i++) {
    const s = await page.evaluate(() => window.__kc.state());
    if (s.phase === 'battle' && s.turn === 'white' && !s.busy) return true;
    await sleep(100);
  }
  return false;
};

let note = null;
let ageA = null;
let ageB = null;
let back = null;
// Walk the turns until the next white end turn is the one that revives a pawn.
for (let i = 0; i < 8; i++) {
  const s = await page.evaluate(() => window.__kc.state());
  if (s.turn === 'white' && s.turnNo % 3 === 0) break;
  await page.evaluate(() => window.__kc.endTurn());
  await waitWhite();
}
// Hold the enemy turn and put the camera on the pawn, so both frames show the same square.
await page.evaluate((s) => {
  window.__kc.hold(true);
  window.__kc.focus(s.x, s.y);
}, staged);
await sleep(600);
// Read the cue in the same tick as the end turn, before anything can replace the note.
const snap = await page.evaluate((id) => {
  window.__kc.endTurn();
  const el = document.getElementById('turn-note');
  return { text: el.textContent, on: el.classList.contains('on'), age: window.__kc.spawnAge(id) };
}, staged.id);
note = { text: snap.text, on: snap.on };
ageA = snap.age;
await page.screenshot({ path: '/tmp/kc-spawn-a.png' });
await sleep(700);
ageB = await page.evaluate((id) => window.__kc.spawnAge(id), staged.id);
await page.screenshot({ path: '/tmp/kc-spawn-b.png' });
back = await page.evaluate((id) => {
  const u = window.__kc.units().find((x) => x.id === id);
  return { alive: u.alive, x: u.x, y: u.y };
}, staged.id);

check('the HUD says REINFORCEMENTS ARRIVING', note && note.on && note.text === 'REINFORCEMENTS ARRIVING', note ? `"${note.text}" on=${note.on}` : 'no note');
check('the pawn rises in rather than blinking in', typeof ageA === 'number' && ageA < 400, `age ${ageA}`);
check('the rise settles', ageB === undefined, `age ${ageB}`);
check('the pawn is back on the board', !!back && back.alive, back ? `${back.x},${back.y}` : 'missing');

await page.evaluate(() => window.__kc.hold(false));

// The enemy takes your king on its own turn: the run must end there, not carry on.
let defeat = { status: '', phase: '', screen: false };
let placed = null;
// The king is put on one health with a queen beside him, then the enemy gets its turn.
for (let attempt = 0; attempt < 3 && defeat.phase !== 'defeat'; attempt++) {
  await waitWhite();
  placed = await page.evaluate(() => {
    const us = window.__kc.units();
    const king = us.find((u) => u.alive && u.side === 'white' && u.kind === 'king');
    const queen = us.find((u) => u.alive && u.side === 'black' && u.kind === 'queen');
    window.__kc.place(queen.id, king.x, king.y - 1);
    window.__kc.hp(king.id, 1);
    return { king: `${king.x},${king.y}`, queen: `${queen.x},${queen.y}` };
  });
  await page.evaluate(async () => {
    await window.__kc.endTurn();
  });
  for (let i = 0; i < 60; i++) {
    defeat = await page.evaluate(() => ({
      status: window.__kc.state().status,
      phase: window.__kc.state().phase,
      screen: document.getElementById('screen-defeat').classList.contains('active'),
    }));
    if (defeat.phase === 'defeat') break;
    await sleep(100);
  }
}
await page.screenshot({ path: '/tmp/kc-defeat.png' });
check('an enemy kill of your king ends the run', defeat.status === 'lost' && defeat.phase === 'defeat', JSON.stringify(defeat) + ` staged ${JSON.stringify(placed)}`);
check('the defeat screen shows', defeat.screen, `screen ${defeat.screen}`);

// ---------- The crack is a SNES derez: blocks out, blocks in ----------
// It runs on its own tab, because a reveal leaves the turn held until the next action.
const derez = await browser.newPage();
await derez.setViewport({ width: 1280, height: 800 });
// A hidden tab does not animate, and the derez is drawn frame by frame.
await derez.bringToFront();
derez.on('pageerror', (e) => console.log('  derez pageerror', String(e)));
await derez.goto(`${BASE}?qa=1&stage=2&begin=1&fast=1`, { waitUntil: 'domcontentloaded' });
for (let i = 0; i < 80; i++) {
  if (await derez.evaluate(() => !!window.__kc && window.__kc.state().phase === 'battle')) break;
  await sleep(100);
}
await sleep(400);
await derez.evaluate(() => {
  void window.__kc.reveal();
});
const update = await derez.evaluate(() => {
  const el = document.getElementById('update-pop');
  return { on: el.classList.contains('on'), text: el.textContent ?? '' };
});
check('an unexpected update pops up first', update.on && update.text.includes('UNEXPECTED UPDATE'), update.on ? 'shown' : 'not shown');
// Steps only, in the order they happen: 1,2,4,8,16 out and 8,4,2,1 back in.
const trace = [];
for (let i = 0; i < 70; i++) {
  const b = await derez.evaluate(() => window.__kc.block());
  if (b !== trace[trace.length - 1]) trace.push(b);
  await sleep(40);
}
await derez.screenshot({ path: '/tmp/kc-derez.png' });
await derez.close();
const peak = Math.max(...trace);
check('the derez breaks the picture into blocks', peak >= 8, `blocks ${trace.join(',')}`);
check('the picture comes back clear', trace[trace.length - 1] === 1 && peak >= 8, `blocks ${trace.join(',')}`);

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
stop();
console.log(failures ? `\n${failures} FAILED` : '\nBEHAVIOUR OK');
process.exit(failures ? 1 : 0);
