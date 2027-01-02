/**
 * Real Headless Chrome E2E verification suite using Node 22 built-in WebSocket + CDP.
 * Zero npm dependencies. Tests live app rendering, lazy loading, 12 locales + RTL,
 * 5 paper formats + real printToPDF, smart auto-fill, XSS/SVG upload security,
 * Tip dialog (empty prod config + in-memory configured test config), draft persistence,
 * mobile layout, and captures Retina QA screenshots into an optional QA_OUT_DIR.
 */

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SITE_CONFIG } from '../config.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QA_OUT_DIR = process.env.QA_OUT_DIR || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg']);

function sendCompressed(req, res, status, contentType, buf, ext) {
  const headers = { 'Content-Type': contentType, Vary: 'Accept-Encoding' };
  const ae = String(req.headers['accept-encoding'] || '');
  let body = buf;
  if (COMPRESSIBLE.has(ext) && buf.length > 0) {
    if (ae.includes('br')) {
      body = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
      headers['Content-Encoding'] = 'br';
    } else if (ae.includes('gzip')) {
      body = zlib.gzipSync(buf, { level: 6 });
      headers['Content-Encoding'] = 'gzip';
    }
  }
  res.writeHead(status, headers);
  res.end(body);
}

function startStaticServer({ mockConfiguredTips = false } = {}) {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, 'http://127.0.0.1');
    const cleanPath = decodeURIComponent(reqUrl.pathname);
    requests.push(cleanPath);

    if (mockConfiguredTips && cleanPath === '/config.js') {
      const mockJs = Buffer.from(`export const SITE_CONFIG = Object.freeze({
        repo: 'Prolyxo/seed',
        contactEmail: 'test@example.org',
        donations: Object.freeze({
          paypal: 'https://paypal.me/testuser',
          revolut: 'https://revolut.me/testuser',
          crypto: Object.freeze([
            { label: 'TON', address: 'UQTESTADDRESS0000000000000000000000000000000000', uri: 'ton://transfer/UQTESTADDRESS0000000000000000000000000000000000' },
            { label: 'BTC', address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', uri: 'bitcoin:bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' },
          ]),
        }),
      });`);
      sendCompressed(req, res, 200, 'text/javascript; charset=utf-8', mockJs, '.js');
      return;
    }

    const rel = cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(ROOT)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    try {
      const data = await fs.readFile(full);
      const ext = path.extname(full);
      sendCompressed(req, res, 200, MIME[ext] || 'application/octet-stream', data, ext);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        requests,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

async function launchChrome() {
  const proc = spawn('/usr/bin/google-chrome', [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    '--user-data-dir=/tmp/chrome-seed-e2e-' + process.pid,
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  const wsEndpoint = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome startup timeout: ' + stderr)), 12000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}): ${stderr}`));
    });
  });

  return { proc, wsEndpoint };
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.seq++;
    const payload = { id, method, params, ...(sessionId ? { sessionId } : {}) };
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  async eval(expression, sessionId) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    }, sessionId);
    if (res.exceptionDetails) {
      throw new Error('Page eval failed: ' + JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function saveShot(cdp, sessionId, name) {
  if (!QA_OUT_DIR) return;
  await fs.mkdir(QA_OUT_DIR, { recursive: true });
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }, sessionId);
  await fs.writeFile(path.join(QA_OUT_DIR, name), Buffer.from(data, 'base64'));
}

