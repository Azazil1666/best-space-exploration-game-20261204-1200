// The four screenshot scenes behind ?shot=. Each one builds a real run's state at a chosen moment —
// same fields the simulation uses, same HUD, same log — so the frame is what the game looks like
// while it is being played, and the same file always paints the same pixels.

import { RUN } from './config.js';

function log(state, time, text, kind) {
  state.log.push({ t: time, text, kind });
}

function charted(state, ids) {
  for (const id of ids) state.charted.add(id);
}

function revealHidden(state) {
  for (const id of ['vault', 'anchor', 'kestrel']) state.revealed.add(id);
}

function seedTrail(state, count) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy) || 1;
  const ux = ship.vx / speed;
  const uy = ship.vy / speed;
  state.trail = [];
  for (let index = 0; index < count; index += 1) {
    const distance = 12 + index * 2.6;
    state.trail.push({
      x: ship.x - ux * distance + Math.cos(index * 1.7) * (4 + (index % 3)),
      y: ship.y - uy * distance + Math.sin(index * 2.3) * (4 + (index % 4)),
      vx: 0,
      vy: 0,
      life: 0.08 + (index / count) * 0.62,
      max: 0.95,
      size: 1.2 + ((index * 7) % 10) / 5,
    });
  }
}

/**
 * Stage `state` as shot `name` (cover, flare, gate, complete; anything else is the cover) and return
 * the screen to draw.
 */
export function stageShot(name, state) {
  state.time = 0;
  state.remaining = RUN.seconds;
  state.fuel = 70;
  state.hull = 92;
  state.ore = 12;
  state.log = [];
  state.trail = [];
  state.marks = [];
  state.scan = null;
  state.scanCooldown = 0;
  state.nav = null;
  state.banner = null;
  state.warp = null;
  state.flash = 0;
  state.shake = 0;
  state.cometShower = 0;
  state.gatesOpen = false;
  state.over = null;
  state.complete = false;
  state.screen = 'play';
  state.flare = { phase: 'idle', clock: 0, wave: 0, next: 9999, damaged: false };

  if (name === 'flare') stageFlare(state);
  else if (name === 'gate') stageGate(state);
  else if (name === 'complete') stageComplete(state);
  else if (name === 'over') stageOver(state);
  else stageCover(state);
  return state.screen;
}

function stageCover(state) {
  state.time = 203;
  state.remaining = 277; // 04:37
  state.fuel = 62;
  state.hull = 86;
  state.ore = 28;
  state.ship = { x: 1560, y: 980, vx: 112, vy: -96, angle: -0.93, thrusting: true, scooping: false, sheltered: false, heat: 0.15 };
  state.camera = { x: 1660, y: 760 };
  state.scan = { x: 1560, y: 980, age: 0.34, found: 0 };
  state.nav = { id: 'veyra' };
  revealHidden(state);
  charted(state, ['kessa', 'sunder', 'tinker', 'ember', 'halcyon', 'comet', 'quiet']);
  state.flare = { phase: 'warn', clock: 12, wave: 0, next: 9999, damaged: false };
  state.banner = { title: 'SOLAR FLARE', text: 'FLARE IN 0:12 — SHELTER BEHIND A PLANET', tone: 'danger', until: 205 };
  seedTrail(state, 80);
  log(state, 41, 'CHARTED · KESSA\'S HALO', 'chart');
  log(state, 57, 'DISCOVERY · FROZEN SHORE — A PLACE TO STAND', 'discovery');
  log(state, 63, 'DISCOVERY · GLASS DUNES — 12 ORE IN THE SAND', 'discovery');
  log(state, 88, 'CHARTED · TINKER\'S REST', 'chart');
  log(state, 91, 'REFUELED AT TINKER\'S REST +35 FUEL', 'loot');
  log(state, 126, 'CHARTED · EMBER REACH', 'chart');
  log(state, 128, 'ORE SECURED +16 · TOTAL 28', 'loot');
  log(state, 149, 'CHARTED · HALCYON WRECK', 'chart');
  log(state, 156, 'CHARTED · LONGHAIR COMET', 'chart');
  log(state, 181, 'BEACON AWAKE — 3 HIDDEN SITES REVEALED', 'discovery');
  log(state, 203, 'FLARE WARNING — 12s TO SHELTER', 'danger');
}

