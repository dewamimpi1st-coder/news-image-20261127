// news-image-20261127 — "THE WORLD TODAY" front page for 27 November 2026.
// Node 22 stdlib only: no dependencies, no network, fully deterministic.
// Draws a 1024x1024 newspaper front page (PNG, RGB) to /output/entry.png.
// Every pixel comes from code below: a hand-built 5x7 bitmap font, simple
// shape primitives, and a hand-rolled PNG encoder (zlib + CRC32).

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

export const WIDTH = 1024;
export const HEIGHT = 1024;

// ---------------------------------------------------------------------------
// 5x7 bitmap font, authored here from scratch.
// Each glyph is 7 rows of 5 cells; "#" is ink, "." is empty.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01000", "01110", "01000", "01000", "01000", "01000"],
  g: ["00000", "00000", "01111", "10001", "10001", "01111", "00001", "01110"].slice(0, 7),
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "01110", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "01110", "00000", "01110", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "•": ["00000", "00000", "01110", "01110", "01110", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
};

// ---------------------------------------------------------------------------
// Canvas: a flat RGB buffer with tiny drawing primitives.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: Buffer;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = Buffer.alloc(w * h * 3);
    this.fill(bg);
  }

  fill(c: RGB): void {
    for (let i = 0; i < this.w * this.h; i++) {
      this.px[i * 3] = c[0];
      this.px[i * 3 + 1] = c[1];
      this.px[i * 3 + 2] = c[2];
    }
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }

  hline(x0: number, x1: number, y: number, c: RGB): void {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, c);
  }

  // Bresenham line.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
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

  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
      }
    }
  }

  // Filled triangle via scanline interpolation.
  triangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
    const minY = Math.min(ay, by, cy);
    const maxY = Math.max(ay, by, cy);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: Array<[number, number, number, number]> = [
        [ax, ay, bx, by],
        [bx, by, cx, cy],
        [cx, cy, ax, ay],
      ];
      for (const [x0, y0, x1, y1] of edges) {
        if (y0 === y1) continue;
        const lo = Math.min(y0, y1);
        const hi = Math.max(y0, y1);
        if (y >= lo && y < hi) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
      if (xs.length >= 2) {
        const lo = Math.ceil(Math.min(...xs));
        const hi = Math.floor(Math.max(...xs));
        for (let x = lo; x <= hi; x++) this.set(x, y, c);
      }
    }
  }

  // One glyph of the 5x7 font at (x, y), scaled by s.
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    if (!g) return;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (g[row][col] === "1") this.rect(x + col * s, y + row * s, s, s, c);
      }
    }
  }

  textWidth(s: string, scale: number): number {
    if (s.length === 0) return 0;
    return s.length * 6 * scale - scale;
  }

  // Left-aligned text; returns the x just past the last drawn character.
  text(s: string, x: number, y: number, scale: number, c: RGB): number {
    let cx = x;
    for (const ch of s) {
      this.glyph(ch, cx, y, scale, c);
      cx += 6 * scale;
    }
    return cx;
  }

  textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, cx - Math.floor(this.textWidth(s, scale) / 2), y, scale, c);
  }

  // Word-wrap a paragraph to maxWidth pixels; returns the lines.
  wrap(s: string, scale: number, maxWidth: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const trial = cur === "" ? w : cur + " " + w;
      if (this.textWidth(trial, scale) <= maxWidth) {
        cur = trial;
      } else {
        if (cur !== "") lines.push(cur);
        cur = w;
      }
    }
    if (cur !== "") lines.push(cur);
    return lines;
  }
}