async function run() {
  const srvProd = await startStaticServer({ mockConfiguredTips: false });
  const srvTip = await startStaticServer({ mockConfiguredTips: true });
  const chrome = await launchChrome();
  const cdp = new CDPClient(chrome.wsEndpoint);
  await cdp.open();

  const consoleErrors = [];
  const exceptions = [];
  const externalRequests = [];

  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });

  await cdp.send('Page.enable', {}, sessionId);
  await cdp.send('Runtime.enable', {}, sessionId);
  await cdp.send('Network.enable', {}, sessionId);
  await cdp.send('DOM.enable', {}, sessionId);

  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value ?? a.description).join(' '));
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    exceptions.push(p.exceptionDetails?.text || JSON.stringify(p.exceptionDetails));
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    const u = p.request.url;
    if (!u.startsWith('http://127.0.0.1:') && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank') {
      externalRequests.push(u);
    }
  });

  // Track CSP violations inside every loaded document
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({ directive: e.violatedDirective, blocked: e.blockedURI, source: e.sourceFile });
      });`,
  }, sessionId);

  const navigate = async (url) => {
    const loaded = new Promise((res) => {
      const handler = () => res();
      cdp.on('Page.loadEventFired', handler);
    });
    await cdp.send('Page.navigate', { url }, sessionId);
    await loaded;
    await wait(300);
  };

  const setSeedInput = async (val) => {
    await cdp.eval(`(() => {
      const el = document.getElementById('seed-name');
      el.value = ${JSON.stringify(val)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`, sessionId);
  };

  try {
    // 1. Desktop load & lazy loading verification (production config)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, sessionId);
    await navigate(`${srvProd.url}/?lang=fr`);

    assert.equal(srvProd.requests.some((r) => r.includes('seeds-catalog.js')), false, 'Catalog must be lazy loaded');
    assert.equal(srvProd.requests.some((r) => r.includes('botanical-art.js')), false, 'Art library must be lazy loaded');
    assert.equal(srvProd.requests.some((r) => r.includes('qr-svg.js')), false, 'QR encoder must be lazy loaded');
    assert.equal(srvProd.requests.some((r) => r.includes('image-sanitizer.js')), false, 'Image sanitizer must be lazy loaded');

    // Verify streamlined UI defaults
    const uiDefaults = await cdp.eval(`({
      optionsOpen: document.querySelector('.options-disclosure')?.open,
      paper: document.getElementById('paper-select')?.value,
      margin: document.querySelector('input[name="margin"]:checked')?.value,
      printHint: document.querySelector('.print-hint')?.textContent,
      hasPresetRow: Boolean(document.querySelector('.preset-row')),
      hasBwToggle: Boolean(document.getElementById('opt-bw')),
    })`, sessionId);
    assert.equal(uiDefaults.optionsOpen, true, 'Paper & folding options must be unfolded by default');
    assert.equal(uiDefaults.paper, 'a4', 'Default paper format must be A4');
    assert.equal(uiDefaults.margin, '5', 'Default cut margin must be 5 mm');
    assert.equal(uiDefaults.printHint, 'Conseil : Échelle 100 % · Sans marges supplémentaires · Recto seul');
    assert.equal(uiDefaults.hasPresetRow, false, 'Preset chips must be removed');
    assert.equal(uiDefaults.hasBwToggle, false, 'B&W toggle must be removed');

    // Production config now has real donations configured so Tip button must be visible
    const tipHidden = await cdp.eval(`document.getElementById('btn-tip-nav').hidden`, sessionId);
    assert.equal(tipHidden, false, 'Tip button must be visible when config.js donations are configured');
    console.log('✓ 1. Initial load, lazy modules, unfolded A4·5mm defaults & visible Tip button');

    // 2. Smart auto-fill + edit preservation + cross-language matching
    await cdp.eval(`(() => {
      const el = document.getElementById('seed-name');
      el.value = 'Tomate';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`, sessionId);
    await wait(250);
    assert.equal(srvProd.requests.some((r) => r.includes('seeds-catalog.js')), true, 'Catalog should load on seed input');

    let banner = await cdp.eval(`document.getElementById('autofill-text').textContent`, sessionId);
    assert.match(banner, /Tomate/i);

    // Manually edit origin row
    await cdp.eval(`(() => {
      const rows = [...document.querySelectorAll('.detail-row')];
      const originInput = rows[2].querySelector('.detail-value-input');
      originInput.value = 'Mon jardin bio';
      originInput.dispatchEvent(new Event('input', { bubbles: true }));
    })()`, sessionId);

    // Change seed name to Basilic -> must preserve 'Mon jardin bio'
    await cdp.eval(`(() => {
      const el = document.getElementById('seed-name');
      el.value = 'Basilic';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`, sessionId);
    await wait(200);
    const originVal = await cdp.eval(`document.querySelectorAll('.detail-row')[2].querySelector('.detail-value-input').value`, sessionId);
    assert.equal(originVal, 'Mon jardin bio', 'User-edited origin must NOT be overwritten by auto-fill');

    // Type Papaye for screenshot
    await setSeedInput('Papaye');
    await wait(200);
    await saveShot(cdp, sessionId, 'qa_desktop_fr_a4_papaye.png');

    // Cross-language matching sanity checks
    for (const [q, expectedLatin] of [
      ['番茄', 'Solanum lycopersicum'],
      ['टमाटर', 'Solanum lycopersicum'],
      ['طماطم', 'Solanum lycopersicum'],
      ['Морковь', 'Daucus carota'],
      ['Carica papaya', 'Carica papaya'],
    ]) {
      await cdp.eval(`(() => {
        const el = document.getElementById('seed-name');
        el.value = ${JSON.stringify(q)};
        el.dispatchEvent(new Event('input', { bubbles: true }));
      })()`, sessionId);
      await wait(160);
      const latinVal = await cdp.eval(`document.querySelectorAll('.detail-row')[1].querySelector('.detail-value-input').value`, sessionId);
      assert.equal(latinVal, expectedLatin, `Query "${q}" should match ${expectedLatin}, got "${latinVal}"`);
    }
    console.log('✓ 2. Smart auto-fill, edit preservation & multilingual matching');

    // 3. All 12 languages + RTL + SVG text containment check
    const langs = ['en', 'fr', 'es', 'zh', 'hi', 'ar', 'pt', 'ru', 'de', 'ja', 'it', 'id'];
    for (const code of langs) {
      await cdp.eval(`(() => {
        const sel = document.getElementById('lang-select');
        sel.value = ${JSON.stringify(code)};
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      })()`, sessionId);
      await wait(160);
      const docState = await cdp.eval(`({
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
      })`, sessionId);
      assert.equal(docState.lang, code);
      assert.equal(docState.dir, code === 'ar' ? 'rtl' : 'ltr');

      if (code === 'ar') {
        await setSeedInput('بابايا');
        await wait(180);
        await saveShot(cdp, sessionId, 'qa_desktop_ar_rtl.png');
      }

      // Verify back-card & front-card text bounding boxes inside their parent <rect> in SVG local coords
      // and verify the unfold arrow (←) is anchored on the physical left edge without overlapping caption lines
      const overflowCheck = await cdp.eval(`(() => {
        const svg = document.querySelector('#paper-sheet svg');
        const strip = svg.querySelector('g');
        const rects = [...strip.querySelectorAll(':scope > rect')];
        if (rects.length < 2) return { ok: false, reason: 'missing rects' };
        const frontRect = rects[0].getBBox();
        const backRect = rects[1].getBBox();
        const issues = [];
        const toPlain = (r) => ({ x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) });

        let arrowBb = null;
        let downCount = 0;
        const captionBbs = [];
        for (const t of strip.querySelectorAll(':scope > text')) {
          const bb = t.getBBox();
          const cx = bb.x + bb.width / 2;
          const inFront = cx >= frontRect.x && cx <= frontRect.x + frontRect.width;
          const inBack = cx >= backRect.x && cx <= backRect.x + backRect.width;
          if (t.textContent === '↓') downCount += 1;
          if (t.textContent === '←' && inFront) {
            arrowBb = bb;
          } else if (inFront && bb.y > frontRect.y + frontRect.height - 12 * (frontRect.width / 46.1)) {
            captionBbs.push({ text: t.textContent, bb });
          }
          if (inFront && (bb.x < frontRect.x - 1.5 || bb.x + bb.width > frontRect.x + frontRect.width + 1.5)) {
            issues.push({ card: 'front', text: t.textContent, bb: toPlain(bb), rect: toPlain(frontRect) });
          }
          if (inBack && (bb.x < backRect.x - 1.5 || bb.x + bb.width > backRect.x + backRect.width + 1.5)) {
            issues.push({ card: 'back', text: t.textContent, bb: toPlain(bb), rect: toPlain(backRect) });
          }
        }
        if (downCount > 0) issues.push({ reason: 'unexpected ↓ arrow found', downCount });
        if (!arrowBb) {
          issues.push({ reason: 'missing ← arrow on front card' });
        } else {
          const arrowCx = arrowBb.x + arrowBb.width / 2;
          if (arrowCx >= frontRect.x + frontRect.width / 2) {
            issues.push({ reason: '← arrow not on physical left half', bb: toPlain(arrowBb), rect: toPlain(frontRect) });
          }
          for (const cap of captionBbs) {
            const horizOverlap = arrowBb.x + arrowBb.width > cap.bb.x + 0.5;
            if (horizOverlap) {
              issues.push({ reason: '← arrow overlaps caption line', text: cap.text, arrowBb: toPlain(arrowBb), capBb: toPlain(cap.bb) });
            }
          }
        }
        return { ok: issues.length === 0, issues };
      })()`, sessionId);
      assert.equal(overflowCheck.ok, true, `SVG text/arrow check failed in locale "${code}": ${JSON.stringify(overflowCheck.issues)}`);
    }
    console.log('✓ 3. All 12 languages, Arabic RTL, left-edge ← arrow & SVG text containment verified');

    // Switch back to FR + Papaye for paper format & printToPDF tests
    await cdp.eval(`(() => {
      const sel = document.getElementById('lang-select');
      sel.value = 'fr';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    })()`, sessionId);
    await wait(160);
    await setSeedInput('Papaye');
    await wait(180);

    // 4. All 5 paper formats (A4, A3, A5, US Letter, US Legal) + real printToPDF (1 page each!)
    const expectedFormats = [
      ['a4', '0 0 210 297'],
      ['a3', '0 0 297 420'],
      ['a5', '0 0 148 210'],
      ['letter', '0 0 215.9 279.4'],
      ['legal', '0 0 215.9 355.6'],
    ];
    for (const [fid, vb] of expectedFormats) {
      await cdp.eval(`(() => {
        const sel = document.getElementById('paper-select');
        sel.value = ${JSON.stringify(fid)};
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      })()`, sessionId);
      await wait(120);
      const actualVb = await cdp.eval(`document.querySelector('#paper-sheet svg').getAttribute('viewBox')`, sessionId);
      assert.equal(actualVb, vb, `Paper ${fid} viewBox mismatch`);

      if (fid === 'a3') {
        await saveShot(cdp, sessionId, 'qa_desktop_a3.png');
      }
      if (fid === 'a4' || fid === 'a3') {
        const { data } = await cdp.send('Page.printToPDF', {
          printBackground: true,
          preferCSSPageSize: true,
          marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
        }, sessionId);
        const pdfBuf = Buffer.from(data, 'base64');
        const pdfStr = pdfBuf.toString('latin1');
        const pageCount = (pdfStr.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
        assert.equal(pageCount, 1, `Expected 1-page PDF for ${fid}, got ${pageCount}`);
        if (QA_OUT_DIR && fid === 'a4') {
          await fs.mkdir(QA_OUT_DIR, { recursive: true });
          await fs.writeFile(path.join(QA_OUT_DIR, 'qa_print_a4.pdf'), pdfBuf);
        }
      }
    }
    console.log('✓ 4. All 5 paper formats (A4/A3/A5/Letter/Legal) + 1-page printToPDF verified');

    // 5. XSS injection & malicious SVG upload security tests
    await cdp.eval(`(() => {
      const el = document.getElementById('seed-name');
      el.value = '<img src=x onerror="window.__xss=1">';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      const row = document.querySelectorAll('.detail-row')[2].querySelector('.detail-value-input');
      row.value = '"><script>window.__xss=2</script>';
      row.dispatchEvent(new Event('input', { bubbles: true }));
    })()`, sessionId);
    await wait(160);
    assert.equal(await cdp.eval(`window.__xss`, sessionId), undefined, 'XSS payload must never execute');

    // Attempt malicious SVG upload
    const svgReject = await cdp.eval(`(async () => {
      const dt = new DataTransfer();
      const f = new File(['<svg xmlns="http://www.w3.org/2000/svg"><script>window.__xss=3</script></svg>'], 'evil.svg', { type: 'image/svg+xml' });
      dt.items.add(f);
      const input = document.getElementById('photo-input');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 120));
      return {
        hidden: document.getElementById('upload-error').hidden,
        msg: document.getElementById('upload-error').textContent,
        xss: window.__xss,
      };
    })()`, sessionId);
    assert.equal(svgReject.hidden, false, 'SVG upload must show error');
    assert.equal(svgReject.xss, undefined, 'SVG script must never execute');

    // Upload real PNG via canvas blob (triggers lazy import of image-sanitizer.js)
    const pngOk = await cdp.eval(`(async () => {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#2c5f44'; ctx.fillRect(0, 0, 64, 64);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      const dt = new DataTransfer();
      dt.items.add(new File([blob], 'seed.png', { type: 'image/png' }));
      const input = document.getElementById('photo-input');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(r => setTimeout(r, 280));
      const imgEl = document.querySelector('#paper-sheet svg image');
      return Boolean(imgEl && imgEl.getAttribute('href').startsWith('data:image/jpeg;base64,'));
    })()`, sessionId);
    assert.equal(pngOk, true, 'Sanitized PNG upload should embed JPEG data URL inside SVG');
    assert.equal(srvProd.requests.some((r) => r.includes('image-sanitizer.js')), true, 'Image sanitizer should lazy-load on upload');

    // Verify Trusted Types blocks raw innerHTML sink (ignoring only this intentional probe violation)
    const ttResult = await cdp.eval(`(async () => {
      const before = window.__cspViolations.length;
      let errMsg = '';
      try {
        document.createElement('div').innerHTML = '<b>blocked</b>';
      } catch (e) {
        errMsg = String(e);
      }
      await new Promise(r => setTimeout(r, 40));
      const added = window.__cspViolations.slice(before);
      window.__cspViolations = window.__cspViolations.slice(0, before).concat(
        added.filter((v) => !String(v.blocked || v.directive || '').includes('trusted-types'))
      );
      return { errMsg };
    })()`, sessionId);
    assert.match(ttResult.errMsg, /TrustedHTML|TypeError/i, `Expected Trusted Types to block innerHTML, got: ${ttResult.errMsg}`);
    console.log('✓ 5. XSS payloads blocked, Trusted Types enforced, SVG rejected, PNG sanitized via lazy sanitizer');

    // 6. Folding dialog, Contact dialog, Draft persistence & Reset
    await cdp.eval(`document.getElementById('btn-reset').click()`, sessionId);
    await wait(120);
    await setSeedInput('Papaye');
    await wait(180);
    await cdp.eval(`document.querySelector('[data-open-dialog="dialog-folding"]').click()`, sessionId);
    await wait(160);
    const foldOpen = await cdp.eval(`document.getElementById('dialog-folding').open && document.querySelectorAll('#modal-folding-steps .fold-step-card').length === 6`, sessionId);
    assert.equal(foldOpen, true);
    await saveShot(cdp, sessionId, 'qa_folding_guide.png');
    await cdp.eval(`document.getElementById('dialog-folding').close()`, sessionId);

    await cdp.eval(`document.querySelector('[data-open-dialog="dialog-contact"]').click()`, sessionId);
    await wait(120);
    const issueHref = await cdp.eval(`(() => {
      document.getElementById('contact-subject').value = 'Add saffron';
      document.getElementById('contact-subject').dispatchEvent(new Event('input', { bubbles: true }));
      return document.getElementById('contact-submit-link').getAttribute('href');
    })()`, sessionId);
    assert.ok(issueHref.startsWith('https://github.com/Prolyxo/seed/issues/new?'));
    assert.match(issueHref, /saffron/i);
    await cdp.eval(`document.getElementById('dialog-contact').close()`, sessionId);

    // Reload persistence
    await setSeedInput('Mangue');
    await wait(180);
    await navigate(`${srvProd.url}/?lang=fr`);
    const reloadedName = await cdp.eval(`document.getElementById('seed-name').value`, sessionId);
    assert.equal(reloadedName, 'Mangue', 'Draft should persist across reloads');
    await cdp.eval(`document.getElementById('btn-reset').click()`, sessionId);
    assert.equal(await cdp.eval(`document.getElementById('seed-name').value`, sessionId), '');
    console.log('✓ 6. Folding guide, Contact Issue URL, localStorage persistence & Reset');

    // 7. Mobile viewport (390×844) layout & tabs
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
    await wait(150);
    await setSeedInput('Papaye');
    await wait(180);
    const mobileOverflow = await cdp.eval(`document.documentElement.scrollWidth <= 390`, sessionId);
    assert.equal(mobileOverflow, true, 'Mobile Edit tab must have zero horizontal overflow');
    await saveShot(cdp, sessionId, 'qa_mobile_edit.png');

    await cdp.eval(`document.getElementById('tab-preview').click()`, sessionId);
    await wait(150);
    assert.equal(await cdp.eval(`document.documentElement.scrollWidth <= 390`, sessionId), true);
    await saveShot(cdp, sessionId, 'qa_mobile_preview.png');
    console.log('✓ 7. Mobile 390×844 Edit & Preview tabs (zero horizontal overflow)');

    // 8. Configured Tip dialog check (in-memory mock config.js -> Crypto (multichain) + QR + PayPal + Revolut)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, sessionId);
    await navigate(`${srvTip.url}/?lang=en`);

    // 8a. Preview zoom controls: zoom in, zoom out, fit to width, reset, and print independence
    const zoomCheck = await cdp.eval(`(async () => {
      const panel = document.getElementById('panel-preview');
      const sheet = document.getElementById('paper-sheet');
      const initialMode = panel.dataset.zoomMode;
      const initialW = sheet.getBoundingClientRect().width;

      document.getElementById('btn-zoom-in').click();
      await new Promise(r => requestAnimationFrame(r));
      const inMode = panel.dataset.zoomMode;
      const inLabel = document.getElementById('btn-zoom-reset').textContent;
      const inW = sheet.getBoundingClientRect().width;

      document.getElementById('btn-zoom-fit-width').click();
      await new Promise(r => requestAnimationFrame(r));
      const widthMode = panel.dataset.zoomMode;
      const widthPressed = document.getElementById('btn-zoom-fit-width').getAttribute('aria-pressed');
      const widthW = sheet.getBoundingClientRect().width;

      document.getElementById('btn-zoom-out').click();
      await new Promise(r => requestAnimationFrame(r));
      const outLabel = document.getElementById('btn-zoom-reset').textContent;

      document.getElementById('btn-zoom-reset').click();
      await new Promise(r => requestAnimationFrame(r));
      const resetMode = panel.dataset.zoomMode;
      const resetLabel = document.getElementById('btn-zoom-reset').textContent;

      return { initialMode, initialW, inMode, inLabel, inW, widthMode, widthPressed, widthW, outLabel, resetMode, resetLabel };
    })()`, sessionId);
    assert.equal(zoomCheck.initialMode, 'fit');
    assert.equal(zoomCheck.inMode, 'custom');
    assert.equal(zoomCheck.inLabel, '125%');
    assert.ok(zoomCheck.inW > zoomCheck.initialW, `Expected zoom-in width (${zoomCheck.inW}) > initial (${zoomCheck.initialW})`);
    assert.equal(zoomCheck.widthMode, 'width');
    assert.equal(zoomCheck.widthPressed, 'true');
    assert.ok(zoomCheck.widthW > zoomCheck.initialW, `Expected fit-width (${zoomCheck.widthW}) > initial (${zoomCheck.initialW})`);
    assert.equal(zoomCheck.outLabel, '75%');
    assert.equal(zoomCheck.resetMode, 'fit');
    assert.equal(zoomCheck.resetLabel, 'Fit');

    // Verify printToPDF remains 1-page A4 even when zoomed to 200%
    await cdp.eval(`(() => {
      document.getElementById('btn-zoom-in').click();
      document.getElementById('btn-zoom-in').click();
      document.getElementById('btn-zoom-in').click();
      document.getElementById('btn-zoom-in').click();
    })()`, sessionId);
    const { data: zoomedPdf } = await cdp.send('Page.printToPDF', {
      printBackground: true,
      preferCSSPageSize: true,
      marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
    }, sessionId);
    const zoomedPages = (Buffer.from(zoomedPdf, 'base64').toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    assert.equal(zoomedPages, 1, `Expected 1-page PDF even at 200% zoom, got ${zoomedPages}`);
    await cdp.eval(`document.getElementById('btn-zoom-reset').click()`, sessionId);
    console.log('✓ 8a. Preview zoom (in/out/fit-width/reset) & zoom-independent 1-page print');

    assert.equal(await cdp.eval(`document.getElementById('btn-tip-nav').hidden`, sessionId), false, 'Tip button must show when configured');
    await cdp.eval(`document.getElementById('btn-tip-nav').click()`, sessionId);
    await wait(250);
    const tipCheck = await cdp.eval(`({
      title: document.querySelector('#crypto-section .crypto-label').textContent,
      hasQr: Boolean(document.querySelector('#qr-container svg path')),
      links: [...document.querySelectorAll('#tip-links a')].map(a => a.href),
      chains: [...document.querySelectorAll('#crypto-chains button')].map(b => b.textContent),
      emailVisible: !document.getElementById('contact-email-row').hidden,
      hasConfigFootnote: document.getElementById('dialog-tip').textContent.includes('config.js'),
    })`, sessionId);
    assert.equal(tipCheck.title, 'Crypto (multichain)');
    assert.equal(tipCheck.hasQr, true);
    assert.equal(tipCheck.links.length, 2);
    assert.deepEqual(tipCheck.chains, ['TON', 'BTC']);
    assert.equal(tipCheck.emailVisible, true);
    assert.equal(tipCheck.hasConfigFootnote, false, 'Developer config.js footnote must not appear in live Tip dialog');
    await saveShot(cdp, sessionId, 'qa_dialog_tip_configured.png');
    console.log('✓ 8. Tip dialog configured mode (PayPal, Revolut, Crypto (multichain) + real QR, no config.js footnote)');

    // 8b. Favicon renders non-blank fleuron glyph onto canvas
    const favCheck = await cdp.eval(`(async () => {
      const link = document.querySelector('link[rel="icon"]');
      const href = link ? link.getAttribute('href') : '';
      const img = new Image();
      const loaded = await new Promise((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = href;
      });
      if (!loaded || !img.naturalWidth) return { ok: false, href, loaded };
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 64, 64);
      const pixels = ctx.getImageData(12, 12, 40, 40).data;
      let darkPixels = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        // Detect dark forest-green glyph (#1f3a2c) against light linen background (#f5f2eb)
        if (pixels[i] < 100 && pixels[i + 1] < 120 && pixels[i + 2] < 100 && pixels[i + 3] > 180) {
          darkPixels += 1;
        }
      }
      return { ok: darkPixels >= 30, href, naturalWidth: img.naturalWidth, darkPixels };
    })()`, sessionId);
    assert.equal(favCheck.ok, true, `Favicon failed to render visible ❧ glyph: ${JSON.stringify(favCheck)}`);
    console.log(`✓ 8b. Favicon SVG renders visible ❧ glyph (${favCheck.darkPixels} dark glyph px)`);

    // 8c. Full uncropped wallet address display across all 5 real chains (desktop, Arabic RTL, mobile)
    const expectedChains = SITE_CONFIG.donations.crypto.map((c) => ({ label: c.label, address: c.address }));
    const verifyWalletLayout = async (modeLabel, expectTwoRows) => {
      await cdp.eval(`document.getElementById('btn-tip-nav').click()`, sessionId);
      await wait(220);
      const results = await cdp.eval(`(async (expected) => {
        const buttons = [...document.querySelectorAll('#crypto-chains button')];
        const out = [];
        for (let i = 0; i < buttons.length; i += 1) {
          buttons[i].click();
          await new Promise((r) => setTimeout(r, 80));
          const el = document.getElementById('crypto-address');
          const cs = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          out.push({
            label: buttons[i].textContent,
            text: el.textContent,
            expected: expected[i]?.address || '',
            textOverflow: cs.textOverflow,
            direction: cs.direction,
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            height: +rect.height.toFixed(1),
          });
        }
        return out;
      })(${JSON.stringify(expectedChains)})`, sessionId);

      assert.equal(results.length, expectedChains.length, `${modeLabel}: expected all ${expectedChains.length} chains`);
      for (const r of results) {
        assert.equal(r.text, r.expected, `${modeLabel} ${r.label}: address text mismatch`);
        assert.notEqual(r.textOverflow, 'ellipsis', `${modeLabel} ${r.label}: must not truncate with ellipsis`);
        assert.equal(r.direction, 'ltr', `${modeLabel} ${r.label}: must isolate direction: ltr`);
        assert.ok(r.scrollWidth <= r.clientWidth + 1, `${modeLabel} ${r.label}: horizontal overflow ${r.scrollWidth} > ${r.clientWidth}`);
        if (expectTwoRows) {
          assert.ok(r.height >= 28 && r.height <= 64, `${modeLabel} ${r.label}: expected ~2 wrapped rows (28-64px), got ${r.height}px`);
        }
      }
      await cdp.eval(`document.getElementById('dialog-tip').close()`, sessionId);
      return results;
    };

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, sessionId);
    await navigate(`${srvProd.url}/?lang=en`);
    const desktopWallets = await verifyWalletLayout('desktop-en', true);
    await cdp.eval(`document.getElementById('btn-tip-nav').click()`, sessionId);
    await wait(200);
    await saveShot(cdp, sessionId, 'qa_dialog_tip_prod_desktop.png');
    await cdp.eval(`document.getElementById('dialog-tip').close()`, sessionId);

    await navigate(`${srvProd.url}/?lang=ar`);
    await verifyWalletLayout('desktop-ar-rtl', true);

    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
    await navigate(`${srvProd.url}/?lang=fr`);
    await verifyWalletLayout('mobile-fr', false);
    console.log(`✓ 8c. Full uncropped wallet addresses on desktop (${desktopWallets.map((w) => `${w.label}:${w.height}px`).join(', ')}), Arabic RTL & mobile`);

    // 8d. Malformed localStorage draft resilience (prototype keys + null/non-object entries)
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false }, sessionId);
    await cdp.eval(`window.localStorage.setItem('prolyxo_seed_draft_v1', JSON.stringify({
      paper: 'constructor',
      rows: [null, 42, { key: 'toString', label: 'X', value: 'Y' }],
      touchedKeys: [null, 123, 'origin'],
    }))`, sessionId);
    await navigate(`${srvProd.url}/?lang=en`);
    const malformedVb = await cdp.eval(`document.querySelector('#paper-sheet svg')?.getAttribute('viewBox')`, sessionId);
    assert.equal(malformedVb, '0 0 210 297', 'Malformed draft must safely fall back to A4 viewBox');
    await cdp.eval(`window.localStorage.removeItem('prolyxo_seed_draft_v1')`, sessionId);
    console.log('✓ 8d. Malformed localStorage draft safely sanitized without errors');

    // 9. Zero runtime errors, zero CSP violations, zero external requests
    const cspViolations = await cdp.eval(`window.__cspViolations`, sessionId);
    assert.deepEqual(cspViolations, [], `CSP violations detected: ${JSON.stringify(cspViolations)}`);
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
    assert.deepEqual(exceptions, [], `Uncaught exceptions: ${exceptions.join('; ')}`);
    assert.deepEqual(externalRequests, [], `Unexpected external requests: ${externalRequests.join('; ')}`);
    console.log('✓ 9. Zero console errors, zero exceptions, zero CSP violations, zero external requests');

    console.log('\nALL REAL BROWSER E2E TESTS PASSED!');
  } finally {
    cdp.close();
    chrome.proc.kill('SIGTERM');
    await srvProd.close();
    await srvTip.close();
  }
}

run().catch((err) => {
  console.error('BROWSER E2E FAILED:', err);
  process.exit(1);
});
