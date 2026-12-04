// A run's state and the handful of rules that touch every part of it: the clock, the three failure
// conditions, damage with its reason, charting tally, and the discovery log (newest at the end).

import { RUN, SCORE } from './config.js';
import { createStars, SITES } from './world.js';
import { createRandom } from './random.js';

/** A fresh expedition. `seed` fixes the sky, the trail jitter and the shot scenes. */
export function createState(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    random,
    sky: createStars(seed, random),
    time: 0,
    remaining: RUN.seconds,
    fuel: RUN.fuelStart,
    hull: RUN.hullStart,
    ore: 0,
    charted: new Set(),
    revealed: new Set(),
    log: [],
    ship: { x: 1120, y: 800, vx: 0, vy: 0, angle: 0.5, thrusting: false, scooping: false, sheltered: false },
    camera: { x: 1120, y: 800 },
    trail: [],
    marks: [],
    nav: null,
    scan: null,
    scanCooldown: 0,
    flare: { phase: 'idle', clock: 0, wave: 0, next: 96, damaged: false },
    banner: null,
    warp: null,
    gateCooldown: 0,
    gatesOpen: false,
    cometShower: 0,
    elapsedLog: 0,
    complete: false,
    over: null,
    screen: 'play',
    hint: '',
  };
  for (const site of SITES) if (!site.hidden) state.revealed.add(site.id);
  addLog(state, 'MISSION — CHART 12 WORLDS IN 8:00', 'mission');
  return state;
}

export function addLog(state, text, kind = 'event') {
  state.log.push({ t: state.time, text, kind });
  if (state.log.length > 40) state.log.shift();
}

/** Seconds as M:SS. */
export function clockText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function scoreParts(state) {
  const charted = state.charted.size * SCORE.chart;
  const ore = state.ore * SCORE.ore;
  const fuel = Math.floor(state.fuel) * SCORE.fuel;
  const time = Math.floor(state.remaining) * SCORE.time;
  return { charted, ore, fuel, time, total: charted + ore + fuel + time, worlds: state.charted.size };
}

export function score(state) {
  return scoreParts(state).total;
}

export function speed(state) {
  return Math.hypot(state.ship.vx, state.ship.vy);
}

/** The nearest hazard to the ship, with the gap from its edge. */
export function nearestHazard(state) {
  let best = null;
  for (const site of SITES) {
    if (!site.hazard) continue;
    const gap = Math.max(0, Math.hypot(state.ship.x - site.x, state.ship.y - site.y) - site.r);
    if (best === null || gap < best.gap) best = { site, gap };
  }
  return best;
}

export function endRun(state, title, reason) {
  if (state.over || state.complete) return;
  state.over = { title, reason };
  state.screen = 'over';
  state.nav = null;
}

export function completeRun(state) {
  if (state.over || state.complete) return;
  state.complete = true;
  state.screen = 'complete';
  state.nav = null;
  addLog(state, 'EXPEDITION COMPLETE — ALL TWELVE CHARTS FILED', 'mission');
}

/** Take hull damage and end the run with the cause on screen if it reaches zero. */
export function damage(state, amount, cause) {
  if (state.over || state.complete) return;
  state.hull = Math.max(0, state.hull - amount);
  if (state.hull <= 0) endRun(state, 'HULL LOST', cause);
}

export function outOfTime(state) {
  if (state.over || state.complete) return;
  endRun(
    state,
    'TIME UP',
    `THE 8:00 WINDOW CLOSED WITH ${state.charted.size} OF ${RUN.goal} WORLDS CHARTED`,
  );
}
