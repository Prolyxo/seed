/**
 * Pure ES Module ISO/IEC 18004 QR Code encoder + SVG renderer.
 * Supports Byte mode (UTF-8), Error Correction Level M, Versions 1..10 (up to 213 bytes).
 * Zero external dependencies.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// ECC Level M block specs: [ecPerBlock, blocksGroup1, dataPerBlock1, blocksGroup2, dataPerBlock2]
// Total data capacity in bytes: 14, 26, 42, 62, 84, 106, 122, 152, 180, 213
export const VERSION_M_SPECS = Object.freeze([
  null,
  [10, 1, 16, 0, 0],   // v1: 16 data bytes
  [16, 1, 28, 0, 0],   // v2: 28
  [26, 1, 44, 0, 0],   // v3: 44
  [18, 2, 32, 0, 0],   // v4: 64
  [24, 2, 43, 0, 0],   // v5: 86
  [16, 4, 27, 0, 0],   // v6: 108
  [18, 4, 31, 0, 0],   // v7: 124
  [22, 2, 38, 2, 39],  // v8: 154
  [22, 3, 36, 2, 37],  // v9: 182
  [26, 4, 43, 1, 44],  // v10: 216
]);

// Alignment pattern centers per version (ISO 18004 Annex E)
const ALIGN_CENTERS = Object.freeze([
  null,
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
]);

// GF(256) exp & log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

export function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

export function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

export function rsComputeEC(dataBytes, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < dataBytes.length; i += 1) {
    const factor = dataBytes[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j += 1) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v += 1) {
    const [, g1, d1, g2, d2] = VERSION_M_SPECS[v];
    const totalDataBytes = g1 * d1 + g2 * d2;
    const countBits = v <= 9 ? 8 : 16;
    // Mode (4 bits) + count + data + terminator (at most 4, pad to byte)
    const headerBits = 4 + countBits + byteLen * 8;
    if (headerBits <= totalDataBytes * 8) return v;
  }
  throw new Error('QR payload exceeds version 10 M capacity (213 bytes)');
}

function buildCodewords(utf8Bytes, version) {
  const [ecPerBlock, g1, d1, g2, d2] = VERSION_M_SPECS[version];
  const totalDataBytes = g1 * d1 + g2 * d2;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
  };

  // Byte mode = 0100
  pushBits(0b0100, 4);
  pushBits(utf8Bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < utf8Bytes.length; i += 1) pushBits(utf8Bytes[i], 8);

  const maxBits = totalDataBytes * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminator; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalDataBytes);
  for (let i = 0; i < bits.length / 8; i += 1) {
    let b = 0;
    for (let k = 0; k < 8; k += 1) b = (b << 1) | bits[i * 8 + k];
    data[i] = b;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < totalDataBytes; i += 1, p ^= 1) {
    data[i] = padBytes[p];
  }

  // Split into RS blocks
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < g1; b += 1) {
    const blk = data.slice(offset, offset + d1);
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEC(blk, ecPerBlock));
    offset += d1;
  }
  for (let b = 0; b < g2; b += 1) {
    const blk = data.slice(offset, offset + d2);
    dataBlocks.push(blk);
    ecBlocks.push(rsComputeEC(blk, ecPerBlock));
    offset += d2;
  }

  // Interleave data codewords, then EC codewords
  const out = [];
  const maxD = Math.max(d1, d2);
  for (let i = 0; i < maxD; i += 1) {
    for (let b = 0; b < dataBlocks.length; b += 1) {
      if (i < dataBlocks[b].length) out.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i += 1) {
    for (let b = 0; b < ecBlocks.length; b += 1) {
      out.push(ecBlocks[b][i]);
    }
  }
  return { codewords: Uint8Array.from(out), dataBlocks, ecBlocks };
}

function bchFormatBits(eccLevelBits, maskId) {
  // ECC Level M => 00
  const data = (eccLevelBits << 3) | maskId;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function bchVersionBits(version) {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let i = 17; i >= 12; i -= 1) {
    if ((rem >>> i) & 1) rem ^= poly << (i - 12);
  }
  return (version << 12) | rem;
}

function maskBit(maskId, r, c) {
  switch (maskId) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function createBaseMatrix(version) {
  const size = 17 + version * 4;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setFixed = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val ? 1 : 0;
      reserved[r][c] = 1;
    }
  };

  // Finder patterns + separators
  const drawFinder = (oy, ox) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = oy + r;
        const cc = ox + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const isDark =
          r >= 0 && r <= 6 && c >= 0 && c <= 6 &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFixed(rr, cc, isDark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const dark = i % 2 === 0;
    if (!reserved[6][i]) setFixed(6, i, dark);
    if (!reserved[i][6]) setFixed(i, 6, dark);
  }

  // Alignment patterns
  const centers = ALIGN_CENTERS[version];
  for (const r of centers) {
    for (const c of centers) {
      if (reserved[r][c]) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const isDark = Math.abs(dy) === 2 || Math.abs(dx) === 2 || (dy === 0 && dx === 0);
          setFixed(r + dy, c + dx, isDark);
        }
      }
    }
  }

  // Dark module
  setFixed(4 * version + 9, 8, true);

  // Reserve format info strips
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }

  // Version info blocks (v7+)
  if (version >= 7) {
    const vBits = bchVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = (vBits >>> i) & 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + size - 11;
      setFixed(a, b, bit);
      setFixed(b, a, bit);
    }
  }

  return { size, modules, reserved };
}

function placeDataBits(modules, reserved, codewords) {
  const size = modules.length;
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx += 1) {
        const c = col - dx;
        if (reserved[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx += 1;
        }
        modules[r][c] = bit;
      }
    }
    upward = !upward;
  }
}

function applyFormatInfo(modules, maskId) {
  const size = modules.length;
  const bits = bchFormatBits(0b00, maskId); // Level M = 00
  const get = (i) => (bits >>> i) & 1;

  // Top-left horizontal
  for (let c = 0; c <= 5; c += 1) modules[8][c] = get(14 - c);
  modules[8][7] = get(8);
  modules[8][8] = get(7);
  modules[7][8] = get(6);
  for (let r = 5; r >= 0; r -= 1) modules[r][8] = get(r);

  // Bottom-left vertical + top-right horizontal
  for (let i = 0; i < 7; i += 1) modules[size - 1 - i][8] = get(14 - i);
  for (let i = 0; i < 8; i += 1) modules[8][size - 8 + i] = get(7 - i);
}

function penaltyScore(modules) {
  const size = modules.length;
  let score = 0;

  // Rule 1: runs of 5+
  for (let r = 0; r < size; r += 1) {
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      if (modules[r][c] === modules[r][c - 1]) {
        runLen += 1;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c += 1) {
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      if (modules[r][c] === modules[r - 1][c]) {
        runLen += 1;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  const matchArr = (arr, start, pat) => {
    for (let i = 0; i < 11; i += 1) if (arr[start + i] !== pat[i]) return false;
    return true;
  };
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= size - 11; c += 1) {
      if (matchArr(modules[r], c, p1) || matchArr(modules[r], c, p2)) score += 40;
    }
  }
  const colArr = new Uint8Array(size);
  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r < size; r += 1) colArr[r] = modules[r][c];
    for (let r = 0; r <= size - 11; r += 1) {
      if (matchArr(colArr, r, p1) || matchArr(colArr, r, p2)) score += 40;
    }
  }

  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) darkCount += modules[r][c];
  }
  const percent = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  score += k * 10;

  return score;
}

export function encodeQR(text) {
  const bytes = new TextEncoder().encode(String(text));
  const version = chooseVersion(bytes.length);
  const { codewords, dataBlocks, ecBlocks } = buildCodewords(bytes, version);
  const base = createBaseMatrix(version);
  placeDataBits(base.modules, base.reserved, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestModules = null;

  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate = base.modules.map((row) => row.slice());
    for (let r = 0; r < base.size; r += 1) {
      for (let c = 0; c < base.size; c += 1) {
        if (!base.reserved[r][c] && maskBit(maskId, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    applyFormatInfo(candidate, maskId);
    const sc = penaltyScore(candidate);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = maskId;
      bestModules = candidate;
    }
  }

  return {
    version,
    size: base.size,
    maskId: bestMask,
    modules: bestModules,
    dataBlocks,
    ecBlocks,
  };
}

export function renderQRSvg(text, { color = '#1b1f1c', quiet = 2 } = {}) {
  const { size, modules } = encodeQR(text);
  const total = size + quiet * 2;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR code');

  const bg = document.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('x', '0');
  bg.setAttribute('y', '0');
  bg.setAttribute('width', String(total));
  bg.setAttribute('height', String(total));
  bg.setAttribute('fill', '#ffffff');
  svg.appendChild(bg);

  let d = '';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r][c]) {
        d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
  }
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', color);
  svg.appendChild(path);

  return svg;
}
