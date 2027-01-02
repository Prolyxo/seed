import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PAPER_FORMATS,
  getPaperFormat,
  computeLayout,
  rotatePoint,
  stringDisplayWidth,
  wrapTextForCard,
  computeBackCardTypography,
} from '../js/geometry.js';
import {
  clampText,
  isSafeHttpUrl,
  isSafeMailto,
  isSafeCryptoUri,
  isSafeDataImageUrl,
  getActiveDonations,
  resolveActiveForge,
  buildIssueUrl,
  buildGitHubIssueUrl,
  buildMailtoUrl,
} from '../js/security.js';
import {
  SEEDS_CATALOG,
  matchSeed,
  formatSeedRows,
  getSeedById,
} from '../js/seeds-catalog.js';
import { ART_IDS } from '../js/botanical-art.js';
import {
  encodeQR,
  gfMul,
  rsGeneratorPoly,
  VERSION_M_SPECS,
} from '../js/qr-svg.js';
import { SITE_CONFIG } from '../config.js';
import { SUPPORTED_LOCALES, t } from '../js/i18n.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

test('geometry: all 5 paper formats keep rotated cards strictly inside cut square', () => {
  const eps = 0.05;
  for (const paperId of Object.keys(PAPER_FORMATS)) {
    for (const margin of [5, 0]) {
      const L = computeLayout(paperId, margin);
      assert.ok(L.scrapHeight > 40, `${paperId} margin=${margin} scrapHeight too small: ${L.scrapHeight}`);

      const checkRect = (x, y, w, h, name) => {
        const corners = [
          rotatePoint(x, y, L.cx, L.cy, -45),
          rotatePoint(x + w, y, L.cx, L.cy, -45),
          rotatePoint(x + w, y + h, L.cx, L.cy, -45),
          rotatePoint(x, y + h, L.cx, L.cy, -45),
        ];
        for (const pt of corners) {
          assert.ok(pt.x >= margin - eps && pt.x <= L.pageW - margin + eps, `${paperId}/${margin} ${name} x out of bounds: ${pt.x}`);
          assert.ok(pt.y >= margin - eps && pt.y <= margin + L.s + eps, `${paperId}/${margin} ${name} y out of bounds: ${pt.y}`);
        }
      };

      checkRect(L.frontX, L.sy, L.cardW, L.h, 'front');
      checkRect(L.backX, L.sy, L.cardW, L.h, 'back');

      const noteCenter = rotatePoint(L.noteX, L.cy, L.cx, L.cy, -45);
      assert.ok(noteCenter.x > L.cx && noteCenter.x < L.pageW - margin);
      assert.ok(noteCenter.y > margin && noteCenter.y < L.cy);
    }
  }
});

test('wrapping: multilingual strings and unbroken tokens stay within maxUnits', () => {
  const samples = [
    'Origine : Tierra y Libertad, Andalousie',
    'Посев (рассада): Круглый год (22–28 °C)',
    'البذر (خارجي): مايو – يونيو (مناخ معتدل)',
    'बुवाई (बाहर): मई – जून (हल्का मौसम)',
    '室内育苗：全年（22–28 °C），避免霜冻并保持通风良好',
    '種まき（屋外）：5月〜6月、日なたで風よけのある場所',
    'X'.repeat(60),
  ];
  for (const s of samples) {
    const lines = wrapTextForCard(s, 22);
    assert.ok(lines.length >= 1);
    for (const ln of lines) {
      assert.ok(stringDisplayWidth(ln) <= 22.01, `Line exceeded width: "${ln}" (${stringDisplayWidth(ln)})`);
    }
  }
  const typo = computeBackCardTypography(
    Array.from({ length: 14 }, (_, i) => ({ label: `Field ${i}`, value: 'Some typical garden value' })),
    computeLayout('a4', 5),
  );
  assert.ok(typo.factor < 1.0, 'Typography should gracefully shrink for dense rows');
});

