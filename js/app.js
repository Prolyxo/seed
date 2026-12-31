/**
 * Main client controller for Prolyxo/seed.
 * Zero runtime dependencies, strict DOM safety (zero innerHTML), lazy-loaded catalog/art/QR.
 */

import { SITE_CONFIG } from '../config.js';
import {
  SUPPORTED_LOCALES,
  detectInitialLocale,
  loadLocale,
  saveLocalePreference,
  t,
} from './i18n.js';
import { PAPER_FORMATS, getPaperFormat } from './geometry.js';
import { renderSeedBagSvg } from './svg-renderer.js';
import { appendFoldDiagram } from './folding-diagrams.js';
import { sanitizeImageFile } from './image-sanitizer.js';
import {
  clampText,
  isSafeDataImageUrl,
  isSafeMailto,
  getActiveDonations,
  resolveActiveForge,
  buildIssueUrl,
  buildMailtoUrl,
} from './security.js';

const DRAFT_KEY = 'prolyxo_seed_draft_v1';
const MAX_DETAIL_ROWS = 24;

// Lazy-loaded module caches (NOT fetched on initial page paint!)
let catalogModule = null;
let artModule = null;
let qrModule = null;
let iconPickerLoaded = false;

let activeLocale = null;
let lastAutoFillSnapshot = null;
let lastDialogTrigger = null;
let activeCryptoIndex = 0;
let seedInputSeq = 0;
let langSwitchSeq = 0;

const activeDonations = getActiveDonations(SITE_CONFIG);
const activeForge = resolveActiveForge(SITE_CONFIG, window.location.hostname);

const state = {
  lang: 'en',
  seedName: '',
  matchedSeedId: null,
  illustrationMode: 'blank', // 'blank' | 'art' | 'photo'
  artId: null,
  photoDataUrl: '',
  bw: false,
  paper: 'a4',
  margin: 5,
  guideStrip: true,
  rows: [],
  touchedKeys: new Set(),
  previewZoomMode: 'fit', // 'fit' | 'width' | 'custom'
  previewZoom: 1,
};

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.25;

function makeEl(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = String(text);
  return node;
}

function defaultRows(locale) {
  const f = locale.fields;
  return [
    { key: 'harvestDate', label: f.harvestDate, value: '', dotted: true },
    { key: 'latinName', label: f.latinName, value: '', dotted: false },
    { key: 'origin', label: f.origin, value: '', dotted: false },
    { key: 'sowingIndoor', label: f.sowingIndoor, value: '', dotted: false },
    { key: 'sowingOutdoor', label: f.sowingOutdoor, value: '', dotted: false },
    { key: 'harvestPeriod', label: f.harvestPeriod, value: '', dotted: false },
    { key: 'exposure', label: f.exposure, value: '', dotted: false },
    { key: 'water', label: f.water, value: '', dotted: false },
  ];
}

function loadDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDraft() {
  try {
    const payload = {
      seedName: clampText(state.seedName, 60),
      matchedSeedId: typeof state.matchedSeedId === 'string' ? clampText(state.matchedSeedId, 40) : null,
      illustrationMode: ['blank', 'art', 'photo'].includes(state.illustrationMode) ? state.illustrationMode : 'blank',
      artId: typeof state.artId === 'string' ? clampText(state.artId, 40) : null,
      photoDataUrl: isSafeDataImageUrl(state.photoDataUrl) ? state.photoDataUrl : '',
      bw: Boolean(state.bw),
      paper: Object.hasOwn(PAPER_FORMATS, state.paper) ? state.paper : 'a4',
      margin: state.margin === 0 ? 0 : 5,
      guideStrip: Boolean(state.guideStrip),
      rows: state.rows.slice(0, MAX_DETAIL_ROWS).map((r) => ({
        key: typeof r.key === 'string' ? clampText(r.key, 32) : '',
        label: clampText(r.label, 48),
        value: clampText(r.value, 140),
        dotted: Boolean(r.dotted),
      })),
      touchedKeys: Array.from(state.touchedKeys).slice(0, 32),
    };
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

async function ensureCatalogAndArt() {
  if (!catalogModule || !artModule) {
    const [cat, art] = await Promise.all([
      import('./seeds-catalog.js'),
      import('./botanical-art.js'),
    ]);
    catalogModule = cat;
    artModule = art;
  }
  return { catalog: catalogModule, art: artModule };
}

async function ensureQrModule() {
  if (!qrModule) {
    qrModule = await import('./qr-svg.js');
  }
  return qrModule;
}

/* Update CSS custom properties & @page size via CSSOM (no inline <style>, CSP-safe!) */
function applyPaperPageSize(paperId) {
  const fmt = getPaperFormat(paperId);
  document.documentElement.style.setProperty('--paper-w', String(fmt.width));
  document.documentElement.style.setProperty('--paper-h', String(fmt.height));

  try {
    for (const sheet of document.styleSheets) {
      if (sheet.href && !sheet.href.startsWith(window.location.origin)) continue;
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (typeof CSSPageRule !== 'undefined' && rule instanceof CSSPageRule) {
          rule.style.size = `${fmt.width}mm ${fmt.height}mm`;
          rule.style.margin = '0';
          return;
        }
      }
    }
  } catch {
    // Ignore CSSOM fallback if unsupported
  }
}

function updateSummaryMeta() {
  const fmt = getPaperFormat(state.paper);
  const meta = document.getElementById('options-summary-meta');
  if (meta) {
    meta.textContent = `${fmt.label} · ${state.margin} mm`;
  }
  const caption = document.getElementById('paper-caption');
  if (caption && activeLocale) {
    caption.textContent = t(activeLocale, 'editor.previewCaption', {
      paper: fmt.label,
      w: fmt.width,
      h: fmt.height,
    });
  }
}

function renderPreview() {
  if (!activeLocale) return;
  const sheet = document.getElementById('paper-sheet');
  sheet.replaceChildren();
  const renderArtFn = artModule ? artModule.renderBotanicalArt : null;
  const svg = renderSeedBagSvg(state, activeLocale, { renderArt: renderArtFn });
  sheet.appendChild(svg);
  updateSummaryMeta();
  applyPreviewZoom();
}

function applyPreviewZoom() {
  const panel = document.getElementById('panel-preview');
  const outBtn = document.getElementById('btn-zoom-out');
  const inBtn = document.getElementById('btn-zoom-in');
  const resetBtn = document.getElementById('btn-zoom-reset');
  const fitWidthBtn = document.getElementById('btn-zoom-fit-width');
  if (!panel || !outBtn || !inBtn || !resetBtn || !fitWidthBtn) return;

  panel.dataset.zoomMode = state.previewZoomMode;
  panel.style.setProperty('--preview-zoom', String(state.previewZoom));

  const pct = `${Math.round(state.previewZoom * 100)}%`;
  const fitLabel = activeLocale ? t(activeLocale, 'editor.zoomFit') : 'Fit';
  resetBtn.textContent = state.previewZoomMode === 'custom' ? pct : fitLabel;
  resetBtn.setAttribute('aria-pressed', String(state.previewZoomMode === 'fit'));
  fitWidthBtn.setAttribute('aria-pressed', String(state.previewZoomMode === 'width'));

  outBtn.disabled = state.previewZoomMode === 'custom' && state.previewZoom <= ZOOM_MIN;
  inBtn.disabled = state.previewZoomMode === 'custom' && state.previewZoom >= ZOOM_MAX;
}

function stepPreviewZoom(delta) {
  const next = state.previewZoomMode === 'custom'
    ? state.previewZoom + delta
    : 1 + delta;
  state.previewZoomMode = 'custom';
  state.previewZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(next * 100) / 100));
  applyPreviewZoom();
}

function renderThumb() {
  const frame = document.getElementById('thumb-frame');
  frame.replaceChildren();
  if (state.illustrationMode === 'photo' && isSafeDataImageUrl(state.photoDataUrl)) {
    const img = makeEl('img', {
      src: state.photoDataUrl,
      alt: '',
      ...(state.bw ? { class: 'is-bw' } : {}),
    });
    frame.appendChild(img);
    return;
  }
  if (state.illustrationMode === 'art' && state.artId && artModule) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 110');
    artModule.renderBotanicalArt(svg, state.artId, state.bw);
    frame.appendChild(svg);
    return;
  }
  const placeholder = makeEl('div', { class: 'thumb-dashed' }, '—');
  frame.appendChild(placeholder);
}

