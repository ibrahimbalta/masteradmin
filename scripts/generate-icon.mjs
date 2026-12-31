import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// Pure-Node crisp icon generator for MasterAdmin (PNG + multi-size Windows ICO + macOS ICNS)

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeBmpDibForIco(size, rgba) {
  const headerSize = 40;
  const xorSize = size * size * 4;
  const andRowBytes = Math.ceil(size / 32) * 4;
  const andSize = andRowBytes * size;
  const buf = Buffer.alloc(headerSize + xorSize + andSize);

  buf.writeUInt32LE(headerSize, 0);
  buf.writeInt32LE(size, 4);
  buf.writeInt32LE(size * 2, 8); // ICO height = 2x
  buf.writeUInt16LE(1, 12); // planes
  buf.writeUInt16LE(32, 14); // 32bpp BGRA
  buf.writeUInt32LE(0, 16); // BI_RGB
  buf.writeUInt32LE(xorSize + andSize, 20);

  // Bottom-up BGRA pixels
  let offset = headerSize;
  for (let y = size - 1; y >= 0; y--) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      buf[offset++] = rgba[i + 2]; // B
      buf[offset++] = rgba[i + 1]; // G
      buf[offset++] = rgba[i];     // R
      buf[offset++] = rgba[i + 3]; // A
    }
  }
  return buf;
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.6 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized [-1, 1]
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;

      const dBg = sdRoundedBox(nx, ny, 0.90, 0.90, 0.36);
      const bgAlpha = clamp01(0.5 - dBg / aa);
      if (bgAlpha <= 0) continue;

      // Deep slate-navy background gradient
      const bgT = clamp01((nx + ny + 2) / 4);
      let r = lerp(15, 28, bgT);
      let g = lerp(23, 42, bgT);
      let b = lerp(42, 74, bgT);

      // Subtle inner border ring
      const dRing = Math.abs(dBg + 0.045) - 0.018;
      const ringAlpha = clamp01(0.5 - dRing / aa) * 0.45;
      r = lerp(r, 96, ringAlpha);
      g = lerp(g, 165, ringAlpha);
      b = lerp(b, 250, ringAlpha);

      // Crisp geometric "M" monogram with 4 strokes
      const stroke = 0.115;
      const d1 = sdSegment(nx, ny, -0.46, 0.42, -0.46, -0.36) - stroke;
      const d2 = sdSegment(nx, ny, -0.46, -0.36, 0.0, 0.16) - stroke;
      const d3 = sdSegment(nx, ny, 0.0, 0.16, 0.46, -0.36) - stroke;
      const d4 = sdSegment(nx, ny, 0.46, -0.36, 0.46, 0.42) - stroke;
      const dM = Math.min(d1, d2, d3, d4);
      const mAlpha = clamp01(0.5 - dM / aa);

      if (mAlpha > 0) {
        const mT = clamp01((nx + 0.6) / 1.2);
        const mr = lerp(59, 34, mT);
        const mg = lerp(130, 211, mT);
        const mb = lerp(246, 238, mT);
        r = lerp(r, mr, mAlpha);
        g = lerp(g, mg, mAlpha);
        b = lerp(b, mb, mAlpha);
      }

      // Small emerald active indicator dot at top-right
      const dDot = Math.hypot(nx - 0.56, ny + 0.56) - 0.11;
      const dotAlpha = clamp01(0.5 - dDot / aa);
      if (dotAlpha > 0) {
        r = lerp(r, 16, dotAlpha);
        g = lerp(g, 185, dotAlpha);
        b = lerp(b, 129, dotAlpha);
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(r);
      rgba[idx + 1] = Math.round(g);
      rgba[idx + 2] = Math.round(b);
      rgba[idx + 3] = Math.round(bgAlpha * 255);
    }
  }
  return rgba;
}

function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // icon type
  header.writeUInt16LE(entries.length, 4);

  const dirEntries = [];
  let dataOffset = 6 + entries.length * 16;

  for (const { size, data } of entries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(dataOffset, 12);
    dirEntries.push(entry);
    dataOffset += data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.data)]);
}

function buildIcns(entries) {
  const chunks = entries.map(({ type, data }) => {
    const header = Buffer.alloc(8);
    header.write(type, 0, 4, 'ascii');
    header.writeUInt32BE(data.length + 8, 4);
    return Buffer.concat([header, data]);
  });
  const totalSize = 8 + chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const fileHeader = Buffer.alloc(8);
  fileHeader.write('icns', 0, 4, 'ascii');
  fileHeader.writeUInt32BE(totalSize, 4);
  return Buffer.concat([fileHeader, ...chunks]);
}

mkdirSync('build', { recursive: true });

const png16 = encodePng(16, 16, renderIcon(16));
const png32 = encodePng(32, 32, renderIcon(32));
const png64 = encodePng(64, 64, renderIcon(64));
const png128 = encodePng(128, 128, renderIcon(128));
const png256 = encodePng(256, 256, renderIcon(256));
const png512 = encodePng(512, 512, renderIcon(512));
const png1024 = encodePng(1024, 1024, renderIcon(1024));

writeFileSync('build/icon.png', png512);

const icoSizes = [16, 32, 48, 64];
const icoEntries = icoSizes.map((s) => ({
  size: s,
  data: encodeBmpDibForIco(s, renderIcon(s)),
}));
icoEntries.push({ size: 256, data: png256 });

writeFileSync('build/icon.ico', buildIco(icoEntries));

const icnsEntries = [
  { type: 'icp4', data: png16 },
  { type: 'icp5', data: png32 },
  { type: 'ic11', data: png32 },
  { type: 'icp6', data: png64 },
  { type: 'ic12', data: png64 },
  { type: 'ic07', data: png128 },
  { type: 'ic13', data: png256 },
  { type: 'ic08', data: png256 },
  { type: 'ic14', data: png512 },
  { type: 'ic09', data: png512 },
  { type: 'ic10', data: png1024 },
];
writeFileSync('build/icon.icns', buildIcns(icnsEntries));

const androidMipmaps = [
  ['mipmap-mdpi', 48],
  ['mipmap-hdpi', 72],
  ['mipmap-xhdpi', 96],
  ['mipmap-xxhdpi', 144],
  ['mipmap-xxxhdpi', 192],
];

for (const [folder, size] of androidMipmaps) {
  const dir = `android/app/src/main/res/${folder}`;
  mkdirSync(dir, { recursive: true });
  const png = encodePng(size, size, renderIcon(size));
  writeFileSync(`${dir}/ic_launcher.png`, png);
  writeFileSync(`${dir}/ic_launcher_round.png`, png);
  writeFileSync(`${dir}/ic_launcher_foreground.png`, png);
}

console.log('Generated build/icon.png, build/icon.ico, build/icon.icns, and Android mipmap icons');
