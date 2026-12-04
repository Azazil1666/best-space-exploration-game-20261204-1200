// The scan: one pulse that leaves the ship (or a clicked point in space), expands, and answers in
// the same breath — hidden sites inside its ring appear on the map and in the log.

import { SCAN } from './config.js';
import { SITES } from './world.js';
import { addLog } from './state.js';
import { revealSite } from './discoveries.js';
import { sound } from './audio.js';

export const SCAN_BUTTON = { x: 1096, y: 20, w: 168, h: 46 };

export function startScan(state, x, y) {
  if (state.over || state.complete || state.scanCooldown > 0) return false;
  state.scan = { x, y, age: 0, found: 0 };
  state.scanCooldown = SCAN.cooldown + SCAN.seconds;
  sound('scan');
  return true;
}

export function scanRadius(state) {
  if (!state.scan) return 0;
  const ratio = Math.min(1, state.scan.age / SCAN.seconds);
  return SCAN.radius * (1 - (1 - ratio) ** 3);
}

/** Expand the pulse, reveal what it washes over, retire it at full width. */
export function stepScan(state, dt) {
  if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
  for (let index = state.marks.length - 1; index >= 0; index -= 1) {
    state.marks[index].age += dt;
    if (state.marks[index].age > 1.5) state.marks.splice(index, 1);
  }
  const scan = state.scan;
  if (!scan) return;
  scan.age += dt;
  const radius = scanRadius(state);
  for (const site of SITES) {
    if (!site.hidden || state.revealed.has(site.id)) continue;
    if (Math.hypot(site.x - scan.x, site.y - scan.y) <= radius) {
      if (revealSite(state, site, 'SCAN')) scan.found += 1;
    }
  }
  if (scan.age >= SCAN.seconds) {
    if (scan.found === 0) addLog(state, 'SCAN — NO NEW SIGNALS IN RANGE', 'hint');
    else addLog(state, `SCAN — ${scan.found} NEW SIGNAL${scan.found === 1 ? '' : 'S'} PINNED`, 'reveal');
    state.scan = null;
  }
}

/** Clicking empty space scans that patch; clicking the SCAN button scans around the ship. */
export function hitScanButton(px, py) {
  const b = SCAN_BUTTON;
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}
