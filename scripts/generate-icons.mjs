/**
 * Generates PNG icons required by Tauri.
 * Uses only Node.js built-ins (Buffer + zlib) — zero extra dependencies.
 */
import { writeFileSync, mkdirSync } from "fs";
import { deflateSync } from "zlib";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(__dirname, "..", "src-tauri", "icons");
mkdirSync(iconsDir, { recursive: true });

// --- CRC32 ---
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([lenBuf, typeBytes, data, crcBuf]);
}

function buildPNG(size, draw) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = [];
  for (let y = 0; y < size; y++) {
    raw.push(0);
    for (let x = 0; x < size; x++) raw.push(...draw(x, y, size));
  }
  const idat = deflateSync(Buffer.from(raw));
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// Draw a simple red tomato icon
function tomato(x, y, size) {
  const cx = size * 0.5,
    cy = size * 0.58,
    r = size * 0.42;
  const stemCx = size * 0.5,
    stemTop = size * 0.05,
    stemBot = size * 0.28,
    stemW = size * 0.1;
  // Stem
  if (
    x >= stemCx - stemW &&
    x <= stemCx + stemW &&
    y >= stemTop &&
    y <= stemBot
  )
    return [45, 106, 79, 255];
  // Leaf
  const lx = size * 0.68, ly = size * 0.18, lrx = size * 0.16, lry = size * 0.09;
  if ((x - lx) ** 2 / lrx ** 2 + (y - ly) ** 2 / lry ** 2 <= 1)
    return [82, 183, 136, 255];
  // Body with soft edge
  const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
  if (dist < r - 1) return [224, 82, 82, 255];
  if (dist < r) return [224, 82, 82, Math.round((r - dist) * 255)];
  return [0, 0, 0, 0];
}

const sizes = [
  ["32x32.png", 32],
  ["128x128.png", 128],
  ["128x128@2x.png", 256],
  ["icon.png", 256],
];

for (const [name, size] of sizes) {
  writeFileSync(join(iconsDir, name), buildPNG(size, tomato));
  console.log(`✓ icons/${name} (${size}×${size})`);
}

// Minimal .ico (16x16 + 32x32) for Windows
function buildIco() {
  const sizes = [16, 32];
  const pngs = sizes.map((s) => buildPNG(s, tomato));
  const count = sizes.length;
  const headerSize = 6 + count * 16;
  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  let offset = headerSize;
  for (let i = 0; i < count; i++) {
    const s = sizes[i];
    const pngBuf = pngs[i];
    header.writeUInt8(s === 256 ? 0 : s, 6 + i * 16);
    header.writeUInt8(s === 256 ? 0 : s, 7 + i * 16);
    header.writeUInt8(0, 8 + i * 16);
    header.writeUInt8(0, 9 + i * 16);
    header.writeUInt16LE(1, 10 + i * 16);
    header.writeUInt16LE(32, 12 + i * 16);
    header.writeUInt32LE(pngBuf.length, 14 + i * 16);
    header.writeUInt32LE(offset, 18 + i * 16);
    offset += pngBuf.length;
  }
  return Buffer.concat([header, ...pngs]);
}

writeFileSync(join(iconsDir, "icon.ico"), buildIco());
console.log("✓ icons/icon.ico (16×16 + 32×32)");

// Placeholder .icns for macOS (just a PNG renamed — fine for Windows builds)
writeFileSync(join(iconsDir, "icon.icns"), buildPNG(256, tomato));
console.log("✓ icons/icon.icns");
