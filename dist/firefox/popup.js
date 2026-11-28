import { api, LOCK_KEY, normalizeFocusUrl, validateMinutes } from './shared.js';
const $ = id => document.getElementById(id);
const setup = $('setup'), active = $('active'), message = $('message');
let lock = null, tick = null;
function render() {
  const remaining = lock ? Math.max(0, lock.endsAt - Date.now()) : 0;
  $('status').textContent = lock ? 'Locked' : 'Inactive'; $('status').classList.toggle('locked', !!lock);
  setup.hidden = !!lock; active.hidden = !lock;
  if (lock) {
    $('lockedDomain').textContent = lock.url;
    const seconds = Math.ceil(remaining / 1000); $('countdown').textContent = `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
    $('progress').style.width = `${Math.max(0, remaining / (lock.duration * 60000) * 100)}%`;
  }
}
async function load() { lock = (await api.storage.local.get(LOCK_KEY))[LOCK_KEY] || null; if (lock?.endsAt <= Date.now()) lock = null; render(); clearInterval(tick); if (lock) tick = setInterval(render, 250); }
document.querySelectorAll('[data-minutes]').forEach(b => b.addEventListener('click', () => { $('minutes').value = b.dataset.minutes; }));
$('start').addEventListener('click', async () => {
  message.textContent = '';
  try {
    const focusUrl = normalizeFocusUrl($('url').value);
    const minutes = validateMinutes($('minutes').value);
    if (!confirm(`Confirm: lock me in for ${minutes} min`)) return;
    if (api.runtime.getBrowserInfo && !await api.permissions.request({ origins: ['<all_urls>'] })) throw new Error('Permission was not granted. Focus mode needs website access to block other sites.');
    $('start').disabled = true;
    const response = await api.runtime.sendMessage({ type: 'START_FOCUS', lock: { url: focusUrl, endsAt: Date.now() + minutes * 60000, duration: minutes } });
    if (response?.error) throw new Error(response.error);
    await load();
  } catch (e) { message.textContent = e.message || 'Could not start focus mode.'; }
  finally { $('start').disabled = false; }
});
void load();
