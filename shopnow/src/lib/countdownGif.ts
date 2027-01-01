/**
 * Pure TypeScript GIF89a animated countdown generator for Noweste email campaigns.
 * Renders a crisp, SHEIN-inspired commercial countdown banner (DD : HH : MM : SS)
 * with zero native dependencies so it works reliably in serverless/Node runtimes
 * and across Gmail, Apple Mail, Outlook, and mobile email clients.
 *
 * - Plays up to 60 real 1-second frames without looping backwards.
 * - Outlook Desktop (which displays only frame 1) renders the exact remaining time at open.
 * - Expired/inactive campaigns render a clean static "KAMPANJEN ÄR AVSLUTAD" frame.
 */

const WIDTH = 540;
const HEIGHT = 78;

// 16-color palette (index 0..15) for clean crisp typography + anti-aliasing
const PALETTE: ReadonlyArray<[number, number, number]> = [
  [255, 255, 255], // 0: pure white background
  [247, 247, 247], // 1: subtle stone surface (#f7f7f7)
  [230, 230, 230], // 2: crisp hairline border (#e6e6e6)
  [200, 200, 200], // 3: mid-light gray (AA / divider)
  [153, 153, 153], // 4: muted gray (#999999)
  [118, 118, 118], // 5: secondary text (#767676)
  [68, 68, 68],    // 6: dark gray AA (#444444)
  [34, 34, 34],    // 7: primary dark ink (#222222)
  [17, 17, 17],    // 8: jet black tile (#111111)
  [250, 99, 56],   // 9: Noweste coral accent (#fa6338)
  [255, 244, 240], // 10: soft coral tint (#fff4f0)
  [244, 198, 184], // 11: coral hairline border
  [217, 33, 33],   // 12: urgent red (< 1h remaining)
  [253, 242, 242], // 13: soft urgent tint
  [235, 196, 196], // 14: soft urgent border
  [90, 90, 90],    // 15: subtle dark label
];

// Clean 5x7 uppercase bitmap glyphs (for crisp uppercase labels at scale 1 or 2)
const FONT_5X7: Record<string, readonly string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["01110", "10001", "00001", "00110", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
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
  Å: ["00100", "01110", "10001", "11111", "10001", "10001", "10001"],
  Ä: ["01010", "01110", "10001", "11111", "10001", "10001", "10001"],
  Ö: ["01010", "01110", "10001", "10001", "10001", "10001", "01110"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00100", "00100"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// High-resolution crisp 11x16 geometric bold digits for the countdown tiles
const BIG_DIGITS_11X16: Record<string, readonly string[]> = {
  "0": [
    "00011111000",
    "00111111100",
    "01110001110",
    "01100000110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01100000110",
    "01110001110",
    "00111111100",
    "00011111000",
  ],
  "1": [
    "00001110000",
    "00011110000",
    "00111110000",
    "01110110000",
    "01100110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "01111111110",
    "01111111110",
  ],
  "2": [
    "00111111000",
    "01111111100",
    "11100001110",
    "11000000110",
    "00000000110",
    "00000001110",
    "00000011100",
    "00000111000",
    "00011110000",
    "00111000000",
    "01110000000",
    "11100000000",
    "11000000000",
    "11000000000",
    "11111111110",
    "11111111110",
  ],
  "3": [
    "00111111000",
    "01111111100",
    "11100001110",
    "00000000110",
    "00000000110",
    "00000001110",
    "00011111100",
    "00011111100",
    "00000001110",
    "00000000111",
    "00000000011",
    "00000000011",
    "11000000111",
    "11100001110",
    "01111111100",
    "00111111000",
  ],
  "4": [
    "00000011100",
    "00000111100",
    "00001111100",
    "00011101100",
    "00111001100",
    "01110001100",
    "11100001100",
    "11000001100",
    "11000001100",
    "11111111111",
    "11111111111",
    "00000001100",
    "00000001100",
    "00000001100",
    "00000001100",
    "00000001100",
  ],
  "5": [
    "01111111110",
    "01111111110",
    "01100000000",
    "01100000000",
    "01100000000",
    "01111111000",
    "01111111100",
    "00000001110",
    "00000000111",
    "00000000011",
    "00000000011",
    "00000000111",
    "11000000110",
    "11100001110",
    "01111111100",
    "00111111000",
  ],
  "6": [
    "00011111100",
    "00111111110",
    "01110000110",
    "11100000000",
    "11000000000",
    "11000000000",
    "11011111000",
    "11111111100",
    "11100001110",
    "11000000111",
    "11000000011",
    "11000000011",
    "11100000111",
    "01110001110",
    "00111111100",
    "00011111000",
  ],
  "7": [
    "11111111110",
    "11111111110",
    "00000001110",
    "00000001100",
    "00000011100",
    "00000011000",
    "00000111000",
    "00000110000",
    "00001110000",
    "00001100000",
    "00011100000",
    "00011000000",
    "00011000000",
    "00111000000",
    "00110000000",
    "00110000000",
  ],
  "8": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
    "01110001110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11100000111",
    "01110001110",
    "00111111100",
    "00011111000",
  ],
  "9": [
    "00011111000",
    "00111111100",
    "01110001110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11100000111",
    "01110001111",
    "00111111111",
    "00011111011",
    "00000000011",
    "00000000111",
    "00000001110",
    "01100011100",
    "01111111000",
    "00111110000",
  ],
};

function createCanvas(fillColor: number): Uint8Array {
  const buf = new Uint8Array(WIDTH * HEIGHT);
  buf.fill(fillColor);
  return buf;
}

function setPixel(buf: Uint8Array, x: number, y: number, color: number): void {
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
  buf[y * WIDTH + x] = color;
}

function fillRect(
  buf: Uint8Array,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number
): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(WIDTH, Math.floor(x + w));
  const y1 = Math.min(HEIGHT, Math.floor(y + h));
  for (let py = y0; py < y1; py++) {
    const row = py * WIDTH;
    for (let px = x0; px < x1; px++) {
      buf[row + px] = color;
    }
  }
}