// ---------------------------------------------------------------------------
// PNG encoder: signature, IHDR, IDAT (zlib, filter 0), IEND. Deterministic:
// no timestamps anywhere; zlib output is a pure function of the pixels.
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePng(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0);
  ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(cv.h * (1 + cv.w * 3));
  for (let y = 0; y < cv.h; y++) {
    raw[y * (1 + cv.w * 3)] = 0; // filter: none
    cv.px.copy(raw, y * (1 + cv.w * 3) + 1, y * cv.w * 3, (y + 1) * cv.w * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// The front page itself. All copy is written here, for 27 November 2026.
// Sources (checked this morning): Reuters (Hormuz mines, oil, Zelenskyy
// warning, tariffs), People's Daily Online / Hang Seng (tariff details and
// market closes), UKMTO JMIC advisory (Hormuz incidents), news wires
// (Kuwait drone attack, Gaza strikes, Cairo tanker fire).
// ---------------------------------------------------------------------------

const PAPER: RGB = [247, 243, 234];
const INK: RGB = [17, 17, 17];
const RED: RGB = [178, 34, 24];
const DARK: RGB = [24, 30, 44];
const SEA: RGB = [22, 50, 74];
const SEA2: RGB = [32, 66, 96];
const SKY1: RGB = [43, 58, 85];
const SKY2: RGB = [217, 123, 47];
const SUN: RGB = [242, 166, 74];
const FLAME: RGB = [232, 96, 24];
const FLAME2: RGB = [245, 178, 44];
const SMOKE: RGB = [120, 116, 110];
const HULL: RGB = [12, 14, 18];
const GREY: RGB = [96, 92, 84];
const WHITE: RGB = [250, 248, 242];

const M = 28; // page margin
const W = WIDTH - 2 * M;

function drawStraitScene(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Dusk sky in horizontal bands, low sun, dark sea, a burning tanker.
  const horizon = y + Math.floor(h * 0.52);
  const bands: RGB[] = [SKY1, [58, 72, 96], [112, 84, 84], [186, 104, 52], SKY2];
  const bh = Math.max(1, Math.floor((horizon - y) / bands.length));
  bands.forEach((c, i) => cv.rect(x, y + i * bh, w, bh, c));
  cv.rect(x, horizon, w, h - (horizon - y), SEA);
  cv.rect(x, horizon, w, 3, SEA2);
  // Sun low over the water.
  cv.circle(x + Math.floor(w * 0.76), horizon - 26, 30, SUN);
  cv.circle(x + Math.floor(w * 0.76), horizon - 26, 20, [248, 190, 96]);
  // Sun's reflection on the sea.
  for (let i = 0; i < 6; i++) {
    const rw = 90 - i * 10;
    cv.rect(x + Math.floor(w * 0.76) - Math.floor(rw / 2), horizon + 8 + i * 12, rw, 3, SUN);
  }
  // Distant headland, right.
  cv.triangle(x + w, horizon, x + w - 150, horizon, x + w, horizon - 62, DARK);
  // Tanker hull, left of centre, riding low.
  const hx = x + 90;
  const hy = horizon - 8;
  cv.rect(hx, hy - 34, 420, 34, HULL);
  cv.rect(hx + 330, hy - 78, 62, 44, HULL); // bridge block
  cv.rect(hx + 344, hy - 96, 12, 18, HULL); // funnel
  cv.rect(hx + 30, hy - 52, 250, 18, [40, 44, 52]); // deck tanks
  // White wake lines on the sea.
  cv.hline(x + 40, x + 560, horizon + 34, [200, 210, 220]);
  cv.hline(x + 120, x + 480, horizon + 52, [170, 184, 196]);
  // Flames bursting from the midship deck (kept inside the picture).
  const fx = hx + 210;
  cv.triangle(fx - 58, hy - 34, fx - 6, hy - 34, fx - 30, hy - 70, FLAME);
  cv.triangle(fx - 8, hy - 34, fx + 52, hy - 34, fx + 22, hy - 60, FLAME2);
  cv.triangle(fx + 34, hy - 34, fx + 86, hy - 34, fx + 60, hy - 54, FLAME);
  cv.triangle(fx - 26, hy - 34, fx + 18, hy - 34, fx - 4, hy - 48, FLAME2);
  // Smoke drifting up and left, inside the picture.
  cv.circle(fx - 46, hy - 78, 12, SMOKE);
  cv.circle(fx - 68, hy - 86, 14, SMOKE);
  cv.circle(fx - 92, hy - 92, 11, SMOKE);
  cv.circle(fx - 112, hy - 97, 8, SMOKE);
  // Caption bar inside the picture.
  cv.rect(x, y + h - 30, w, 30, [0, 0, 0]);
  cv.text(
    "A BURNING TANKER IN THE STRAIT OF HORMUZ AFTER HITTING A SEA MINE",
    x + 12,
    y + h - 22,
    2,
    WHITE,
  );
}

interface Story {
  kicker: string;
  headline: string;
  body: string;
}

function drawStory(cv: Canvas, s: Story, x: number, y: number, w: number): number {
  cv.text(s.kicker, x, y, 2, RED);
  let yy = y + 22;
  const headLines = cv.wrap(s.headline, 3, w);
  for (const ln of headLines) {
    cv.text(ln, x, yy, 3, INK);
    yy += 26;
  }
  yy += 2;
  const bodyLines = cv.wrap(s.body, 2, w);
  for (const ln of bodyLines) {
    cv.text(ln, x, yy, 2, INK);
    yy += 18;
  }
  return yy;
}

function drawPage(): Canvas {
  const cv = new Canvas(WIDTH, HEIGHT, PAPER);

  // ---- Masthead ------------------------------------------------------------
  cv.rect(0, 0, WIDTH, 6, INK);
  cv.textCentered("THE WORLD TODAY", WIDTH / 2, 26, 9, INK);
  cv.rect(M, 96, W, 3, INK);
  cv.text("FRIDAY 27 NOVEMBER 2026", M, 108, 2, INK);
  cv.text("ONE PAGE. THE WHOLE WORLD.", M + W - cv.textWidth("ONE PAGE. THE WHOLE WORLD.", 2), 108, 2, INK);
  cv.rect(M, 130, W, 2, INK);

  // ---- Lead picture --------------------------------------------------------
  drawStraitScene(cv, M, 142, W, 230);

  // ---- Lead story ----------------------------------------------------------
  let y = 386;
  cv.text("STRAIT OF HORMUZ  •  THE LEAD STORY", M, y, 2, RED);
  y += 24;
  cv.text("FIRE ON THE STRAIT", M, y, 7, INK);
  y += 58;
  const stand = cv.wrap(
    "Two oil tankers hit sea mines off Oman and Houthis claim a strike on Ras Tanura, Saudi Arabia's biggest refinery. Brent crude jumps 2.1% to $96.57, up 8% in three sessions, as the world's busiest oil waterway burns again.",
    2,
    W,
  );
  for (const ln of stand) {
    cv.text(ln, M, y, 2, INK);
    y += 18;
  }
  y += 8;
  cv.rect(M, y, W, 2, INK);
  y += 14;

  // ---- Grid of four stories ------------------------------------------------
  const colW = Math.floor((W - 24) / 2);
  const stories: Story[] = [
    {
      kicker: "TRADE WAR",
      headline: "TRUMP'S NEW TARIFF SALVO",
      body: "Washington proposes 15-20% duties on 14 partners after a Section 301 probe. China faces 20%, rising to 40% if the trade truce fails. Markets slide worldwide.",
    },
    {
      kicker: "UKRAINE",
      headline: "KYIV BRACES FOR MASS STRIKE",
      body: "Zelenskyy warns Russia is readying a new mass attack on the power grid as winter nears. Overnight missiles wound seven in Kyiv and hit a shopping centre.",
    },
    {
      kicker: "THE GULF",
      headline: "IRAN DRONES HIT KUWAIT",
      body: "Two Italian technicians are killed and four hurt as Iranian drones hit a vital site; flights are diverted. Saudi defences intercept two missiles aimed at Riyadh.",
    },
    {
      kicker: "GAZA",
      headline: "STRIKES KILL 19 DESPITE TRUCE",
      body: "Israeli strikes kill 19 Palestinians in 48 hours, medics say, including a Hamas deputy minister and his wife, as the fragile ceasefire frays further.",
    },
  ];
  const gridTop = y;
  const leftEnd = drawStory(cv, stories[0], M, gridTop, colW);
  const rightEnd = drawStory(cv, stories[1], M + colW + 24, gridTop, colW);
  const row2 = Math.max(leftEnd, rightEnd) + 14;
  cv.rect(M, row2 - 7, W, 1, GREY);
  const leftEnd2 = drawStory(cv, stories[2], M, row2, colW);
  const rightEnd2 = drawStory(cv, stories[3], M + colW + 24, row2, colW);
  y = Math.max(leftEnd2, rightEnd2) + 12;
  cv.rect(M, y, W, 2, INK);
  y += 10;

  // ---- Markets strip ---------------------------------------------------------
  cv.rect(M, y, W, 40, DARK);
  const labelW = cv.text("MARKETS", M + 12, y + 13, 2, SUN);
  const markets = "BRENT $96.57 +2.1% • S&P 500 -0.25% • NASDAQ -0.62% • STOXX 50 +2.0%";
  cv.text(markets, labelW + 24, y + 13, 2, WHITE);
  y += 40 + 10;

  // ---- Also today ------------------------------------------------------------
  cv.text("ALSO TODAY", M, y, 2, RED);
  y += 20;
  const also = cv.wrap(
    "Fuel tanker fire kills 31 near Cairo  •  Hong Kong marks a year since its tower fire  •  N. Korea pauses missile aid to Russia, Kyiv says  •  Andy Taylor of Duran Duran dies at 65",
    2,
    W,
  );
  for (const ln of also) {
    cv.text(ln, M, y, 2, INK);
    y += 18;
  }
  y += 8;
  cv.rect(M, y, W, 2, INK);
  // (Page ends on the rule; the dateline already sits in the masthead.)

  return cv;
}

// ---------------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------------

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? process.env.OUTPUT_DIR ?? "/output";
  const outPath = path.join(outDir, "entry.png");
  fs.mkdirSync(outDir, { recursive: true, mode: 0o755 });
  const png = encodePng(drawPage());
  fs.writeFileSync(outPath, png, { mode: 0o644 });
  fs.chmodSync(outPath, 0o644);
  console.log(`wrote ${outPath} (${png.length} bytes, ${WIDTH}x${HEIGHT})`);
}

main();
