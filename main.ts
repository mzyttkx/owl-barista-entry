import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

// Brewed to Perfection: A Sleepy Owl Barista's First Latte Art.
// Square 1024x1024 PNG, at most 1 MiB: a tiny sleepy owl in a cafe
// apron, one eye half-shut, pouring steamed milk into a ceramic mug
// to reveal a hilariously crooked heart. Judged on character charm,
// the comedic payoff of the crooked heart, and visual clarity.
//
// Drawing notes: the frozen moment is the pour. The owl leans over
// an oversized mug, one wing tipping a milk pitcher, a thin white
// stream arcing down, and on the coffee surface a heart that leans
// drunkenly sideways - proud owl, crooked art. Sleepiness is told
// three ways: half-shut eye, ruffled head feathers, and floating
// "z" shapes. Warm cafe colours, big shapes, no assets, no fonts,
// no randomness, so every run writes identical bytes.

const SIZE = 1024;
type Colour = readonly [number, number, number];
const canvas = new Uint8Array(SIZE * SIZE * 3);

const C = {
  wallTop: [246, 224, 192] as Colour,
  wallLow: [238, 204, 164] as Colour,
  counter: [146, 96, 62] as Colour,
  counterTop: [176, 122, 80] as Colour,
  board: [62, 70, 66] as Colour,
  boardFrame: [120, 84, 54] as Colour,
  chalk: [240, 244, 238] as Colour,
  lamp: [250, 196, 92] as Colour,
  lampShade: [74, 96, 110] as Colour,
  owlBody: [150, 104, 72] as Colour,
  owlDark: [116, 78, 52] as Colour,
  owlBelly: [246, 228, 196] as Colour,
  faceDisc: [250, 238, 214] as Colour,
  ink: [38, 34, 40] as Colour,
  eyeWhite: [255, 255, 255] as Colour,
  beak: [244, 158, 60] as Colour,
  cheek: [248, 164, 150] as Colour,
  apron: [96, 140, 128] as Colour,
  apronDark: [72, 112, 102] as Colour,
  mug: [220, 84, 80] as Colour,
  mugDark: [186, 62, 60] as Colour,
  coffee: [110, 66, 38] as Colour,
  coffeeLight: [140, 92, 54] as Colour,
  milk: [255, 252, 246] as Colour,
  pitcher: [176, 184, 196] as Colour,
  pitcherDark: [134, 144, 160] as Colour,
  steam: [255, 255, 255] as Colour,
  zed: [120, 130, 170] as Colour,
  heart: [236, 92, 110] as Colour,
};

function plot(x: number, y: number, c: Colour): void {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const o = (y * SIZE + x) * 3;
  canvas[o] = c[0]; canvas[o + 1] = c[1]; canvas[o + 2] = c[2];
}
function rect(x0: number, y0: number, x1: number, y1: number, c: Colour): void {
  for (let y = Math.max(0, y0); y < Math.min(SIZE, y1); y++)
    for (let x = Math.max(0, x0); x < Math.min(SIZE, x1); x++) plot(x, y, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: Colour): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) plot(x, y, c);
    }
}
function circle(cx: number, cy: number, r: number, c: Colour): void {
  ellipse(cx, cy, r, r, c);
}
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: Colour): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = y0 + ((y1 - y0) * i) / steps;
    circle(Math.round(x), Math.round(y), w / 2, c);
  }
}
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: Colour): void {
  const minX = Math.floor(Math.min(x0, x1, x2)), maxX = Math.ceil(Math.max(x0, x1, x2));
  const minY = Math.floor(Math.min(y0, y1, y2)), maxY = Math.ceil(Math.max(y0, y1, y2));
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area;
      const b = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area;
      const d = 1 - a - b;
      if (a >= 0 && b >= 0 && d >= 0) plot(x, y, c);
    }
}
function heart(cx: number, cy: number, s: number, c: Colour, lean = 0): void {
  circle(cx - s * 0.45 + lean, cy - s * 0.25, s * 0.5, c);
  circle(cx + s * 0.45 + lean * 1.6, cy - s * 0.38, s * 0.42, c);
  triangle(cx - s * 0.92, cy, cx + s * 0.95 + lean, cy - s * 0.12, cx + lean * 2.2, cy + s * 1.05, c);
}
function zed(x: number, y: number, s: number, c: Colour): void {
  thickLine(x, y, x + s, y, s * 0.22, c);
  thickLine(x + s, y, x, y + s, s * 0.22, c);
  thickLine(x, y + s, x + s, y + s, s * 0.22, c);
}

// --- cafe backdrop ---
for (let y = 0; y < 780; y++) {
  const t = y / 780;
  const c: Colour = [
    Math.round(C.wallTop[0] + (C.wallLow[0] - C.wallTop[0]) * t),
    Math.round(C.wallTop[1] + (C.wallLow[1] - C.wallTop[1]) * t),
    Math.round(C.wallTop[2] + (C.wallLow[2] - C.wallTop[2]) * t),
  ];
  rect(0, y, SIZE, y + 1, c);
}
rect(0, 780, SIZE, SIZE, C.counter);
rect(0, 764, SIZE, 792, C.counterTop);

// menu board with chalk cup doodle (no lettering to misspell)
rect(70, 80, 350, 330, C.boardFrame);
rect(88, 98, 332, 312, C.board);
thickLine(140, 160, 260, 160, 7, C.chalk);
thickLine(140, 205, 285, 205, 7, C.chalk);
thickLine(140, 250, 235, 250, 7, C.chalk);
heart(282, 272, 20, C.chalk);