function strokeRect(
  buf: Uint8Array,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number
): void {
  fillRect(buf, x, y, w, 1, color);
  fillRect(buf, x, y + h - 1, w, 1, color);
  fillRect(buf, x, y, 1, h, color);
  fillRect(buf, x + w - 1, y, 1, h, color);
}

function drawText5x7(
  buf: Uint8Array,
  text: string,
  x: number,
  y: number,
  color: number,
  scale = 1,
  letterSpacing = 1
): void {
  const upper = text.toUpperCase();
  let cursorX = Math.floor(x);
  const startY = Math.floor(y);
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i];
    const glyph = FONT_5X7[ch] ?? FONT_5X7[" "];
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] === "1") {
          fillRect(
            buf,
            cursorX + col * scale,
            startY + row * scale,
            scale,
            scale,
            color
          );
        }
      }
    }
    cursorX += 5 * scale + letterSpacing;
  }
}

function measureText5x7(text: string, scale = 1, letterSpacing = 1): number {
  if (!text.length) return 0;
  return text.length * (5 * scale) + (text.length - 1) * letterSpacing;
}

function drawBigDigit(
  buf: Uint8Array,
  digit: string,
  x: number,
  y: number,
  color: number
): void {
  const glyph = BIG_DIGITS_11X16[digit] ?? BIG_DIGITS_11X16["0"];
  for (let row = 0; row < glyph.length; row++) {
    const line = glyph[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === "1") {
        setPixel(buf, x + col, y + row, color);
      }
    }
  }
}

function drawSmallClockIcon(
  buf: Uint8Array,
  cx: number,
  cy: number,
  color: number
): void {
  // Minimal 13x13 outline clock icon (crisp, non-decorative functional indicator)
  const r = 6;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist >= r - 0.8 && dist <= r + 0.5) {
        setPixel(buf, cx + dx, cy + dy, color);
      }
    }
  }
  // Clock hands (12 o'clock and 3 o'clock)
  fillRect(buf, cx, cy - 3, 1, 4, color);
  fillRect(buf, cx, cy, 4, 1, color);
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * Splits a remaining duration in seconds into days, hours, minutes, seconds.
 * Clamps negative durations safely to 0.
 */
