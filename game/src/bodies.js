// The code-drawn art of every kind of place in the sector: banded gas giants with rings, cracked
// lava worlds, cratered moons, stations, gates, comet tails and a black hole. Features are seeded
// once at load so a world looks the same every frame and every run.

import { createRandom } from './random.js';

/** Every site's decorative features, built once. */
const art = new Map();

export function prepareSiteArt(sites) {
  for (const site of sites) {
    const random = createRandom(1000 + site.index * 7919);
    const features = { dots: [], lines: [], bands: [], blobs: [], rocks: [] };
    switch (site.kind) {
      case 'gas':
      case 'storm':
        for (let index = 0; index < 9; index += 1) {
          features.bands.push({
            y: -0.82 + index * 0.19 + random() * 0.05,
            h: 0.06 + random() * 0.12,
            a: 0.1 + random() * 0.22,
          });
        }
        features.dots.push({ x: -0.3, y: 0.22, r: 0.17 });
        if (site.kind === 'storm') {
          const bolt = [];
          let x = -0.1;
          let y = -0.5;
          for (let index = 0; index < 6; index += 1) {
            bolt.push([x, y]);
            x += (random() - 0.5) * 0.26;
            y += 0.17;
          }
          features.lines.push({ bolt: true, points: bolt });
        }
        break;
      case 'ice':
        for (let index = 0; index < 10; index += 1) {
          const a = random() * Math.PI * 2;
          const len = 0.25 + random() * 0.55;
          features.lines.push({ points: [[Math.cos(a) * 0.15, Math.sin(a) * 0.15], [Math.cos(a) * len, Math.sin(a) * len]] });
        }
        break;
      case 'lava':
        for (let index = 0; index < 7; index += 1) {
          const a = random() * Math.PI * 2;
          const points = [];
          let px = Math.cos(a) * 0.2;
          let py = Math.sin(a) * 0.2;
          for (let step = 0; step < 4; step += 1) {
            points.push([px, py]);
            px += Math.cos(a + (random() - 0.5) * 1.5) * (0.16 + random() * 0.14);
            py += Math.sin(a + (random() - 0.5) * 1.5) * (0.16 + random() * 0.14);
          }
          features.lines.push({ points });
        }
        for (let index = 0; index < 5; index += 1) {
          const a = random() * Math.PI * 2;
          const d = random() * 0.6;
          features.dots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.03 + random() * 0.05 });
        }
        break;
      case 'ocean':
        for (let index = 0; index < 6; index += 1) {
          features.blobs.push({
            x: (random() - 0.5) * 1.2,
            y: (random() - 0.5) * 1.2,
            r: 0.16 + random() * 0.2,
            a: 0.18 + random() * 0.2,
          });
        }
        break;
      case 'desert':
        for (let index = 0; index < 8; index += 1) {
          features.blobs.push({
            x: (random() - 0.5) * 1.3,
            y: (random() - 0.5) * 1.2,
            r: 0.12 + random() * 0.2,
            a: 0.12 + random() * 0.16,
          });
        }
        break;
      case 'jungle':
        for (let index = 0; index < 9; index += 1) {
          const a = random() * Math.PI * 2;
          const d = random() * 0.62;
          features.blobs.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.08 + random() * 0.16, a: 0.35 + random() * 0.3 });
        }
        break;
      case 'moon':
        for (let index = 0; index < 11; index += 1) {
          const a = random() * Math.PI * 2;
          const d = Math.sqrt(random()) * 0.68;
          features.dots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.05 + random() * 0.12 });
        }
        break;
      case 'crystal':
        for (let index = 0; index < 7; index += 1) {
          const a = random() * Math.PI * 2;
          const d = random() * 0.5;
          features.dots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.1 + random() * 0.16, facet: true });
        }
        break;
      case 'asteroids':
        for (let index = 0; index < 18; index += 1) {
          const a = random() * Math.PI * 2;
          const d = Math.sqrt(random()) * site.r * 0.92;
          features.rocks.push({
            x: Math.cos(a) * d,
            y: Math.sin(a) * d,
            r: 3.5 + random() * (site.r * 0.1),
            spin: random() * Math.PI,
            sides: 5 + Math.floor(random() * 3),
          });
        }
        break;
      case 'nebula':
        for (let index = 0; index < 7; index += 1) {
          features.blobs.push({
            x: (random() - 0.5) * site.r * 2.1,
            y: (random() - 0.5) * site.r * 1.6,
            r: site.r * (0.25 + random() * 0.4),
            a: 0.1 + random() * 0.16,
          });
        }
        break;
      case 'derelict':
      case 'depot':
        for (let index = 0; index < 6; index += 1) {
          features.rocks.push({
            x: (random() - 0.5) * site.r * 1.5,
            y: (random() - 0.5) * site.r * 1.2,
            w: site.r * (0.25 + random() * 0.5),
            h: site.r * (0.14 + random() * 0.3),
            a: random() * Math.PI,
            panel: random() < 0.4,
          });
        }
        break;
      default:
        break;
    }
    art.set(site.id, features);
  }
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mix(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const c = a.map((value, index) => Math.round(value + (b[index] - value) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/**
 * Paint one site's body at its world position. `view` carries what the map knows:
 * { time, charted, targeted, open }.
 */
export function drawSite(context, site, view) {
  context.save();
  context.translate(site.x, site.y);
  const features = art.get(site.id) ?? { dots: [], lines: [], bands: [], blobs: [], rocks: [] };
  switch (site.kind) {
    case 'gas':
      drawGas(context, site, features, view, true);
      break;
    case 'storm':
      drawGas(context, site, features, view, false);
      break;
    case 'ice':
      drawIce(context, site, features);
      break;
    case 'lava':
      drawLava(context, site, features, view);
      break;
    case 'ocean':
      drawOcean(context, site, features);
      break;
    case 'desert':
      drawDesert(context, site, features);
      break;
    case 'jungle':
      drawJungle(context, site, features);
      break;
    case 'moon':
      drawMoon(context, site, features);
      break;
    case 'crystal':
      drawCrystal(context, site, features, view);
      break;
    case 'derelict':
      drawStation(context, site, features, view, false);
      break;
    case 'depot':
      drawStation(context, site, features, view, true);
      break;
    case 'beacon':
      drawBeacon(context, site, view);
      break;
    case 'gate':
      drawGate(context, site, view);
      break;
    case 'comet':
      drawComet(context, site, view);
      break;
    case 'asteroids':
      drawAsteroids(context, site, features);
      break;
    case 'nebula':
      drawNebula(context, site, features, view);
      break;
    case 'vault':
      drawVault(context, site, view);
      break;
    case 'anomaly':
      drawAnomaly(context, site, view);
      break;
    case 'blackhole':
      drawBlackHole(context, site, view);
      break;
    default:
      break;
  }
  context.restore();
}

function halo(context, r, color, strength) {
  const glow = context.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.5);
  glow.addColorStop(0, rgba(color, strength));
  glow.addColorStop(0.55, rgba(color, strength * 0.35));
  glow.addColorStop(1, rgba(color, 0));
  context.fillStyle = glow;
  context.beginPath();
  context.arc(0, 0, r * 1.5, 0, Math.PI * 2);
  context.fill();
}

function sphere(context, site, tintShift) {
  const r = site.r;
  halo(context, r, site.tint, 0.13);
  const body = context.createRadialGradient(-r * 0.4, -r * 0.42, r * 0.08, 0, 0, r * 1.04);
  body.addColorStop(0, mix(site.tint, '#ffffff', 0.32));
  body.addColorStop(0.38, site.tint);
  body.addColorStop(0.78, mix(site.tint, site.tint2, 0.62 + tintShift));
  body.addColorStop(1, mix(site.tint2, '#05060f', 0.55));
  context.fillStyle = body;
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.clip();
  const shade = context.createLinearGradient(-r * 0.6, -r * 0.6, r * 0.8, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)');
  shade.addColorStop(0.45, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(2,4,16,0.55)');
  context.fillStyle = shade;
  context.fillRect(-r, -r, r * 2, r * 2);
  return () => context.restore();
}

function rim(context, r, color = 'rgba(220,245,255,0.55)') {
  context.strokeStyle = color;
  context.lineWidth = Math.max(1, r * 0.018);
  context.beginPath();
  context.arc(0, 0, r * 0.985, Math.PI * 1.05, Math.PI * 1.72);
  context.stroke();
}

function drawGas(context, site, features, view, ringed) {
  const r = site.r;
  if (ringed) drawRing(context, r, site, false);
  const unclip = sphere(context, site, 0);
  context.fillStyle = 'rgba(255,255,255,0.16)';
  const bandColor = mix(site.tint, '#ffffff', 0.18);
  for (const band of features.bands) {
    context.fillStyle = band.a > 0.2 ? rgba('#2a1740', band.a * 0.8) : rgba(bandColor, band.a);
    context.beginPath();
    context.ellipse(0, band.y * r, r * 1.02, r * band.h, 0, 0, Math.PI * 2);
    context.fill();
  }
  if (features.dots[0]) {
    const spot = features.dots[0];
    context.fillStyle = rgba(mix(site.tint2, '#ff7a3d', 0.5), 0.6);
    context.beginPath();
    context.ellipse(spot.x * r, spot.y * r, spot.r * r, spot.r * r * 0.55, 0.2, 0, Math.PI * 2);
    context.fill();
  }
  unclip();
  rim(context, r, rgba(site.tint, 0.8));
  if (ringed) drawRing(context, r, site, true);
}

function drawRing(context, r, site, front) {
  const rotate = -0.36;
  context.save();
  context.rotate(rotate);
  const bands = [
    { scale: 0.82, alpha: 0.16, width: 0.055 },
    { scale: 0.9, alpha: 0.28, width: 0.07 },
    { scale: 0.99, alpha: 0.5, width: 0.1 },
    { scale: 1.08, alpha: 0.3, width: 0.05 },
    { scale: 1.16, alpha: 0.14, width: 0.03 },
  ];
  for (const band of bands) {
    context.beginPath();
    context.ellipse(
      0,
      0,
      r * 1.62 * band.scale + r * 0.2,
      r * 0.4 * band.scale,
      0,
      front ? 0 : Math.PI,
      front ? Math.PI : Math.PI * 2,
    );
    context.strokeStyle = rgba(mix(site.tint, '#ffffff', 0.45), front ? band.alpha : band.alpha * 0.5);
    context.lineWidth = r * band.width;
    context.stroke();
  }
  context.restore();
}

function drawIce(context, site, features) {
  const r = site.r;
  const unclip = sphere(context, site, 0.1);
  context.strokeStyle = 'rgba(255,255,255,0.55)';
  context.lineWidth = Math.max(1, r * 0.022);
  for (const line of features.lines) {
    context.beginPath();
    context.moveTo(line.points[0][0] * r, line.points[0][1] * r);
    context.lineTo(line.points[1][0] * r, line.points[1][1] * r);
    context.stroke();
  }
  context.fillStyle = 'rgba(255,255,255,0.35)';
  context.beginPath();
  context.arc(-r * 0.22, -r * 0.3, r * 0.2, 0, Math.PI * 2);
  context.fill();
  unclip();
  rim(context, r, 'rgba(230,252,255,0.85)');
}

function drawLava(context, site, features, view) {
  const r = site.r;
  const unclip = sphere(context, site, 0.15);
  context.strokeStyle = 'rgba(255,196,92,0.9)';
  context.lineWidth = Math.max(1.6, r * 0.03);
  context.shadowColor = '#ff7a3d';
  context.shadowBlur = r * 0.12;
  for (const line of features.lines) {
    context.beginPath();
    context.moveTo(line.points[0][0] * r, line.points[0][1] * r);
    for (let index = 1; index < line.points.length; index += 1) {
      context.lineTo(line.points[index][0] * r, line.points[index][1] * r);
    }
    context.stroke();
  }
  for (const dot of features.dots) {
    context.fillStyle = 'rgba(255,230,150,0.9)';
    context.beginPath();
    context.arc(dot.x * r, dot.y * r, dot.r * r, 0, Math.PI * 2);
    context.fill();
  }
  context.shadowBlur = 0;
  unclip();
  rim(context, r, 'rgba(255,170,110,0.85)');
}

function drawOcean(context, site, features) {
  const r = site.r;
  const unclip = sphere(context, site, 0.05);
  for (const blob of features.blobs) {
    context.fillStyle = rgba('#0a2f6b', blob.a);
    context.beginPath();
    context.ellipse(blob.x * r, blob.y * r, blob.r * r * 1.5, blob.r * r * 0.6, 0.4, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = 'rgba(220,250,255,0.28)';
  context.lineWidth = Math.max(1, r * 0.015);
  for (let index = 0; index < 4; index += 1) {
    context.beginPath();
    context.arc(-r * 0.2, r * 0.1, r * (0.35 + index * 0.16), 0.2, 1.5);
    context.stroke();
  }
  unclip();
  rim(context, r, 'rgba(190,245,255,0.7)');
}

function drawDesert(context, site, features) {
  const r = site.r;
  const unclip = sphere(context, site, 0.08);
  for (const blob of features.blobs) {
    context.fillStyle = rgba('#a35a2a', blob.a);
    context.beginPath();
    context.ellipse(blob.x * r, blob.y * r, blob.r * r * 1.7, blob.r * r * 0.45, -0.25, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = 'rgba(90,44,18,0.42)';
  context.lineWidth = Math.max(1, r * 0.015);
  for (let index = 0; index < 5; index += 1) {
    context.beginPath();
    context.arc(0, r * (index * 0.24 - 0.4), r * 1.05, Math.PI * 1.1, Math.PI * 1.9);
    context.stroke();
  }
  unclip();
  rim(context, r, 'rgba(255,225,170,0.7)');
}

function drawJungle(context, site, features) {
  const r = site.r;
  const unclip = sphere(context, site, 0.05);
  for (const blob of features.blobs) {
    context.fillStyle = rgba(mix('#0f5c3a', '#2fa86a', 0.5), blob.a);
    context.beginPath();
    context.arc(blob.x * r, blob.y * r, blob.r * r, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = 'rgba(210,255,220,0.22)';
  context.lineWidth = Math.max(1, r * 0.012);
  for (let index = 0; index < 4; index += 1) {
    context.beginPath();
    context.ellipse(-r * 0.2, r * 0.15, r * (0.3 + index * 0.15), r * (0.2 + index * 0.11), 0.5, 0, Math.PI * 2);
    context.stroke();
  }
  unclip();
  rim(context, r, 'rgba(190,255,210,0.6)');
}

function drawMoon(context, site, features) {
  const r = site.r;
  const unclip = sphere(context, site, 0);
  for (const dot of features.dots) {
    context.fillStyle = 'rgba(40,46,66,0.5)';
    context.beginPath();
    context.arc(dot.x * r, dot.y * r, dot.r * r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(230,240,255,0.35)';
    context.lineWidth = Math.max(1, r * 0.012);
    context.beginPath();
    context.arc(dot.x * r, dot.y * r, dot.r * r * 0.92, Math.PI * 1.1, Math.PI * 1.9);
    context.stroke();
  }
  unclip();
  rim(context, r, 'rgba(240,248,255,0.7)');
}

function drawCrystal(context, site, features, view) {
  const r = site.r;
  halo(context, r, site.tint, 0.2);
  const pulse = 0.7 + Math.sin(view.time * 2 + site.index) * 0.15;
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2 + view.time * 0.06;
    const length = r * (0.55 + (index % 3) * 0.3);
    context.save();
    context.rotate(angle);
    const spike = context.createLinearGradient(0, 0, length, 0);
    spike.addColorStop(0, rgba(site.tint, 0.25 * pulse));
    spike.addColorStop(0.7, rgba(site.tint, 0.85));
    spike.addColorStop(1, 'rgba(255,255,255,0.9)');
    context.fillStyle = spike;
    context.beginPath();
    context.moveTo(0, -r * 0.16);
    context.lineTo(length, 0);
    context.lineTo(0, r * 0.16);
    context.closePath();
    context.fill();
    context.restore();
  }
  const core = context.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.05, 0, 0, r * 0.8);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.4, site.tint);
  core.addColorStop(1, site.tint2);
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  context.fill();
  for (const dot of features.dots) {
    if (!dot.facet) continue;
    context.strokeStyle = 'rgba(255,255,255,0.5)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(dot.x * r, dot.y * r - dot.r * r);
    context.lineTo(dot.x * r + dot.r * r * 0.8, dot.y * r);
    context.lineTo(dot.x * r, dot.y * r + dot.r * r);
    context.closePath();
    context.stroke();
  }
}

function drawStation(context, site, features, view, depot) {
  const r = site.r;
  halo(context, r, depot ? '#7dffd4' : '#ffb176', 0.18);
  for (const piece of features.rocks) {
    context.save();
    context.rotate(piece.a);
    context.fillStyle = '#1a2138';
    context.strokeStyle = rgba(depot ? '#7dffd4' : '#ffb176', 0.65);
    context.lineWidth = 1.4;
    context.beginPath();
    context.roundRect(piece.x, piece.y, piece.w, piece.h, 3);
    context.fill();
    context.stroke();
    if (piece.panel) {
      context.fillStyle = rgba('#54e6ff', 0.35);
      context.fillRect(piece.x + 2, piece.y + 2, piece.w - 4, piece.h * 0.4);
    }
    context.restore();
  }
  // Central hull
  context.fillStyle = '#0d1228';
  context.strokeStyle = rgba(depot ? '#7dffd4' : '#ffd2a0', 0.9);
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(-r * 0.3, -r * 0.22, r * 0.6, r * 0.44, r * 0.12);
  context.fill();
  context.stroke();
  const blink = Math.sin(view.time * 3 + site.index) > 0.2;
  context.fillStyle = blink ? '#ff4d5e' : 'rgba(255,77,94,0.25)';
  context.beginPath();
  context.arc(r * 0.22, -r * 0.16, r * 0.045, 0, Math.PI * 2);
  context.fill();
  if (depot) {
    context.strokeStyle = rgba('#7dffd4', 0.55);
    context.lineWidth = 1.5;
    for (let index = 0; index < 3; index += 1) {
      context.beginPath();
      context.arc(0, 0, r * (0.75 + index * 0.16), view.time * 0.6 + index, view.time * 0.6 + index + 1.5);
      context.stroke();
    }
    context.fillStyle = 'rgba(125,255,212,0.9)';
    context.font = `bold ${Math.round(r * 0.3)}px "Segoe UI", sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('FUEL', 0, r * 0.02);
  } else {
    context.strokeStyle = 'rgba(255,177,118,0.5)';
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(-r * 0.9, r * 0.3);
    context.lineTo(-r * 0.4, r * 0.1);
    context.stroke();
  }
}

function drawBeacon(context, site, view) {
  const r = site.r;
  const pulse = (view.time * 0.55) % 1;
  halo(context, r, '#ffd76a', 0.25);
  context.strokeStyle = 'rgba(255,215,106,0.8)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, -r * 1.25);
  context.lineTo(0, r * 0.85);
  context.stroke();
  context.fillStyle = '#ffd76a';
  context.beginPath();
  context.arc(0, -r * 1.25, r * 0.17, 0, Math.PI * 2);
  context.fill();
  for (let index = 0; index < 3; index += 1) {
    const phase = (pulse + index * 0.33) % 1;
    context.strokeStyle = rgba('#ffd76a', 0.55 * (1 - phase));
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(0, -r * 1.25, r * (0.3 + phase * 1.6), 0, Math.PI * 2);
    context.stroke();
  }
  context.strokeStyle = 'rgba(255,215,106,0.45)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-r * 0.7, r * 0.85);
  context.lineTo(r * 0.7, r * 0.85);
  context.stroke();
}

function drawGate(context, site, view) {
  const r = site.r;
  const open = view.open;
  const spin = view.time * (open ? 0.9 : 0.25);
  halo(context, r, open ? '#b48bff' : '#6d5aa0', open ? 0.34 : 0.16);
  for (let index = 0; index < 2; index += 1) {
    context.strokeStyle = index === 0 ? '#d9c6ff' : rgba('#b48bff', 0.7);
    context.lineWidth = r * (index === 0 ? 0.12 : 0.07);
    context.beginPath();
    context.arc(0, 0, r * (0.86 + index * 0.2), spin + index, spin + index + Math.PI * 1.45);
    context.stroke();
  }
  context.strokeStyle = 'rgba(255,255,255,0.35)';
  context.lineWidth = 1.5;
  context.setLineDash([r * 0.1, r * 0.12]);
  context.beginPath();
  context.arc(0, 0, r * 1.25, -spin * 0.5, -spin * 0.5 + Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  if (open) {
    const field = context.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.85);
    field.addColorStop(0, 'rgba(255,255,255,0.55)');
    field.addColorStop(0.4, 'rgba(180,139,255,0.3)');
    field.addColorStop(1, 'rgba(180,139,255,0)');
    context.fillStyle = field;
    context.beginPath();
    context.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    context.fill();
  }
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2 + Math.PI / 6;
    context.fillStyle = 'rgba(30,22,58,0.95)';
    context.strokeStyle = rgba('#b48bff', 0.8);
    context.lineWidth = 1.4;
    context.beginPath();
    context.roundRect(Math.cos(angle) * r * 1.3 - r * 0.09, Math.sin(angle) * r * 1.3 - r * 0.14, r * 0.18, r * 0.28, 2);
    context.fill();
    context.stroke();
  }
}

function drawComet(context, site, view) {
  const r = site.r;
  const angle = Math.atan2(site.y + 860, site.x - 1200);
  context.save();
  context.rotate(angle + Math.PI / 2);
  const tail = context.createLinearGradient(0, 0, 0, r * 7);
  tail.addColorStop(0, 'rgba(180,245,255,0.55)');
  tail.addColorStop(0.4, 'rgba(84,230,255,0.22)');
  tail.addColorStop(1, 'rgba(84,230,255,0)');
  context.fillStyle = tail;
  context.beginPath();
  context.moveTo(-r * 0.5, 0);
  context.quadraticCurveTo(-r * 2.4, r * 3, 0, r * 7);
  context.quadraticCurveTo(r * 2.4, r * 3, r * 0.5, 0);
  context.closePath();
  context.fill();
  context.restore();
  halo(context, r, '#d8faff', 0.3);
  const core = context.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.6, '#bff3ff');
  core.addColorStop(1, '#4a9cc0');
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.fill();
}

function drawAsteroids(context, site, features) {
  const r = site.r;
  context.fillStyle = 'rgba(154,164,187,0.05)';
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = 'rgba(255,122,61,0.28)';
  context.setLineDash([7, 9]);
  context.lineWidth = 1.4;
  context.beginPath();
  context.arc(0, 0, r, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  for (const rock of features.rocks) {
    context.save();
    context.translate(rock.x, rock.y);
    context.rotate(rock.spin);
    context.fillStyle = '#6b7288';
    context.strokeStyle = 'rgba(210,220,240,0.45)';
    context.lineWidth = 1;
    context.beginPath();
    for (let side = 0; side < rock.sides; side += 1) {
      const angle = (side / rock.sides) * Math.PI * 2;
      const radius = rock.r * (0.78 + ((side * 37) % 10) / 40);
      if (side === 0) context.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }
}

function drawNebula(context, site, features, view) {
  const r = site.r;
  const breathe = 0.85 + Math.sin(view.time * 0.6 + site.index) * 0.12;
  context.globalCompositeOperation = 'lighter';
  for (const blob of features.blobs) {
    const gradient = context.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r * breathe);
    gradient.addColorStop(0, rgba(site.tint, blob.a * 1.4));
    gradient.addColorStop(0.5, rgba(site.tint2, blob.a));
    gradient.addColorStop(1, rgba(site.tint2, 0));
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(blob.x, blob.y, blob.r * breathe, 0, Math.PI * 2);
    context.fill();
  }
  context.globalCompositeOperation = 'source-over';
  for (let index = 0; index < 12; index += 1) {
    const angle = index * 2.4 + view.time * 0.08;
    const dist = r * (0.2 + ((index * 53) % 70) / 100);
    context.fillStyle = 'rgba(255,255,255,0.8)';
    context.beginPath();
    context.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 1.2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawVault(context, site, view) {
  const r = site.r;
  halo(context, r, '#ffd76a', 0.3);
  context.save();
  context.rotate(0.3);
  context.fillStyle = '#2a2314';
  context.strokeStyle = '#ffd76a';
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(-r * 0.62, -r * 0.45, r * 1.24, r * 0.9, r * 0.12);
  context.fill();
  context.stroke();
  context.strokeStyle = 'rgba(255,215,106,0.55)';
  context.beginPath();
  context.moveTo(-r * 0.62, 0);
  context.lineTo(r * 0.62, 0);
  context.stroke();
  const pulse = 0.5 + Math.sin(view.time * 3.2) * 0.3;
  context.fillStyle = `rgba(255,215,106,${pulse})`;
  context.beginPath();
  context.arc(0, 0, r * 0.14, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawAnomaly(context, site, view) {
  const r = site.r;
  halo(context, r, site.tint, 0.3);
  context.save();
  for (let index = 0; index < 4; index += 1) {
    context.strokeStyle = rgba(site.tint, 0.6 - index * 0.11);
    context.lineWidth = r * (0.1 - index * 0.015);
    context.beginPath();
    context.arc(0, 0, r * (0.35 + index * 0.2), view.time * 0.7 + index * 1.3, view.time * 0.7 + index * 1.3 + Math.PI * 1.35);
    context.stroke();
  }
  const core = context.createRadialGradient(0, 0, 0, 0, 0, r * 0.45);
  core.addColorStop(0, 'rgba(255,255,255,0.95)');
  core.addColorStop(0.5, rgba(site.tint, 0.55));
  core.addColorStop(1, rgba(site.tint2, 0));
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawBlackHole(context, site, view) {
  const r = site.r;
  context.globalCompositeOperation = 'lighter';
  const disk = context.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 2.1);
  disk.addColorStop(0, 'rgba(255,122,61,0.0)');
  disk.addColorStop(0.45, 'rgba(255,122,61,0.34)');
  disk.addColorStop(0.62, 'rgba(255,215,106,0.24)');
  disk.addColorStop(1, 'rgba(150,60,120,0)');
  context.fillStyle = disk;
  context.beginPath();
  context.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  context.fill();
  context.globalCompositeOperation = 'source-over';
  context.save();
  context.rotate(-0.4);
  context.strokeStyle = 'rgba(255,190,120,0.85)';
  context.lineWidth = r * 0.1;
  context.beginPath();
  context.ellipse(0, 0, r * 1.6, r * 0.42, 0, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = 'rgba(255,255,255,0.6)';
  context.lineWidth = r * 0.03;
  context.beginPath();
  context.ellipse(0, 0, r * 1.25, r * 0.3, 0, 0, Math.PI * 2);
  context.stroke();
  context.restore();
  context.fillStyle = '#04050c';
  context.beginPath();
  context.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = `rgba(255,215,106,${0.4 + Math.sin(view.time * 2) * 0.2})`;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, 0, r * 0.74, 0, Math.PI * 2);
  context.stroke();
}
