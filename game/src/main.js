// Boot and the one loop. Input is read every frame, the expedition advances in fixed 1/60 s steps,
// and the renderer paints the sector and the interface. Four things can end a run (twelve charts,
// the clock, the fuel, the hull) and R starts a fresh one on the same frame.
//
// ?shot=cover|flare|gate|complete stages that moment for a screenshot; ?seed=N fixes the sky.

import { STEP, RUN } from './config.js';
import { SITES } from './world.js';
import { createState, outOfTime } from './state.js';
import { prepareSiteArt } from './bodies.js';
import { followShip, stepShip } from './ship.js';
import { currentTarget, setCourse, siteAt, stepNav, stepWarp } from './nav.js';
import { startScan, stepScan, hitScanButton } from './scan.js';
import { stepScoop } from './fuel.js';
import { stepEvents } from './events.js';
import { createRenderer } from './render.js';
import { createInput, ACTION_RESTART, ACTION_SCAN } from './input.js';
import { SCREEN_PLAY } from './ui.js';
import { stageShot } from './shots.js';
import { sound } from './audio.js';

const MAX_FRAME = 0.25;
const ZERO_CONTROLS = { turn: 0, thrust: 0, brake: 0 };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1207;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
prepareSiteArt(SITES);
const renderer = createRenderer(canvas);
let state = createState(seed);

function announce(message) {
  if (status) status.textContent = message;
}

function restart() {
  state = createState(seed);
  announce('New charter. Chart 12 worlds on 100 fuel before the 8 minute window closes.');
}

/** A click: the scan button, a world (set course), or empty space (scan there). */
function handleClicks(input) {
  for (const click of input.takeClicks()) {
    if (state.screen !== SCREEN_PLAY) {
      restart();
      continue;
    }
    const hud = renderer.toScreen(click.x, click.y);
    if (hitScanButton(hud.x, hud.y)) {
      startScan(state, state.ship.x, state.ship.y);
      continue;
    }
    const world = renderer.toWorld(click.x, click.y);
    const site = siteAt(state, world.x, world.y);
    if (site) setCourse(state, site);
    else {
      setCourse(state, null);
      startScan(state, world.x, world.y);
    }
  }
}

function handleActions(input) {
  const actions = input.takeActions();
  if (actions & ACTION_RESTART) {
    restart();
    return;
  }
  if (actions & ACTION_SCAN && state.screen === SCREEN_PLAY) {
    startScan(state, state.ship.x, state.ship.y);
  }
}

function step() {
  if (state.screen !== SCREEN_PLAY) return;
  state.time += STEP;
  state.remaining = Math.max(0, RUN.seconds - state.time);

  let controls = ZERO_CONTROLS;
  if (!state.warp) {
    if (currentTarget(state)) {
      controls = stepNav(state, STEP) ?? input.controls();
    } else {
      controls = input.controls();
    }
  }
  stepWarp(state, STEP);
  stepShip(state, controls, STEP);
  stepScoop(state, STEP);
  stepEvents(state, STEP);
  stepScan(state, STEP);
  followShip(state, STEP);

  if (state.remaining <= 0) outOfTime(state);
}

let input = null;
let accumulator = 0;
let last = performance.now();
let lastLogLength = 0;

function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  handleActions(input);
  handleClicks(input);
  const pointer = input.pointer();
  if (pointer.active && state.screen === SCREEN_PLAY) {
    const world = renderer.toWorld(pointer.x, pointer.y);
    const hovered = siteAt(state, world.x, world.y);
    state.hoverId = hovered ? hovered.id : null;
  } else {
    state.hoverId = null;
  }
  let guard = 0;
  while (accumulator >= STEP && guard < 8) {
    step();
    accumulator -= STEP;
    guard += 1;
  }
  if (state.log.length !== lastLogLength) {
    lastLogLength = state.log.length;
    const latest = state.log[state.log.length - 1];
    if (latest) announce(latest.text);
  }
  renderer.draw(state);
}

if (shot) {
  stageShot(shot, state);
  let painted = 0;
  function paint() {
    renderer.draw(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  announce(`Screenshot scene: ${shot}.`);
} else {
  input = createInput(canvas);
  announce('Starlight Charter. Chart 12 worlds on 100 fuel before the 8 minute window closes. R restarts.');
  requestAnimationFrame(frame);
}