export function splitRemainingSeconds(totalSeconds: number): CountdownParts {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return { days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return String(Math.min(99, Math.max(0, Math.floor(n)))).padStart(2, "0");
}

function renderActiveFrame(
  remainingSeconds: number,
  label: string
): Uint8Array {
  const isUrgent = remainingSeconds < 3600;
  const bg = isUrgent ? 13 : 1; // Soft urgent tint or clean #f7f7f7
  const border = isUrgent ? 14 : 2;
  const accent = isUrgent ? 12 : 9; // Red <1h, Noweste coral otherwise
  const tileBg = 8; // Jet black #111111
  const tileText = 0; // Crisp white

  const buf = createCanvas(bg);
  strokeRect(buf, 0, 0, WIDTH, HEIGHT, border);
  // Crisp 3px left accent bar (classic SHEIN flash-deal strip)
  fillRect(buf, 0, 0, 3, HEIGHT, accent);

  // Left side: functional clock icon + campaign countdown label
  drawSmallClockIcon(buf, 24, 30, accent);
  const cleanLabel = (label || "ERBJUDANDET GÄLLER I").slice(0, 22);
  drawText5x7(buf, cleanLabel, 38, 27, 7, 1, 1);

  const subLabel = isUrgent ? "SLUTAR SNART" : "BEGRÄNSAD KAMPANJTID";
  drawText5x7(buf, subLabel, 38, 43, 5, 1, 1);

  // Right side: 4 crisp dark digit tiles [DD] : [HH] : [MM] : [SS]
  const parts = splitRemainingSeconds(remainingSeconds);
  const units: Array<{ value: string; caption: string }> = [
    { value: pad2(parts.days), caption: "DAG" },
    { value: pad2(parts.hours), caption: "TIM" },
    { value: pad2(parts.minutes), caption: "MIN" },
    { value: pad2(parts.seconds), caption: "SEK" },
  ];

  const tileW = 46;
  const tileH = 34;
  const gap = 16;
  const totalTilesWidth = 4 * tileW + 3 * gap; // 232px
  const startX = WIDTH - totalTilesWidth - 20;
  const tileY = 14;

  units.forEach((unit, idx) => {
    const tx = startX + idx * (tileW + gap);
    // Crisp dark rectangular tile (flat, SHEIN style)
    fillRect(buf, tx, tileY, tileW, tileH, tileBg);

    // Subtle 1px horizontal split line across tile center for mechanical timer feel
    fillRect(buf, tx + 1, tileY + Math.floor(tileH / 2), tileW - 2, 1, 7);

    // Two 11x16 digits centered inside tile
    const digitsWidth = 11 * 2 + 4; // 26px
    const dx = tx + Math.floor((tileW - digitsWidth) / 2);
    const dy = tileY + Math.floor((tileH - 16) / 2);
    drawBigDigit(buf, unit.value[0], dx, dy, tileText);
    drawBigDigit(buf, unit.value[1], dx + 15, dy, tileText);

    // Unit caption centered beneath tile
    const capW = measureText5x7(unit.caption, 1, 1);
    drawText5x7(
      buf,
      unit.caption,
      tx + Math.floor((tileW - capW) / 2),
      tileY + tileH + 7,
      5,
      1,
      1
    );

    // Crisp colon separator between tiles
    if (idx < units.length - 1) {
      const cx = tx + tileW + Math.floor(gap / 2) - 1;
      fillRect(buf, cx, tileY + 10, 3, 3, accent);
      fillRect(buf, cx, tileY + 21, 3, 3, accent);
    }
  });

  return buf;
}

function renderExpiredFrame(): Uint8Array {
  const buf = createCanvas(1); // Neutral #f7f7f7
  strokeRect(buf, 0, 0, WIDTH, HEIGHT, 2);
  fillRect(buf, 0, 0, 3, HEIGHT, 5); // Muted neutral left rule

  const headline = "KAMPANJEN ÄR AVSLUTAD";
  const subline = "ERBJUDANDET HAR LÖPT UT - SE AKTUELLA ERBJUDANDEN HOS NOWESTE";

  const hw = measureText5x7(headline, 2, 2);
  drawText5x7(buf, headline, Math.floor((WIDTH - hw) / 2), 20, 7, 2, 2);

  const sw = measureText5x7(subline, 1, 1);
  drawText5x7(buf, subline, Math.floor((WIDTH - sw) / 2), 48, 5, 1, 1);

  return buf;
}

// ---------------------------------------------------------------------------
// Minimal, standards-compliant GIF89a + LZW encoder (4-bit palette = 16 colors)
// ---------------------------------------------------------------------------

function lzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let nextCode = eoiCode + 1;
  let codeSize = minCodeSize + 1;

  // Trie stored as flat Int32Array: up to 4096 nodes * 16 children
  const maxCodes = 4096;
  const tableSize = maxCodes * 16;
  const table = new Int32Array(tableSize);
  table.fill(-1);

  const out: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;

  const emitCode = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      out.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  emitCode(clearCode);

  if (indices.length > 0) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i] & 0x0f;
      const slot = prefix * 16 + k;
      const child = table[slot];
      if (child !== -1) {
        prefix = child;
      } else {
        emitCode(prefix);
        if (nextCode < maxCodes) {
          table[slot] = nextCode;
          nextCode += 1;
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize += 1;
          }
        } else {
          emitCode(clearCode);
          table.fill(-1);
          nextCode = eoiCode + 1;
          codeSize = minCodeSize + 1;
        }
        prefix = k;
      }
    }
    emitCode(prefix);
  }

  emitCode(eoiCode);
  if (bitCount > 0) {
    out.push(bitBuf & 0xff);
  }

  // Pack into GIF sub-blocks (max 255 bytes each) + block terminator (0x00)
  const blocks: number[] = [minCodeSize];
  let offset = 0;
  while (offset < out.length) {
    const chunkLen = Math.min(255, out.length - offset);
    blocks.push(chunkLen);
    for (let j = 0; j < chunkLen; j++) {
      blocks.push(out[offset + j]);
    }
    offset += chunkLen;
  }
  blocks.push(0x00);
  return Uint8Array.from(blocks);
}