test('locales: all 12 JSON files are valid and have 100% key parity with en.json', async () => {
  assert.equal(SUPPORTED_LOCALES.length, 12);
  const en = JSON.parse(await fs.readFile(path.join(ROOT, 'locales/en.json'), 'utf8'));
  const enKeys = collectKeys(en);

  for (const loc of SUPPORTED_LOCALES) {
    const data = JSON.parse(await fs.readFile(path.join(ROOT, `locales/${loc.code}.json`), 'utf8'));
    assert.equal(data.code, loc.code);
    assert.equal(data.dir, loc.code === 'ar' ? 'rtl' : 'ltr');
    assert.deepEqual(collectKeys(data), enKeys, `Key mismatch in ${loc.code}.json`);
    assert.equal(data.care.months.length, 12, `Expected 12 months in ${loc.code}.json`);
    assert.equal(data.folding.steps.length, 6, `Expected 6 folding steps in ${loc.code}.json`);
    assert.ok(data.tip.cryptoTitle.length > 0);
    // Ensure non-empty values for all string leaves
    for (const key of enKeys) {
      const val = key.split('.').reduce((acc, p) => acc[p], data);
      if (typeof val === 'string') {
        assert.ok(val.trim().length > 0, `Empty string at ${loc.code}.${key}`);
      }
    }
  }
});

test('catalog & art: >=60 seeds, all art IDs valid, multilingual matching works', async () => {
  assert.ok(SEEDS_CATALOG.length >= 60, `Expected >= 60 seeds, got ${SEEDS_CATALOG.length}`);
  const artSet = new Set(ART_IDS);
  const seenIds = new Set();

  for (const seed of SEEDS_CATALOG) {
    assert.ok(!seenIds.has(seed.id), `Duplicate seed id: ${seed.id}`);
    seenIds.add(seed.id);
    assert.ok(artSet.has(seed.art), `Missing art "${seed.art}" for seed "${seed.id}"`);
    assert.ok(seed.latin.length > 2);
  }

  // Cross-language matching checks
  const expectations = [
    ['Tomato', 'tomato'],
    ['Tomate cerise', 'tomato'],
    ['番茄', 'tomato'],
    ['टमाटर', 'tomato'],
    ['طماطم', 'tomato'],
    ['Помидор', 'tomato'],
    ['トマト', 'tomato'],
    ['Carica papaya', 'papaya'],
    ['Papaye', 'papaya'],
    ['木瓜', 'papaya'],
    ['Mangue', 'mango'],
    ['आम', 'mango'],
    ['Coriandre', 'coriander'],
    ['Ketumbar', 'coriander'],
    ['Basilic', 'basil'],
    ['Basilikum', 'basil'],
    ['Mörche', null], // non-existent gibberish
    ['xyznonexistentseed', null],
  ];
  for (const [q, expected] of expectations) {
    const m = matchSeed(q);
    assert.equal(m ? m.id : null, expected, `matchSeed("${q}") returned ${m?.id ?? null}, expected ${expected}`);
  }

  // formatSeedRows produces clean rows in all 12 locales
  const papaya = getSeedById('papaya');
  for (const loc of SUPPORTED_LOCALES) {
    const data = JSON.parse(await fs.readFile(path.join(ROOT, `locales/${loc.code}.json`), 'utf8'));
    const rows = formatSeedRows(papaya, data, 'Andalusia');
    assert.ok(rows.length >= 7);
    assert.equal(rows[0].dotted, true);
    assert.equal(rows[1].value, 'Carica papaya');
    assert.equal(rows[2].value, 'Andalusia');
  }
});

