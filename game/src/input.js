// Keyboard and pointer. Held keys steer and thrust; one-shot presses (scan, restart) are queued as
// flags and taken once by the loop, so a press between frames is never lost or counted twice.
// Clicks are queued in screen pixels; main.js turns them into world points and courses.

import { unlock } from './audio.js';

export const ACTION_SCAN = 1;
export const ACTION_RESTART = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const THRUST = new Set(['ArrowUp', 'KeyW']);
const BRAKE = new Set(['Space', 'ArrowDown']);
/** S is the scan key in the brief, so braking is Space or Down; KeyS stays a scan press, not a hold. */

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  const clicks = [];
  const pointer = { x: 0, y: 0, active: false };

  function onKeyDown(event) {
    unlock();
    if (LEFT.has(event.code) || RIGHT.has(event.code) || THRUST.has(event.code) || BRAKE.has(event.code)) {
      held.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyS' && !event.repeat) actions |= ACTION_SCAN;
    else if ((event.code === 'KeyR' || event.code === 'Enter') && !event.repeat) actions |= ACTION_RESTART;
    else return;
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => held.clear());

  target.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  });
  target.addEventListener('pointerdown', (event) => {
    unlock();
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    clicks.push({ x: event.clientX, y: event.clientY });
    event.preventDefault();
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Held controls for this step: turn in -1..1, thrust 0..1, brake 0..1. */
    controls() {
      const turn = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
      const thrust = held.has('ArrowUp') || held.has('KeyW') ? 1 : 0;
      const brake = held.has('Space') || held.has('ArrowDown') ? 1 : 0;
      return { turn, thrust, brake };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    pointer() {
      return pointer;
    },
  };
}
