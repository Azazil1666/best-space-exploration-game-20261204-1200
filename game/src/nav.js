// The nav line: choosing a world, the price of the route before you commit (distance, fuel, time),
// the autopilot that flies it, arrival, and the gate jump that skips the distance entirely.

import { SHIP, RUN } from './config.js';
import { SITE_BY_ID, SITES } from './world.js';
import { addLog, endRun } from './state.js';
import { arriveAt, chartSite } from './discoveries.js';
import { sound } from './audio.js';

const ARRIVE_PAD = 20;
const STOP_PAD = 26;

export function setCourse(state, site) {
  if (state.over || state.complete) return;
  if (site === null) {
    state.nav = null;
    return;
  }
  state.nav = { id: site.id };
  state.gateCooldown = 0;
  sound('reveal');
}

export function siteAt(state, x, y) {
  let best = null;
  for (const site of SITES) {
    if (!state.revealed.has(site.id)) continue;
    const gap = Math.hypot(site.x - x, site.y - y) - site.r;
    if (gap <= 30 && (best === null || gap < best.gap)) best = { site, gap };
  }
  return best ? best.site : null;
}

export function currentTarget(state) {
  if (!state.nav) return null;
  return SITE_BY_ID.get(state.nav.id) ?? null;
}

/** The gate the ship is standing beside, if any. */
export function nearGate(state, excludeId) {
  for (const site of SITES) {
    if (site.kind !== 'gate' || site.id === excludeId) continue;
    if (Math.hypot(state.ship.x - site.x, state.ship.y - site.y) < site.r + 95) return site;
  }
  return null;
}

/**
 * What the route will cost, computed before it is flown: hull-to-hull distance, fuel at 1 per 60 px,
 * and the time at full thrust. A gate jump is priced flat.
 */
export function routeInfo(state, site) {
  if (!site) return null;
  const raw = Math.hypot(site.x - state.ship.x, site.y - state.ship.y) - site.r - 12;
  const distance = Math.max(0, raw);
  if (site.kind === 'gate' && state.gatesOpen && nearGate(state, site.id)) {
    return { distance, fuel: SHIP.warpFuel, seconds: 0.55, warp: true, hazard: false, tooFar: state.fuel < SHIP.warpFuel };
  }
  return {
    distance,
    fuel: Math.max(1, Math.ceil(distance * RUN.fuelPerPixel)),
    seconds: distance / SHIP.maxSpeed,
    warp: false,
    hazard: site.hazard,
    tooFar: distance * RUN.fuelPerPixel > state.fuel,
  };
}

function normalize(angle) {
  let value = angle;
  while (value > Math.PI) value -= Math.PI * 2;
  while (value < -Math.PI) value += Math.PI * 2;
  return value;
}

/**
 * One autopilot step toward the chosen world, shaped like a player's controls. The ship turns onto
 * the bearing, burns while it is roughly pointing there, and flips to retro-thrust in time to stop.
 */
export function stepNav(state, dt) {
  const site = currentTarget(state);
  if (!site || state.warp) return null;

  const ship = state.ship;
  const dx = site.x - ship.x;
  const dy = site.y - ship.y;
  const centre = Math.hypot(dx, dy);
  const aim = Math.atan2(dy, dx);
  const diff = normalize(aim - ship.angle);
  const turn = Math.max(-1, Math.min(1, diff * 3.2));
  const speed = Math.hypot(ship.vx, ship.vy);
  const gap = centre - site.r - STOP_PAD;
  // Speed the remaining gap can be shed from: the autopilot brakes above it, burns below it, and
  // keeps steering the whole way, so it settles onto the world instead of orbiting it.
  const wanted = Math.max(12, Math.min(SHIP.maxSpeed, Math.sqrt(2 * SHIP.accel * Math.max(0, gap - 26))));
  const controls = { turn, thrust: 0, brake: 0 };
  if (speed > wanted + 22) {
    controls.brake = 1;
  } else if (Math.abs(diff) < 0.85) {
    controls.thrust = 1;
  }

  // Gate jump: beside a gate, with the pair open, heading for the other one.
  if (site.kind === 'gate' && state.gatesOpen && state.gateCooldown <= 0) {
    const homePort = nearGate(state, site.id);
    if (homePort) {
      startWarp(state, site, homePort);
      return { turn: 0, thrust: 0, brake: 0 };
    }
  }

  // Arrival: close enough to a world to chart it or a hazard to be let go.
  if (centre <= site.r + ARRIVE_PAD) {
    if (site.hazard) {
      state.nav = null;
      return controls;
    }
    arriveAt(state, site);
    state.nav = null;
    return controls;
  }
  return controls;
}

export function startWarp(state, to, from) {
  if (state.fuel < SHIP.warpFuel) {
    addLog(state, `WARP REFUSED — ${SHIP.warpFuel} FUEL NEEDED, ${Math.floor(state.fuel)} IN TANK`, 'danger');
    state.nav = null;
    return false;
  }
  state.warp = { t: 0.55, to: to.id, from: from.id };
  state.ship.vx = 0;
  state.ship.vy = 0;
  sound('warp');
  return true;
}

/** Wind the jump down, then place the ship at the far gate and chart it. */
export function stepWarp(state, dt) {
  if (!state.warp) return;
  state.warp.t -= dt;
  if (state.warp.t > 0) return;
  const to = SITE_BY_ID.get(state.warp.to);
  const from = SITE_BY_ID.get(state.warp.from);
  state.warp = null;
  if (!to) return;
  state.fuel = Math.max(0, state.fuel - SHIP.warpFuel);
  const angle = Math.atan2(state.ship.y - to.y, state.ship.x - to.x);
  state.ship.x = to.x + Math.cos(angle) * (to.r + 52);
  state.ship.y = to.y + Math.sin(angle) * (to.r + 52);
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.camera.x = state.ship.x;
  state.camera.y = state.ship.y;
  state.shake = 0.9;
  state.gateCooldown = 2.5;
  state.nav = null;
  addLog(state, `WARP · ${from ? from.name : 'GATE'} → ${to.name} · −${SHIP.warpFuel} FUEL`, 'discovery');
  chartSite(state, to);
  if (state.fuel <= 0 && !state.over) {
    endRun(state, 'STRANDED', 'FUEL 0 — THE JUMP EMPTIED THE TANK');
  }
}