function renderDetailsList() {
  const list = document.getElementById('details-list');
  list.replaceChildren();

  state.rows.forEach((row, index) => {
    const rowEl = makeEl('div', { class: 'detail-row' });

    const labelInput = makeEl('input', {
      type: 'text',
      class: 'detail-label-input',
      value: row.label,
      maxlength: '48',
      'aria-label': t(activeLocale, 'editor.rowLabelAria', { n: index + 1 }),
    });
    labelInput.addEventListener('input', (e) => {
      state.rows[index].label = clampText(e.target.value, 48);
      if (state.rows[index].key) state.touchedKeys.add(state.rows[index].key);
      saveDraft();
      renderPreview();
    });

    const valInput = makeEl('input', {
      type: 'text',
      class: 'detail-value-input',
      value: row.value,
      maxlength: '140',
      placeholder: row.dotted ? t(activeLocale, 'editor.dottedPlaceholder') : '',
      'aria-label': t(activeLocale, 'editor.rowValueAria', { label: row.label || index + 1 }),
    });
    valInput.addEventListener('input', (e) => {
      const val = clampText(e.target.value, 140);
      state.rows[index].value = val;
      if (index === 0 && row.key === 'harvestDate') {
        state.rows[index].dotted = val.trim() === '';
      }
      if (row.key) state.touchedKeys.add(row.key);
      saveDraft();
      renderPreview();
    });

    const rmBtn = makeEl('button', {
      type: 'button',
      class: 'detail-remove',
      'aria-label': t(activeLocale, 'editor.rowRemoveAria', { label: row.label || index + 1 }),
    }, '×');
    rmBtn.addEventListener('click', () => {
      if (row.key) state.touchedKeys.add(row.key);
      state.rows.splice(index, 1);
      saveDraft();
      renderDetailsList();
      renderPreview();
    });

    rowEl.append(labelInput, valInput, rmBtn);
    list.appendChild(rowEl);
  });
}

function renderFoldingDialogSteps() {
  const grid = document.getElementById('modal-folding-steps');
  grid.replaceChildren();
  const steps = activeLocale?.folding?.steps || [];
  steps.forEach((step, idx) => {
    const card = makeEl('div', { class: 'fold-step-card' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 60 44');
    svg.setAttribute('aria-hidden', 'true');
    appendFoldDiagram(svg, idx + 1, 60, 44, '#1f3a2c');
    card.append(
      svg,
      makeEl('div', { class: 'fold-step-title' }, step.title),
      makeEl('div', { class: 'fold-step-desc' }, step.desc),
    );
    grid.appendChild(card);
  });
}

function updatePresetActiveState() {
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === state.matchedSeedId);
  });
}

function updateAutoFillBanner(displayName = '') {
  const banner = document.getElementById('autofill-banner');
  const txt = document.getElementById('autofill-text');
  if (displayName && state.matchedSeedId) {
    txt.textContent = t(activeLocale, 'editor.autoFillStatus', { name: displayName });
    banner.hidden = false;
  } else {
    banner.hidden = true;
  }
}

function applyLocaleToDom() {
  document.documentElement.lang = activeLocale.code;
  document.documentElement.dir = activeLocale.dir || 'ltr';
  document.title = t(activeLocale, 'meta.title');
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', t(activeLocale, 'meta.description'));

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    let val = t(activeLocale, key);
    if (val !== key) {
      if (activeForge.forge === 'gitlab' && (key === 'contact.submit' || key === 'contact.emailPrefix')) {
        val = val.replaceAll('GitHub', 'GitLab');
      }
      node.textContent = val;
    }
  });

  document.getElementById('seed-name').placeholder = t(activeLocale, 'editor.seedPlaceholder');
  document.getElementById('icon-search').placeholder = t(activeLocale, 'icons.searchPlaceholder');
  document.getElementById('contact-subject').placeholder = t(activeLocale, 'contact.subjectPlaceholder');
  document.getElementById('contact-message').placeholder = t(activeLocale, 'contact.messagePlaceholder');

  const closeLabel = t(activeLocale, 'common.close');
  document.querySelectorAll('.icon-close').forEach((btn) => btn.setAttribute('aria-label', closeLabel));

  const starLink = document.getElementById('github-star-link');
  if (starLink) {
    let starLabel = t(activeLocale, 'header.starLabel');
    if (activeForge.forge === 'gitlab') {
      starLabel = starLabel.replaceAll('GitHub', 'GitLab').replaceAll(SITE_CONFIG.repo, activeForge.repo);
    }
    starLink.setAttribute('aria-label', starLabel);
  }

  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.value = activeLocale.code;
    langSelect.setAttribute('aria-label', t(activeLocale, 'header.language'));
  }

  const toolbar = document.getElementById('preview-toolbar');
  if (toolbar) toolbar.setAttribute('aria-label', t(activeLocale, 'editor.zoomControls'));
  const zoomOutBtn = document.getElementById('btn-zoom-out');
  if (zoomOutBtn) zoomOutBtn.setAttribute('aria-label', t(activeLocale, 'editor.zoomOut'));
  const zoomInBtn = document.getElementById('btn-zoom-in');
  if (zoomInBtn) zoomInBtn.setAttribute('aria-label', t(activeLocale, 'editor.zoomIn'));
  const zoomResetBtn = document.getElementById('btn-zoom-reset');
  if (zoomResetBtn) zoomResetBtn.setAttribute('aria-label', t(activeLocale, 'editor.zoomReset'));

  renderFoldingDialogSteps();
  renderDetailsList();
  renderThumb();
  renderPreview();
}

