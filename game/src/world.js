// The sector: one star system of 24 named places, their kinds, colours, what charting them gives
// back, and the seeded star field behind them. Pure data plus lookups — nothing here draws or steps.

import { WORLD } from './config.js';

const SITE_DATA = [
  // id, name, kind, x, y, radius, colour, accent, effect, discovery line
  { id: 'veyra', name: 'VEYRA PRIME', kind: 'gas', x: 1800, y: 690, r: 140, tint: '#e8a94f', tint2: '#7c4a9e', effect: 'scoop', found: 'RING SONG — A SCOOPABLE SEA OF HYDROGEN' },
  { id: 'threnody', name: 'THRENODY', kind: 'gas', x: 300, y: 720, r: 120, tint: '#63c8d8', tint2: '#2b5f9e', effect: 'scoop', found: 'SLOW STORMS — ANOTHER SCOOP FIELD' },
  { id: 'kessa', name: "KESSA'S HALO", kind: 'ice', x: 1080, y: 300, r: 90, tint: '#bfeaff', tint2: '#5aa6d6', effect: 'none', found: 'FROZEN SHORE — A PLACE TO STAND' },
  { id: 'ember', name: 'EMBER REACH', kind: 'lava', x: 560, y: 1120, r: 95, tint: '#ff8a4c', tint2: '#8d1f22', effect: 'ore', ore: 16, found: 'MAGMA VEINS — 16 ORE IN THE COOLING CRUST' },
  { id: 'tallow', name: 'TALLOW DEEP', kind: 'ocean', x: 1580, y: 1400, r: 100, tint: '#4fd7ff', tint2: '#1b4f9c', effect: 'none', found: 'TIDAL CHOIR — AN OCEAN UNDER TWO MOONS' },
  { id: 'sunder', name: 'SUNDER FLATS', kind: 'desert', x: 900, y: 760, r: 85, tint: '#ffcf7a', tint2: '#a8632c', effect: 'ore', ore: 12, found: 'GLASS DUNES — 12 ORE IN THE SAND' },
  { id: 'verdance', name: 'VERDANCE', kind: 'jungle', x: 1250, y: 940, r: 88, tint: '#79e08a', tint2: '#1f7a52', effect: 'none', found: 'CANOPY SIGNAL — SOMETHING GREEN IS LISTENING' },
  { id: 'lumen', name: 'GREY LUMEN', kind: 'moon', x: 300, y: 1200, r: 68, tint: '#c9d4e6', tint2: '#5a6480', effect: 'none', found: 'CRATER MAP — 400 IMPACTS, ONE POSSIBLE DOOR' },
  { id: 'morrow', name: 'MORROW SPIRE', kind: 'crystal', x: 2150, y: 1420, r: 78, tint: '#c3a6ff', tint2: '#5a3fa8', effect: 'ore', ore: 20, found: 'RESONANT SHARDS — 20 ORE OF SINGING CRYSTAL' },
  { id: 'anvil', name: 'ANVIL TIDE', kind: 'storm', x: 2150, y: 950, r: 92, tint: '#8fa8ff', tint2: '#343a86', effect: 'none', found: 'STORM EYE — LIGHTNING THAT SPELLS A NUMBER' },
  { id: 'halcyon', name: 'HALCYON WRECK', kind: 'derelict', x: 1950, y: 1050, r: 52, tint: '#ffb176', tint2: '#6b3b2c', effect: 'ore', ore: 18, found: 'CARGO BAY — 18 ORE STILL IN THE HOLD' },
  { id: 'tinker', name: "TINKER'S REST", kind: 'depot', x: 830, y: 1010, r: 46, tint: '#7dffd4', tint2: '#2b6f72', effect: 'depot', found: 'FUEL DEPOT — TANKS FULL, WELCOME ABOARD' },
  { id: 'ninth', name: 'NINTH MERIDIAN', kind: 'depot', x: 1520, y: 470, r: 46, tint: '#7dffd4', tint2: '#2b6f72', effect: 'depot', found: 'FUEL DEPOT — THE NINTH STILL PUMPS' },
  { id: 'kelp', name: 'KELP ANCHORAGE', kind: 'depot', x: 400, y: 1480, r: 46, tint: '#7dffd4', tint2: '#2b6f72', effect: 'depot', found: 'FUEL DEPOT — BARNACLED BUT FUELED' },
  { id: 'quiet', name: 'THE QUIET BEACON', kind: 'beacon', x: 1180, y: 110, r: 40, tint: '#ffd76a', tint2: '#8a5a1c', effect: 'beacon', found: 'BEACON AWAKE — THREE HIDDEN SITES REVEALED' },
  { id: 'gatea', name: 'GATE MERIDIAN', kind: 'gate', x: 150, y: 1000, r: 70, tint: '#b48bff', tint2: '#4b2c8f', effect: 'gate', found: 'GATE MERIDIAN — THE RING REMEMBERS US' },
  { id: 'gateb', name: 'GATE ASHFALL', kind: 'gate', x: 880, y: 1240, r: 70, tint: '#b48bff', tint2: '#4b2c8f', effect: 'gate', found: 'GATE ASHFALL — THE PAIR IS ALIGNED' },
  { id: 'comet', name: 'LONGHAIR COMET', kind: 'comet', x: 1200, y: 1180, r: 30, tint: '#e8f6ff', tint2: '#54e6ff', effect: 'ore', ore: 14, found: 'COMET CORE — 14 ORE IN THE ICE' },
  { id: 'shard', name: 'SHARD BELT', kind: 'asteroids', x: 700, y: 340, r: 130, tint: '#9aa4bb', tint2: '#4a5168', effect: 'hazard', hazard: true },
  { id: 'vela', name: 'VELA BLOOM', kind: 'nebula', x: 1650, y: 1150, r: 150, tint: '#ff9ad5', tint2: '#6c3fa8', effect: 'anomaly', ore: 30, found: 'ANOMALY — A BLOOM THAT ANSWERS IN COLOUR' },
  { id: 'vault', name: 'ORISON VAULT', kind: 'vault', x: 2310, y: 640, r: 46, tint: '#ffd76a', tint2: '#8a661c', effect: 'cache', hidden: true, found: 'FUEL CACHE — 30 FUEL IN A SEALED VAULT' },
  { id: 'anchor', name: 'PALE ANCHOR', kind: 'anomaly', x: 560, y: 1380, r: 52, tint: '#a8ffe8', tint2: '#357f86', effect: 'anomaly', ore: 30, hidden: true, found: 'ANOMALY — A HOLE IN THE SECTOR THAT SINGS' },
  { id: 'kestrel', name: 'KESTREL REMNANT', kind: 'derelict', x: 1420, y: 200, r: 44, tint: '#ffb176', tint2: '#6b3b2c', effect: 'ore', ore: 24, hidden: true, found: 'DEEP HOLD — 24 ORE BEHIND A BROKEN SEAL' },
  { id: 'cinder', name: "CINDER'S EYE", kind: 'blackhole', x: 2180, y: 280, r: 100, tint: '#2a1440', tint2: '#ff7a3d', effect: 'hazard', hazard: true },
];

