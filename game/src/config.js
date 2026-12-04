// Every tuning number and colour for STARLIGHT CHARTER in one place. The sector is a fixed
// 2400x1600 world; a 1280x720 camera window travels over it, so the renderer scales that window to
// whatever the browser gives it and no rule below depends on the screen size.

export const WORLD = {
  width: 2400,
  height: 1600,
  viewWidth: 1280,
  viewHeight: 720,
};

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const RUN = {
  seconds: 480, // 8:00 on the clock
  goal: 12, // worlds to chart
  fuelStart: 100,
  fuelMax: 100,
  hullStart: 100,
  /** One unit of fuel per 60 world pixels flown: 100 fuel is a 6000 px expedition. */
  fuelPerPixel: 1 / 60,
};

/** The score, printed in full in the HUD. */
export const SCORE = { chart: 100, ore: 5, fuel: 2, time: 5 };

export const SHIP = {
  accel: 152,
  turnRate: 3.3,
  maxSpeed: 220,
  drag: 0.32,
  radius: 11,
  brake: 150,
  /** Fuel spent by an instant gate jump. */
  warpFuel: 6,
};

export const SCAN = {
  radius: 520,
  seconds: 1.05,
  cooldown: 1.5,
};

export const FLARE = {
  first: 96,
  interval: 104,
  warning: 12,
  waveSpeed: 760,
  damage: 34,
  sourceX: 1200,
  sourceY: -860,
};

/** Scooping free fuel from a gas giant: fast, and it cooks the hull while you hold station. */
export const SCOOP = {
  range: 150,
  rate: 6,
  hullRate: 2.4,
};

export const DEPOT = {
  dock: 52,
};

export const PALETTE = {
  spaceTop: '#070a1e',
  spaceBottom: '#0e1234',
  haze: '#1b2260',
  grid: 'rgba(84,230,255,0.055)',
  star: '#d8ecff',
  cyan: '#54e6ff',
  cyanDim: 'rgba(84,230,255,0.35)',
  gold: '#ffd76a',
  goldDim: 'rgba(255,215,106,0.35)',
  amber: '#ffb347',
  orange: '#ff7a3d',
  red: '#ff4d5e',
  green: '#7dffb0',
  violet: '#b48bff',
  white: '#f4fbff',
  text: '#e6f2ff',
  muted: '#8fa3c9',
  panel: 'rgba(7,11,30,0.76)',
  panelSolid: '#0a1030',
  border: 'rgba(84,230,255,0.30)',
  logBar: 'rgba(84,230,255,0.18)',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif';
export const MONO = '"SFMono-Regular", ui-monospace, "Cascadia Mono", Consolas, monospace';
