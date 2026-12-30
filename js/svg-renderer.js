/**
 * Pure-DOM SVG seed bag renderer matching Papaye_V2.typ / Patron_V5.typ geometry.
 * Format-independent (A4, A3, A5, US Letter, US Legal) with full RTL and CJK support.
 * Uses document.createElementNS + textContent exclusively (zero innerHTML).
 */

import { computeLayout, computeBackCardTypography } from './geometry.js';
import { appendFoldDiagram } from './folding-diagrams.js';
import { isSafeDataImageUrl } from './security.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

function addText(parent, text, attrs = {}) {
  const node = el('text', attrs, parent);
  node.textContent = String(text ?? '');
  return node;
}

function isCjkLocale(code) {
  return code === 'zh' || code === 'ja';
}

export function renderSeedBagSvg(state, locale, { renderArt = null } = {}) {
  const layout = computeLayout(state.paper, state.margin);
  const { pageW, pageH, margin, s, h, col, scale, cx, cy, sx, sy, cardW, frontX, backX, noteX, scrapTop, scrapHeight } = layout;
  const isRtl = locale.dir === 'rtl';
  const cjkHeavy = isCjkLocale(locale.code);

  const svg = el('svg', {
    viewBox: `0 0 ${pageW} ${pageH}`,
    role: 'img',
    'aria-label': `${state.seedName || locale.bag.illustrationPlaceholder} — ${layout.label}`,
    class: 'seed-bag-svg',
  });

  // Grayscale filter for uploaded photos in B&W ink-saver mode
  const hasPhoto = Boolean(state.illustrationMode === 'photo' && isSafeDataImageUrl(state.photoDataUrl));
  if (hasPhoto && state.bw) {
    const defs = el('defs', {}, svg);
    const filter = el('filter', { id: 'seed-bw-filter' }, defs);
    el('feColorMatrix', {
      type: 'matrix',
      values: '0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0',
    }, filter);
  }

  // White paper background
  el('rect', { x: 0, y: 0, width: pageW, height: pageH, fill: '#ffffff' }, svg);

  // Outer s x s cut guide
  if (margin > 0) {
    el('rect', {
      x: margin,
      y: margin,
      width: s,
      height: s,
      fill: 'none',
      stroke: '#111111',
      'stroke-width': (0.25 * scale).toFixed(3),
      'stroke-dasharray': `${(0.9 * scale).toFixed(2)} ${(1.2 * scale).toFixed(2)}`,
    }, svg);
  } else {
    el('line', {
      x1: 0,
      y1: s,
      x2: s,
      y2: s,
      stroke: '#111111',
      'stroke-width': (0.3 * scale).toFixed(3),
    }, svg);
  }

  // Change-of-basis rotated strip (-45 deg around square center)
  const strip = el('g', { transform: `rotate(-45 ${cx} ${cy})` }, svg);

  // === FRONT CARD ===
  el('rect', {
    x: frontX,
    y: sy,
    width: cardW,
    height: h,
    fill: 'none',
    stroke: '#111111',
    'stroke-width': (0.24 * scale).toFixed(3),
  }, strip);

  const frontMidX = frontX + cardW / 2;
  const seedTitle = String(state.seedName ?? '').trim();
  const titleLen = [...seedTitle].length;
  const titleFontSize = titleLen > 16 ? 3.0 : (titleLen > 11 ? 3.7 : (cjkHeavy ? 4.3 : 4.9));

  addText(strip, locale.bag.headline, {
    x: frontMidX,
    y: sy + 9.4 * scale,
    'text-anchor': 'middle',
    'font-family': cjkHeavy || isRtl ? 'var(--font-ui)' : 'var(--font-script)',
    'font-style': cjkHeavy || isRtl ? 'normal' : 'italic',
    'font-weight': cjkHeavy || isRtl ? '600' : '400',
    'font-size': ((cjkHeavy ? 5.2 : 7.4) * scale).toFixed(2),
    fill: '#111111',
    ...(isRtl ? { direction: 'rtl' } : {}),
  });

  addText(strip, locale.bag.subtitle, {
    x: frontMidX,
    y: sy + 13.4 * scale,
    'text-anchor': 'middle',
    'font-family': 'var(--font-mono)',
    'font-size': (2.65 * scale).toFixed(2),
    fill: '#111111',
    ...(isRtl ? { direction: 'rtl' } : {}),
  });

  addText(strip, seedTitle || '…', {
    x: frontMidX,
    y: sy + 19.0 * scale,
    'text-anchor': 'middle',
    'font-family': 'var(--font-mono)',
    'font-weight': '700',
    'font-size': (titleFontSize * scale).toFixed(2),
    fill: '#111111',
    ...(isRtl ? { direction: 'rtl' } : {}),
  });

  // Front illustration area
  const artW = 34 * scale;
  const artH = 38 * scale;
  const artX = frontX + (cardW - artW) / 2;
  const artY = sy + 26.5 * scale;

  if (hasPhoto) {
    el('image', {
      href: state.photoDataUrl,
      x: artX,
      y: artY,
      width: artW,
      height: artH,
      preserveAspectRatio: 'xMidYMid meet',
      ...(state.bw ? { filter: 'url(#seed-bw-filter)' } : {}),
    }, strip);
  } else if (state.illustrationMode === 'art' && state.artId && typeof renderArt === 'function') {
    const artSvg = el('svg', {
      x: artX,
      y: artY,
      width: artW,
      height: artH,
      viewBox: '0 0 100 110',
      overflow: 'visible',
    }, strip);
    renderArt(artSvg, state.artId, state.bw);
  } else {
    // Dashed hand-draw frame matching Patron_V5.typ
    el('rect', {
      x: artX + 1.5 * scale,
      y: artY + 3 * scale,
      width: artW - 3 * scale,
      height: artH - 6 * scale,
      fill: 'none',
      stroke: '#8a8a86',
      'stroke-width': (0.28 * scale).toFixed(3),
      'stroke-dasharray': `${(1.2 * scale).toFixed(2)} ${(1.2 * scale).toFixed(2)}`,
    }, strip);
    addText(strip, locale.bag.illustrationPlaceholder, {
      x: frontMidX,
      y: artY + artH / 2 + 1 * scale,
      'text-anchor': 'middle',
      'font-family': 'var(--font-mono)',
      'font-size': (2.3 * scale).toFixed(2),
      fill: '#787874',
      ...(isRtl ? { direction: 'rtl' } : {}),
    });
  }

  // Front lower ornament
  addText(strip, '❧', {
    x: frontMidX,
    y: sy + h - 14.0 * scale,
    'text-anchor': 'middle',
    'font-size': (4.2 * scale).toFixed(2),
    fill: '#111111',
  });

  // Opening instruction
  const openFontSize = (cjkHeavy ? 2.0 : 2.1) * scale;
  if (isRtl) {
    addText(strip, '↓', {
      x: frontX + cardW - 4.2 * scale,
      y: sy + h - 5.0 * scale,
      'text-anchor': 'end',
      'font-family': 'var(--font-mono)',
      'font-size': (4.0 * scale).toFixed(2),
      fill: '#111111',
    });
    addText(strip, locale.bag.openLine1, {
      x: frontX + cardW - 8.2 * scale,
      y: sy + h - 7.0 * scale,
      'text-anchor': 'start',
      direction: 'rtl',
      'font-family': 'var(--font-mono)',
      'font-size': openFontSize.toFixed(2),
      fill: '#111111',
    });
    addText(strip, locale.bag.openLine2, {
      x: frontX + cardW - 8.2 * scale,
      y: sy + h - 4.2 * scale,
      'text-anchor': 'start',
      direction: 'rtl',
      'font-family': 'var(--font-mono)',
      'font-size': openFontSize.toFixed(2),
      fill: '#111111',
    });
  } else {
    addText(strip, '↓', {
      x: frontX + 4.0 * scale,
      y: sy + h - 5.0 * scale,
      'font-family': 'var(--font-mono)',
      'font-size': (4.0 * scale).toFixed(2),
      fill: '#111111',
    });
    addText(strip, locale.bag.openLine1, {
      x: frontX + 7.8 * scale,
      y: sy + h - 7.0 * scale,
      'font-family': 'var(--font-mono)',
      'font-size': openFontSize.toFixed(2),
      fill: '#111111',
    });
    addText(strip, locale.bag.openLine2, {
      x: frontX + 7.8 * scale,
      y: sy + h - 4.2 * scale,
      'font-family': 'var(--font-mono)',
      'font-size': openFontSize.toFixed(2),
      fill: '#111111',
    });
  }

  // === BACK CARD ===
  el('rect', {
    x: backX,
    y: sy,
    width: cardW,
    height: h,
    fill: 'none',
    stroke: '#111111',
    'stroke-width': (0.24 * scale).toFixed(3),
  }, strip);

  const typo = computeBackCardTypography(state.rows || [], layout, { isRtl, cjkHeavy });
  const textX = isRtl ? backX + cardW - typo.padX : backX + typo.padX;
  const maxY = sy + h - typo.bottomReserve;
  let cursorY = sy + typo.topPad;

  for (const entry of typo.entries) {
    if (cursorY > maxY) break;
    for (const line of entry.lines) {
      if (cursorY > maxY) break;
      addText(strip, line, {
        x: textX,
        y: cursorY,
        // In SVG, direction="rtl" makes text-anchor="start" anchor the right edge and flow leftwards
        'text-anchor': 'start',
        ...(isRtl ? { direction: 'rtl' } : {}),
        'font-family': 'var(--font-mono)',
        'font-size': typo.fontSize.toFixed(2),
        fill: '#111111',
      });
      cursorY += typo.lineH;
    }
    cursorY += typo.rowGap;
  }

  // Back lower ornament
  addText(strip, '❧', {
    x: backX + cardW / 2,
    y: sy + h - 5.0 * scale,
    'text-anchor': 'middle',
    'font-size': (4.2 * scale).toFixed(2),
    fill: '#111111',
  });

  // === CORNER NOTE ===
  const cornerGroup = el('g', { transform: `rotate(90 ${noteX} ${cy})` }, strip);
  addText(cornerGroup, '↑', {
    x: noteX,
    y: cy - 2.6 * scale,
    'text-anchor': 'middle',
    'font-family': 'var(--font-mono)',
    'font-size': (3.5 * scale).toFixed(2),
    fill: '#111111',
  });
  addText(cornerGroup, locale.bag.cornerLine1, {
    x: noteX,
    y: cy + 0.5 * scale,
    'text-anchor': 'middle',
    'font-family': 'var(--font-mono)',
    'font-size': ((cjkHeavy ? 1.85 : 1.95) * scale).toFixed(2),
    fill: '#111111',
    ...(isRtl ? { direction: 'rtl' } : {}),
  });
  addText(cornerGroup, locale.bag.cornerLine2, {
    x: noteX,
    y: cy + 2.9 * scale,
    'text-anchor': 'middle',
    'font-family': 'var(--font-mono)',
    'font-size': ((cjkHeavy ? 1.85 : 1.95) * scale).toFixed(2),
    fill: '#111111',
    ...(isRtl ? { direction: 'rtl' } : {}),
  });

  // === OPTIONAL SCRAP-STRIP MINI FOLDING GUIDE ===
  if (state.guideStrip && scrapHeight >= 34) {
    const stripScale = Math.min(pageW / 210, scrapHeight / 82);
    const padX = Math.max(8, pageW * 0.057);
    const usableW = pageW - padX * 2;
    const stepW = usableW / 6;
    const blockH = Math.min(scrapHeight - 10, 46 * stripScale);
    const topY = scrapTop + (scrapHeight - blockH) / 2;

    addText(svg, locale.bag.guideHeading, {
      x: pageW / 2,
      y: topY + 2.5 * stripScale,
      'text-anchor': 'middle',
      'font-family': 'var(--font-ui)',
      'font-size': (2.6 * stripScale).toFixed(2),
      'letter-spacing': isRtl ? '0' : '0.25',
      fill: '#757570',
      ...(isRtl ? { direction: 'rtl' } : {}),
    });

    const diagH = Math.min(22 * stripScale, blockH * 0.56);
    const diagY = topY + 6.5 * stripScale;
    const steps = locale.folding.steps || [];

    for (let idx = 0; idx < Math.min(6, steps.length); idx += 1) {
      const gx = padX + idx * stepW;
      const diagSvg = el('svg', {
        x: gx + 1,
        y: diagY,
        width: stepW - 2,
        height: diagH,
        viewBox: '0 0 30 22',
      }, svg);
      appendFoldDiagram(diagSvg, idx + 1, 30, 22, '#4d514e');

      addText(svg, steps[idx].title, {
        x: gx + stepW / 2,
        y: diagY + diagH + 3.8 * stripScale,
        'text-anchor': 'middle',
        'font-family': 'var(--font-ui)',
        'font-size': (2.3 * stripScale).toFixed(2),
        'font-weight': '600',
        fill: '#3c403d',
        ...(isRtl ? { direction: 'rtl' } : {}),
      });
      addText(svg, steps[idx].desc, {
        x: gx + stepW / 2,
        y: diagY + diagH + 6.9 * stripScale,
        'text-anchor': 'middle',
        'font-family': 'var(--font-ui)',
        'font-size': (1.95 * stripScale).toFixed(2),
        fill: '#757570',
        ...(isRtl ? { direction: 'rtl' } : {}),
      });
    }
  }

  return svg;
}
