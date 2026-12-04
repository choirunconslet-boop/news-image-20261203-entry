// news-image-20261203 — "Sum up 3 December's world news in one image".
// A program that draws a one-page newspaper front page for Thursday 3 December 2026
// (Node 22, standard library only, no network) and writes it to /output/entry.png.
// Every story below was reported on 3 December 2026 (AP, Reuters, AFP, ITV):
//   - Russian missile hits a Kyiv shopping centre (Obolon): 4 killed, 26 wounded
//   - Oil tanker explodes on a mine leaving the Strait of Hormuz
//   - Nepal declares 3,915 missing from August's floods legally dead
//   - Nvidia chief Jensen Huang testifies before the US Senate on China chip exports
//   - Bitcoin falls ~14% in a day, below $53,000
//   - Also: Denmark joins France's nuclear pact; South Korea's ex-first lady jailed;
//     Ethiopia votes to go presidential; Houthi debris hits a Riyadh tower.
// Run locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER = [246, 241, 231];
const INK = [25, 25, 25];
const RED = [179, 38, 30];
const BLUE = [29, 78, 137];
const TEAL = [14, 107, 92];
const GOLD = [176, 124, 0];
const GREY = [110, 105, 95];
const WHITE = [252, 250, 246];
const SKY = [38, 84, 138];
const ORANGE = [224, 110, 30];
const YELLOW = [240, 190, 60];

// ---- canvas (RGB) ----
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function set(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]!;
  px[o + 1] = c[1]!;
  px[o + 2] = c[2]!;
}

function rect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}

function hline(x: number, y: number, w: number, c: number[]): void {
  rect(x, y, w, 1, c);
}

function disc(cx: number, cy: number, r: number, c: number[]): void {
  for (let j = cy - r; j <= cy + r; j++) {
    for (let i = cx - r; i <= cx + r; i++) {
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) set(i, j, c);
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    set(x + 1, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minX = Math.max(0, Math.min(x0, x1, x2));
  const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
    (cx - bx) * (ay - by) - (ax - bx) * (cy - by);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = d(x0, y0, x1, y1, x, y);
      const b = d(x1, y1, x2, y2, x, y);
      const cc = d(x2, y2, x0, y0, x, y);
      if ((a >= 0 && b >= 0 && cc >= 0) || (a <= 0 && b <= 0 && cc <= 0)) set(x, y, c);
    }
  }
}

// Starburst: short thick rays from a centre (explosion).
function burst(cx: number, cy: number, r1: number, r2: number, rays: number, c: number[]): void {
  for (let k = 0; k < rays; k++) {
    const a = (k / rays) * Math.PI * 2;
    const r = k % 2 === 0 ? r2 : r1;
    line(cx, cy, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), c);
  }
  disc(cx, cy, Math.round(r1 * 0.45), c);
}

// ---- 5x7 bitmap font (rows as 5-bit values, bit 4 = leftmost) ----
const GLYPHS: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1e, 0x01, 0x01, 0x0e, 0x01, 0x01, 0x1e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x0e, 0x10, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x01, 0x0e],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x06, 0x04, 0, 0x04],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '+': [0, 0x04, 0x04, 0x0e, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '\u2022': [0, 0, 0x0c, 0x0c, 0x0c, 0, 0],
};
const BLANK = [0, 0, 0, 0, 0, 0, 0];