function stageFlare(state) {
  state.time = 352;
  state.remaining = 128;
  state.fuel = 48;
  state.hull = 72;
  state.ore = 36;
  state.ship = { x: 1883, y: 904, vx: -46, vy: -62, angle: -1.62, thrusting: true, scooping: false, sheltered: true, heat: 0.1 };
  state.camera = { x: 1650, y: 800 };
  state.flare = { phase: 'wave', clock: 0, wave: 1736, next: 9999, damaged: false };
  state.scan = { x: 1883, y: 904, age: 0.6, found: 1 };
  state.banner = { title: 'SOLAR FLARE', text: 'WAVE CROSSING — SHELTERED BY VEYRA PRIME', tone: 'danger', until: 354 };
  charted(state, ['kessa', 'sunder', 'tinker', 'ember', 'halcyon', 'comet', 'quiet', 'ninth']);
  revealHidden(state);
  seedTrail(state, 60);
  log(state, 210, 'CHARTED · NINTH MERIDIAN', 'chart');
  log(state, 214, 'REFUELED AT NINTH MERIDIAN +38 FUEL', 'loot');
  log(state, 236, 'CHARTED · VEYRA PRIME', 'chart');
  log(state, 237, 'RING SONG — A SCOOPABLE SEA OF HYDROGEN', 'discovery');
  log(state, 258, 'SCAN — 1 NEW SIGNAL PINNED', 'reveal');
  log(state, 291, 'CHARTED · ANVIL TIDE', 'chart');
  log(state, 330, 'FLARE WARNING — 12s TO SHELTER', 'danger');
  log(state, 342, 'SOLAR FLARE — WAVE CROSSING', 'danger');
}

function stageGate(state) {
  state.time = 266;
  state.remaining = 214;
  state.fuel = 54;
  state.hull = 100;
  state.ore = 42;
  state.ship = { x: 270, y: 1085, vx: 62, vy: 24, angle: 0.28, thrusting: true, scooping: false, sheltered: false, heat: 0 };
  state.camera = { x: 640, y: 1000 };
  state.gatesOpen = true;
  state.nav = { id: 'gateb' };
  state.gateCooldown = 2.5;
  state.routes = ['ember', 'tinker'];
  charted(state, ['gatea', 'kessa', 'sunder', 'tinker', 'ember', 'halcyon', 'quiet', 'comet', 'threnody']);
  revealHidden(state);
  seedTrail(state, 55);
  log(state, 74, 'CHARTED · KESSA\'S HALO', 'chart');
  log(state, 96, 'CHARTED · GATE MERIDIAN', 'chart');
  log(state, 97, 'GATE MERIDIAN — THE RING REMEMBERS US', 'discovery');
  log(state, 112, 'WARP GATE OPEN — BOTH GATES ALIGNED', 'discovery');
  log(state, 141, 'CHARTED · SUNDER FLATS', 'chart');
  log(state, 168, 'FUEL SCOOP — HULL COOKING AT THRENODY', 'hint');
  log(state, 201, 'CHARTED · LONGHAIR COMET', 'chart');
  log(state, 228, 'BEACON AWAKE — 3 HIDDEN SITES REVEALED', 'discovery');
  log(state, 250, 'ORE SECURED +24 · TOTAL 42', 'loot');
  log(state, 266, 'COURSE — GATE ASHFALL · WARP READY', 'hint');
}

