import * as THREE from 'three';
import type { RoadCategory, RoadEdgeStyle, RoadModel, RoadPattern } from './types';

function makeRoad(
  id: number,
  name: string,
  category: RoadCategory,
  pattern: RoadPattern,
  edgeStyle: RoadEdgeStyle,
  topColor: string,
  accentColor: string,
  sideColor: string,
  trimColor: string,
  roughness = 0.72,
  metalness = 0.08,
  emissiveColor?: string
): RoadModel {
  return {
    id,
    name,
    category,
    pattern,
    edgeStyle,
    topColor,
    accentColor,
    sideColor,
    trimColor,
    roughness,
    metalness,
    emissiveColor,
  };
}

/**
 * 50 distinct selectable 3D road/path models organized across:
 * 1–14: Hutan (Forest)
 * 15–28: Pegunungan (Mountain)
 * 29–42: Salju (Snow)
 * 43–50: Spesial / Gabungan (Special Tri-Biome)
 */
export const ROAD_MODELS: RoadModel[] = [
  // === 1-14: HUTAN ===
  makeRoad(1, 'Tanah Rimba', 'Hutan', 'moss', 'grass_lip', '#5a8f3d', '#3e6e2b', '#6d4c33', '#7ab547', 0.85, 0.03),
  makeRoad(2, 'Jembatan Kayu', 'Hutan', 'planks', 'rail', '#9c683e', '#6b4223', '#5c3a21', '#b88454', 0.78, 0.04),
  makeRoad(3, 'Batu Lumut', 'Hutan', 'cobble', 'grass_lip', '#687d5e', '#436938', '#4f574b', '#8ab85c', 0.82, 0.05),
  makeRoad(4, 'Papan Bambu', 'Hutan', 'weave', 'logs', '#9c8f43', '#6e662b', '#5d5324', '#c2b65d', 0.72, 0.05),
  makeRoad(5, 'Akar Purba', 'Hutan', 'wave', 'craggy', '#70492e', '#4d301d', '#402718', '#56873b', 0.88, 0.02),
  makeRoad(6, 'Jalan Setapak', 'Hutan', 'pebble', 'grass_lip', '#a88c63', '#7a6343', '#614a32', '#5ea142', 0.86, 0.03),
  makeRoad(7, 'Bata Taman', 'Hutan', 'brick', 'stepped', '#7a8a52', '#526336', '#544538', '#a3b36d', 0.76, 0.05),
  makeRoad(8, 'Gelondong Pinus', 'Hutan', 'log', 'logs', '#825332', '#59361f', '#4a2b17', '#6a9e41', 0.84, 0.03),
  makeRoad(9, 'Daun Emas', 'Hutan', 'diamond', 'grass_lip', '#b37a32', '#8a5220', '#5e4326', '#d9a441', 0.75, 0.08),
  makeRoad(10, 'Batu Kali Hijau', 'Hutan', 'hex', 'smooth', '#4f7a5a', '#355940', '#3d4f44', '#72b07c', 0.68, 0.1),
  makeRoad(11, 'Kisi Rotan', 'Hutan', 'grate', 'rail', '#ab814e', '#75532b', '#593c1e', '#cfa269', 0.74, 0.06),
  makeRoad(12, 'Mosaik Pakis', 'Hutan', 'checker', 'grass_lip', '#4b8744', '#73a858', '#52402d', '#a7cc70', 0.79, 0.04),
  makeRoad(13, 'Jembatan Gantung', 'Hutan', 'stripes', 'rail', '#8f5e34', '#54351b', '#422c1b', '#d9b582', 0.77, 0.05),
  makeRoad(14, 'Zamrud Rimba', 'Hutan', 'runes', 'glow', '#2c6b49', '#56c785', '#1d4530', '#7cf0a7', 0.55, 0.25, '#2b8a53'),

  // === 15-28: PEGUNUNGAN ===
  makeRoad(15, 'Batu Granit', 'Pegunungan', 'cobble', 'craggy', '#7f7d7a', '#595755', '#4c4946', '#a39f98', 0.84, 0.08),
  makeRoad(16, 'Tebing Merah', 'Pegunungan', 'strata', 'stepped', '#b05d3c', '#823f27', '#6b3623', '#d98a5f', 0.86, 0.05),
  makeRoad(17, 'Lempeng Basalt', 'Pegunungan', 'hex', 'craggy', '#4a4d54', '#2e3036', '#26282e', '#727987', 0.74, 0.16),
  makeRoad(18, 'Bata Benteng', 'Pegunungan', 'brick', 'bollard', '#8f7d6b', '#665749', '#4f4338', '#bda993', 0.8, 0.06),
  makeRoad(19, 'Batu Pasir Senja', 'Pegunungan', 'wave', 'smooth', '#c9975d', '#a16e3a', '#7d552d', '#e8c18b', 0.82, 0.04),
  makeRoad(20, 'Tangga Andesit', 'Pegunungan', 'stripes', 'stepped', '#6e7378', '#4f5459', '#3d4145', '#9aa1a8', 0.76, 0.1),
  makeRoad(21, 'Jembatan Tambang', 'Pegunungan', 'planks', 'rail', '#735742', '#473426', '#382a20', '#9c958d', 0.68, 0.28),
  makeRoad(22, 'Obsidian Vulkanik', 'Pegunungan', 'diamond', 'glow', '#332f38', '#7d392e', '#1e1b21', '#f26a3d', 0.42, 0.45, '#591c10'),
  makeRoad(23, 'Koral Alpen', 'Pegunungan', 'pebble', 'arch', '#9e8d7b', '#756757', '#594e42', '#c4b4a3', 0.85, 0.04),
  makeRoad(24, 'Marmer Puncak', 'Pegunungan', 'marble', 'bollard', '#d1cec7', '#9e978c', '#857f76', '#f2ede4', 0.45, 0.15),
  makeRoad(25, 'Baja Rel Gunung', 'Pegunungan', 'grate', 'rail', '#646f7a', '#3d4650', '#313840', '#d9983d', 0.48, 0.68),
  makeRoad(26, 'Slate Pegunungan', 'Pegunungan', 'slate', 'stepped', '#5d6570', '#414750', '#333840', '#8691a1', 0.72, 0.14),
  makeRoad(27, 'Pola Chevron Batu', 'Pegunungan', 'chevron', 'bollard', '#9c7853', '#6b4e33', '#523b26', '#e0b36e', 0.76, 0.1),
  makeRoad(28, 'Perunggu Kuno', 'Pegunungan', 'runes', 'glow', '#8c6438', '#d99d4a', '#52391d', '#f5c76e', 0.46, 0.58, '#6e4512'),

  // === 29-42: SALJU ===
  makeRoad(29, 'Salju Padat', 'Salju', 'wave', 'snow_cap', '#e6f2fa', '#c2dceb', '#7b9ab0', '#ffffff', 0.72, 0.04),
  makeRoad(30, 'Es Kristal', 'Salju', 'ice', 'smooth', '#85d2f2', '#4da9d6', '#3c7da3', '#c8f0ff', 0.22, 0.35),
  makeRoad(31, 'Gletser Biru', 'Salju', 'crystal', 'craggy', '#5aaad6', '#2e7ba8', '#24587d', '#a6e4ff', 0.28, 0.32),
  makeRoad(32, 'Papan Ski Kayu', 'Salju', 'planks', 'snow_cap', '#8c6244', '#63432c', '#523d32', '#ebf6fc', 0.68, 0.05),
  makeRoad(33, 'Batu Frost', 'Salju', 'cobble', 'snow_cap', '#7c93a6', '#566d80', '#415566', '#e1f2fc', 0.74, 0.1),
  makeRoad(34, 'Bata Igloo', 'Salju', 'brick', 'arch', '#dcebf5', '#a9c7db', '#81a4bd', '#f7fcff', 0.62, 0.06),
  makeRoad(35, 'Beku Retak', 'Salju', 'slate', 'smooth', '#9bcbe3', '#568ea8', '#3c6880', '#dff5ff', 0.34, 0.25),
  makeRoad(36, 'Hexa Tundra', 'Salju', 'hex', 'snow_cap', '#8ba7bf', '#5c7c96', '#466178', '#d9effc', 0.56, 0.18),
  makeRoad(37, 'Catur Kutub', 'Salju', 'checker', 'bollard', '#eaf5fc', '#5fa4cc', '#447999', '#ffffff', 0.44, 0.2),
  makeRoad(38, 'Jalur Aurora', 'Salju', 'runes', 'glow', '#2c5d87', '#5ce6c6', '#1c3c59', '#94ffea', 0.35, 0.38, '#1d8a7a'),
  makeRoad(39, 'Tundra Abu', 'Salju', 'pebble', 'snow_cap', '#9eaeb8', '#74848f', '#586773', '#eef7fc', 0.78, 0.06),
  makeRoad(40, 'Berlian Es', 'Salju', 'diamond', 'smooth', '#b5e3f7', '#6cbde3', '#498db0', '#f0fbff', 0.26, 0.36),
  makeRoad(41, 'Jembatan Frost', 'Salju', 'grate', 'rail', '#78a5c2', '#4a7491', '#35576e', '#d6f0ff', 0.42, 0.52),
  makeRoad(42, 'Panah Salju', 'Salju', 'chevron', 'snow_cap', '#488bb8', '#eaf6fc', '#2c5d80', '#ffffff', 0.48, 0.18),

  // === 43-50: SPESIAL / GABUNGAN ===
  makeRoad(43, 'Pelangi Rimba', 'Spesial', 'stripes', 'glow', '#3d9960', '#d98a3b', '#2e7ba8', '#ffe382', 0.45, 0.22, '#28523d'),
  makeRoad(44, 'Keramik Emas', 'Spesial', 'checker', 'bollard', '#f0d88b', '#b8762c', '#734a1f', '#fff3c4', 0.32, 0.65),
  makeRoad(45, 'Candi Nusantara', 'Spesial', 'strata', 'stepped', '#7a6857', '#4f4236', '#3d332a', '#d9a44a', 0.76, 0.12),
  makeRoad(46, 'Batu Rune Langit', 'Spesial', 'runes', 'glow', '#44628c', '#82d7ff', '#283d59', '#d1f3ff', 0.4, 0.42, '#2a5a8f'),
  makeRoad(47, 'Kristal Tri-Alam', 'Spesial', 'crystal', 'glow', '#3f9c73', '#d98045', '#52b8e8', '#ffffff', 0.26, 0.44, '#1e5b6e'),
  makeRoad(48, 'Rel Ekspres Emas', 'Spesial', 'chevron', 'rail', '#c99038', '#3e4752', '#2b323b', '#ffd573', 0.44, 0.62),
  makeRoad(49, 'Lantai Istana', 'Spesial', 'marble', 'arch', '#f2ece1', '#c7a467', '#8f7446', '#ffe7b3', 0.34, 0.35),
  makeRoad(50, 'Jalan Legenda', 'Spesial', 'diamond', 'glow', '#2d5c6b', '#f2b84b', '#1c3a45', '#ffea9c', 0.3, 0.6, '#7a5414'),
];