/** Kind labels for the map. */
export const KIND_LABEL = {
  gas: 'RINGED GAS GIANT',
  ice: 'ICE WORLD',
  lava: 'LAVA WORLD',
  ocean: 'OCEAN WORLD',
  desert: 'DESERT WORLD',
  jungle: 'JUNGLE WORLD',
  moon: 'CRATERED MOON',
  crystal: 'CRYSTAL WORLD',
  storm: 'STORM WORLD',
  derelict: 'DERELICT',
  depot: 'FUEL DEPOT',
  beacon: 'ANCIENT BEACON',
  gate: 'WARP GATE',
  comet: 'COMET',
  asteroids: 'ASTEROID FIELD',
  nebula: 'NEBULA',
  vault: 'HIDDEN CACHE',
  anomaly: 'ANOMALY',
  blackhole: 'BLACK HOLE',
};

export const SITES = SITE_DATA.map((site, index) => ({
  ...site,
  index,
  hazard: site.hazard === true,
  hidden: site.hidden === true,
  chartable: site.effect !== 'hazard',
  label: KIND_LABEL[site.kind],
}));

export const SITE_BY_ID = new Map(SITES.map((site) => [site.id, site]));

export const HAZARDS = SITES.filter((site) => site.hazard);
export const HIDDEN = SITES.filter((site) => site.hidden);
export const CHARTABLE = SITES.filter((site) => site.chartable);

/**
 * The seeded sky. Three parallax layers of stars, plus a scatter of dust, all in world coordinates
 * so they slide past as the camera moves.
 */
export function createStars(seed, random) {
  const layers = [
    { depth: 0.28, count: 240, min: 0.6, max: 1.4, alpha: 0.5 },
    { depth: 0.55, count: 160, min: 0.9, max: 2.0, alpha: 0.7 },
    { depth: 0.9, count: 90, min: 1.2, max: 2.6, alpha: 0.95 },
  ];
  const stars = [];
  for (const layer of layers) {
    const count = Math.round(layer.count * (0.75 + random() * 0.5));
    for (let index = 0; index < count; index += 1) {
      stars.push({
        x: random() * WORLD.width,
        y: random() * WORLD.height,
        r: layer.min + random() * (layer.max - layer.min),
        depth: layer.depth,
        alpha: layer.alpha * (0.55 + random() * 0.45),
        warm: random() < 0.18,
      });
    }
  }
  // A few bright anchor stars with cross-glints.
  const bright = [];
  for (let index = 0; index < 14; index += 1) {
    bright.push({ x: random() * WORLD.width, y: random() * WORLD.height, r: 1.8 + random() * 1.6, depth: 0.9 });
  }
  return { seed, stars, bright };
}