function populateLanguageSelector() {
  const select = document.getElementById('lang-select');
  select.replaceChildren();
  for (const loc of SUPPORTED_LOCALES) {
    select.appendChild(makeEl('option', { value: loc.code }, loc.name));
  }
}

/**
 * Smart non-destructive auto-fill when user types a recognized seed name in any of the 12 languages.
 * Preserves every row whose key is in state.touchedKeys and never overwrites uploaded photos.
 */
function applySeedAutoFill(seed, displayName) {
  if (!catalogModule) return;

  lastAutoFillSnapshot = {
    matchedSeedId: state.matchedSeedId,
    illustrationMode: state.illustrationMode,
    artId: state.artId,
    rows: state.rows.map((r) => ({ ...r })),
  };

  const existingByKey = new Map();
  for (const row of state.rows) {
    if (row.key) existingByKey.set(row.key, row);
  }

  const originRow = existingByKey.get('origin');
  const existingOrigin = originRow ? originRow.value : '';
  const suggested = catalogModule.formatSeedRows(seed, activeLocale, existingOrigin);

  const nextRows = [];
  const usedKeys = new Set();

  for (const sRow of suggested) {
    usedKeys.add(sRow.key);
    if (state.touchedKeys.has(sRow.key) && existingByKey.has(sRow.key)) {
      nextRows.push(existingByKey.get(sRow.key));
    } else {
      nextRows.push(sRow);
    }
  }
  // Preserve custom user-added rows
  for (const row of state.rows) {
    if (!row.key || (!usedKeys.has(row.key) && state.touchedKeys.has(row.key))) {
      nextRows.push(row);
    }
  }

  state.matchedSeedId = seed.id;
  state.rows = nextRows;

  // Never overwrite a user-uploaded photo
  if (state.illustrationMode !== 'photo') {
    state.illustrationMode = 'art';
    state.artId = seed.art;
  }

  renderDetailsList();
  renderThumb();
  renderPreview();
  updatePresetActiveState();
  updateAutoFillBanner(displayName || state.seedName);
  saveDraft();
}

async function handleSeedNameInput(rawValue) {
  const seq = ++seedInputSeq;
  const value = clampText(rawValue, 60);
  state.seedName = value;
  renderPreview();
  saveDraft();

  if (value.trim().length < 2) {
    state.matchedSeedId = null;
    updatePresetActiveState();
    updateAutoFillBanner('');
    return;
  }

  const { catalog } = await ensureCatalogAndArt();
  if (seq !== seedInputSeq) return;
  const match = catalog.matchSeed(value);
  if (match && match.id !== state.matchedSeedId) {
    applySeedAutoFill(match, value.trim());
  } else if (!match && state.matchedSeedId) {
    state.matchedSeedId = null;
    updatePresetActiveState();
    updateAutoFillBanner('');
  } else if (match) {
    updateAutoFillBanner(value.trim());
  }
}

async function handlePresetClick(presetId) {
  const seq = ++seedInputSeq;
  const { catalog } = await ensureCatalogAndArt();
  if (seq !== seedInputSeq) return;
  const seed = catalog.getSeedById(presetId);
  if (!seed) return;
  const localizedName = t(activeLocale, `presets.${presetId}`);
  state.seedName = localizedName;
  document.getElementById('seed-name').value = localizedName;
  // Reset touched flags on preset click for crisp preset switching unless user uploaded a photo
  state.touchedKeys.delete('latinName');
  state.touchedKeys.delete('sowingIndoor');
  state.touchedKeys.delete('sowingOutdoor');
  state.touchedKeys.delete('harvestPeriod');
  state.touchedKeys.delete('exposure');
  state.touchedKeys.delete('water');
  state.touchedKeys.delete('hardiness');
  state.illustrationMode = 'art';
  applySeedAutoFill(seed, localizedName);
}

