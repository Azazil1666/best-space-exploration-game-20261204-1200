// The ship: thrust along its nose, drift it cannot shake, a body it cannot fly through, and the
// hazards that bite. Distance flown here is the distance fuel pays for.

import { SHIP, WORLD, FLARE } from './config.js';
import { SITES } from './world.js';
import { damage, endRun } from './state.js';
import { burnFuel } from './fuel.js';
import { sound } from './audio.js';

/** Turn, thrust and brake for one fixed step. Controls are booleans/numbers in -1..1. */
export function stepShip(state, controls, dt) {
  const ship = state.ship;
  if (state.over || state.complete) {
    ship.thrusting = false;
    return;
  }

  ship.angle += controls.turn * SHIP.turnRate * dt;

  if (controls.thrust > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * controls.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * controls.thrust * dt;
  }
  if (controls.brake > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const pull = Math.min(speed, SHIP.brake * controls.brake * dt);
      ship.vx -= (ship.vx / speed) * pull;
      ship.vy -= (ship.vy / speed) * pull;
    }
  }

  // A light drag so a long coast slowly settles, but a shove still drifts a long way.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  // Black holes pull before the ship moves, so the drift into one is visible.
  for (const site of SITES) {
    if (site.kind !== 'blackhole') continue;
    const dx = site.x - ship.x;
    const dy = site.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 520 && dist > 0.001) {
      const pull = 420 * (1 - dist / 520) ** 2;
      ship.vx += (dx / dist) * pull * dt;
      ship.vy += (dy / dist) * pull * dt;
    }
    if (dist < site.r * 0.6) {
      endRun(state, 'HULL LOST', `HULL 0 — SPAGHETTIFIED BY ${site.name}`);
      sound('lose');
      return;
    }
  }

  const fromX = ship.x;
  const fromY = ship.y;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(WORLD.width - 24, ship.x));
  ship.y = Math.max(24, Math.min(WORLD.height - 24, ship.y));

  // Planets are solid: slide around the surface rather than through it.
  for (const site of SITES) {
    if (site.kind === 'asteroids' || site.kind === 'nebula' || site.kind === 'blackhole') continue;
    const dx = ship.x - site.x;
    const dy = ship.y - site.y;
    const dist = Math.hypot(dx, dy);
    const floor = site.r + SHIP.radius;
    if (dist < floor && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = site.x + nx * floor;
      ship.y = site.y + ny * floor;
      const inward = ship.vx * nx + ship.vy * ny;
      if (inward < 0) {
        ship.vx -= nx * inward * 1.4;
        ship.vy -= ny * inward * 1.4;
      }
    }
  }

  // Asteroid fields: no surface, just rock after rock.
  for (const site of SITES) {
    if (site.kind !== 'asteroids') continue;
    const dx = ship.x - site.x;
    const dy = ship.y - site.y;
    const dist = Math.hypot(dx, dy);
    if (dist < site.r) {
      const nx = dist > 0.001 ? dx / dist : 1;
      const ny = dist > 0.001 ? dy / dist : 0;
      ship.vx += nx * 46 * dt;
      ship.vy += ny * 46 * dt;
      state.shake = Math.min(1, (state.shake ?? 0) + dt * 1.6);
      damage(state, 24 * dt, `HULL 0 — ASTEROID IMPACT IN ${site.name}`);
      if (state.time - (state.lastRockLog ?? -9) > 1.2) {
        state.lastRockLog = state.time;
        sound('hit');
      }
    }
  }

  // Solar flare aboard: the wave's shadow test is done by events.js; this is only the shake.
  if (ship.sheltered) state.shake = Math.max(state.shake ?? 0, 0.25);

  const travelled = Math.hypot(ship.x - fromX, ship.y - fromY);
  burnFuel(state, travelled);

  ship.thrusting = controls.thrust > 0.05 && state.fuel > 0.01;
  emitTrail(state, dt);
  state.shake = Math.max(0, (state.shake ?? 0) - dt * 1.4);
}

const TRAIL_LIMIT = 110;

function emitTrail(state, dt) {
  const ship = state.ship;
  const trail = state.trail;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (ship.thrusting || speed > 40) {
    state.trailClock = (state.trailClock ?? 0) + dt;
    const gap = ship.thrusting ? 0.014 : 0.045;
    while (state.trailClock > gap) {
      state.trailClock -= gap;
      const back = -13;
      trail.push({
        x: ship.x + Math.cos(ship.angle) * back + (state.random() - 0.5) * 3,
        y: ship.y + Math.sin(ship.angle) * back + (state.random() - 0.5) * 3,
        vx: -Math.cos(ship.angle) * 26 + (state.random() - 0.5) * 12,
        vy: -Math.sin(ship.angle) * 26 + (state.random() - 0.5) * 12,
        life: 0,
        max: 0.6 + state.random() * 0.5,
        size: ship.thrusting ? 2.2 + state.random() * 1.6 : 1.2,
      });
    }
  }
  for (let index = trail.length - 1; index >= 0; index -= 1) {
    const p = trail[index];
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life > p.max) trail.splice(index, 1);
  }
  if (trail.length > TRAIL_LIMIT) trail.splice(0, trail.length - TRAIL_LIMIT);
}

/** Smooth follow: the camera eases toward the ship, then clamps to the sector edges. */
export function followShip(state, dt) {
  const halfW = WORLD.viewWidth / 2;
  const halfH = WORLD.viewHeight / 2;
  const lead = 0.22;
  const targetX = state.ship.x + state.ship.vx * lead;
  const targetY = state.ship.y + state.ship.vy * lead;
  const ease = 1 - Math.exp(-5.5 * dt);
  state.camera.x += (targetX - state.camera.x) * ease;
  state.camera.y += (targetY - state.camera.y) * ease;
  state.camera.x = Math.max(halfW, Math.min(WORLD.width - halfW, state.camera.x));
  state.camera.y = Math.max(halfH, Math.min(WORLD.height - halfH, state.camera.y));
}

/** Distance from the ship to the flare source, used by the shelter test. */
export function distanceToFlare(state) {
  return Math.hypot(state.ship.x - FLARE.sourceX, state.ship.y - FLARE.sourceY);
}
