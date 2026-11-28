export const api = globalThis.browser ?? globalThis.chrome;
export const LOCK_KEY = 'focusLock';
export const ALARM_NAME = 'focus-lock-expiry';
export const RULE_ID = 71001;

export function normalizeFocusUrl(input) {
  const raw = String(input ?? '').trim();
  if (!raw) throw new Error('Enter a website URL.');
  let url;
  try { url = new URL(/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(raw) ? raw : `https://${raw}`); }
  catch { throw new Error('Enter a valid website URL.'); }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) throw new Error('Only http and https websites are allowed.');
  url.hostname = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  if (url.protocol === 'http:' && !url.port) url.protocol = 'https:';
  url.hash = '';
  return url.href;
}

export function validateMinutes(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 1440) throw new Error('Choose a whole number from 1 to 1440 minutes.');
  return n;
}

export function isAllowedUrl(raw, focusUrl = '') {
  if (!raw) return true;
  if (/^(about:blank|chrome-error:|edge-error:|moz-extension:|chrome-extension:|safari-web-extension:)/i.test(raw)) return true;
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    return normalizeFocusUrl(raw) === normalizeFocusUrl(focusUrl);
  } catch { return false; }
}