// hanging lamps
for (const lx of [560, 830]) {
  thickLine(lx, 0, lx, 96, 8, C.ink);
  triangle(lx - 74, 168, lx + 74, 168, lx, 92, C.lampShade);
  circle(lx, 182, 30, C.lamp);
  ellipse(lx, 196, 90, 26, [250, 226, 170]);
}

// --- owl body, leaning over the mug ---
ellipse(430, 590, 215, 265, C.owlBody);
ellipse(430, 650, 150, 195, C.owlBelly);
// belly feather scallops
for (const [x, y] of [[370, 600], [430, 585], [490, 600], [400, 660], [465, 660], [430, 720]] as const)
  ellipse(x, y, 26, 15, C.owlBody);
// apron over belly
triangle(330, 540, 530, 540, 565, 800, C.apron);
triangle(330, 540, 295, 800, 565, 800, C.apron);
rect(295, 772, 565, 800, C.apronDark);
heart(430, 665, 30, C.milk);
thickLine(345, 545, 430, 470, 16, C.apronDark);
thickLine(515, 545, 430, 470, 16, C.apronDark);
// feet on the counter
ellipse(350, 866, 58, 22, C.beak);
ellipse(505, 866, 58, 22, C.beak);
// left wing resting, right wing reaching to the pitcher
ellipse(238, 620, 62, 140, C.owlDark);
thickLine(590, 560, 712, 468, 72, C.owlBody);
ellipse(716, 462, 52, 38, C.owlDark);

// --- head: ruffled, one eye half-shut ---
circle(430, 330, 185, C.owlBody);
// ear tufts, one flopped
triangle(292, 238, 338, 128, 386, 222, C.owlDark);
triangle(478, 222, 540, 150, 566, 252, C.owlDark);
// ruffled crown feathers
for (const [x, y, r] of [[360, 168, 30], [430, 148, 34], [500, 168, 28]] as const)
  circle(x, y, r, C.owlDark);
// face disc
ellipse(430, 352, 148, 132, C.faceDisc);
// open eye (right, watching the pour)
ellipse(492, 338, 42, 48, C.eyeWhite);
circle(500, 352, 20, C.ink);
circle(507, 344, 6, C.milk);
// half-shut eye (left): lid line and lashes
ellipse(368, 338, 42, 48, C.eyeWhite);
circle(376, 356, 17, C.ink);
ellipse(368, 322, 46, 30, C.owlBody);
thickLine(326, 344, 410, 350, 10, C.ink);
thickLine(340, 352, 330, 368, 7, C.ink);
thickLine(396, 352, 406, 368, 7, C.ink);
// beak, small and determined
triangle(404, 392, 456, 392, 430, 438, C.beak);
// cheeks
ellipse(318, 412, 36, 22, C.cheek);
ellipse(542, 412, 36, 22, C.cheek);
// sleepy zzz drifting up-left
zed(196, 300, 34, C.zed);
zed(150, 232, 46, C.zed);
zed(96, 140, 60, C.zed);

// --- oversized mug on the counter ---
ellipse(712, 812, 205, 44, C.mugDark); // saucer shadow base
rect(540, 640, 884, 820, C.mug);
ellipse(712, 820, 172, 40, C.mug);
ellipse(712, 640, 172, 46, C.mugDark);
ellipse(712, 636, 156, 40, C.coffee);
ellipse(668, 628, 86, 24, C.coffeeLight);
// handle
for (let a = -70; a <= 70; a += 4) {
  const rad = (a * Math.PI) / 180;
  circle(Math.round(884 + Math.cos(rad) * 62), Math.round(728 + Math.sin(rad) * 78), 21, C.mug);
}
for (let a = -70; a <= 70; a += 4) {
  const rad = (a * Math.PI) / 180;
  circle(Math.round(884 + Math.cos(rad) * 62), Math.round(728 + Math.sin(rad) * 78), 11, C.wallLow);
}
// crooked heart in the milk foam, leaning hard right
heart(706, 620, 40, C.milk, 9);
circle(636, 646, 9, C.milk);
circle(782, 612, 7, C.milk);
// steam curls
for (const [x, y] of [[620, 560], [640, 516], [618, 472]] as const)
  ellipse(x, y, 17, 30, C.steam);
for (const [x, y] of [[806, 566], [826, 522]] as const)
  ellipse(x, y, 14, 26, C.steam);

// --- milk pitcher tipped above the mug, thin stream falling ---
triangle(648, 392, 792, 330, 820, 452, C.pitcher);
triangle(648, 392, 820, 452, 700, 500, C.pitcher);
ellipse(734, 388, 88, 30, C.pitcherDark);
ellipse(734, 384, 72, 22, C.milk);
thickLine(806, 356, 866, 420, 22, C.pitcherDark); // handle
// the pour: a wobbling white stream from spout to coffee
thickLine(664, 470, 690, 540, 13, C.milk);
thickLine(690, 540, 700, 606, 11, C.milk);
circle(700, 614, 10, C.milk);
// one proud little heart beside the mug
heart(928, 600, 24, C.heart);

// --- PNG encode (filter 0 scanlines, zlib deflate) ---
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 2;
const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
for (let y = 0; y < SIZE; y++) {
  raw[y * (1 + SIZE * 3)] = 0;
  Buffer.from(canvas.buffer, y * SIZE * 3, SIZE * 3).copy(raw, y * (1 + SIZE * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
if (png.length > 1048576) throw new Error(`PNG is ${png.length} bytes, cap is 1048576`);
const dest = process.env.OUTPUT_DIR ?? "/output";
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, "entry.png"), png);
console.log(`entry.png ${SIZE}x${SIZE}, ${png.length} bytes`);