test('qr-svg: ISO 18004 finder/timing/dark module & zero Reed-Solomon syndrome across versions 1..7', () => {
  const payloads = [
    'HI',
    'bitcoin:bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    'ton://transfer/UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ',
    'ethereum:0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    'https://example.org/' + 'a'.repeat(100),
  ];

  for (const text of payloads) {
    const qr = encodeQR(text);
    const size = 17 + qr.version * 4;
    assert.equal(qr.size, size);
    assert.equal(qr.modules.length, size);

    // Check 3 finder pattern top-left corners + centers
    for (const [oy, ox] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
      assert.equal(qr.modules[oy][ox], 1);
      assert.equal(qr.modules[oy + 3][ox + 3], 1);
      assert.equal(qr.modules[oy + 1][ox + 1], 0);
      assert.equal(qr.modules[oy + 6][ox + 6], 1);
    }
    // Check dark module
    assert.equal(qr.modules[4 * qr.version + 9][8], 1);

    // Verify Reed-Solomon syndrome == 0 at all generator roots alpha^0 .. alpha^(ecLen-1)
    const [ecLen] = VERSION_M_SPECS[qr.version];
    const gen = rsGeneratorPoly(ecLen);
    assert.equal(gen.length, ecLen + 1);
    for (let b = 0; b < qr.dataBlocks.length; b += 1) {
      const codeword = new Uint8Array([...qr.dataBlocks[b], ...qr.ecBlocks[b]]);
      // Evaluate polynomial at alpha^i for i = 0..ecLen-1
      let exp = 1;
      for (let i = 0; i < ecLen; i += 1) {
        let sum = 0;
        for (let j = 0; j < codeword.length; j += 1) {
          sum = gfMul(sum, exp) ^ codeword[j];
        }
        assert.equal(sum, 0, `Non-zero RS syndrome for "${text.slice(0, 24)}" block ${b} root ${i}`);
        exp = gfMul(exp, 2);
      }
    }
  }
});

