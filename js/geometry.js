/**
 * Format-independent origami change-of-basis geometry.
 * Matches Papaye_V2.typ (margin > 0 dotted square) and Patron_V5.typ (margin = 0 edge-to-edge).
 */

export const PAPER_FORMATS = Object.freeze({
  a4: Object.freeze({ id: 'a4', label: 'A4', width: 210, height: 297 }),
  a3: Object.freeze({ id: 'a3', label: 'A3', width: 297, height: 420 }),
  a5: Object.freeze({ id: 'a5', label: 'A5', width: 148, height: 210 }),
  letter: Object.freeze({ id: 'letter', label: 'US Letter', width: 215.9, height: 279.4 }),
  legal: Object.freeze({ id: 'legal', label: 'US Legal', width: 215.9, height: 355.6 }),
});

export function getPaperFormat(paperId) {
  return Object.hasOwn(PAPER_FORMATS, paperId) ? PAPER_FORMATS[paperId] : PAPER_FORMATS.a4;
}

export function computeLayout(paperId = 'a4', marginMm = 5) {
  const fmt = getPaperFormat(paperId);
  const pageW = fmt.width;
  const pageH = fmt.height;
  const rawMargin = Number(marginMm);
  const margin = Number.isFinite(rawMargin) ? Math.min(Math.max(rawMargin, 0), 20) : 5;
  const s = pageW - 2 * margin;
  const d = s * Math.SQRT2;
  const h = d / 3;
  const col = d / 6;
  const scale = s / 200;
  const gap = 1 * scale;
  const cx = margin + s / 2;
  const cy = margin + s / 2;
  const sx = cx - d / 2;
  const sy = cy - h / 2;
  const cardW = col - gap;
  const frontX = sx + 3 * col + gap;
  const backX = sx + 4 * col + gap;
  const noteX = sx + 5 * col + col / 2;
  const scrapTop = margin + s;
  const scrapHeight = pageH - scrapTop;

  return {
    paperId: fmt.id,
    label: fmt.label,
    pageW,
    pageH,
    margin,
    s,
    d,
    h,
    col,
    scale,
    gap,
    cx,
    cy,
    sx,
    sy,
    cardW,
    frontX,
    backX,
    noteX,
    scrapTop,
    scrapHeight,
  };
}

/**
 * Rotate a point (x, y) around (cx, cy) by angleDeg degrees.
 */
export function rotatePoint(x, y, cx, cy, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Estimate monospace character display width for multilingual card wrapping.
 * Combining marks contribute 0; CJK / Kana / Fullwidth contribute 1.72; Latin/others 1.0.
 */
export function charDisplayWidth(ch) {
  if (!ch) return 0;
  const cp = ch.codePointAt(0);
  // Combining diacritical / Arabic harakat / Devanagari combining marks / variation selectors
  if (
    (cp >= 0x0300 && cp <= 0x036f) ||
    (cp >= 0x0610 && cp <= 0x061a) ||
    (cp >= 0x064b && cp <= 0x065f) ||
    cp === 0x0670 ||
    (cp >= 0x0900 && cp <= 0x0903) ||
    (cp >= 0x093a && cp <= 0x094f) ||
    (cp >= 0x0951 && cp <= 0x0957) ||
    (cp >= 0x0962 && cp <= 0x0963) ||
    (cp >= 0xfe00 && cp <= 0xfe0f) ||
    cp === 0x200c ||
    cp === 0x200d
  ) {
    return 0;
  }
  // CJK, Hiragana, Katakana, Fullwidth forms, CJK punctuation
  if (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0x303e) ||
    (cp >= 0x3040 && cp <= 0x30ff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xac00 && cp <= 0xd7af) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe10 && cp <= 0xfe6f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6)
  ) {
    return 1.72;
  }
  // Narrow punctuation / spaces slightly narrower in proportional fallback scripts
  if (ch === 'i' || ch === 'l' || ch === '।' || ch === '.' || ch === ',' || ch === ':' || ch === ';') {
    return 0.72;
  }
  return 1.0;
}