function pushUint16LE(arr: number[], value: number): void {
  arr.push(value & 0xff, (value >> 8) & 0xff);
}

interface DirtyRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function computeDirtyRect(prev: Uint8Array, next: Uint8Array): DirtyRect | null {
  let minX = WIDTH;
  let minY = HEIGHT;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < HEIGHT; y++) {
    const row = y * WIDTH;
    for (let x = 0; x < WIDTH; x++) {
      if (prev[row + x] !== next[row + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function extractSubRect(buf: Uint8Array, rect: DirtyRect): Uint8Array {
  const sub = new Uint8Array(rect.w * rect.h);
  for (let row = 0; row < rect.h; row++) {
    const srcOffset = (rect.y + row) * WIDTH + rect.x;
    sub.set(buf.subarray(srcOffset, srcOffset + rect.w), row * rect.w);
  }
  return sub;
}

function encodeGifFrames(frames: readonly Uint8Array[], delayCs = 100): Buffer {
  const bytes: number[] = [];

  // Header: GIF89a
  bytes.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  // Logical Screen Descriptor
  pushUint16LE(bytes, WIDTH);
  pushUint16LE(bytes, HEIGHT);
  // Packed: Global Color Table = 1, Color Resolution = 7 (bits 4-6), Sort = 0, Size of GCT = 3 (2^(3+1) = 16 colors)
  bytes.push(0b11110011);
  bytes.push(0); // Background color index
  bytes.push(0); // Pixel aspect ratio

  // Global Color Table (16 * 3 = 48 bytes)
  for (let i = 0; i < 16; i++) {
    const rgb = PALETTE[i] ?? [255, 255, 255];
    bytes.push(rgb[0], rgb[1], rgb[2]);
  }

  // Note: We intentionally omit the infinite-loop NETSCAPE2.0 extension so a 60s
  // countdown plays forward accurately for 60 real seconds without jumping backwards.

  let prevFrame: Uint8Array | null = null;

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    let rect: DirtyRect = { x: 0, y: 0, w: WIDTH, h: HEIGHT };
    let pixels = frame;

    if (prevFrame) {
      const dirty = computeDirtyRect(prevFrame, frame);
      if (!dirty) {
        // Identical frame — encode 1x1 no-op pixel to preserve timing
        rect = { x: 0, y: 0, w: 1, h: 1 };
        pixels = Uint8Array.from([frame[0]]);
      } else {
        rect = dirty;
        pixels = extractSubRect(frame, dirty);
      }
    }

    // Graphic Control Extension (8 bytes)
    bytes.push(0x21, 0xf9, 0x04);
    // Disposal = 1 (do not dispose, keep previous canvas under dirty sub-rect)
    bytes.push(0x04);
    pushUint16LE(bytes, frames.length > 1 ? delayCs : 0);
    bytes.push(0x00); // No transparent color index
    bytes.push(0x00); // Block terminator

    // Image Descriptor (10 bytes)
    bytes.push(0x2c);
    pushUint16LE(bytes, rect.x);
    pushUint16LE(bytes, rect.y);
    pushUint16LE(bytes, rect.w);
    pushUint16LE(bytes, rect.h);
    bytes.push(0x00); // No local color table, not interlaced

    // Image Data (LZW minCodeSize = 4 for 16-color palette)
    const compressed = lzwEncode(pixels, 4);
    for (let j = 0; j < compressed.length; j++) {
      bytes.push(compressed[j]);
    }

    prevFrame = frame;
  }

  // GIF Trailer
  bytes.push(0x3b);
  return Buffer.from(bytes);
}

export interface GenerateCountdownGifOptions {
  expiresAtIso?: string | null;
  isExpiredOrInactive?: boolean;
  label?: string | null;
  nowMs?: number;
  frameCount?: number;
}

export interface GeneratedCountdownGif {
  buffer: Buffer;
  expired: boolean;
  remainingSeconds: number;
  framesRendered: number;
}

/**
 * Generates a live animated GIF89a countdown timer based on the campaign's
 * real expiration time (`expiresAtIso`).
 *
 * - Never invents or resets fake countdown time.
 * - Switches automatically to "KAMPANJEN ÄR AVSLUTAD" when expired or inactive.
 */
export function generateCountdownGif(
  options: GenerateCountdownGifOptions
): GeneratedCountdownGif {
  const nowMs = options.nowMs ?? Date.now();
  const expiresMs = options.expiresAtIso ? Date.parse(options.expiresAtIso) : Number.NaN;
  const remainingSeconds = Number.isFinite(expiresMs)
    ? Math.floor((expiresMs - nowMs) / 1000)
    : 0;

  if (options.isExpiredOrInactive || !Number.isFinite(expiresMs) || remainingSeconds <= 0) {
    const expiredFrame = renderExpiredFrame();
    return {
      buffer: encodeGifFrames([expiredFrame], 0),
      expired: true,
      remainingSeconds: 0,
      framesRendered: 1,
    };
  }

  const maxFrames = Math.max(1, Math.min(60, Math.floor(options.frameCount ?? 60)));
  const cleanLabel = (options.label || "ERBJUDANDET GÄLLER I").trim();
  const frames: Uint8Array[] = [];

  for (let i = 0; i < maxFrames; i++) {
    const secLeft = remainingSeconds - i;
    if (secLeft <= 0) {
      frames.push(renderExpiredFrame());
      break;
    }
    frames.push(renderActiveFrame(secLeft, cleanLabel));
  }

  return {
    buffer: encodeGifFrames(frames, 100),
    expired: false,
    remainingSeconds,
    framesRendered: frames.length,
  };
}
