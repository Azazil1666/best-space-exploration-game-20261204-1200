// What a place gives back. Charting a world banks its score and fires its one discovery: the beacon
// reveals the three hidden sites, the cache tops up the tanks, the gates open the pair, the wrecks
// pay in ore. Every change is written to the log with the running clock.

import { RUN } from './config.js';
import { HIDDEN } from './world.js';
import { addLog, completeRun } from './state.js';
import { addFuel } from './fuel.js';
import { sound } from './audio.js';

/** A hidden site becomes visible on the map. Returns true if it was new. */
export function revealSite(state, site, cause) {
  if (!site.hidden || state.revealed.has(site.id)) return false;
  state.revealed.add(site.id);
  state.marks.push({ x: site.x, y: site.y, r: site.r, age: 0 });
  addLog(state, `${cause} — SIGNAL: ${site.name}`, 'reveal');
  sound('reveal');
  return true;
}

export function revealAllHidden(state, cause) {
  let count = 0;
  for (const site of HIDDEN) if (revealSite(state, site, cause)) count += 1;
  return count;
}

/**
 * Chart a world: +1 charted, its score, and its discovery. Safe to call repeatedly; the discovery
 * only fires the first time. Depots still top you up on a later visit.
 */
export function chartSite(state, site) {
  if (state.over || state.complete) return false;
  if (site.hazard) return false;
  if (state.charted.has(site.id)) {
    if (site.effect === 'depot') refuel(state, site);
    return false;
  }

  state.charted.add(site.id);
  addLog(state, `CHARTED · ${site.name}`, 'chart');
  addLog(state, `DISCOVERY · ${site.found}`, 'discovery');
  sound('chart');
  if (state.charted.size === 1) sound('discovery');

  switch (site.effect) {
    case 'scoop':
      addLog(state, `${site.name} — HOLD STATION NEAR THE CLOUDS TO SCOOP FUEL`, 'hint');
      break;
    case 'ore':
      state.ore += site.ore ?? 10;
      addLog(state, `ORE SECURED +${site.ore ?? 10} · TOTAL ${state.ore}`, 'loot');
      break;
    case 'cache':
      addFuel(state, 30, `CACHE ${site.name} +30 FUEL`);
      sound('discovery');
      break;
    case 'beacon': {
      const found = revealAllHidden(state, `BEACON ${site.name}`);
      addLog(state, `BEACON AWAKE — ${found} HIDDEN SITES REVEALED`, 'discovery');
      sound('discovery');
      break;
    }
    case 'gate':
      if (!state.gatesOpen) {
        state.gatesOpen = true;
        addLog(state, 'WARP GATE OPEN — BOTH GATES ALIGNED, CLICK THE OTHER GATE TO JUMP', 'discovery');
        sound('warp');
      }
      break;
    case 'anomaly':
      state.ore += site.ore ?? 20;
      addLog(state, `ANOMALY SAMPLE +${site.ore ?? 20} ORE · TOTAL ${state.ore}`, 'loot');
      sound('discovery');
      break;
    case 'depot':
      refuel(state, site);
      break;
  }

  if (state.charted.size >= RUN.goal) completeRun(state);
  return true;
}

/** Dock at a depot: tanks to full, once per arrival. */
export function refuel(state, site) {
  if (state.fuel >= RUN.fuelMax - 0.5) return false;
  const gained = RUN.fuelMax - state.fuel;
  state.fuel = RUN.fuelMax;
  addLog(state, `REFUELED AT ${site.name} +${Math.round(gained)} FUEL`, 'loot');
  state.marks.push({ x: site.x, y: site.y, r: site.r, age: 0 });
  sound('refuel');
  return true;
}

/** Arrival at any site: chart it, or dock/refuel at a depot, or take a hazard's hit. */
export function arriveAt(state, site) {
  if (site.hazard) return;
  if (site.effect === 'depot' && state.charted.has(site.id)) {
    refuel(state, site);
    return;
  }
  chartSite(state, site);
}