function undoLastAutoFill() {
  if (!lastAutoFillSnapshot) return;
  state.matchedSeedId = lastAutoFillSnapshot.matchedSeedId;
  state.illustrationMode = lastAutoFillSnapshot.illustrationMode;
  state.artId = lastAutoFillSnapshot.artId;
  state.rows = lastAutoFillSnapshot.rows;
  lastAutoFillSnapshot = null;
  updateAutoFillBanner('');
  updatePresetActiveState();
  renderDetailsList();
  renderThumb();
  renderPreview();
  saveDraft();
}

function showUploadError(messageKey) {
  const errEl = document.getElementById('upload-error');
  if (!messageKey) {
    errEl.hidden = true;
    errEl.textContent = '';
    return;
  }
  errEl.textContent = t(activeLocale, messageKey);
  errEl.hidden = false;
}

async function handlePhotoUpload(file) {
  showUploadError('');
  if (!file) return;
  try {
    const dataUrl = await sanitizeImageFile(file);
    state.photoDataUrl = dataUrl;
    state.illustrationMode = 'photo';
    renderThumb();
    renderPreview();
    saveDraft();
  } catch (err) {
    const code = err && err.message;
    if (code === 'svg_blocked') showUploadError('errors.svgBlocked');
    else if (code === 'file_too_large') showUploadError('errors.fileTooLarge');
    else if (code === 'invalid_type') showUploadError('errors.invalidType');
    else showUploadError('errors.decodeFailed');
  }
}

