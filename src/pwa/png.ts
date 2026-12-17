function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc);
  return out;
}

function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function storedDeflate(data: Uint8Array): Uint8Array {
  const blocks: number[] = [0x78, 0x01];
  let offset = 0;
  while (offset < data.length) {
    const size = Math.min(65535, data.length - offset);
    const last = offset + size >= data.length;
    const nlen = (~size) & 0xffff;
    blocks.push(last ? 0x01 : 0x00, size & 0xff, (size >> 8) & 0xff, nlen & 0xff, (nlen >> 8) & 0xff);
    for (let index = 0; index < size; index += 1) blocks.push(data[offset + index] ?? 0);
    offset += size;
  }
  const checksum = adler32(data);
  blocks.push((checksum >> 24) & 0xff, (checksum >> 16) & 0xff, (checksum >> 8) & 0xff, checksum & 0xff);
  return Uint8Array.from(blocks);
}

/** Uncompressed PNG so the build can emit install icons without a binary in git. */
export function boardIconPng(size: number): Uint8Array {
  const raw = new Uint8Array((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const cell = Math.floor((x / size) * 8) + Math.floor((y / size) * 8);
      const dark = cell % 2 === 0;
      const pixel = row + 1 + x * 4;
      raw[pixel] = dark ? 33 : 231;
      raw[pixel + 1] = dark ? 27 : 221;
      raw[pixel + 2] = dark ? 20 : 200;
      raw[pixel + 3] = 255;
    }
  }
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, size);
  view.setUint32(4, size);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [signature, chunk("IHDR", ihdr), chunk("IDAT", storedDeflate(raw)), chunk("IEND", new Uint8Array())];
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

export const WEB_MANIFEST = {
  name: "Multi Board Games",
  short_name: "Board Games",
  description: "Local board, puzzle, and arcade games.",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#e7ddc8",
  theme_color: "#171310",
  lang: "zh-Hant",
  icons: [
    { src: "./icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "./icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  ],
};
