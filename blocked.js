import { api, LOCK_KEY } from './shared.js';
const lock = (await api.storage.local.get(LOCK_KEY))[LOCK_KEY];
const remaining = document.getElementById('remaining');
function update() {
  if (!lock || lock.endsAt <= Date.now()) { remaining.textContent = '00:00'; return; }
  const sec = Math.ceil((lock.endsAt - Date.now()) / 1000);
  remaining.textContent = `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
}
if (lock) document.getElementById('domain').textContent = lock.url;
update(); setInterval(update, 1000);
setTimeout(async () => {
  const current = (await api.storage.local.get(LOCK_KEY))[LOCK_KEY];
  if (!current || current.endsAt <= Date.now()) return;
  try { await api.tabs.getCurrent(); } catch {}
  location.replace(current.url);
}, 3000);
