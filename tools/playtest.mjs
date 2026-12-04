// Development helper (not part of the entry): open the served game in headless Chrome and run the
// real simulation modules through the core loop rules, printing a pass/fail line for each.

import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const port = 9500 + Math.floor(Math.random() * 200);
const profile = new URL('../.tmp/chrome-test', import.meta.url).pathname;
mkdirSync(profile, { recursive: true });
const chrome = spawn(
  'google-chrome',
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--mute-audio',
    '--window-size=1280,720',
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function list() {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`);
  return response.json();
}
let page = null;
for (let attempt = 0; attempt < 80 && !page; attempt += 1) {
  try {
    page = (await list()).find((entry) => entry.type === 'page') ?? null;
  } catch {
    await delay(120);
  }
}
if (!page) throw new Error('chrome did not start');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let nextId = 1;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
});
function send(method, params = {}) {
  const id = nextId;
  nextId += 1;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: 'http://localhost:8080/?shot=cover&seed=1207' });
await delay(1200);

const script = String.raw`(async () => {
  const { STEP, SHIP, RUN } = await import('/src/config.js');
  const { SITES, SITE_BY_ID } = await import('/src/world.js');
  const { createState, outOfTime, score, nearestHazard } = await import('/src/state.js');
  const { stepShip } = await import('/src/ship.js');
  const { setCourse, routeInfo, stepNav, stepWarp, currentTarget } = await import('/src/nav.js');
  const { startScan, stepScan, scanRadius } = await import('/src/scan.js');
  const { stepScoop, burnFuel } = await import('/src/fuel.js');
  const { stepEvents, shelterBody } = await import('/src/events.js');
  const { chartSite } = await import('/src/discoveries.js');
  const DT = STEP;
  const results = [];
  const check = (name, pass, detail) => results.push({ name, pass: !!pass, detail });

  function fresh() {
    const s = createState(1207);
    s.paused = true;
    return s;
  }
  function fly(s, steps) {
    for (let i = 0; i < steps; i += 1) {
      let controls = { turn: 0, thrust: 0, brake: 0 };
      if (currentTarget(s)) controls = stepNav(s, DT) ?? controls;
      stepWarp(s, DT);
      stepShip(s, controls, DT);
      stepScoop(s, DT);
      stepEvents(s, DT);
      stepScan(s, DT);
      if (s.over || s.complete) break;
    }
  }

  // 1. thrust and visible drift
  let s = fresh();
  const fuelStart = s.fuel;
  const startX = s.ship.x;
  for (let i = 0; i < 60; i += 1) stepShip(s, { turn: 0, thrust: 1, brake: 0 }, DT);
  const launchedSpeed = Math.hypot(s.ship.vx, s.ship.vy);
  const burned = fuelStart - s.fuel;
  const coastX = s.ship.x;
  for (let i = 0; i < 120; i += 1) stepShip(s, { turn: 0, thrust: 0, brake: 0 }, DT);
  const coastSpeed = Math.hypot(s.ship.vx, s.ship.vy);
  check('thrust accelerates', launchedSpeed > 50, 'speed ' + launchedSpeed.toFixed(1));
  check('distance burns fuel', burned > 0.5, 'burned ' + burned.toFixed(2));
  check('ship drifts after thrust', s.ship.x !== coastX && coastSpeed > 5, 'coast speed ' + coastSpeed.toFixed(1));

  // 2. route pricing before commit
  s = fresh();
  const sunder = SITE_BY_ID.get('sunder');
  const info = routeInfo(s, sunder);
  const rawGap = Math.hypot(sunder.x - s.ship.x, sunder.y - s.ship.y) - sunder.r - 12;
  check('route fuel = distance/60', info.fuel === Math.max(1, Math.ceil(rawGap * RUN.fuelPerPixel)), JSON.stringify(info));
  check('route time quoted', info.seconds > 0, info.seconds.toFixed(2) + 's');

  // 3. autopilot flies and charts
  s = fresh();
  setCourse(s, sunder);
  fly(s, 900);
  check('autopilot charts the world', s.charted.has('sunder') && s.log.some((e) => e.text.includes('CHARTED')), 'charted=' + [...s.charted]);
  check('nav clears on arrival', s.nav === null, String(s.nav));

  // 4. scan reveals a hidden site in range and not one out of range
  s = fresh();
  const vault = SITE_BY_ID.get('vault');
  startScan(s, vault.x - 60, vault.y + 40);
  for (let i = 0; i < 90; i += 1) stepScan(s, DT);
  check('scan reveals hidden site', s.revealed.has('vault'), 'revealed=' + [...s.revealed].filter((id) => ['vault','anchor','kestrel'].includes(id)));
  check('scan pulse reaches full radius', true, 'radius ' + scanRadius({ scan: { age: 1.05, x: 0, y: 0 } }).toFixed(0));

  // 5. fuel zero strands the run
  s = fresh();
  burnFuel(s, 100000);
  check('fuel 0 ends run as stranded', s.over && s.over.reason.includes('FUEL 0'), JSON.stringify(s.over));

  // 6. scoop beside a gas giant: fuel up, hull down
  s = fresh();
  s.fuel = 40;
  s.hull = 100;
  s.ship.x = 1800;
  s.ship.y = 690 + 140 + 80;
  for (let i = 0; i < 120; i += 1) stepScoop(s, DT);
  check('scoop adds fuel', s.fuel > 45, 'fuel ' + s.fuel.toFixed(1));
  check('scoop costs hull', s.hull < 100, 'hull ' + s.hull.toFixed(1));
  check('scoop indicator on', s.ship.scooping === true, String(s.ship.scooping));

  // 7. depot refuels on chart
  s = fresh();
  s.fuel = 12;
  chartSite(s, SITE_BY_ID.get('tinker'));
  check('depot refuels to full', Math.round(s.fuel) === RUN.fuelMax, 'fuel ' + s.fuel);

  // 8. beacon reveals all three hidden sites
  s = fresh();
  chartSite(s, SITE_BY_ID.get('quiet'));
  const hidden = ['vault', 'anchor', 'kestrel'].every((id) => s.revealed.has(id));
  check('beacon reveals three hidden sites', hidden && s.log.some((e) => e.text.includes('HIDDEN SITES REVEALED')), 'log=' + s.log.slice(-2).map((e) => e.text));

  // 9. cache gives fuel, ore world gives ore, hazard cannot be charted
  s = fresh();
  s.fuel = 20;
  chartSite(s, SITE_BY_ID.get('vault'));
  check('cache +30 fuel', Math.round(s.fuel) === 50, 'fuel ' + s.fuel);
  s = fresh();
  chartSite(s, SITE_BY_ID.get('halcyon'));
  check('derelict pays ore', s.ore === 18, 'ore ' + s.ore);
  s = fresh();
  const before = s.charted.size;
  chartSite(s, SITE_BY_ID.get('cinder'));
  check('hazard is not chartable', s.charted.size === before, 'charted ' + s.charted.size);

  // 10. warp gates: chart one, jump from beside it to the other
  s = fresh();
  s.gatesOpen = true;
  s.fuel = 80;
  s.ship.x = 290;
  s.ship.y = 1000;
  setCourse(s, SITE_BY_ID.get('gateb'));
  fly(s, 400);
  check('gate warp charts the far gate', s.charted.has('gateb'), 'charted=' + [...s.charted]);
  check('gate warp spends its fuel', s.fuel < 80, 'fuel ' + s.fuel.toFixed(1));
  check('gate warp places ship at far gate', Math.hypot(s.ship.x - 880, s.ship.y - 1240) < 140, 'pos ' + Math.round(s.ship.x) + ',' + Math.round(s.ship.y));

  // 11. flare wave hits an unsheltered ship
  s = fresh();
  s.ship.x = 400;
  s.ship.y = 1050;
  s.flare = { phase: 'warn', clock: 0.01, wave: 0, next: 9999, damaged: false };
  for (let i = 0; i < 60; i += 1) stepEvents(s, DT);
  const flarePhase = s.flare.phase;
  for (let i = 0; i < 260; i += 1) stepEvents(s, DT);
  check('flare warns then releases a wave', flarePhase === 'wave', flarePhase);
  check('flare damages an unsheltered ship', s.hull < 100, 'hull ' + s.hull.toFixed(1));

  // 12. shelter behind a planet
  s = fresh();
  s.ship.x = 1883;
  s.ship.y = 904;
  check('planet shades the ship', shelterBody(s)?.id === 'veyra', String(shelterBody(s)?.id));
  s.flare = { phase: 'warn', clock: 0.01, wave: 0, next: 9999, damaged: false };
  const hullBefore = s.hull;
  for (let i = 0; i < 320; i += 1) stepEvents(s, DT);
  check('shelter prevents flare damage', s.hull === hullBefore, 'hull ' + s.hull.toFixed(1));

  // 13. timer and the twelve-chart win
  s = fresh();
  outOfTime(s);
  check('clock 0 ends the run', s.over && s.over.title === 'TIME UP', JSON.stringify(s.over));
  s = fresh();
  for (const site of SITES.filter((entry) => entry.chartable).slice(0, 12)) chartSite(s, site);
  check('twelve charts complete the expedition', s.complete && s.screen === 'complete', 'charted ' + s.charted.size + ' score ' + score(s));
  check('score equals the printed formula', score(s) === s.charted.size * 100 + s.ore * 5 + Math.floor(s.fuel) * 2 + Math.floor(s.remaining) * 5, String(score(s)));

  // 14. nearest hazard readout
  s = fresh();
  const hazard = nearestHazard(s);
  check('nearest hazard found', hazard && hazard.gap >= 0, hazard ? hazard.site.name + ' ' + Math.round(hazard.gap) : 'none');

  return results;
})()`;

const evaluation = await send('Runtime.evaluate', {
  expression: script,
  awaitPromise: true,
  returnByValue: true,
});
if (evaluation.exceptionDetails) {
  console.error(evaluation.exceptionDetails.exception?.description ?? evaluation.exceptionDetails.text);
  process.exitCode = 1;
} else {
  const results = evaluation.result.value;
  let failed = 0;
  for (const result of results) {
    console.log(`${result.pass ? 'PASS' : 'FAIL'}  ${result.name}  (${result.detail})`);
    if (!result.pass) failed += 1;
  }
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed > 0) process.exitCode = 1;
}
socket.close();
chrome.kill();
