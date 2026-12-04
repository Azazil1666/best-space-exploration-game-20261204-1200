// Fuel: the one resource every route spends. Distance flown burns it at a fixed rate, depots and
// caches top it up, and holding station beside a gas giant scoops it free while the hull cooks.

import { RUN, SCOOP } from './config.js';
import { SITES } from './world.js';
import { addLog, damage, endRun } from './state.js';
import { sound } from './audio.js';

export function addFuel(state, amount, logText) {
  const before = state.fuel;
  state.fuel = Math.min(RUN.fuelMax, state.fuel + amount);
  const gained = state.fuel - before;
  if (logText && gained > 0.5) addLog(state, logText, 'loot');
  if (gained > 0.5) sound('refuel');
  return gained;
}

/** Burn fuel for the distance just flown. Hitting zero ends the expedition where it floats. */
export function burnFuel(state, distance) {
  if (distance <= 0) return 0;
  const need = distance * RUN.fuelPerPixel;
  state.fuel = Math.max(0, state.fuel - need);
  if (state.fuel <= 0) {
    endRun(state, 'STRANDED', 'FUEL 0 — NO ROUTE LEFT, NO TANK TO BURN');
    sound('lose');
  }
  return need;
}

/** The gas giant nearest enough to scoop, or null. */
export function scoopTarget(state) {
  const ship = state.ship;
  let best = null;
  for (const site of SITES) {
    if (site.kind !== 'gas') continue;
    const gap = Math.hypot(ship.x - site.x, ship.y - site.y) - site.r;
    if (gap < SCOOP.range && gap > 0 && (best === null || gap < best.gap)) best = { site, gap };
  }
  return best;
}

let scoopSoundAt = 0;

/** Scoop pass: free fuel per second, hull damage per second, and a heat gauge that stays visible. */
export function stepScoop(state, dt) {
  const target = scoopTarget(state);
  const ship = state.ship;
  const was = ship.scooping;
  const canScoop = target !== null && state.fuel < RUN.fuelMax - 0.2 && !state.over && !state.complete;
  ship.scooping = canScoop;
  ship.heat = Math.max(0, Math.min(1, (ship.heat ?? 0) + (canScoop ? dt * 0.5 : -dt * 0.7)));
  if (!canScoop) return;

  state.fuel = Math.min(RUN.fuelMax, state.fuel + SCOOP.rate * dt);
  damage(state, SCOOP.hullRate * dt, `HULL 0 — RADIATION NEAR ${target.site.name}`);
  if (!was) {
    addLog(state, `FUEL SCOOP — HOLDING NEAR ${target.site.name}, HULL COOKING`, 'hint');
    scoopSoundAt = 0;
  }
  scoopSoundAt -= dt;
  if (scoopSoundAt <= 0) {
    sound('scoop');
    scoopSoundAt = 0.45;
  }
}
