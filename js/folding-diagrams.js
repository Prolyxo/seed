/**
 * Shared minimalist 6-step origami folding SVG diagrams.
 * Used both in the on-site Folding Guide dialog and the optional scrap-strip print guide.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

export function appendFoldDiagram(parent, stepNum, w = 30, h = 22, strokeColor = '#4d514e') {
  const g = svgEl('g', {
    stroke: strokeColor,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    fill: 'none',
  }, parent);

  const cx = w / 2;
  const cy = h / 2;
  const size = Math.min(w, h) * 0.62;
  const x0 = cx - size / 2;
  const y0 = cy - size / 2;

  if (stepNum === 1) {
    // Cut square from sheet
    const rw = size * 0.84;
    const rh = size * 1.08;
    const rx = cx - rw / 2;
    const ry = cy - rh / 2;
    svgEl('rect', { x: rx, y: ry, width: rw, height: rh * 0.72, fill: strokeColor, 'fill-opacity': 0.08, stroke: 'none' }, g);
    svgEl('rect', { x: rx, y: ry, width: rw, height: rh, 'stroke-width': 0.8 }, g);
    svgEl('line', { x1: rx, y1: ry + rh * 0.72, x2: rx + rw, y2: ry + rh * 0.72, 'stroke-dasharray': '1.6 1.2', 'stroke-width': 1.0 }, g);
    return;
  }

  if (stepNum === 2) {
    // Fold diagonally into a triangle
    svgEl('polygon', {
      points: `${x0},${y0 + size} ${x0 + size},${y0 + size} ${x0 + size},${y0}`,
      fill: strokeColor,
      'fill-opacity': 0.09,
      'stroke-width': 0.85,
    }, g);
    svgEl('polygon', {
      points: `${x0},${y0} ${x0 + size},${y0} ${x0},${y0 + size}`,
      'stroke-dasharray': '1.4 1.2',
      'stroke-width': 0.65,
    }, g);
    svgEl('path', {
      d: `M${x0 + size * 0.2} ${y0 + size * 0.2} Q ${cx - size * 0.05} ${cy + size * 0.1}, ${cx + size * 0.15} ${cy + size * 0.18}`,
      'stroke-width': 0.75,
    }, g);
    svgEl('polyline', {
      points: `${cx + size * 0.06},${cy + size * 0.2} ${cx + size * 0.17},${cy + size * 0.19} ${cx + size * 0.11},${cy + size * 0.08}`,
      'stroke-width': 0.75,
    }, g);
    return;
  }

  if (stepNum === 3) {
    // Fold right corner across to opposite third
    const bx = x0 - size * 0.14;
    const bw = size * 1.28;
    const bh = size * 0.68;
    const by = cy + bh * 0.52;
    svgEl('polygon', { points: `${bx},${by} ${bx + bw},${by} ${cx},${by - bh}`, 'stroke-width': 0.8 }, g);
    svgEl('line', {
      x1: bx + bw * 0.66,
      y1: by,
      x2: bx + bw * 0.74,
      y2: by - bh * 0.5,
      'stroke-dasharray': '1.4 1.1',
      'stroke-width': 0.7,
    }, g);
    svgEl('path', {
      d: `M${bx + bw * 0.92} ${by - bh * 0.1} Q ${bx + bw * 0.74} ${by - bh * 0.45}, ${bx + bw * 0.38} ${by - bh * 0.36}`,
      'stroke-width': 0.75,
    }, g);
    svgEl('polyline', {
      points: `${bx + bw * 0.45},${by - bh * 0.43} ${bx + bw * 0.36},${by - bh * 0.35} ${bx + bw * 0.46},${by - bh * 0.28}`,
      'stroke-width': 0.75,
    }, g);
    return;
  }

  if (stepNum === 4) {
    // Fold left corner across symmetrically
    const bx = x0 - size * 0.14;
    const bw = size * 1.28;
    const bh = size * 0.68;
    const by = cy + bh * 0.52;
    svgEl('polygon', {
      points: `${bx},${by} ${bx + bw},${by} ${cx},${by - bh}`,
      'stroke-width': 0.55,
      'stroke-dasharray': '1.2 1.1',
      opacity: 0.45,
    }, g);
    svgEl('polygon', {
      points: `${bx + bw * 0.18},${by} ${bx + bw * 0.82},${by} ${bx + bw * 0.9},${by - bh * 0.34} ${cx},${by - bh} ${bx + bw * 0.1},${by - bh * 0.34}`,
      fill: strokeColor,
      'fill-opacity': 0.08,
      'stroke-width': 0.85,
    }, g);
    svgEl('line', {
      x1: bx + bw * 0.34,
      y1: by,
      x2: bx + bw * 0.26,
      y2: by - bh * 0.5,
      'stroke-dasharray': '1.4 1.1',
      'stroke-width': 0.7,
    }, g);
    svgEl('path', {
      d: `M${bx + bw * 0.08} ${by - bh * 0.12} Q ${bx + bw * 0.26} ${by - bh * 0.46}, ${bx + bw * 0.62} ${by - bh * 0.36}`,
      'stroke-width': 0.75,
    }, g);
    svgEl('polyline', {
      points: `${bx + bw * 0.53},${by - bh * 0.43} ${bx + bw * 0.63},${by - bh * 0.36} ${bx + bw * 0.54},${by - bh * 0.28}`,
      'stroke-width': 0.75,
    }, g);
    return;
  }

  if (stepNum === 5) {
    // Fold bottom horizontal flap upward
    const pw = size * 0.86;
    const ph = size * 0.78;
    const px = cx - pw / 2;
    const py = cy + ph * 0.48;
    svgEl('polygon', {
      points: `${px},${py} ${px + pw},${py} ${px + pw * 0.88},${py - ph * 0.62} ${cx},${py - ph} ${px + pw * 0.12},${py - ph * 0.62}`,
      'stroke-width': 0.8,
    }, g);
    svgEl('line', {
      x1: px + pw * 0.04,
      y1: py - ph * 0.3,
      x2: px + pw * 0.96,
      y2: py - ph * 0.3,
      'stroke-dasharray': '1.4 1.1',
      'stroke-width': 0.75,
    }, g);
    svgEl('path', { d: `M${cx} ${py + 1} L${cx} ${py - ph * 0.5}`, 'stroke-width': 0.8 }, g);
    svgEl('polyline', {
      points: `${cx - 2.2},${py - ph * 0.4} ${cx},${py - ph * 0.52} ${cx + 2.2},${py - ph * 0.4}`,
      'stroke-width': 0.8,
    }, g);
    return;
  }

  // Step 6: Tuck top flap inside pocket
  const pw = size * 0.82;
  const ph = size * 0.62;
  const px = cx - pw / 2;
  const py = cy - ph * 0.35;
  svgEl('rect', { x: px, y: py, width: pw, height: ph, fill: strokeColor, 'fill-opacity': 0.07, 'stroke-width': 0.85 }, g);
  svgEl('polygon', { points: `${px},${py} ${px + pw},${py} ${cx},${py + ph * 0.52}`, fill: '#ffffff', 'stroke-width': 0.85 }, g);
  svgEl('path', { d: `M${cx} ${py - 4} L${cx} ${py + ph * 0.28}`, 'stroke-width': 0.8 }, g);
  svgEl('polyline', {
    points: `${cx - 2.2},${py + ph * 0.17} ${cx},${py + ph * 0.29} ${cx + 2.2},${py + ph * 0.17}`,
    'stroke-width': 0.8,
  }, g);
}