async function populateIconPicker(filterText = '') {
  const { art, catalog } = await ensureCatalogAndArt();
  const grid = document.getElementById('icon-picker-grid');
  grid.replaceChildren();
  const q = catalog.normalizeQuery(filterText);

  for (const artId of art.ART_IDS) {
    const seed = catalog.getSeedById(artId);
    const label = seed ? seed.id.replace(/_/g, ' ') : artId.replace(/_/g, ' ');
    if (q) {
      const matchesId = catalog.normalizeQuery(label).includes(q);
      const matchesAlias = seed && seed.aliases.some((a) => catalog.normalizeQuery(a).includes(q));
      const matchesLatin = seed && catalog.normalizeQuery(seed.latin).includes(q);
      if (!matchesId && !matchesAlias && !matchesLatin) continue;
    }

    const btn = makeEl('button', {
      type: 'button',
      class: `icon-pick-btn${state.illustrationMode === 'art' && state.artId === artId ? ' is-selected' : ''}`,
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 110');
    svg.setAttribute('aria-hidden', 'true');
    art.renderBotanicalArt(svg, artId, state.bw);

    btn.append(svg, makeEl('span', {}, label));
    btn.addEventListener('click', () => {
      state.illustrationMode = 'art';
      state.artId = artId;
      renderThumb();
      renderPreview();
      saveDraft();
      document.getElementById('dialog-icons').close();
    });
    grid.appendChild(btn);
  }
  iconPickerLoaded = true;
}

function setupTipDialog() {
  const tipBtn = document.getElementById('btn-tip-nav');
  if (!activeDonations.hasAny) {
    tipBtn.hidden = true;
    return;
  }
  tipBtn.hidden = false;

  const linksContainer = document.getElementById('tip-links');
  linksContainer.replaceChildren();

  const addPayLink = (labelKey, url, qrUrl = '') => {
    if (!url) return;
    let displayHost = url;
    try {
      const parsed = new URL(url);
      displayHost = `${parsed.hostname}${parsed.pathname}`.replace(/\/$/, '');
    } catch {
      // Keep url
    }
    const row = makeEl('div', { class: 'pay-row' });
    const a = makeEl('a', {
      class: 'pay-btn',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    a.append(
      makeEl('span', { class: 'pay-name' }, t(activeLocale, labelKey)),
      makeEl('span', { class: 'pay-handle' }, `${displayHost} ↗`),
    );
    row.appendChild(a);

    if (qrUrl) {
      const details = makeEl('details', { class: 'pay-qr-disclosure' });
      details.appendChild(makeEl('summary', { class: 'pay-qr-toggle' }, 'QR'));
      const imgWrap = makeEl('div', { class: 'pay-qr-wrap' });
      const img = makeEl('img', {
        src: qrUrl,
        alt: `${t(activeLocale, labelKey)} QR code`,
        width: '164',
        height: '164',
        loading: 'lazy',
      });
      imgWrap.appendChild(img);
      details.appendChild(imgWrap);
      row.appendChild(details);
    }

    linksContainer.appendChild(row);
  };

  addPayLink('tip.paypal', activeDonations.paypal, activeDonations.paypalQr);
  addPayLink('tip.revolut', activeDonations.revolut, activeDonations.revolutQr);

  const cryptoSection = document.getElementById('crypto-section');
  if (activeDonations.crypto.length > 0) {
    cryptoSection.hidden = false;
  } else {
    cryptoSection.hidden = true;
  }
}

async function renderActiveCryptoEntry() {
  if (activeDonations.crypto.length === 0) return;
  if (activeCryptoIndex >= activeDonations.crypto.length) activeCryptoIndex = 0;
  const entry = activeDonations.crypto[activeCryptoIndex];

  const tabs = document.getElementById('crypto-chains');
  tabs.replaceChildren();
  if (activeDonations.crypto.length > 1) {
    tabs.hidden = false;
    activeDonations.crypto.forEach((item, idx) => {
      const b = makeEl('button', {
        type: 'button',
        class: `chain-tab${idx === activeCryptoIndex ? ' is-active' : ''}`,
      }, item.label);
      b.addEventListener('click', () => {
        activeCryptoIndex = idx;
        renderActiveCryptoEntry();
      });
      tabs.appendChild(b);
    });
  } else {
    tabs.hidden = true;
  }

  document.getElementById('crypto-address').textContent = entry.address;
  document.getElementById('copy-status').textContent = '';

  const qrBox = document.getElementById('qr-container');
  qrBox.replaceChildren();
  const qr = await ensureQrModule();
  qrBox.appendChild(qr.renderQRSvg(entry.uri));
}

function updateContactLinks() {
  const category = document.getElementById('contact-type').value;
  const subject = document.getElementById('contact-subject').value;
  const message = document.getElementById('contact-message').value;

  const issueUrl = buildIssueUrl({
    forge: activeForge.forge,
    repo: activeForge.repo,
    category,
    subject,
    message,
    lang: state.lang,
  });
  document.getElementById('contact-submit-link').setAttribute('href', issueUrl);

  const emailRow = document.getElementById('contact-email-row');
  if (isSafeMailto(SITE_CONFIG.contactEmail)) {
    emailRow.hidden = false;
    const mailUrl = buildMailtoUrl({
      email: SITE_CONFIG.contactEmail,
      subject,
      message,
    });
    document.getElementById('contact-email-link').setAttribute('href', mailUrl);
  } else {
    emailRow.hidden = true;
  }
}

async function fetchGitHubStars() {
  try {
    const res = await fetch('./data/stats.json', { credentials: 'same-origin' });
    if (!res.ok) return;
    const data = await res.json();
    const count = Number(data?.stars);
    if (Number.isFinite(count) && count >= 0) {
      document.getElementById('star-count').textContent = String(Math.floor(count));
    }
  } catch {
    // Silent fallback keeps initial 0
  }
}

function setMobileTab(tab) {
  document.body.dataset.mobileTab = tab;
  document.getElementById('tab-edit').setAttribute('aria-selected', String(tab === 'edit'));
  document.getElementById('tab-preview').setAttribute('aria-selected', String(tab === 'preview'));
}

function resetDraft() {
  seedInputSeq += 1;
  state.seedName = '';
  state.matchedSeedId = null;
  state.illustrationMode = 'blank';
  state.artId = null;
  state.photoDataUrl = '';
  state.bw = false;
  state.paper = 'a4';
  state.margin = 5;
  state.guideStrip = true;
  state.rows = defaultRows(activeLocale);
  state.touchedKeys = new Set();
  lastAutoFillSnapshot = null;

  document.getElementById('seed-name').value = '';
  document.getElementById('opt-bw').checked = false;
  document.getElementById('paper-select').value = 'a4';
  document.querySelector('input[name="margin"][value="5"]').checked = true;
  document.getElementById('opt-guide-strip').checked = true;
  showUploadError('');
  updateAutoFillBanner('');
  updatePresetActiveState();
  applyPaperPageSize('a4');
  renderDetailsList();
  renderThumb();
  renderPreview();
  try {
    window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}

async function switchLanguage(code) {
  const seq = ++langSwitchSeq;
  const loaded = await loadLocale(code);
  if (seq !== langSwitchSeq) return;
  state.lang = code;
  saveLocalePreference(code);
  activeLocale = loaded;

  // Translate untouched default row labels & auto-filled seed care values cleanly
  if (state.matchedSeedId && catalogModule) {
    const seed = catalogModule.getSeedById(state.matchedSeedId);
    if (seed) {
      const existingByKey = new Map(state.rows.filter((r) => r.key).map((r) => [r.key, r]));
      const originVal = existingByKey.get('origin')?.value || '';
      const fresh = catalogModule.formatSeedRows(seed, activeLocale, originVal);
      state.rows = fresh.map((fr) =>
        state.touchedKeys.has(fr.key) && existingByKey.has(fr.key) ? existingByKey.get(fr.key) : fr,
      );
    }
  } else {
    state.rows = state.rows.map((row) => {
      if (row.key && !state.touchedKeys.has(row.key) && Object.hasOwn(activeLocale.fields, row.key)) {
        return { ...row, label: activeLocale.fields[row.key] };
      }
      return row;
    });
  }

  setupTipDialog();
  updateContactLinks();
  applyLocaleToDom();
  if (state.matchedSeedId) updateAutoFillBanner(state.seedName.trim());
  if (iconPickerLoaded) populateIconPicker(document.getElementById('icon-search').value);
}

function bindDialogs() {
  document.querySelectorAll('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.openDialog;
      const dlg = document.getElementById(id);
      if (!dlg) return;
      lastDialogTrigger = btn;

      if (id === 'dialog-tip') {
        setupTipDialog();
        dlg.showModal();
        await renderActiveCryptoEntry();
        return;
      }
      if (id === 'dialog-contact') {
        updateContactLinks();
      }
      dlg.showModal();
    });
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = btn.closest('dialog');
      if (dlg) dlg.close();
    });
  });

  document.querySelectorAll('dialog').forEach((dlg) => {
    // Fallback backdrop click dismissal for browsers without closedby="any"
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => {
      if (lastDialogTrigger && typeof lastDialogTrigger.focus === 'function') {
        lastDialogTrigger.focus();
        lastDialogTrigger = null;
      }
    });
  });
}