function glyph(ch: string): number[] {
  const up = ch.toUpperCase();
  if (up === '\u2019' || up === '\u2018') return GLYPHS["'"]!;
  if (up === '\u2014' || up === '\u2013') return GLYPHS['-']!;
  return GLYPHS[up] ?? BLANK;
}

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: number[]): void {
  let cx = x;
  for (const ch of s) {
    const g = glyph(ch);
    for (let r = 0; r < 7; r++) {
      const row = g[r]!;
      for (let col = 0; col < 5; col++) {
        if (row & (1 << (4 - col))) rect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (textWidth(t, scale) <= maxW) {
      cur = t;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, s: string, scale: number, maxW: number, c: number[], leading?: number): number {
  const lines = wrap(s, scale, maxW);
  const lh = 7 * scale + (leading ?? Math.max(2, scale));
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, scale, c));
  return y + lines.length * lh;
}

// ---- masthead ----
const title = 'THE WORLD IN ONE DAY';
drawText(Math.round((W - textWidth(title, 6)) / 2), 26, title, 6, INK);
const dateline = 'THURSDAY, 3 DECEMBER 2026';
drawText(Math.round((W - textWidth(dateline, 3)) / 2), 88, dateline, 3, RED);
rect(32, 124, W - 64, 3, INK);
rect(32, 131, W - 64, 1, INK);

// ---- lead story: Kyiv ----
const leadY = 148;
const leadH = 272;
rect(32, leadY, W - 64, leadH, WHITE);
rect(32, leadY, W - 64, 2, INK);
rect(32, leadY + leadH - 2, W - 64, 2, INK);
drawText(52, leadY + 18, 'KYIV, UKRAINE', 2, RED);
drawPara(52, leadY + 48, 'RUSSIAN MISSILE HITS KYIV MALL', 4, 540, INK);
drawPara(
  52,
  leadY + 48 + 2 * (7 * 4 + 4),
  'At least 4 killed, 26 wounded as a missile strikes a shopping centre in Obolon — the third straight day of attacks on the capital.',
  2,
  540,
  INK,
);
// lead illustration: skyline under attack
const ix = 628;
const iy = leadY + 16;
const iw = 344;
const ih = leadH - 32;
rect(ix, iy, iw, ih, SKY);
rect(ix, iy + ih - 70, 60, 70, INK);
rect(ix + 70, iy + ih - 100, 56, 100, INK);
rect(ix + 136, iy + ih - 84, 62, 84, INK);
rect(ix + 208, iy + ih - 118, 58, 118, INK);
rect(ix + 276, iy + ih - 64, 68, 64, INK);
for (let k = 0; k < 8; k++) {
  const wx = ix + 12 + k * 40;
  const wy = iy + ih - 70 + (k % 3) * 12;
  rect(wx, wy, 10, 12, YELLOW);
}
burst(ix + 236, iy + 52, 26, 52, 12, ORANGE);
burst(ix + 236, iy + 52, 14, 30, 8, YELLOW);
disc(ix + 236, iy + 52, 10, RED);
disc(ix + 120, iy + 40, 16, [200, 200, 195]);
disc(ix + 96, iy + 30, 11, [200, 200, 195]);
drawText(ix + 12, iy + ih - 26, 'KYIV MALL STRIKE', 2, WHITE);

// ---- four panels ----
interface Panel {
  kicker: string;
  color: number[];
  head: string;
  body: string;
  icon: (x: number, y: number) => void;
}
const panels: Panel[] = [
  {
    kicker: 'STRAIT OF HORMUZ',
    color: TEAL,
    head: 'TANKER HITS MINE, BURNS',
    body: 'An oil tanker explodes leaving the strait; Iran says it struck a mine on the southern route.',
    icon: (x, y) => {
      rect(x, y + 52, 92, 22, [60, 60, 60]);
      rect(x + 8, y + 34, 60, 18, [90, 90, 90]);
      rect(x + 20, y + 20, 8, 14, [90, 90, 90]);
      burst(x + 62, y + 26, 14, 28, 10, ORANGE);
      disc(x + 62, y + 26, 7, YELLOW);
      for (let k = 0; k < 5; k++) line(x + k * 20, y + 82, x + 10 + k * 20, y + 74, TEAL);
    },
  },
  {
    kicker: 'NEPAL',
    color: BLUE,
    head: '3,915 FLOOD MISSING DECLARED DEAD',
    body: "Kathmandu closes the books on August's floods; the death toll now stands at 5,366.",
    icon: (x, y) => {
      tri(x, y + 88, x + 46, y + 18, x + 92, y + 88, BLUE);
      tri(x + 30, y + 46, x + 46, y + 18, x + 62, y + 46, WHITE);
      for (let k = 0; k < 4; k++) line(x + 8 + k * 22, y + 8, x + 2 + k * 22, y + 20, TEAL);
      rect(x, y + 88, 92, 4, TEAL);
    },
  },
  {
    kicker: 'WASHINGTON',
    color: GOLD,
    head: 'NVIDIA CHIEF FACES SENATE ON CHINA CHIPS',
    body: 'Jensen Huang testifies on AI chip exports, denying restricted sales reached China.',
    icon: (x, y) => {
      rect(x + 18, y + 18, 56, 56, [30, 30, 30]);
      rect(x + 30, y + 30, 32, 32, [40, 160, 90]);
      drawText(x + 36, y + 40, 'AI', 2, WHITE);
      for (let k = 0; k < 4; k++) {
        rect(x + 24 + k * 14, y + 6, 4, 12, [30, 30, 30]);
        rect(x + 24 + k * 14, y + 74, 4, 12, [30, 30, 30]);
      }
    },
  },
  {
    kicker: 'MARKETS',
    color: RED,
    head: 'BITCOIN SLUMPS 14% IN A DAY',
    body: 'Crypto falls below $53,000; the global market value drops under $2 trillion.',
    icon: (x, y) => {
      disc(x + 46, y + 38, 32, GOLD);
      drawText(x + 30, y + 28, 'BTC', 2, WHITE);
      line(x + 4, y + 86, x + 30, y + 76, RED);
      line(x + 30, y + 76, x + 56, y + 82, RED);
      line(x + 56, y + 82, x + 86, y + 66, RED);
      line(x + 78, y + 66, x + 86, y + 66, RED);
      line(x + 86, y + 58, x + 86, y + 66, RED);
    },
  },
];

const px0 = 32;
const py0 = 436;
const pw = 472;
const ph = 232;
const gap = 16;
panels.forEach((p, i) => {
  const x = px0 + (i % 2) * (pw + gap);
  const y = py0 + Math.floor(i / 2) * (ph + gap);
  rect(x, y, pw, ph, WHITE);
  rect(x, y, pw, 2, INK);
  rect(x, y + ph - 2, pw, 2, INK);
  rect(x, y, 2, ph, INK);
  rect(x + pw - 2, y, 2, ph, INK);
  drawText(x + 16, y + 14, p.kicker, 2, p.color);
  p.icon(x + 16, y + 40);
  const tx = x + 124;
  const tw = pw - 140;
  const endY = drawPara(tx, y + 42, p.head, 3, tw, INK);
  drawPara(tx, endY + 10, p.body, 2, tw, [60, 58, 52]);
});

// ---- footer: also in the news + sources ----
const fy = 936;
rect(32, fy, W - 64, 3, INK);
drawPara(
  32,
  fy + 14,
  'ALSO: Denmark joins France\u2019s nuclear pact \u2022 South Korea\u2019s ex-first lady jailed for 5 years \u2022 Ethiopia votes to go presidential \u2022 Houthi debris hits Riyadh',
  2,
  W - 64,
  INK,
);
drawText(32, 996, 'SOURCES: AP, REUTERS, AFP, ITV', 2, GREY);

// ---- PNG encode (deterministic) ----
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: none
  Buffer.from(px.subarray(y * W * 3, (y + 1) * W * 3)).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