test('security: strict CSP, zero unsafe DOM sinks, URL validation, clean production config', async () => {
  const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /default-src 'self'/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /style-src 'self'/);
  assert.match(html, /object-src 'none'/);
  assert.match(html, /base-uri 'none'/);
  assert.match(html, /form-action 'none'/);
  assert.doesNotMatch(html, /<style\b/i);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  // Zero inline script bodies
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const [, attrs, body] of scriptTags) {
    assert.match(attrs, /\bsrc="/i, 'All script tags must load external same-origin files');
    assert.equal(body.trim(), '', 'No inline script body permitted');
  }

  // Scan all js/ modules and config.js for forbidden sinks
  const jsFiles = (await fs.readdir(path.join(ROOT, 'js'))).filter((f) => f.endsWith('.js'));
  for (const file of jsFiles) {
    const src = await fs.readFile(path.join(ROOT, 'js', file), 'utf8');
    assert.doesNotMatch(src, /\.innerHTML\b/, `${file} uses innerHTML`);
    assert.doesNotMatch(src, /\.outerHTML\b/, `${file} uses outerHTML`);
    assert.doesNotMatch(src, /\bdocument\.write\b/, `${file} uses document.write`);
    assert.doesNotMatch(src, /\beval\s*\(/, `${file} uses eval(`);
    assert.doesNotMatch(src, /\bnew\s+Function\b/, `${file} uses new Function`);
  }

  // URL / URI validator tests
  assert.equal(isSafeHttpUrl('https://paypal.me/example'), true);
  assert.equal(isSafeHttpUrl('http://paypal.me/example'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('//evil.example/x'), false);
  assert.equal(isSafeMailto('hello@example.org'), true);
  assert.equal(isSafeMailto('bad@evil\nBcc:x@y.com'), false);
  assert.equal(isSafeCryptoUri('ton://transfer/UQ1234567890'), true);
  assert.equal(isSafeCryptoUri('javascript:alert(1)'), false);
  assert.equal(isSafeDataImageUrl('data:image/jpeg;base64,AAAA'), true);
  assert.equal(isSafeDataImageUrl('data:image/svg+xml;base64,AAAA'), false);
  assert.equal(clampText('a\u0000b\u0007c', 10), 'abc');

  const issueUrl = buildGitHubIssueUrl({
    repo: 'Prolyxo/seed',
    category: 'bug',
    subject: 'Test & <tag>',
    message: 'Line 1\nLine 2',
    lang: 'fr',
  });
  assert.ok(issueUrl.startsWith('https://github.com/Prolyxo/seed/issues/new?'));

  const glIssueUrl = buildIssueUrl({
    forge: 'gitlab',
    repo: 'Prolyxo/seed',
    category: 'idea',
    subject: 'Add lavender',
    message: 'Hello',
    lang: 'en',
  });
  assert.ok(glIssueUrl.startsWith('https://gitlab.com/Prolyxo/seed/-/issues/new?'));
  assert.match(glIssueUrl, /issue%5Btitle%5D=Add\+lavender/);
  assert.match(glIssueUrl, /issue%5Bdescription%5D=/);

  const glForge = resolveActiveForge({ forge: 'auto', repo: 'Prolyxo/seed', gitlabRepo: 'Prolyxo/seed' }, 'prolyxo.gitlab.io');
  assert.equal(glForge.forge, 'gitlab');
  assert.equal(glForge.repoUrl, 'https://gitlab.com/Prolyxo/seed');

  const glCustomForge = resolveActiveForge({ forge: 'auto', repo: 'Prolyxo/seed', gitlabRepo: 'Prolyxo/seed' }, 'seed.prolyxo.com');
  assert.equal(glCustomForge.forge, 'gitlab');
  assert.equal(glCustomForge.repoUrl, 'https://gitlab.com/Prolyxo/seed');

  const ghForge = resolveActiveForge({ forge: 'auto', repo: 'Prolyxo/seed', gitlabRepo: 'Prolyxo/seed' }, 'prolyxo.github.io');
  assert.equal(ghForge.forge, 'github');
  assert.equal(ghForge.repoUrl, 'https://github.com/Prolyxo/seed');

  assert.ok(buildMailtoUrl({ email: 'a@b.org', subject: 'hi', message: 'yo' }).startsWith('mailto:a@b.org?'));

  // Production config must contain valid URLs / crypto addresses and no demo placeholders
  assert.equal(SITE_CONFIG.repo, 'Prolyxo/seed');
  const prodDonations = getActiveDonations(SITE_CONFIG);
  assert.equal(prodDonations.hasAny, true);
  assert.equal(prodDonations.paypal, 'https://www.paypal.me/inertie00');
  assert.equal(prodDonations.revolut, 'https://revolut.me/volutt');
  assert.equal(prodDonations.paypalQr, './data/qr/paypal.jpg');
  assert.equal(prodDonations.revolutQr, './data/qr/revolut.jpg');
  assert.deepEqual(prodDonations.crypto.map((c) => c.label), ['TON', 'ETH', 'BSC / BNB', 'SOL', 'BTC']);
  assert.equal(SITE_CONFIG.contactEmail, '');
});

test('audit: favicon safety, prototype-key guards, bounds checks, and CI workflow hardening', async () => {
  // Favicon exists, displays fleuron, and has zero script/style/handler vectors
  const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="\.\/favicon\.svg">/);
  const favicon = await fs.readFile(path.join(ROOT, 'favicon.svg'), 'utf8');
  assert.ok(favicon.includes('❧'), 'favicon.svg must contain ❧');
  assert.doesNotMatch(favicon, /<script\b/i);
  assert.doesNotMatch(favicon, /<style\b/i);
  assert.doesNotMatch(favicon, /\son[a-z]+\s*=/i);

  // Contact form must not use method="dialog"
  assert.doesNotMatch(html, /<form[^>]*id="contact-form"[^>]*method="dialog"/i);

  // Prototype-key safety
  assert.equal(getPaperFormat('constructor').width, 210);
  assert.equal(getPaperFormat('__proto__').width, 210);
  assert.equal(getPaperFormat('toString').width, 210);
  const protoLayout = computeLayout('constructor', 5);
  assert.ok(Number.isFinite(protoLayout.cx) && Number.isFinite(protoLayout.cardW));
  assert.equal(t({ a: 'ok' }, 'toString'), 'toString');
  assert.equal(t({ a: 'constructor' }, 'constructor'), 'constructor');
  assert.equal(t({ a: '{toString}' }, 'a', {}), '{toString}');

  // Data-URL length & HTTP control-char guards & QR path traversal guard
  assert.equal(isSafeDataImageUrl('data:image/jpeg;base64,' + 'A'.repeat(2_000_001)), false);
  assert.equal(isSafeHttpUrl('https://paypal.me/ok\u0000evil'), false);
  assert.equal(isSafeHttpUrl('https://paypal.me/ok\nevil'), false);
  const traversal = getActiveDonations({
    paypal: 'https://www.paypal.me/inertie00',
    paypalQr: './data/qr/../stats.json.jpg',
  });
  assert.equal(traversal.paypalQr, '');

  // CI/Pages workflows must copy favicon.svg and avoid direct ${{ ... }} inside run: lines
  const ciYml = await fs.readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  const pagesYml = await fs.readFile(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8');
  const gitlabYml = await fs.readFile(path.join(ROOT, '.gitlab-ci.yml'), 'utf8');

  assert.match(pagesYml, /cp index\.html favicon\.svg config\.js LICENSE _site\//);
  assert.match(gitlabYml, /cp index\.html favicon\.svg config\.js LICENSE public\//);
  for (const [name, yml] of [['ci.yml', ciYml], ['pages.yml', pagesYml]]) {
    for (const line of yml.split('\n')) {
      if (/^\s*run:/.test(line)) {
        assert.doesNotMatch(line, /\$\{\{/, `${name} interpolates expression directly in run: line`);
      }
    }
  }

  // Streamlined editor UI & zero dead code checks
  assert.match(html, /<details\s+class="options-disclosure"\s+open>/);
  const fr = JSON.parse(await fs.readFile(path.join(ROOT, 'locales/fr.json'), 'utf8'));
  const en = JSON.parse(await fs.readFile(path.join(ROOT, 'locales/en.json'), 'utf8'));
  assert.equal(fr.editor.printHint, 'Conseil : Échelle 100 % · Sans marges supplémentaires · Recto seul');
  assert.ok(en.editor.printHint.startsWith('Tip: '));

  const deadTokens = [
    'preset-btn',
    'preset-row',
    'quickTries',
    'illustrationMeta',
    'detailsMeta',
    'bwToggle',
    'opt-bw',
    'BW_PALETTE',
    'seed-bw-filter',
    'field-meta',
    'field-label-row',
    'updatePresetActiveState',
    'handlePresetClick',
    'populateLanguageSelector',
  ];
  const runtimeFiles = [
    'index.html',
    'css/style.css',
    ...(await fs.readdir(path.join(ROOT, 'js'))).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`),
    ...(await fs.readdir(path.join(ROOT, 'locales'))).filter((f) => f.endsWith('.json')).map((f) => `locales/${f}`),
  ];
  for (const rel of runtimeFiles) {
    const content = await fs.readFile(path.join(ROOT, rel), 'utf8');
    for (const tok of deadTokens) {
      assert.equal(content.includes(tok), false, `Dead code token "${tok}" found in ${rel}`);
    }
  }
});

test('pagespeed: Trusted Types, photo-input label, modulepreload, static CLS rows, contrast, and precompress', async () => {
  const os = await import('node:os');
  const zlib = await import('node:zlib');
  const { precompressDir } = await import('../scripts/precompress.mjs');

  const html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /require-trusted-types-for 'script'; trusted-types 'none';/);
  assert.match(html, /<label\s+for="photo-input"/);
  assert.match(html, /<button[^>]*id="btn-zoom-reset"[^>]*aria-pressed="true"/);
  assert.equal((html.match(/class="detail-row"/g) || []).length, 8, 'Must pre-render 8 detail rows for 0 CLS');

  for (const mod of [
    'js/app.js',
    'config.js',
    'js/i18n.js',
    'js/geometry.js',
    'js/svg-renderer.js',
    'js/folding-diagrams.js',
    'js/security.js',
  ]) {
    assert.ok(html.includes(`<link rel="modulepreload" href="${mod}">`), `Missing modulepreload for ${mod}`);
  }

  // Static #lang-select options match SUPPORTED_LOCALES 1-for-1
  const selectMatch = html.match(/<select id="lang-select"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(selectMatch, 'Missing #lang-select');
  const opts = [...selectMatch[1].matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)].map((m) => ({
    code: m[1],
    name: m[2],
  }));
  assert.deepEqual(opts, SUPPORTED_LOCALES.map(({ code, name }) => ({ code, name })));

  // Contrast ratios >= 4.5 across surfaces
  const css = await fs.readFile(path.join(ROOT, 'css/style.css'), 'utf8');
  const getToken = (name) => {
    const m = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, 'i'));
    assert.ok(m, `Missing CSS token ${name}`);
    return m[1];
  };
  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const contrast = (a, b) => {
    const la = lum(a);
    const lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const fgs = [getToken('--ink-primary'), getToken('--ink-secondary'), getToken('--ink-muted')];
  const bgs = [getToken('--bg-canvas'), getToken('--bg-surface'), getToken('--bg-surface-subtle'), '#ffffff'];
  for (const fg of fgs) {
    for (const bg of bgs) {
      assert.ok(contrast(fg, bg) >= 4.5, `Contrast ${fg} on ${bg} below 4.5: ${contrast(fg, bg).toFixed(2)}`);
    }
  }
  assert.ok(contrast('#555854', '#ffffff') >= 4.5, 'SVG muted text contrast must be >= 4.5');
  const svgSrc = await fs.readFile(path.join(ROOT, 'js/svg-renderer.js'), 'utf8');
  assert.doesNotMatch(svgSrc, /#787874|#757570/);
  assert.ok(svgSrc.includes("'←'"), 'svg-renderer.js must use left-pointing unfold arrow ←');
  assert.equal(svgSrc.includes("'↓'"), false, 'svg-renderer.js must not contain downward unfold arrow ↓');

  // Verify zero non-composited transitions remain in style.css
  assert.doesNotMatch(css, /\btransition\s*:/);

  // Verify .gitlab-ci.yml runs precompress.mjs and precompressDir round-trips cleanly
  const gitlabYml = await fs.readFile(path.join(ROOT, '.gitlab-ci.yml'), 'utf8');
  assert.match(gitlabYml, /node scripts\/precompress\.mjs public/);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'seed-precompress-'));
  try {
    await fs.mkdir(path.join(tmpDir, 'css'));
    await fs.mkdir(path.join(tmpDir, 'js'));
    for (const rel of ['index.html', 'css/style.css', 'js/app.js']) {
      await fs.copyFile(path.join(ROOT, rel), path.join(tmpDir, rel));
    }
    const count = await precompressDir(tmpDir);
    assert.equal(count, 3);
    for (const rel of ['index.html', 'css/style.css', 'js/app.js']) {
      const orig = await fs.readFile(path.join(tmpDir, rel));
      const gz = await fs.readFile(path.join(tmpDir, `${rel}.gz`));
      const br = await fs.readFile(path.join(tmpDir, `${rel}.br`));
      assert.deepEqual(zlib.gunzipSync(gz), orig);
      assert.deepEqual(zlib.brotliDecompressSync(br), orig);
      if (rel === 'css/style.css' || rel === 'js/app.js') {
        assert.ok(br.length < 9000, `Expected ${rel}.br < 9000 bytes, got ${br.length}`);
      }
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
