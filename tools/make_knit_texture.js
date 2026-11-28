"use strict";
// =============================================================================
// tools/make_knit_texture.js (T-029)
// Bakes the knitted play-mat bump map: assets/images/knit_normal.png, a seamless tile of 4 x 4
// stockinette stitches. Run from the repo root: node tools/make_knit_texture.js [preview.png]
// No dependencies (PNG written with Node's zlib).
//
// Model of stockinette (the smooth "V" side of ordinary knitting):
// - every stitch is a V made of two legs of yarn; the legs lean outward toward the top, are fat in
//   the middle, and dive behind the stitch above at their top end;
// - stitches sit in neat columns, each row overlapping the row below;
// - the yarn is two plies twisted together, so each leg shows diagonal twist grooves;
// - wool has fine fibres, a little irregular fuzz on top of the strands.
// Channels: R, G = surface normal x, y (0.5 = flat); B = shading: dark in the grooves between
// strands, with a small random shade per stitch so the knit does not look machine-perfect.
// =============================================================================
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SIZE = 256; // texels per side
const STITCHES = 4; // stitches across the tile
const ROWS = 4; // rows down the tile
const W = 1.0; // stitch width (stitch units; the game sets the real size)
const H = 0.72; // row height relative to the stitch width (real knitting is about 5:7)
const YARN = 0.19; // yarn radius at the fattest part of a leg
const PLY_PITCH = 0.16; // distance between twist grooves along a leg
const BUMP = 1.6; // how steep the strands look in the normal map

function hash(x, y, s = 0) {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}
// Smooth value noise for the wool fuzz (tiles with period p).
function noise(x, y, p) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    fx = x - xi,
    fy = y - yi;
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  const h = (i, j) => hash(((i % p) + p) % p, ((j % p) + p) % p, 9);
  const a = h(xi, yi),
    b = h(xi + 1, yi),
    c = h(xi, yi + 1),
    d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// The legs: for each stitch, a bottom point (centre, slightly below the row) and two top points.
const legs = [];
for (let r = 0; r < ROWS; r++)
  for (let c = 0; c < STITCHES; c++) {
    const wob = (hash(c, r, 1) - 0.5) * 0.06; // hand-knit unevenness
    // Each leg is a plump oval leaning out at the top: the two legs of a stitch nearly touch at
    // the bottom and open into a V, and neighbouring stitches sit side by side in columns.
    legs.push({ a: [(c + 0.39) * W + wob, (r - 0.12) * H], b: [(c + 0.16) * W + wob, (r + 1.08) * H], shade: hash(c, r, 2), side: -1 });
    legs.push({ a: [(c + 0.61) * W + wob, (r - 0.12) * H], b: [(c + 0.84) * W + wob, (r + 1.08) * H], shade: hash(c, r, 2), side: 1 });
  }
const TW = STITCHES * W,
  TH = ROWS * H;

// Height of the knit at (x, y) in stitch units, plus the shade of the strand on top.
function sample(x, y) {
  let best = 0,
    shade = 0.5;
  for (const leg of legs)
    for (let ox = -1; ox <= 1; ox++)
      for (let oy = -1; oy <= 1; oy++) {
        const ax = leg.a[0] + ox * TW,
          ay = leg.a[1] + oy * TH,
          bx = leg.b[0] + ox * TW,
          by = leg.b[1] + oy * TH;
        const abx = bx - ax,
          aby = by - ay,
          len2 = abx * abx + aby * aby,
          len = Math.sqrt(len2);
        let t = ((x - ax) * abx + (y - ay) * aby) / len2;
        if (t < -0.2 || t > 1.2) continue;
        t = Math.min(1, Math.max(0, t));
        const dx = x - (ax + abx * t),
          dy = y - (ay + aby * t);
        // Signed distance across the leg, for the twist.
        const across = (dx * -aby + dy * abx) / len;
        const dist = Math.hypot(dx, dy);
        // Fat in the middle, slimmer where the loop turns at each end.
        const rad = YARN * (0.7 + 0.3 * Math.sin(Math.PI * t));
        if (dist >= rad) continue;
        let h = Math.sqrt(1 - (dist * dist) / (rad * rad)) * rad;
        // The top of each leg dives behind the stitch above; the bottom tucks under slightly.
        h *= 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.6;
        h += (1 - t) * 0.02; // lower part of the V sits a little proud of the row above
        // Two-ply twist: grooves running diagonally around the strand.
        const along = t * len;
        const ply = Math.abs(Math.sin(Math.PI * (along / PLY_PITCH + (across / rad) * 1.6 * leg.side)));
        h *= 0.86 + 0.14 * Math.sqrt(ply);
        // Wool fuzz.
        h += (noise(x * 40, y * 40, Math.round(TW * 40)) - 0.5) * 0.008 + (noise(x * 90, y * 90, Math.round(TW * 90)) - 0.5) * 0.005;
        if (h > best) {
          best = h;
          shade = leg.shade;
        }
      }
  return { h: best, shade };
}