function updateShortcutHint() {
  const kbd = document.getElementById('shortcut-kbd');
  if (!kbd) return;
  const isMac = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent || '');
  kbd.textContent = isMac ? '⌘P' : 'Ctrl+P';
}

async function init() {
  populateLanguageSelector();
  updateShortcutHint();

  const repoUrl = activeForge.repoUrl;
  document.getElementById('github-star-link').setAttribute('href', repoUrl);
  document.getElementById('footer-repo-link').setAttribute('href', repoUrl);
  document.getElementById('footer-repo-link').textContent = activeForge.repo;

  state.lang = detectInitialLocale();
  activeLocale = await loadLocale(state.lang);

  // Restore saved draft if present
  const draft = loadDraft();
  if (draft) {
    state.seedName = clampText(draft.seedName || '', 60);
    state.matchedSeedId = typeof draft.matchedSeedId === 'string' ? clampText(draft.matchedSeedId, 40) : null;
    state.illustrationMode = ['blank', 'art', 'photo'].includes(draft.illustrationMode) ? draft.illustrationMode : 'blank';
    state.artId = typeof draft.artId === 'string' ? clampText(draft.artId, 40) : null;
    state.photoDataUrl = isSafeDataImageUrl(draft.photoDataUrl) ? draft.photoDataUrl : '';
    state.bw = Boolean(draft.bw);
    state.paper = Object.hasOwn(PAPER_FORMATS, draft.paper) ? draft.paper : 'a4';
    state.margin = draft.margin === 0 ? 0 : 5;
    state.guideStrip = draft.guideStrip !== false;
    const validRows = Array.isArray(draft.rows)
      ? draft.rows
        .filter((r) => r && typeof r === 'object')
        .slice(0, MAX_DETAIL_ROWS)
        .map((r) => ({
          key: typeof r.key === 'string' ? clampText(r.key, 32) : '',
          label: clampText(r.label || '', 48),
          value: clampText(r.value || '', 140),
          dotted: Boolean(r.dotted),
        }))
      : [];
    state.rows = validRows.length ? validRows : defaultRows(activeLocale);
    state.touchedKeys = new Set(
      Array.isArray(draft.touchedKeys)
        ? draft.touchedKeys.filter((k) => typeof k === 'string').slice(0, 32).map((k) => clampText(k, 32))
        : [],
    );

    document.getElementById('seed-name').value = state.seedName;
    document.getElementById('opt-bw').checked = state.bw;
    document.getElementById('paper-select').value = state.paper;
    const marginRadio = document.querySelector(`input[name="margin"][value="${state.margin}"]`);
    if (marginRadio) marginRadio.checked = true;
    document.getElementById('opt-guide-strip').checked = state.guideStrip;

    if (state.illustrationMode === 'art' && state.artId) {
      await ensureCatalogAndArt();
    }
  } else {
    state.rows = defaultRows(activeLocale);
  }

  applyPaperPageSize(state.paper);
  setupTipDialog();
  updateContactLinks();
  applyLocaleToDom();
  updatePresetActiveState();
  if (state.matchedSeedId) updateAutoFillBanner(state.seedName.trim());

  // Same-origin static stars snapshot
  fetchGitHubStars();

  // Events
  document.getElementById('lang-select').addEventListener('change', (e) => {
    switchLanguage(e.target.value);
  });

  document.getElementById('seed-form').addEventListener('submit', (e) => e.preventDefault());

  document.getElementById('seed-name').addEventListener('input', (e) => {
    handleSeedNameInput(e.target.value);
  });

  document.getElementById('btn-undo-autofill').addEventListener('click', undoLastAutoFill);

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => handlePresetClick(btn.dataset.preset));
  });

  document.getElementById('btn-upload-photo').addEventListener('click', () => {
    document.getElementById('photo-input').click();
  });

  document.getElementById('photo-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    await handlePhotoUpload(file);
    e.target.value = '';
  });

  document.getElementById('btn-swap-icon').addEventListener('click', async () => {
    lastDialogTrigger = document.getElementById('btn-swap-icon');
    await populateIconPicker(document.getElementById('icon-search').value);
    document.getElementById('dialog-icons').showModal();
  });

  document.getElementById('icon-search').addEventListener('input', (e) => {
    populateIconPicker(e.target.value);
  });

  document.getElementById('btn-blank-frame').addEventListener('click', () => {
    state.illustrationMode = 'blank';
    showUploadError('');
    renderThumb();
    renderPreview();
    saveDraft();
  });

  document.getElementById('opt-bw').addEventListener('change', (e) => {
    state.bw = e.target.checked;
    renderThumb();
    renderPreview();
    saveDraft();
  });

  document.getElementById('btn-add-row').addEventListener('click', () => {
    if (state.rows.length >= MAX_DETAIL_ROWS) return;
    state.rows.push({ key: '', label: '', value: '', dotted: false });
    saveDraft();
    renderDetailsList();
    renderPreview();
  });

  document.getElementById('paper-select').addEventListener('change', (e) => {
    state.paper = Object.hasOwn(PAPER_FORMATS, e.target.value) ? e.target.value : 'a4';
    applyPaperPageSize(state.paper);
    renderPreview();
    saveDraft();
  });

  document.querySelectorAll('input[name="margin"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.margin = Number(e.target.value) === 0 ? 0 : 5;
      renderPreview();
      saveDraft();
    });
  });

  document.getElementById('opt-guide-strip').addEventListener('change', (e) => {
    state.guideStrip = e.target.checked;
    renderPreview();
    saveDraft();
  });

  document.getElementById('btn-reset').addEventListener('click', resetDraft);
  document.getElementById('btn-print').addEventListener('click', () => window.print());

  document.getElementById('btn-zoom-out').addEventListener('click', () => stepPreviewZoom(-ZOOM_STEP));
  document.getElementById('btn-zoom-in').addEventListener('click', () => stepPreviewZoom(ZOOM_STEP));
  document.getElementById('btn-zoom-reset').addEventListener('click', () => {
    state.previewZoomMode = 'fit';
    state.previewZoom = 1;
    applyPreviewZoom();
  });
  document.getElementById('btn-zoom-fit-width').addEventListener('click', () => {
    state.previewZoomMode = state.previewZoomMode === 'width' ? 'fit' : 'width';
    if (state.previewZoomMode === 'fit') state.previewZoom = 1;
    applyPreviewZoom();
  });

  document.getElementById('tab-edit').addEventListener('click', () => setMobileTab('edit'));
  document.getElementById('tab-preview').addEventListener('click', () => setMobileTab('preview'));

  // Contact live link updates
  document.getElementById('contact-form').addEventListener('submit', (e) => e.preventDefault());
  ['contact-type', 'contact-subject', 'contact-message'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateContactLinks);
    document.getElementById(id).addEventListener('change', updateContactLinks);
  });

  // Crypto copy button
  document.getElementById('btn-copy-crypto').addEventListener('click', async () => {
    const entry = activeDonations.crypto[activeCryptoIndex];
    if (!entry) return;
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(entry.address);
      status.textContent = t(activeLocale, 'tip.copied');
    } catch {
      status.textContent = t(activeLocale, 'tip.copyFailed');
    }
  });

  bindDialogs();
}

init();
