/**
 * Lightweight lazy-loaded i18n engine supporting 12 languages (including Arabic RTL).
 * Loads ONLY the active locale JSON on startup.
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'fr', name: 'Français', dir: 'ltr' },
  { code: 'es', name: 'Español', dir: 'ltr' },
  { code: 'zh', name: '中文 (简体)', dir: 'ltr' },
  { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'pt', name: 'Português', dir: 'ltr' },
  { code: 'ru', name: 'Русский', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', dir: 'ltr' },
  { code: 'ja', name: '日本語', dir: 'ltr' },
  { code: 'it', name: 'Italiano', dir: 'ltr' },
  { code: 'id', name: 'Bahasa Indonesia', dir: 'ltr' },
]);

const LOCALE_CODES = new Set(SUPPORTED_LOCALES.map((l) => l.code));
const STORAGE_KEY = 'prolyxo_seed_lang_v1';
const cache = new Map();

export function resolveLocaleCode(candidate) {
  if (!candidate || typeof candidate !== 'string') return null;
  const clean = candidate.trim().toLowerCase();
  if (LOCALE_CODES.has(clean)) return clean;
  const prefix = clean.split(/[-_]/)[0];
  if (LOCALE_CODES.has(prefix)) return prefix;
  return null;
}

export function detectInitialLocale() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = resolveLocaleCode(params.get('lang'));
    if (fromUrl) return fromUrl;
  } catch {
    // Ignore URL parsing errors
  }

  try {
    const saved = resolveLocaleCode(window.localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Ignore blocked storage
  }

  const navLangs = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language || 'en'];
  for (const tag of navLangs) {
    const match = resolveLocaleCode(tag);
    if (match) return match;
  }
  return 'en';
}

export function saveLocalePreference(code) {
  const safe = resolveLocaleCode(code) || 'en';
  try {
    window.localStorage.setItem(STORAGE_KEY, safe);
  } catch {
    // Ignore blocked storage
  }
}

export async function loadLocale(code) {
  const safe = resolveLocaleCode(code) || 'en';
  if (cache.has(safe)) return cache.get(safe);

  const url = new URL(`../locales/${safe}.json`, import.meta.url);
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) {
    if (safe !== 'en') return loadLocale('en');
    throw new Error(`Failed to load locale ${safe}: ${res.status}`);
  }
  const data = await res.json();
  cache.set(safe, data);
  return data;
}

export function t(locale, path, vars = null) {
  const parts = String(path).split('.');
  let cur = locale;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && Object.hasOwn(cur, p)) {
      cur = cur[p];
    } else {
      return path;
    }
  }
  if (typeof cur !== 'string') return path;
  if (!vars) return cur;
  return cur.replace(/\{(\w+)\}/g, (_, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : `{${k}}`));
}