export function stringDisplayWidth(str) {
  let total = 0;
  for (const ch of String(str || '')) {
    total += charDisplayWidth(ch);
  }
  return total;
}

function splitLongToken(token, maxUnits) {
  const chunks = [];
  let buf = '';
  let w = 0;
  for (const ch of token) {
    const cw = charDisplayWidth(ch);
    if (buf && w + cw > maxUnits) {
      chunks.push(buf);
      buf = ch;
      w = cw;
    } else {
      buf += ch;
      w += cw;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

/**
 * Wrap a string cleanly within maxUnits display width, breaking CJK and unbroken tokens safely.
 */
export function wrapTextForCard(str, maxUnits = 26) {
  const input = String(str ?? '').trim();
  if (!input) return [];

  const paragraphs = input.split(/\n+/);
  const lines = [];

  for (const para of paragraphs) {
    const tokens = para.trim().split(/\s+/).filter(Boolean);
    let current = '';
    let curW = 0;

    for (const token of tokens) {
      const tokW = stringDisplayWidth(token);
      if (tokW > maxUnits) {
        if (current) {
          lines.push(current);
          current = '';
          curW = 0;
        }
        const parts = splitLongToken(token, maxUnits);
        for (let i = 0; i < parts.length - 1; i += 1) {
          lines.push(parts[i]);
        }
        current = parts[parts.length - 1] || '';
        curW = stringDisplayWidth(current);
      } else if (!current) {
        current = token;
        curW = tokW;
      } else if (curW + 1 + tokW <= maxUnits) {
        current += ` ${token}`;
        curW += 1 + tokW;
      } else {
        lines.push(current);
        current = token;
        curW = tokW;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

/**
 * Compute wrapped back-card rows and adaptive typography scale so rows stay above the bottom ornament.
 */
export function computeBackCardTypography(rows, layout, { isRtl = false, cjkHeavy = false } = {}) {
  const padX = 2.8 * layout.scale;
  const topPad = 5.4 * layout.scale;
  const bottomReserve = 10.5 * layout.scale;
  const availH = layout.h - topPad - bottomReserve;
  const baseMaxUnits = cjkHeavy ? 21.5 : (isRtl ? 23 : 26);

  const candidates = [1.0, 0.92, 0.85, 0.78, 0.72];
  let chosen = null;

  for (const factor of candidates) {
    const fontSize = 2.25 * layout.scale * factor;
    const lineH = 2.95 * layout.scale * factor;
    const rowGap = 1.9 * layout.scale * factor;
    const maxUnits = Math.floor((baseMaxUnits / factor) * 10) / 10;

    const entries = [];
    let totalH = 0;

    for (const row of rows) {
      const label = String(row.label ?? '').trim();
      const value = String(row.value ?? '').trim();
      if (!label && !value && !row.dotted) continue;

      if (row.dotted && !value) {
        const sep = isRtl ? ' :' : ' :';
        const prefix = label ? `${label}${sep} ` : '';
        const prefixW = stringDisplayWidth(prefix);
        const dotsCount = Math.max(4, Math.floor((maxUnits - prefixW) / 0.75));
        entries.push({ lines: [`${prefix}${'.'.repeat(dotsCount)}`], isDotted: true });
        totalH += lineH + rowGap;
      } else {
        const text = label && value ? `${label} : ${value}` : (label || value);
        const wrapped = wrapTextForCard(text, maxUnits);
        entries.push({ lines: wrapped, isDotted: false });
        totalH += wrapped.length * lineH + rowGap;
      }
    }

    chosen = {
      fontSize,
      lineH,
      rowGap,
      padX,
      topPad,
      bottomReserve,
      availH,
      totalH,
      factor,
      entries,
    };
    if (totalH <= availH) break;
  }

  return chosen;
}