function stageOver(state) {
  state.time = 361;
  state.remaining = 119;
  state.fuel = 0;
  state.hull = 61;
  state.ore = 24;
  state.ship = { x: 1210, y: 1010, vx: 0, vy: 0, angle: 2.2, thrusting: false, scooping: false, sheltered: false, heat: 0 };
  state.camera = { x: 1210, y: 1010 };
  state.over = { title: 'STRANDED', reason: 'FUEL 0 — NO ROUTE LEFT, NO TANK TO BURN' };
  state.screen = 'over';
  charted(state, ['kessa', 'sunder', 'tinker', 'ember', 'comet']);
  log(state, 48, 'CHARTED · KESSA\'S HALO', 'chart');
  log(state, 71, 'CHARTED · SUNDER FLATS', 'chart');
  log(state, 74, 'ORE SECURED +12 · TOTAL 12', 'loot');
  log(state, 96, 'CHARTED · TINKER\'S REST', 'chart');
  log(state, 99, 'REFUELED AT TINKER\'S REST +38 FUEL', 'loot');
  log(state, 141, 'CHARTED · EMBER REACH', 'chart');
  log(state, 144, 'ORE SECURED +16 · TOTAL 24', 'loot');
  log(state, 203, 'CHARTED · LONGHAIR COMET', 'chart');
  log(state, 268, 'FLARE HIT — HULL −34, NO PLANET AT YOUR BACK', 'danger');
  log(state, 361, 'STRANDED — FUEL 0, NO ROUTE LEFT', 'danger');
}

function stageComplete(state) {
  state.time = 312;
  state.remaining = 168;
  state.fuel = 41;
  state.hull = 88;
  state.ore = 58;
  state.ship = { x: 1600, y: 1200, vx: 0, vy: 0, angle: 0.2, thrusting: false, scooping: false, sheltered: false, heat: 0 };
  state.camera = { x: 1600, y: 1200 };
  state.complete = true;
  state.screen = 'complete';
  charted(state, ['kessa', 'sunder', 'tinker', 'ember', 'halcyon', 'comet', 'quiet', 'threnody', 'gatea', 'gateb', 'vela', 'lumen']);
  revealHidden(state);
  log(state, 34, 'CHARTED · KESSA\'S HALO', 'chart');
  log(state, 39, 'DISCOVERY · FROZEN SHORE — A PLACE TO STAND', 'discovery');
  log(state, 52, 'CHARTED · SUNDER FLATS', 'chart');
  log(state, 54, 'ORE SECURED +12 · TOTAL 12', 'loot');
  log(state, 71, 'CHARTED · TINKER\'S REST', 'chart');
  log(state, 73, 'REFUELED AT TINKER\'S REST +44 FUEL', 'loot');
  log(state, 88, 'SCAN — 2 NEW SIGNALS PINNED', 'reveal');
  log(state, 101, 'CHARTED · EMBER REACH', 'chart');
  log(state, 103, 'ORE SECURED +16 · TOTAL 28', 'loot');
  log(state, 118, 'CHARTED · HALCYON WRECK', 'chart');
  log(state, 121, 'ORE SECURED +18 · TOTAL 46', 'loot');
  log(state, 134, 'CHARTED · LONGHAIR COMET', 'chart');
  log(state, 147, 'CHARTED · THE QUIET BEACON', 'chart');
  log(state, 148, 'BEACON AWAKE — 3 HIDDEN SITES REVEALED', 'discovery');
  log(state, 166, 'CHARTED · ORISON VAULT', 'chart');
  log(state, 168, 'FUEL CACHE — 30 FUEL IN A SEALED VAULT', 'loot');
  log(state, 189, 'CHARTED · THRENODY', 'chart');
  log(state, 203, 'CHARTED · GATE MERIDIAN', 'chart');
  log(state, 205, 'WARP GATE OPEN — BOTH GATES ALIGNED', 'discovery');
  log(state, 221, 'WARP · GATE MERIDIAN → GATE ASHFALL · −6 FUEL', 'discovery');
  log(state, 223, 'CHARTED · GATE ASHFALL', 'chart');
  log(state, 246, 'CHARTED · VELA BLOOM', 'chart');
  log(state, 248, 'ANOMALY SAMPLE +30 ORE · TOTAL 58', 'loot');
  log(state, 268, 'CHARTED · GREY LUMEN', 'chart');
  log(state, 294, 'REFUELED AT NINTH MERIDIAN +31 FUEL', 'loot');
  log(state, 312, 'EXPEDITION COMPLETE — ALL TWELVE CHARTS FILED', 'mission');
}
