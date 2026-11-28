// Top-level SPA navigation guard. The DNR rule handles full-document requests;
// this catches same-document route changes such as YouTube's pushState videos.
const api = globalThis.browser ?? globalThis.chrome;
const LOCK_KEY = 'focusLock';
if (!globalThis.__oneTabZoneGuardLoaded) {
globalThis.__oneTabZoneGuardLoaded = true;

function canonical(raw) {
  try {
    const u = new URL(raw, location.href);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (u.protocol === 'http:' && !u.port) u.protocol = 'https:';
    u.hash = '';
    return u.href;
  } catch { return ''; }
}
let focusUrl = '';
let blocking = false;
function blockAttempt() {
  if (blocking || !focusUrl) return;
  blocking = true;
  location.replace(focusUrl);
}
function checkUrl(raw) {
  if (focusUrl && canonical(raw) !== canonical(focusUrl)) blockAttempt();
}

api.storage.local.get(LOCK_KEY).then(result => {
  const lock = result[LOCK_KEY];
  if (!lock || lock.endsAt <= Date.now()) return;
  focusUrl = lock.url;
  checkUrl(location.href);

  for (const method of ['pushState', 'replaceState']) {
    const original = history[method].bind(history);
    history[method] = function(state, title, url) {
      if (url != null && canonical(url) !== canonical(focusUrl)) { blockAttempt(); return; }
      return original(state, title, url);
    };
  }
  addEventListener('popstate', () => checkUrl(location.href), true);
  addEventListener('hashchange', () => checkUrl(location.href), true);
  if (globalThis.navigation) navigation.addEventListener('navigate', event => {
    if (canonical(event.destination.url) !== canonical(focusUrl)) {
      event.preventDefault();
      blockAttempt();
    }
  });
  addEventListener('click', event => {
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!anchor || canonical(anchor.href) === canonical(focusUrl)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    blockAttempt();
  }, true);
});
api.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes[LOCK_KEY]) return;
  const lock = changes[LOCK_KEY].newValue;
  focusUrl = lock && lock.endsAt > Date.now() ? lock.url : '';
  blocking = false;
});
}