const height = new Float32Array(SIZE * SIZE),
  shades = new Float32Array(SIZE * SIZE);
for (let j = 0; j < SIZE; j++)
  for (let i = 0; i < SIZE; i++) {
    // 2 x 2 supersampling so strand edges are smooth.
    let h = 0,
      s = 0;
    for (const [sx, sy] of [
      [0.25, 0.25],
      [0.75, 0.25],
      [0.25, 0.75],
      [0.75, 0.75],
    ]) {
      const p = sample(((i + sx) / SIZE) * TW, ((j + sy) / SIZE) * TH);
      h += p.h / 4;
      s += p.shade / 4;
    }
    height[j * SIZE + i] = h;
    shades[j * SIZE + i] = s;
  }

const rgb = Buffer.alloc(SIZE * SIZE * 3);
const at = (i, j) => height[((j + SIZE) % SIZE) * SIZE + ((i + SIZE) % SIZE)];
const stepX = TW / SIZE,
  stepY = TH / SIZE;
for (let j = 0; j < SIZE; j++)
  for (let i = 0; i < SIZE; i++) {
    const gx = ((at(i + 1, j) - at(i - 1, j)) / (2 * stepX)) * BUMP;
    const gy = ((at(i, j + 1) - at(i, j - 1)) / (2 * stepY)) * BUMP;
    const n = [-gx, -gy, 1],
      l = Math.hypot(...n);
    const h = at(i, j) / YARN; // 0 in the gaps, about 1 on top of a strand
    // Grooves dark, strand tops full colour, plus up to +-6% per stitch.
    const occl = 0.45 + 0.55 * Math.min(1, Math.pow(Math.max(h, 0) / 0.85, 0.7));
    const shade = occl * (1 + (shades[j * SIZE + i] - 0.5) * 0.12);
    const o = (j * SIZE + i) * 3;
    rgb[o] = Math.round((n[0] / l) * 127.5 + 127.5);
    rgb[o + 1] = Math.round((n[1] / l) * 127.5 + 127.5);
    rgb[o + 2] = Math.round(Math.min(1, shade) * 255);
  }

function png(file, w, h, pixels, channels) {
  const crcTable = new Int32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c;
  });
  const crc = (buf) => {
    let c = -1;
    for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  head[9] = channels === 3 ? 2 : 0;
  const raw = Buffer.alloc((w * channels + 1) * h);
  for (let y = 0; y < h; y++) pixels.copy(raw, y * (w * channels + 1) + 1, y * w * channels, (y + 1) * w * channels);
  fs.writeFileSync(
    file,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", head),
      chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
const out = path.join(__dirname, "..", "assets", "images", "knit_normal.png");
png(out, SIZE, SIZE, rgb, 3);
console.log("Wrote " + out);

// Optional: a lit preview (green yarn, sun from the upper left) to judge the look as an image.
if (process.argv[2]) {
  const prev = Buffer.alloc(SIZE * 2 * SIZE * 2 * 3);
  const L = [-0.5, -0.6, 0.62],
    ll = Math.hypot(...L);
  for (let j = 0; j < SIZE * 2; j++)
    for (let i = 0; i < SIZE * 2; i++) {
      const o = ((j % SIZE) * SIZE + (i % SIZE)) * 3;
      const n = [(rgb[o] - 127.5) / 127.5, (rgb[o + 1] - 127.5) / 127.5];
      const nz = Math.sqrt(Math.max(0, 1 - n[0] * n[0] - n[1] * n[1]));
      const d = Math.max(0, (n[0] * L[0] + n[1] * L[1] + nz * L[2]) / ll);
      const s = (rgb[o + 2] / 255) * (0.35 + 0.8 * d);
      const q = (j * SIZE * 2 + i) * 3;
      prev[q] = Math.min(255, 0.33 * 255 * s * 1.2);
      prev[q + 1] = Math.min(255, 0.66 * 255 * s * 1.2);
      prev[q + 2] = Math.min(255, 0.27 * 255 * s * 1.2);
    }
  png(process.argv[2], SIZE * 2, SIZE * 2, prev, 3);
  console.log("Preview " + process.argv[2]);
}
