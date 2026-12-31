/**
 * Security utilities: input clamping, strict URL/URI validation,
 * and safe GitLab / GitHub Issue URL construction.
 */

const REPO_RE = /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+){1,5}$/;
const EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
const CRYPTO_ADDR_RE = /^[A-Za-z0-9:._-]{8,140}$/;
const CRYPTO_SCHEME_RE = /^(?:ton|bitcoin|ethereum|solana|litecoin|monero):[A-Za-z0-9:/?&=._%-]{8,240}$/i;

export function clampText(value, maxLen = 200, { allowNewlines = false } = {}) {
  const raw = typeof value === 'string' ? value : String(value ?? '');
  let cleaned = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 0x0a && allowNewlines) {
      cleaned += '\n';
    } else if (code === 0x0d && allowNewlines) {
      cleaned += '\n';
    } else if (code === 0x09) {
      cleaned += ' ';
    } else if (code >= 0x20 && code !== 0x7f) {
      cleaned += raw[i];
    }
  }
  return cleaned.replace(/\n{3,}/g, '\n\n').slice(0, maxLen);
}

export function isSafeHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (trimmed.startsWith('//') || /[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

export function isSafeMailto(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length === 0 || trimmed.length > 254) return false;
  return EMAIL_RE.test(trimmed);
}

export function isSafeCryptoUri(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 240) return false;
  if (CRYPTO_SCHEME_RE.test(trimmed)) return true;
  if (CRYPTO_ADDR_RE.test(trimmed) && !trimmed.includes('://') && !trimmed.includes(':')) return true;
  return false;
}

export function isSafeDataImageUrl(value) {
  if (typeof value !== 'string' || value.length > 2_000_000) return false;
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

export function sanitizeCryptoEntries(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const label = clampText(item.label, 32).trim();
    const address = clampText(item.address, 140).trim();
    if (!label || !address) continue;
    if (!CRYPTO_ADDR_RE.test(address)) continue;
    const rawUri = typeof item.uri === 'string' && item.uri.trim() ? item.uri.trim() : address;
    const uri = isSafeCryptoUri(rawUri) ? rawUri : address;
    out.push({ label, address, uri });
    if (out.length >= 12) break;
  }
  return out;
}

export function getActiveDonations(config) {
  const donations = config && typeof config === 'object' && config.donations ? config.donations : {};
  const paypal = isSafeHttpUrl(donations.paypal) ? donations.paypal.trim() : '';
  const revolut = isSafeHttpUrl(donations.revolut) ? donations.revolut.trim() : '';
  const safeLocalQr = (v) => (
    typeof v === 'string'
      && !v.includes('..')
      && /^\.\/data\/qr\/[a-z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(v.trim())
      ? v.trim()
      : ''
  );
  const paypalQr = paypal ? safeLocalQr(donations.paypalQr) : '';
  const revolutQr = revolut ? safeLocalQr(donations.revolutQr) : '';
  const crypto = sanitizeCryptoEntries(donations.crypto);
  return {
    paypal,
    paypalQr,
    revolut,
    revolutQr,
    crypto,
    hasAny: Boolean(paypal || revolut || crypto.length > 0),
  };
}

export function resolveActiveForge(config, hostname = '') {
  const safeGithubRepo = typeof config?.repo === 'string' && REPO_RE.test(config.repo.trim())
    ? config.repo.trim()
    : 'Prolyxo/seed';
  const safeGitlabRepo = typeof config?.gitlabRepo === 'string' && REPO_RE.test(config.gitlabRepo.trim())
    ? config.gitlabRepo.trim()
    : '';
  const mode = config?.forge === 'gitlab' || config?.forge === 'github' ? config.forge : 'auto';
  const host = String(hostname || '').toLowerCase();

  let forge = 'github';
  if (mode === 'gitlab') {
    forge = 'gitlab';
  } else if (mode === 'github') {
    forge = 'github';
  } else if (host.endsWith('.gitlab.io') || host === 'gitlab.com' || host === 'seed.prolyxo.com') {
    forge = 'gitlab';
  } else if (host.endsWith('.github.io') || host === 'github.com') {
    forge = 'github';
  } else {
    forge = 'github';
  }

  if (forge === 'gitlab' && safeGitlabRepo) {
    return {
      forge: 'gitlab',
      label: 'GitLab',
      repo: safeGitlabRepo,
      repoUrl: `https://gitlab.com/${safeGitlabRepo}`,
    };
  }
  return {
    forge: 'github',
    label: 'GitHub',
    repo: safeGithubRepo,
    repoUrl: `https://github.com/${safeGithubRepo}`,
  };
}

export function buildIssueUrl({ forge = 'github', repo, category, subject, message, lang }) {
  const safeRepo = typeof repo === 'string' && REPO_RE.test(repo.trim()) ? repo.trim() : 'Prolyxo/seed';
  const allowedCategories = new Set(['bug', 'idea', 'i18n', 'other']);
  const safeCat = allowedCategories.has(category) ? category : 'idea';
  const safeSubject = clampText(subject, 120).trim() || `[${safeCat}] Feedback`;
  const safeMsg = clampText(message, 2000, { allowNewlines: true }).trim();
  const safeLang = clampText(lang, 10).trim() || 'en';

  const bodyLines = [
    safeMsg || '(Please describe your message here.)',
    '',
    '---',
    `Category: ${safeCat}`,
    `Language: ${safeLang}`,
  ];

  if (forge === 'gitlab') {
    const params = new URLSearchParams({
      'issue[title]': safeSubject,
      'issue[description]': bodyLines.join('\n'),
    });
    return `https://gitlab.com/${safeRepo}/-/issues/new?${params.toString()}`;
  }

  const params = new URLSearchParams({
    title: safeSubject,
    body: bodyLines.join('\n'),
  });
  return `https://github.com/${safeRepo}/issues/new?${params.toString()}`;
}

export function buildGitHubIssueUrl(args) {
  return buildIssueUrl({ ...args, forge: 'github' });
}

export function buildMailtoUrl({ email, subject, message }) {
  if (!isSafeMailto(email)) return '';
  const safeSubject = clampText(subject, 120).trim() || 'seed feedback';
  const safeMsg = clampText(message, 1500, { allowNewlines: true }).trim();
  const params = new URLSearchParams({
    subject: safeSubject,
    body: safeMsg,
  });
  return `mailto:${email.trim()}?${params.toString()}`;
}
