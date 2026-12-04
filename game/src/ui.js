// The interface: fuel gauge, ore and hull, the score with its full formula printed, the 8:00 clock
// and charted count, the nearest hazard, the scan button, the discovery log, event banners, and the
// two end screens (expedition complete, run over) with the final score and the whole log.

import { PALETTE, FONT, MONO, RUN, SCORE } from './config.js';
import { nearestHazard, scoreParts, speed } from './state.js';
import { shelterBody } from './events.js';
import { SCAN_BUTTON } from './scan.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_OVER = 'over';

const W = 1280;
const H = 720;

let ctx = null;

const KIND_COLOR = {
  mission: PALETTE.white,
  chart: PALETTE.cyan,
  discovery: PALETTE.gold,
  loot: PALETTE.green,
  danger: PALETTE.red,
  reveal: PALETTE.violet,
  hint: PALETTE.muted,
  event: PALETTE.amber,
};

function timerText(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function logTime(seconds) {
  return timerText(seconds);
}

function font(size, weight = '600', family = FONT, spacing = 0) {
  ctx.font = `${weight} ${size}px ${family}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
}

function label(value, x, y, size, color, align = 'left', weight = '600', family = FONT, spacing = 0) {
  font(size, weight, family, spacing);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function panel(x, y, w, h, border = PALETTE.border, fill = 'rgba(6,10,26,0.975)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function clip(text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 4 && ctx.measureText(`${value}…`).width > maxWidth) value = value.slice(0, -1);
  return `${value}…`;
}

function drawGauge(x, y, w, h, fraction, color, lowColor) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * w;
  if (filled > 1) {
    const gradient = ctx.createLinearGradient(x, y, x + w, y);
    gradient.addColorStop(0, lowColor);
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.roundRect(x, y, filled, h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.stroke();
  for (let index = 1; index < 10; index += 1) {
    const tick = x + (w * index) / 10;
    ctx.strokeStyle = 'rgba(4,8,22,0.5)';
    ctx.beginPath();
    ctx.moveTo(tick, y + 1);
    ctx.lineTo(tick, y + h - 1);
    ctx.stroke();
  }
}

function drawLeftPanel(state) {
  const parts = scoreParts(state);
  const right = 410;
  panel(16, 16, 410, 186);
  label('STARLIGHT CHARTER', 32, 42, 15.5, PALETTE.gold, 'left', '800', FONT, 2.2);
  label('SECTOR 12', right, 42, 9.5, PALETTE.muted, 'right', '600', MONO, 1.2);

  label('FUEL', 32, 74, 11, PALETTE.muted, 'left', '700', MONO, 1.2);
  drawGauge(82, 62, 232, 14, state.fuel / RUN.fuelMax, PALETTE.cyan, PALETTE.red);
  label(`${Math.floor(state.fuel)}/${RUN.fuelMax}`, right, 75, 16, state.fuel < 20 ? PALETTE.red : PALETTE.text, 'right', '800', MONO);

  label('ORE', 32, 104, 11, PALETTE.muted, 'left', '700', MONO, 1.2);
  label(`${state.ore}`, 74, 105, 17, PALETTE.gold, 'left', '800', MONO);
  label('HULL', 184, 104, 11, PALETTE.muted, 'left', '700', MONO, 1.2);
  drawGauge(228, 94, 96, 10, state.hull / RUN.hullStart, PALETTE.green, PALETTE.red);
  label(`${Math.round(state.hull)}%`, right, 105, 15, state.hull < 35 ? PALETTE.red : PALETTE.text, 'right', '800', MONO);

  label('SCORE', 32, 136, 11, PALETTE.muted, 'left', '700', MONO, 1.2);
  label(`${parts.total}`, 32, 172, 34, PALETTE.white, 'left', '800', MONO);
  label('SCORE = CHARTED×100 + ORE×5 + FUEL×2 + TIME×5', 32, 191, 11, 'rgba(214,228,250,0.98)', 'left', '600', MONO, 0.1);
}

function drawTopCentre(state) {
  const cx = W / 2;
  panel(cx - 168, 12, 336, 116, state.flare.phase === 'warn' ? 'rgba(255,122,61,0.65)' : PALETTE.border);
  label('TIME LEFT', cx, 32, 10, PALETTE.muted, 'center', '700', MONO, 1.8);
  const urgency = state.remaining <= 60 ? PALETTE.red : state.remaining <= 150 ? PALETTE.amber : PALETTE.white;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  label(timerText(state.remaining), cx, 80, 46, urgency, 'center', '800', MONO, 2);
  ctx.restore();
  label(`CHARTED ${state.charted.size} / ${RUN.goal}`, cx, 104, 16, PALETTE.cyan, 'center', '800', FONT, 2.2);
  const pips = RUN.goal;
  const pipW = 13;
  const gap = 5;
  const startX = cx - (pips * (pipW + gap) - gap) / 2;
  for (let index = 0; index < pips; index += 1) {
    ctx.fillStyle = index < state.charted.size ? PALETTE.gold : 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.roundRect(startX + index * (pipW + gap), 112, pipW, 5, 2);
    ctx.fill();
  }
}

function drawScanButton(state) {
  const b = SCAN_BUTTON;
  const ready = state.scanCooldown <= 0;
  panel(b.x, b.y, b.w, b.h, ready ? 'rgba(84,230,255,0.55)' : 'rgba(84,230,255,0.18)');
  label('SCAN', b.x + 18, b.y + 27, 15, ready ? PALETTE.cyan : 'rgba(84,230,255,0.4)', 'left', '800', FONT, 2);
  label('S', b.x + b.w - 18, b.y + 26, 13, PALETTE.muted, 'right', '700', MONO);
  label('PULSE OUT', b.x + 18, b.y + 38, 8, PALETTE.muted, 'left', '600', MONO, 0.8);
  if (!ready) {
    const fraction = Math.min(1, state.scanCooldown / (1.5 + 1.05));
    ctx.fillStyle = 'rgba(84,230,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y + b.h - 4, b.w * fraction, 4, 2);
    ctx.fill();
  }
}

function drawLog(state) {
  const x = 928;
  const y = 292;
  const w = 336;
  const h = 356;
  panel(x, y, w, h, 'rgba(84,230,255,0.24)');
  label('DISCOVERY LOG', x + 16, y + 24, 11.5, PALETTE.gold, 'left', '800', FONT, 2);
  label(`${state.log.length} ENTRIES`, x + w - 16, y + 24, 8.5, PALETTE.muted, 'right', '600', MONO, 0.8);
  ctx.strokeStyle = PALETTE.logBar;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 34);
  ctx.lineTo(x + w - 14, y + 34);
  ctx.stroke();

  const rows = 11;
  const rowH = 27;
  const shown = state.log.slice(-rows).reverse();
  for (let index = 0; index < shown.length; index += 1) {
    const entry = shown[index];
    const rowY = y + 56 + index * rowH;
    ctx.fillStyle = index === 0 ? 'rgba(84,230,255,0.08)' : 'rgba(255,255,255,0.015)';
    ctx.beginPath();
    ctx.roundRect(x + 10, rowY - 15, w - 20, rowH - 4, 4);
    ctx.fill();
    label(logTime(entry.t), x + 18, rowY, 9.5, 'rgba(143,163,201,0.95)', 'left', '600', MONO);
    label(clip(entry.text, w - 84), x + 60, rowY, 10.4, KIND_COLOR[entry.kind] ?? PALETTE.text, 'left', '600', MONO, 0.05);
  }
  if (shown.length === 0) label('NOTHING FOUND YET', x + 16, y + 60, 11, PALETTE.muted, 'left', '600', MONO);
}

function drawStatus(state) {
  panel(16, 592, 430, 92);
  const hazard = nearestHazard(state);
  label('NEAREST HAZARD', 32, 614, 9.5, PALETTE.muted, 'left', '700', MONO, 1.4);
  if (hazard) {
    const close = hazard.gap < 170;
    label(`${hazard.site.name} · ${Math.round(hazard.gap)} px`, 32, 636, 15, close ? PALETTE.red : PALETTE.orange, 'left', '800', MONO, 0.4);
    if (close) label('PROXIMITY ALERT', 32, 652, 8.5, PALETTE.red, 'left', '700', MONO, 1.2);
  }
  label('SPEED', 300, 614, 9.5, PALETTE.muted, 'left', '700', MONO, 1.4);
  label(`${Math.round(speed(state))} px/s`, 300, 636, 15, PALETTE.text, 'left', '700', MONO, 0.3);
  const flare = state.flare;
  if (flare.phase === 'warn' || flare.phase === 'wave') {
    const sheltered = state.ship.sheltered;
    label('FLARE SHELTER', 300, 654, 8.5, PALETTE.muted, 'left', '700', MONO, 1.2);
    const shade = shelterBody(state);
    label(
      sheltered && shade ? `SHADED BY ${shade.name}` : 'NO PLANET AT YOUR BACK',
      300,
      670,
      9,
      sheltered ? PALETTE.green : PALETTE.red,
      'left',
      '700',
      MONO,
      0.4,
    );
  }
  if (state.ship.scooping) {
    label('FUEL SCOOP +6/s · HULL COOKING', 32, 670, 9.5, PALETTE.green, 'left', '700', MONO, 0.6);
  }
}

function drawBanner(state) {
  const banner = state.banner;
  if (!banner) return;
  const danger = banner.tone === 'danger';
  const color = danger ? PALETTE.red : PALETTE.cyan;
  const cx = W / 2;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (banner.until - state.time) * 3 + 0.2);
  panel(cx - 330, 208, 660, 62, danger ? 'rgba(255,77,94,0.8)' : 'rgba(84,230,255,0.55)', 'rgba(6,9,26,0.94)');
  label(banner.title, cx, 233, 21, color, 'center', '800', FONT, 3.4);
  label(banner.text, cx, 258, 12, danger ? '#ffd9c4' : PALETTE.text, 'center', '700', MONO, 0.8);
  ctx.restore();
}

function drawWarpCharge(state) {
  if (!state.warp) return;
  label('WARP', W / 2, H / 2 - 60, 34, PALETTE.violet, 'center', '800', FONT, 8);
  label('GATE FIELD ENGAGED', W / 2, H / 2 - 34, 11, PALETTE.text, 'center', '700', MONO, 2);
}

function drawHintBar(state) {
  label(
    'WASD THRUST   ·   CLICK A WORLD TO SET COURSE   ·   S SCAN   ·   R RESTART',
    W / 2,
    710,
    10.5,
    'rgba(143,163,201,0.9)',
    'center',
    '600',
    MONO,
    1,
  );
  if (state.complete || state.over) return;
  const near = state.ship.scooping;
  if (near) label('HOLD STATION TO SCOOP', W / 2, 690, 10, PALETTE.green, 'center', '700', MONO, 1.2);
}

export function drawHud(state, context) {
  if (context) ctx = context;
  drawLeftPanel(state);
  drawTopCentre(state);
  drawScanButton(state);
  drawLog(state);
  drawStatus(state);
  drawBanner(state);
  drawWarpCharge(state);
  drawHintBar(state);
}

function scoreLines(state) {
  const parts = scoreParts(state);
  return [
    ['CHARTED', `${parts.worlds} × ${SCORE.chart}`, parts.charted],
    ['ORE', `${state.ore} × ${SCORE.ore}`, parts.ore],
    ['FUEL', `${Math.floor(state.fuel)} × ${SCORE.fuel}`, parts.fuel],
    ['TIME', `${Math.floor(state.remaining)} × ${SCORE.time}`, parts.time],
  ];
}

function drawLogColumns(state, x, y, width, rows, entries, lineH = 19) {
  const columns = 2;
  const columnW = width / columns;
  const shown = entries.slice(-rows * columns);
  for (let index = 0; index < shown.length; index += 1) {
    const column = Math.floor(index / rows);
    const row = index % rows;
    const entry = shown[index];
    const ex = x + column * columnW;
    const ey = y + row * lineH;
    label(logTime(entry.t), ex, ey, 9, 'rgba(143,163,201,0.9)', 'left', '600', MONO);
    label(clip(entry.text, columnW - 62), ex + 42, ey, 9.6, KIND_COLOR[entry.kind] ?? PALETTE.text, 'left', '600', MONO, 0.1);
  }
  if (shown.length === 0) label('NO ENTRIES', x, y, 10, PALETTE.muted, 'left', '600', MONO);
}

function drawComplete(state) {
  const parts = scoreParts(state);
  ctx.fillStyle = 'rgba(4,7,20,0.9)';
  ctx.fillRect(0, 0, W, H);
  const x = 132;
  const y = 52;
  const w = 1016;
  panel(x, y, w, 626, 'rgba(255,215,106,0.7)', 'rgba(6,10,26,0.985)');
  label('EXPEDITION COMPLETE', W / 2, 106, 38, PALETTE.gold, 'center', '800', FONT, 6);
  label(
    `${state.charted.size} WORLDS CHARTED · SECTOR 12 SURVEY FILED · ${timerText(state.time)} OF FLIGHT TIME`,
    W / 2,
    130,
    11,
    PALETTE.muted,
    'center',
    '600',
    MONO,
    1.4,
  );

  label('SCORE BREAKDOWN', x + 58, 178, 10, PALETTE.muted, 'left', '700', MONO, 1.8);
  const rows = scoreLines(state);
  for (let index = 0; index < rows.length; index += 1) {
    const rowY = 208 + index * 26;
    label(rows[index][0], x + 58, rowY, 12, PALETTE.muted, 'left', '700', MONO, 1.2);
    label(rows[index][1], x + 258, rowY, 12, PALETTE.text, 'right', '700', MONO, 0.4);
    label(`${rows[index][2]}`, x + 340, rowY, 12, PALETTE.gold, 'right', '800', MONO, 0.4);
  }
  label('FINAL SCORE', 806, 196, 11, PALETTE.muted, 'center', '700', MONO, 2);
  ctx.save();
  ctx.shadowColor = 'rgba(255,215,106,0.5)';
  ctx.shadowBlur = 18;
  label(`${parts.total}`, 806, 260, 56, PALETTE.white, 'center', '800', MONO, 2);
  ctx.restore();
  label('SCORE = CHARTED×100 + ORE×5 + FUEL×2 + TIME×5', 806, 288, 10, PALETTE.muted, 'center', '600', MONO, 0.6);

  label(`DISCOVERY LOG — ALL ${state.log.length} ENTRIES`, W / 2, 326, 10.5, PALETTE.gold, 'center', '800', FONT, 2.4);
  ctx.strokeStyle = PALETTE.logBar;
  ctx.beginPath();
  ctx.moveTo(x + 40, 336);
  ctx.lineTo(x + w - 40, 336);
  ctx.stroke();
  drawLogColumns(state, x + 52, 358, w - 104, 13, state.log, 18);
  label('PRESS R TO FLY THE CHARTER AGAIN', W / 2, 656, 14, PALETTE.gold, 'center', '800', FONT, 2.4);
}

function drawOver(state) {
  ctx.fillStyle = 'rgba(4,7,20,0.9)';
  ctx.fillRect(0, 0, W, H);
  const x = 220;
  const y = 92;
  const w = 840;
  const h = 536;
  panel(x, y, w, h, 'rgba(255,77,94,0.7)', 'rgba(6,10,26,0.985)');
  label(state.over.title, W / 2, 166, 44, PALETTE.red, 'center', '800', FONT, 6);
  label(state.over.reason, W / 2, 200, 12.5, '#ffd9c4', 'center', '700', MONO, 1);
  const parts = scoreParts(state);
  label('FINAL SCORE', W / 2, 252, 11, PALETTE.muted, 'center', '700', MONO, 2);
  ctx.save();
  ctx.shadowColor = 'rgba(255,120,90,0.45)';
  ctx.shadowBlur = 16;
  label(`${parts.total}`, W / 2, 312, 54, PALETTE.white, 'center', '800', MONO, 2);
  ctx.restore();
  label(
    `CHARTED ${parts.worlds}/${RUN.goal} · ORE ${state.ore} · FUEL ${Math.floor(state.fuel)} · TIME ${timerText(state.remaining)}`,
    W / 2,
    340,
    11,
    PALETTE.muted,
    'center',
    '600',
    MONO,
    0.8,
  );
  label('WHAT WAS FOUND', W / 2, 386, 10.5, PALETTE.gold, 'center', '800', FONT, 2.4);
  ctx.strokeStyle = PALETTE.logBar;
  ctx.beginPath();
  ctx.moveTo(x + 40, 396);
  ctx.lineTo(x + w - 40, 396);
  ctx.stroke();
  drawLogColumns(state, x + 54, 420, w - 108, 8, state.log);
  label('PRESS R TO RESTART', W / 2, 592, 14, PALETTE.gold, 'center', '800', FONT, 2.4);
}

export function drawEndScreen(state, context) {
  if (context) ctx = context;
  if (state.screen === SCREEN_COMPLETE) drawComplete(state);
  else if (state.screen === SCREEN_OVER) drawOver(state);
}

