/**
 * Safe raster image sanitization:
 * - Blocks raw SVGs, non-image MIME types, and oversized files (> 10 MB).
 * - Decodes and redraws onto an offscreen canvas to strip EXIF/metadata & polyglot payloads.
 * - Caps dimensions to 900px for instant preview/print memory efficiency.
 */

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION = 900;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']);

function loadViaImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, close: null });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('decode_failed'));
    };
    img.src = objectUrl;
  });
}

async function decodeRasterFile(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      return loadViaImageElement(file);
    }
  }
  return loadViaImageElement(file);
}

export async function sanitizeImageFile(file) {
  if (!file || typeof file !== 'object') {
    throw new Error('invalid_type');
  }
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  if (type === 'image/svg+xml' || name.endsWith('.svg') || name.endsWith('.svgz')) {
    throw new Error('svg_blocked');
  }
  if (!ALLOWED_MIME.has(type)) {
    throw new Error('invalid_type');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('file_too_large');
  }

  const decoded = await decodeRasterFile(file);
  try {
    const srcW = decoded.width;
    const srcH = decoded.height;
    if (!srcW || !srcH || srcW > 12000 || srcH > 12000) {
      throw new Error('decode_failed');
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) {
      throw new Error('decode_failed');
    }

    // White backing prevents black artifacts for transparent PNG/WebP prints
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.drawImage(decoded.source, 0, 0, dstW, dstH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('decode_failed');
    }
    return dataUrl;
  } finally {
    if (decoded.close) decoded.close();
  }
}