export function getRoadById(id: number): RoadModel {
  return ROAD_MODELS.find((r) => r.id === id) ?? ROAD_MODELS[0];
}

// Deterministic pseudo-random helper for canvas patterns
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawRoadPattern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  road: RoadModel
) {
  const rand = seeded(road.id * 997 + 13);
  ctx.fillStyle = road.topColor;
  ctx.fillRect(0, 0, w, h);

  switch (road.pattern) {
    case 'cobble': {
      ctx.strokeStyle = road.accentColor;
      ctx.lineWidth = 4;
      const rows = 4;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * 32;
        for (let c = -1; c < 5; c++) {
          const x = c * 64 + offset;
          const y = r * rh;
          ctx.fillStyle = rand() > 0.5 ? road.topColor : road.accentColor;
          ctx.globalAlpha = rand() > 0.45 ? 0.38 : 0.16;
          ctx.beginPath();
          ctx.roundRect(x + 4, y + 4, 56, rh - 8, 12);
          ctx.fill();
          ctx.globalAlpha = 0.7;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'planks': {
      const planks = 6;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? road.topColor : road.accentColor;
        ctx.globalAlpha = i % 2 === 0 ? 0.9 : 0.32;
        ctx.fillRect(0, i * ph + 2, w, ph - 4);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#24150b';
        ctx.fillRect(0, i * ph, w, 3);
        // Wood grain lines
        ctx.globalAlpha = 0.22;
        for (let g = 0; g < 3; g++) {
          ctx.fillRect(0, i * ph + 10 + g * 10, w, 2);
        }
        // Nails
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = road.trimColor;
        ctx.beginPath();
        ctx.arc(18, i * ph + ph / 2, 4, 0, Math.PI * 2);
        ctx.arc(w - 18, i * ph + ph / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'brick': {
      const rows = 4;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      ctx.fillStyle = road.accentColor;
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw / 2);
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = rand() > 0.3 ? road.topColor : road.trimColor;
          ctx.globalAlpha = rand() > 0.3 ? 0.92 : 0.45;
          ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'stripes': {
      const count = 8;
      const sw = w / count;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = i % 2 === 0 ? road.topColor : road.accentColor;
        ctx.fillRect(i * sw, 0, sw, h);
      }
      ctx.fillStyle = road.trimColor;
      ctx.fillRect(0, 10, w, 8);
      ctx.fillRect(0, h - 18, w, 8);
      break;
    }
    case 'checker': {
      const n = 4;
      const cell = w / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? road.topColor : road.accentColor;
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
      ctx.strokeStyle = road.trimColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.globalAlpha = 1;
      break;
    }
    case 'hex': {
      ctx.strokeStyle = road.trimColor;
      ctx.lineWidth = 3;
      const size = 34;
      for (let y = 0; y < h + size; y += size * 1.5) {
        const shift = Math.round(y / (size * 1.5)) % 2 === 0 ? 0 : size * 0.86;
        for (let x = -size; x < w + size; x += size * 1.72) {
          const cx = x + shift;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI / 3) * k + Math.PI / 6;
            const px = cx + Math.cos(ang) * (size * 0.78);
            const py = y + Math.sin(ang) * (size * 0.78);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = rand() > 0.45 ? road.topColor : road.accentColor;
          ctx.fill();
          ctx.globalAlpha = 0.55;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      break;
    }
    case 'chevron': {
      ctx.strokeStyle = road.accentColor;
      ctx.lineWidth = 24;
      for (let x = -w; x < w * 2; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 64, h / 2);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.strokeStyle = road.trimColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 8, w, h - 16);
      break;
    }
    case 'moss': {
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = i % 3 === 0 ? road.trimColor : road.accentColor;
        ctx.globalAlpha = 0.25 + rand() * 0.35;
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 8 + rand() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'crystal':
    case 'ice': {
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 === 0 ? road.trimColor : road.accentColor;
        ctx.globalAlpha = road.pattern === 'ice' ? 0.28 : 0.4;
        ctx.beginPath();
        const x = rand() * w;
        const y = rand() * h;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 40 + rand() * 45, y - 18 + rand() * 36);
        ctx.lineTo(x + 20 + rand() * 30, y + 36 + rand() * 35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(rand() * w, rand() * h);
        ctx.lineTo(rand() * w, rand() * h);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'weave': {
      const s = 32;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          const horiz = ((x / s + y / s) | 0) % 2 === 0;
          ctx.fillStyle = horiz ? road.topColor : road.accentColor;
          ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
          ctx.fillStyle = road.trimColor;
          ctx.globalAlpha = 0.3;
          if (horiz) ctx.fillRect(x + 2, y + s / 2 - 2, s - 4, 4);
          else ctx.fillRect(x + s / 2 - 2, y + 2, 4, s - 4);
          ctx.globalAlpha = 1;
        }
      }
      break;
    }
    case 'grate': {
      ctx.fillStyle = road.accentColor;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = road.topColor;
      for (let x = 0; x < w; x += 28) ctx.fillRect(x, 0, 12, h);
      for (let y = 0; y < h; y += 28) ctx.fillRect(0, y, w, 10);
      ctx.fillStyle = road.trimColor;
      ctx.fillRect(0, 6, w, 8);
      ctx.fillRect(0, h - 14, w, 8);
      break;
    }
    case 'strata': {
      for (let y = 0; y < h; y += 18) {
        ctx.fillStyle = y % 36 === 0 ? road.topColor : road.accentColor;
        ctx.globalAlpha = 0.65 + rand() * 0.25;
        ctx.fillRect(0, y, w, 16);
      }
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = road.trimColor;
      ctx.fillRect(0, 16, w, 4);
      ctx.fillRect(0, h - 22, w, 4);
      ctx.globalAlpha = 1;
      break;
    }
    case 'runes': {
      ctx.strokeStyle = road.accentColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeRect(28, 28, w - 56, h - 56);
      ctx.strokeStyle = road.trimColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
      ctx.moveTo(w / 2 - 70, h / 2);
      ctx.lineTo(w / 2 + 70, h / 2);
      ctx.moveTo(w / 2, h / 2 - 70);
      ctx.lineTo(w / 2, h / 2 + 70);
      ctx.stroke();
      ctx.fillStyle = road.accentColor;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pebble': {
      for (let i = 0; i < 85; i++) {
        ctx.fillStyle =
          i % 3 === 0 ? road.trimColor : i % 2 === 0 ? road.accentColor : road.topColor;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(
          rand() * w,
          rand() * h,
          7 + rand() * 14,
          6 + rand() * 10,
          rand() * Math.PI,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'marble': {
      ctx.strokeStyle = road.accentColor;
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < 8; i++) {
        ctx.lineWidth = 1.5 + rand() * 4;
        ctx.beginPath();
        let x = 0;
        let y = rand() * h;
        ctx.moveTo(x, y);
        while (x < w) {
          x += 32;
          y += (rand() - 0.5) * 44;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = road.trimColor;
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.globalAlpha = 1;
      break;
    }
    case 'diamond': {
      const s = 64;
      for (let y = 0; y < h; y += s) {
        for (let x = 0; x < w; x += s) {
          ctx.fillStyle = ((x + y) / s) % 2 === 0 ? road.accentColor : road.trimColor;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(x + s / 2, y + 6);
          ctx.lineTo(x + s - 6, y + s / 2);
          ctx.lineTo(x + s / 2, y + s - 6);
          ctx.lineTo(x + 6, y + s / 2);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'log': {
      const logs = 5;
      const lw = w / logs;
      for (let i = 0; i < logs; i++) {
        const grad = ctx.createLinearGradient(i * lw, 0, (i + 1) * lw, 0);
        grad.addColorStop(0, road.accentColor);
        grad.addColorStop(0.5, road.topColor);
        grad.addColorStop(1, road.accentColor);
        ctx.fillStyle = grad;
        ctx.fillRect(i * lw + 2, 0, lw - 4, h);
        ctx.fillStyle = road.trimColor;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(i * lw, 26, lw, 6);
        ctx.fillRect(i * lw, h - 32, lw, 6);
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'wave': {
      ctx.strokeStyle = road.accentColor;
      ctx.lineWidth = 10;
      ctx.globalAlpha = 0.4;
      for (let y = 16; y < h; y += 36) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const wy = y + Math.sin((x / w) * Math.PI * 4) * 9;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'slate': {
      ctx.strokeStyle = road.accentColor;
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const y = i * (h / 6);
        ctx.fillStyle = i % 2 === 0 ? road.topColor : road.accentColor;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(0, y, w, h / 6 - 3);
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(rand() * w, y);
        ctx.lineTo(rand() * w, y + h / 6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
  }
}

const topTexCache = new Map<number, THREE.CanvasTexture>();
const sideTexCache = new Map<number, THREE.CanvasTexture>();

export function getRoadTopTexture(road: RoadModel, maxAnisotropy = 4): THREE.CanvasTexture {
  const existing = topTexCache.get(road.id);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  drawRoadPattern(ctx, 256, 256, road);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  topTexCache.set(road.id, tex);
  return tex;
}

export function getRoadSideTexture(road: RoadModel, maxAnisotropy = 4): THREE.CanvasTexture {
  const existing = sideTexCache.get(road.id);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = seeded(road.id * 331 + 7);

  ctx.fillStyle = road.sideColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle strata / brick courses on the cliffside
  for (let r = 0; r < 6; r++) {
    const y = r * 42;
    ctx.fillStyle = r % 2 === 0 ? '#000000' : '#ffffff';
    ctx.globalAlpha = 0.06;
    ctx.fillRect(0, y, 256, 38);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(0, y, 256, 3);
    for (let c = 0; c < 4; c++) {
      const vx = c * 64 + (r % 2) * 32 + (rand() - 0.5) * 10;
      ctx.fillRect(vx, y, 3, 42);
    }
  }

  // Top overhanging lip matching trimColor
  ctx.globalAlpha = 1;
  ctx.fillStyle = road.trimColor;
  ctx.fillRect(0, 0, 256, 22);
  ctx.fillStyle = road.accentColor;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, 22, 256, 10);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  sideTexCache.set(road.id, tex);
  return tex;
}

export function drawRoadSwatchToCanvas(canvas: HTMLCanvasElement, road: RoadModel) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawRoadPattern(ctx, canvas.width, canvas.height, road);
  // Subtle top lip bar to show the edge trim color
  ctx.fillStyle = road.trimColor;
  ctx.fillRect(0, 0, canvas.width, 6);
  ctx.fillStyle = road.sideColor;
  ctx.fillRect(0, canvas.height - 10, canvas.width, 10);
}
