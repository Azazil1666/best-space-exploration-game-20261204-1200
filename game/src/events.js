// Sector events: the solar flare cycle with its 0:12 warning and its wave, the comet shower, the
// derelict signal, and the shelter test (is a planet between the ship and the sun?).

import { FLARE } from './config.js';
import { SITES } from './world.js';
import { addLog, clockText, damage } from './state.js';
import { distanceToFlare } from './ship.js';
import { sound } from './audio.js';

/** The planet currently shading the ship from the flare, or null. */
export function shelterBody(state) {
  const ship = state.ship;
  const toSun = Math.atan2(FLARE.sourceY - ship.y, FLARE.sourceX - ship.x);
  const sunDistance = distanceToFlare(state);
  for (const site of SITES) {
    if (site.r < 45 || site.kind === 'blackhole' || site.kind === 'asteroids' || site.kind === 'nebula') continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 780 || dist < site.r * 0.4) continue;
    const bearing = Math.atan2(dy, dx);
    const diff = Math.abs(Math.atan2(Math.sin(bearing - toSun), Math.cos(bearing - toSun)));
    if (diff < 0.55 && dist < sunDistance) return site;
  }
  return null;
}

export function startFlareWarning(state) {
  state.flare.phase = 'warn';
  state.flare.clock = FLARE.warning;
  state.flare.damaged = false;
  addLog(state, `SOLAR FLARE — WAVE IN ${FLARE.warning}s, SHELTER BEHIND A PLANET`, 'danger');
  sound('alarm');
}

function makeBanner(state, title, text, tone, seconds) {
  state.banner = { title, text, tone, until: state.time + seconds };
}

export function stepEvents(state, dt) {
  if (state.over || state.complete) return;

  if (state.banner && state.time > state.banner.until) state.banner = null;

  state.ship.sheltered = shelterBody(state) !== null;

  // ---- solar flare ----
  const flare = state.flare;
  if (flare.phase === 'idle' && state.time >= flare.next) startFlareWarning(state);
  if (flare.phase === 'warn') {
    flare.clock -= dt;
    makeBanner(state, 'SOLAR FLARE', `FLARE IN ${clockText(flare.clock)} — SHELTER BEHIND A PLANET`, 'danger', 0.6);
    if (flare.clock <= 0) {
      flare.phase = 'wave';
      flare.wave = 0;
      flare.damaged = false;
      addLog(state, 'SOLAR FLARE — WAVE CROSSING THE SECTOR', 'danger');
      sound('flare');
    }
  } else if (flare.phase === 'wave') {
    flare.wave += FLARE.waveSpeed * dt;
    if (!flare.damaged && flare.wave >= distanceToFlare(state)) {
      flare.damaged = true;
      const shade = shelterBody(state);
      if (shade) {
        addLog(state, `SHELTERED BY ${shade.name} — FLARE PASSED OVERHEAD`, 'discovery');
        state.ship.sheltered = true;
      } else {
        damage(state, FLARE.damage, 'HULL 0 — SOLAR FLARE');
        addLog(state, `FLARE HIT — HULL −${FLARE.damage}, NO PLANET AT YOUR BACK`, 'danger');
        state.shake = 1;
        state.flash = 0.5;
        sound('hit');
      }
    }
    if (flare.wave > 4200) {
      flare.phase = 'idle';
      flare.next = state.time + FLARE.interval;
    }
  }

  // ---- comet shower ----
  if (state.time > 168 && !state.cometDone && !state.over) {
    state.cometDone = true;
    state.cometShower = 9;
    makeBanner(state, 'COMET SHOWER', 'ICE STREAKING THROUGH THE INNER SECTOR — HOLD YOUR COURSE', 'info', 5.5);
    addLog(state, 'COMET SHOWER — THE SKY IS FALLING ICE', 'event');
    sound('reveal');
  }
  if (state.cometShower > 0) state.cometShower = Math.max(0, state.cometShower - dt);

  // ---- derelict signal ----
  if (state.time > 66 && !state.derelictDone && !state.over) {
    state.derelictDone = true;
    makeBanner(state, 'DERELICT SIGNAL', 'FAINT POWER SIGNATURE NORTH-EAST — WORTH A SCAN', 'info', 5.5);
    addLog(state, 'DERELICT SIGNAL — ONE REACTOR STILL WARM', 'event');
    sound('alarm');
  }

  if (state.flash) state.flash = Math.max(0, state.flash - dt * 1.4);
}
