// Drawing the sector: parallax star field, grid, every world's code-drawn body and label, the ship
// and its drift, the scan ring, the nav line, the flare wave, then the HUD from ui.js on top. The
// renderer owns the camera window and the pointer-to-world conversion.

import { WORLD, PALETTE, FONT, MONO, FLARE } from './config.js';
import { SITES } from './world.js';
import { scanRadius } from './scan.js';
import { currentTarget, routeInfo } from './nav.js';
import { drawSite, rgba } from './bodies.js';
import { drawHud, drawEndScreen, SCREEN_PLAY } from './ui.js';

export { SCREEN_PLAY };

const CANVAS_W = 1280;
const CANVAS_H = 720;

/** HUD furniture, in interface pixels: a map label that falls here would only fight it. */
const HUD_BLOCKS = [
  [16, 16, 426, 202],
  [472, 12, 808, 128],
  [1096, 20, 1264, 66],
  [928, 292, 1264, 648],
  [16, 592, 446, 684],
];

function wrap(value, span) {
  return ((value % span) + span) % span;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / CANVAS_W, height / CANVAS_H);
    view.x = (width - CANVAS_W * view.scale) / 2;
    view.y = (height - CANVAS_H * view.scale) / 2;
  }

  function toWorld(screenX, screenY) {
    const x = (screenX * (window.devicePixelRatio || 1) - view.x) / view.scale;
    const y = (screenY * (window.devicePixelRatio || 1) - view.y) / view.scale;
    return { x: state_camera.x - CANVAS_W / 2 + x, y: state_camera.y - CANVAS_H / 2 + y };
  }

  /** Screen pixels to the fixed 1280x720 interface space the HUD is drawn in. */
  function toScreen(screenX, screenY) {
    const ratio = window.devicePixelRatio || 1;
    return { x: (screenX * ratio - view.x) / view.scale, y: (screenY * ratio - view.y) / view.scale };
  }

  // toWorld needs the live camera: set every frame before any click can land.
  let state_camera = { x: 1120, y: 800 };

  function text(value, x, y, size, color, align = 'left', weight = '600', font = FONT, spacing = 0) {
    context.font = `${weight} ${size}px ${font}`;
    context.fillStyle = color;
    context.textAlign = align;
    if ('letterSpacing' in context) context.letterSpacing = `${spacing}px`;
    context.fillText(value, x, y);
    if ('letterSpacing' in context) context.letterSpacing = '0px';
  }

  function drawSky(state) {
    const sky = context.createLinearGradient(0, 0, CANVAS_W * 0.4, CANVAS_H);
    sky.addColorStop(0, PALETTE.spaceTop);
    sky.addColorStop(0.55, '#0b1030');
    sky.addColorStop(1, PALETTE.spaceBottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cam = state.camera;
    // Soft indigo haze patches, parallaxed.
    for (let index = 0; index < 3; index += 1) {
      const px = wrap(index * 520 - cam.x * 0.12, CANVAS_W + 400) - 200;
      const py = wrap(index * 310 - cam.y * 0.12, CANVAS_H + 300) - 150;
      const haze = context.createRadialGradient(px, py, 0, px, py, 320);
      haze.addColorStop(0, 'rgba(40,54,150,0.13)');
      haze.addColorStop(1, 'rgba(40,54,150,0)');
      context.fillStyle = haze;
      context.fillRect(px - 320, py - 320, 640, 640);
    }

    for (const star of state.sky.stars) {
      const sx = wrap(star.x - cam.x * star.depth, CANVAS_W);
      const sy = wrap(star.y - cam.y * star.depth, CANVAS_H);
      context.fillStyle = star.warm
        ? `rgba(255,215,170,${star.alpha})`
        : `rgba(216,236,255,${star.alpha})`;
      context.beginPath();
      context.arc(sx, sy, star.r, 0, Math.PI * 2);
      context.fill();
    }
    for (const star of state.sky.bright) {
      const sx = wrap(star.x - cam.x * 0.9, CANVAS_W);
      const sy = wrap(star.y - cam.y * 0.9, CANVAS_H);
      context.strokeStyle = 'rgba(200,235,255,0.55)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(sx - star.r * 3, sy);
      context.lineTo(sx + star.r * 3, sy);
      context.moveTo(sx, sy - star.r * 3);
      context.lineTo(sx, sy + star.r * 3);
      context.stroke();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(sx, sy, star.r * 0.8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawGrid(state) {
    const cam = state.camera;
    const left = cam.x - CANVAS_W / 2;
    const top = cam.y - CANVAS_H / 2;
    context.strokeStyle = PALETTE.grid;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 0; x <= WORLD.width; x += 200) {
      context.moveTo(x, 0);
      context.lineTo(x, WORLD.height);
    }
    for (let y = 0; y <= WORLD.height; y += 200) {
      context.moveTo(0, y);
      context.lineTo(WORLD.width, y);
    }
    context.stroke();
    context.strokeStyle = 'rgba(84,230,255,0.16)';
    context.setLineDash([12, 10]);
    context.lineWidth = 1.4;
    context.strokeRect(6, 6, WORLD.width - 12, WORLD.height - 12);
    context.setLineDash([]);

    // The far sun that throws every flare, above the sector's top edge.
    const sun = context.createRadialGradient(FLARE.sourceX, -140, 30, FLARE.sourceX, -140, 900);
    sun.addColorStop(0, 'rgba(255,180,90,0.22)');
    sun.addColorStop(0.45, 'rgba(255,120,60,0.07)');
    sun.addColorStop(1, 'rgba(255,120,60,0)');
    context.fillStyle = sun;
    context.fillRect(FLARE.sourceX - 900, -900, 1800, 1100);

    // Keep the camera honest about its window (unused values are just skipped).
    void left;
    void top;
  }

  function visible(site, cam, pad = 260) {
    return (
      site.x + site.r * 2 + pad > cam.x - CANVAS_W / 2 &&
      site.x - site.r * 2 - pad < cam.x + CANVAS_W / 2 &&
      site.y + site.r * 2 + pad > cam.y - CANVAS_H / 2 &&
      site.y - site.r * 2 - pad < cam.y + CANVAS_H / 2
    );
  }

  function drawLabels(state, cam) {
    context.textBaseline = 'alphabetic';
    for (const site of SITES) {
      if (!state.revealed.has(site.id)) continue;
      // A targeted world is named by its route card instead, and labels need to sit fully inside
      // the window to be worth drawing.
      if (state.nav !== null && state.nav.id === site.id) continue;
      if (Math.abs(site.x - cam.x) > CANVAS_W / 2 - 30 || Math.abs(site.y - cam.y) > CANVAS_H / 2 - 10) continue;
      const screenX = site.x - cam.x + CANVAS_W / 2;
      const labelY = site.y + site.r + (site.kind === 'gas' ? 62 : 26) + 10 - cam.y + CANVAS_H / 2;
      let blocked = false;
      for (const [bx, by, bw, bh] of HUD_BLOCKS) {
        if (screenX > bx - 55 && screenX < bw + 55 && labelY > by - 18 && labelY < bh + 12) blocked = true;
      }
      if (state.banner && screenX > 290 && screenX < 985 && labelY > 198 && labelY < 280) blocked = true;
      if (blocked) continue;
      const charted = state.charted.has(site.id);
      const nameY = site.y + site.r + (site.kind === 'gas' ? 62 : 26);
      text(site.name, site.x, nameY, 15, site.hazard ? PALETTE.orange : PALETTE.text, 'center', '700', FONT, 1.4);
      text(site.label, site.x, nameY + 17, 10.5, site.hazard ? PALETTE.orange : charted ? PALETTE.gold : PALETTE.muted, 'center', '600', MONO, 0.6);
      if (charted) {
        context.fillStyle = PALETTE.gold;
        const dy = nameY - 30;
        context.beginPath();
        context.moveTo(site.x, dy - 6);
        context.lineTo(site.x + 5, dy);
        context.lineTo(site.x, dy + 6);
        context.lineTo(site.x - 5, dy);
        context.closePath();
        context.fill();
      }
      if (site.id === state.hoverId) {
        context.strokeStyle = 'rgba(255,255,255,0.55)';
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(site.x, site.y, site.r + 12, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawMarks(state) {
    for (const mark of state.marks) {
      const t = mark.age / 1.5;
      const radius = mark.r + t * 260;
      context.strokeStyle = rgba('#7dffd4', 0.6 * (1 - t));
      context.lineWidth = 2;
      context.beginPath();
      context.arc(mark.x, mark.y, radius, 0, Math.PI * 2);
      context.stroke();
      for (let index = 0; index < 8; index += 1) {
        const angle = (index / 8) * Math.PI * 2;
        const inner = radius * 0.8;
        const outer = radius * 0.95;
        context.beginPath();
        context.moveTo(mark.x + Math.cos(angle) * inner, mark.y + Math.sin(angle) * inner);
        context.lineTo(mark.x + Math.cos(angle) * outer, mark.y + Math.sin(angle) * outer);
        context.stroke();
      }
    }
  }

  function drawTrail(state) {
    context.globalCompositeOperation = 'lighter';
    for (const particle of state.trail) {
      const t = particle.life / particle.max;
      context.fillStyle = `rgba(84,230,255,${0.42 * (1 - t)})`;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (1 - t * 0.5), 0, Math.PI * 2);
      context.fill();
    }
    context.globalCompositeOperation = 'source-over';
  }

  function drawShip(state) {
    const ship = state.ship;
    const speed = Math.hypot(ship.vx, ship.vy);
    // Drift lines: the ship's own heading against the direction it is actually going.
    if (speed > 24) {
      const vx = ship.vx / speed;
      const vy = ship.vy / speed;
      for (let index = 0; index < 3; index += 1) {
        const offset = 10 + index * 8;
        const length = 16 + speed * 0.28 + index * 12;
        const side = index - 1;
        const nx = -vy;
        const ny = vx;
        context.strokeStyle = `rgba(180,240,255,${0.22 - index * 0.05})`;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(ship.x - vx * offset + nx * side * 7, ship.y - vy * offset + ny * side * 7);
        context.lineTo(ship.x - vx * (offset + length) + nx * side * 7, ship.y - vy * (offset + length) + ny * side * 7);
        context.stroke();
      }
    }

    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    context.scale(1.18, 1.18);
    // Engine wash
    if (ship.thrusting) {
      const flame = 10 + Math.sin(state.time * 40) * 3;
      const glow = context.createRadialGradient(-12, 0, 0, -12, 0, 26 + flame);
      glow.addColorStop(0, 'rgba(255,255,255,0.9)');
      glow.addColorStop(0.25, 'rgba(84,230,255,0.7)');
      glow.addColorStop(1, 'rgba(84,230,255,0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(-12, 0, 26 + flame, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255,240,210,0.95)';
      context.beginPath();
      context.moveTo(-9, -4);
      context.lineTo(-9 - flame, 0);
      context.lineTo(-9, 4);
      context.closePath();
      context.fill();
    }
    context.shadowColor = 'rgba(84,230,255,0.9)';
    context.shadowBlur = 16;
    context.fillStyle = '#f7fdff';
    context.strokeStyle = '#54e6ff';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(19, 0);
    context.lineTo(-9, -11);
    context.lineTo(-3, 0);
    context.lineTo(-9, 11);
    context.closePath();
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = '#ffd76a';
    context.beginPath();
    context.arc(3, 0, 3.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(84,230,255,0.8)';
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(-3, -7.5);
    context.lineTo(7, 0);
    context.lineTo(-3, 7.5);
    context.stroke();
    context.restore();
  }

  function drawScan(state) {
    const scan = state.scan;
    if (!scan) return;
    const radius = scanRadius(state);
    const fade = 1 - Math.min(1, scan.age / 1.05) * 0.35;
    context.strokeStyle = `rgba(84,230,255,${0.7 * fade})`;
    context.lineWidth = 2.4;
    context.beginPath();
    context.arc(scan.x, scan.y, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = `rgba(180,250,255,${0.35 * fade})`;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(scan.x, scan.y, radius * 0.82, 0, Math.PI * 2);
    context.stroke();
    const fill = context.createRadialGradient(scan.x, scan.y, radius * 0.6, scan.x, scan.y, radius);
    fill.addColorStop(0, 'rgba(84,230,255,0)');
    fill.addColorStop(0.9, `rgba(84,230,255,${0.07 * fade})`);
    fill.addColorStop(1, 'rgba(84,230,255,0)');
    context.fillStyle = fill;
    context.beginPath();
    context.arc(scan.x, scan.y, radius, 0, Math.PI * 2);
    context.fill();
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2 + state.time * 0.2;
      context.strokeStyle = `rgba(140,245,255,${0.35 * fade})`;
      context.beginPath();
      context.moveTo(scan.x + Math.cos(angle) * radius * 0.96, scan.y + Math.sin(angle) * radius * 0.96);
      context.lineTo(scan.x + Math.cos(angle) * radius * 1.03, scan.y + Math.sin(angle) * radius * 1.03);
      context.stroke();
    }
  }

  function drawRoutes(state) {
    if (!state.routes) return;
    for (const id of state.routes) {
      const site = SITES.find((entry) => entry.id === id);
      if (!site || !state.revealed.has(site.id)) continue;
      const angle = Math.atan2(site.y - state.ship.y, site.x - state.ship.x);
      const endX = site.x - Math.cos(angle) * (site.r + 10);
      const endY = site.y - Math.sin(angle) * (site.r + 10);
      context.strokeStyle = rgba(PALETTE.gold, 0.26);
      context.lineWidth = 1.2;
      context.setLineDash([3, 12]);
      context.beginPath();
      context.moveTo(state.ship.x, state.ship.y);
      context.lineTo(endX, endY);
      context.stroke();
      context.setLineDash([]);
      if (visible(site, state.camera, 40)) {
        text('CHARTED', site.x, site.y - site.r - 16, 9, rgba(PALETTE.gold, 0.8), 'center', '700', MONO, 1.2);
      }
    }
  }

  function drawNav(state) {
    const site = currentTarget(state);
    if (!site || !state.revealed.has(site.id)) return;
    const info = routeInfo(state, site);
    const ship = state.ship;
    const angle = Math.atan2(site.y - ship.y, site.x - ship.x);
    const startX = ship.x + Math.cos(angle) * 18;
    const startY = ship.y + Math.sin(angle) * 18;
    const endX = site.x - Math.cos(angle) * (site.r + 6);
    const endY = site.y - Math.sin(angle) * (site.r + 6);
    const warp = info.warp;
    const color = warp ? PALETTE.violet : info.hazard ? PALETTE.orange : PALETTE.cyan;
    context.strokeStyle = rgba(color, 0.85);
    context.lineWidth = 1.8;
    context.setLineDash([9, 8]);
    context.lineDashOffset = -state.time * 26;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(endX, endY);
    context.stroke();
    context.setLineDash([]);
    context.lineDashOffset = 0;

    // Target ring, pulsing.
    const pulse = 1 + Math.sin(state.time * 4) * 0.06;
    context.strokeStyle = rgba(color, 0.75);
    context.lineWidth = 2;
    context.beginPath();
    context.arc(site.x, site.y, (site.r + 16) * pulse, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([4, 10]);
    context.beginPath();
    context.arc(site.x, site.y, (site.r + 30) * pulse, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);

    // Arrow head at the world's edge.
    const head = 9;
    context.fillStyle = color;
    context.save();
    context.translate(endX, endY);
    context.rotate(angle);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-head * 1.6, -head * 0.7);
    context.lineTo(-head * 1.6, head * 0.7);
    context.closePath();
    context.fill();
    context.restore();

    // The route card: at the line's midpoint in screen space, pulled inside the window if the
    // world is far. Drawn through the interface transform so the HUD cannot cover it by accident.
    const cam = state.camera;
    const screenMidX = (startX + endX) / 2 - cam.x + CANVAS_W / 2;
    const screenMidY = (startY + endY) / 2 - cam.y + CANVAS_H / 2;
    const cardX = Math.max(130, Math.min(CANVAS_W - 130, screenMidX));
    const cardY = Math.max(246, Math.min(CANVAS_H - 34, screenMidY));
    const label = warp
      ? `${site.name} · WARP ${info.fuel} FUEL`
      : info.hazard
        ? `${site.name} · HAZARD · NO CHART`
        : `${site.name} · ${Math.round(info.distance)} px · ${info.fuel} FUEL · ${info.seconds.toFixed(1)} s`;
    context.save();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.font = `800 11.5px ${MONO}`;
    const width = context.measureText(label).width + 26;
    context.fillStyle = 'rgba(5,9,26,0.92)';
    context.strokeStyle = rgba(color, 0.7);
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(cardX - width / 2, cardY - 13, width, 25, 5);
    context.fill();
    context.stroke();
    text(label, cardX, cardY + 4, 11.5, info.tooFar ? PALETTE.red : color, 'center', '800', MONO, 0.2);
    context.restore();
  }

  function drawFlare(state, cam) {
    const flare = state.flare;
    if (flare.phase !== 'wave') return;
    const radius = flare.wave;
    context.save();
    context.globalCompositeOperation = 'lighter';
    const band = context.createRadialGradient(
      FLARE.sourceX,
      FLARE.sourceY,
      Math.max(0, radius - 150),
      FLARE.sourceX,
      FLARE.sourceY,
      radius + 60,
    );
    band.addColorStop(0, 'rgba(255,120,60,0)');
    band.addColorStop(0.6, 'rgba(255,120,60,0.10)');
    band.addColorStop(0.82, 'rgba(255,150,80,0.34)');
    band.addColorStop(0.93, 'rgba(255,230,170,0.5)');
    band.addColorStop(1, 'rgba(255,120,60,0)');
    context.fillStyle = band;
    context.beginPath();
    context.arc(FLARE.sourceX, FLARE.sourceY, radius + 60, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,240,205,0.95)';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(FLARE.sourceX, FLARE.sourceY, radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = 'rgba(255,140,70,0.6)';
    context.lineWidth = 14;
    context.beginPath();
    context.arc(FLARE.sourceX, FLARE.sourceY, radius - 12, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([26, 18]);
    context.lineWidth = 2;
    context.strokeStyle = 'rgba(255,255,255,0.5)';
    context.beginPath();
    context.arc(FLARE.sourceX, FLARE.sourceY, radius + 26, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.restore();
    void cam;
  }

  function drawComets(state) {
    if (!state.cometShower) return;
    const alpha = Math.min(1, state.cometShower);
    for (let index = 0; index < 9; index += 1) {
      const t = (state.time * (0.5 + (index % 3) * 0.12) + index * 0.7) % 1;
      const x = CANVAS_W * (1.05 - t * 1.3) + index * 60;
      const y = ((index * 263) % CANVAS_H) + Math.sin(state.time + index) * 30;
      const len = 90 + (index % 4) * 40;
      const streak = context.createLinearGradient(x, y, x + len, y - len * 0.35);
      streak.addColorStop(0, `rgba(255,255,255,${0.8 * alpha})`);
      streak.addColorStop(1, 'rgba(120,220,255,0)');
      context.strokeStyle = streak;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + len, y - len * 0.35);
      context.stroke();
    }
  }

  /** Paint a whole frame from the state. */
  function draw(state) {
    state_camera = state.camera;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.spaceTop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.save();
    context.beginPath();
    context.rect(0, 0, CANVAS_W, CANVAS_H);
    context.clip();

    drawSky(state);

    const cam = state.camera;
    const shake = state.shake ?? 0;
    const shakeX = Math.sin(state.time * 61) * shake * 5;
    const shakeY = Math.cos(state.time * 47) * shake * 5;
    context.save();
    context.translate(CANVAS_W / 2 - cam.x + shakeX, CANVAS_H / 2 - cam.y + shakeY);

    drawGrid(state);

    for (const site of SITES) {
      if (!state.revealed.has(site.id)) continue;
      if (!visible(site, cam)) continue;
      drawSite(context, site, {
        time: state.time,
        charted: state.charted.has(site.id),
        targeted: state.nav !== null && state.nav.id === site.id,
        open: state.gatesOpen,
      });
      if (site.kind === 'asteroids') {
        context.fillStyle = 'rgba(255,122,61,0.7)';
        context.font = `700 11px ${MONO}`;
        context.textAlign = 'center';
        context.fillText('HAZARD', site.x, site.y - site.r - 12);
      }
    }

    drawMarks(state);
    drawFlare(state, cam);
    drawTrail(state);
    drawRoutes(state);
    drawNav(state);
    drawShip(state);
    drawScan(state);
    drawLabels(state, cam);
    context.restore();

    drawComets(state);
    drawHud(state, context);

    if (state.screen !== SCREEN_PLAY) drawEndScreen(state, context);

    // Warp flash over everything.
    if (state.warp) {
      const t = 1 - Math.max(0, state.warp.t) / 0.55;
      context.fillStyle = `rgba(200,180,255,${0.18 + t * 0.35})`;
      context.fillRect(0, 0, CANVAS_W, CANVAS_H);
      for (let index = 0; index < 40; index += 1) {
        const angle = (index / 40) * Math.PI * 2 + state.time;
        context.strokeStyle = `rgba(255,255,255,${0.25 * t})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(CANVAS_W / 2 + Math.cos(angle) * 100 * (1 - t), CANVAS_H / 2 + Math.sin(angle) * 100 * (1 - t));
        context.lineTo(CANVAS_W / 2 + Math.cos(angle) * 800, CANVAS_H / 2 + Math.sin(angle) * 800);
        context.stroke();
      }
    }
    if (state.flash) {
      context.fillStyle = `rgba(255,70,60,${state.flash * 0.45})`;
      context.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    context.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toWorld, toScreen, view };
}
