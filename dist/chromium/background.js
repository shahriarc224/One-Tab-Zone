import { api, LOCK_KEY, ALARM_NAME, RULE_ID, isAllowedUrl } from './shared.js';

async function getLock() { return (await api.storage.local.get(LOCK_KEY))[LOCK_KEY] ?? null; }
async function updateAction(lock) {
  await api.action.setBadgeText({ text: lock ? 'ON' : '' });
  if (lock) await api.action.setBadgeBackgroundColor({ color: '#55d6a7' });
}
async function redirectRules(lock) {
  const removeRuleIds = [RULE_ID];
  let allowedHost = '';
  if (lock) { try { allowedHost = new URL(lock.url).hostname.replace(/^www\./, ''); } catch {} }
  const addRules = lock ? [{ id: RULE_ID, priority: 1, action: { type: 'redirect', redirect: { url: lock.url } }, condition: { resourceTypes: ['main_frame'], excludedRequestDomains: [allowedHost] } }] : [];
  await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}
async function enforce(lock) {
  await redirectRules(lock);
  await updateAction(lock);
  if (!lock) return;
  const tabs = await api.tabs.query({});
  for (const tab of tabs) if (tab.id && tab.url) {
    if (!isAllowedUrl(tab.url, lock.url)) {
      try { await api.tabs.update(tab.id, { url: lock.url }); } catch {}
    } else {
      try { await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['page-guard.js'] }); } catch {}
    }
  }
}
async function expireIfNeeded() {
  const lock = await getLock();
  if (lock && !lock.url) {
    await api.storage.local.remove(LOCK_KEY);
    await api.alarms.clear(ALARM_NAME);
    return null;
  }
  if (lock && lock.endsAt <= Date.now()) {
    await api.storage.local.remove(LOCK_KEY);
    await api.alarms.clear(ALARM_NAME);
    await enforce(null);
    return null;
  }
  return lock;
}
async function restore() {
  const lock = await expireIfNeeded();
  if (lock) await api.alarms.create(ALARM_NAME, { when: lock.endsAt });
  await enforce(lock);
}
api.runtime.onInstalled.addListener(() => { void restore(); });
api.runtime.onStartup.addListener(() => { void restore(); });
api.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM_NAME) void restore(); });
api.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes[LOCK_KEY]) void restore(); });
api.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'START_FOCUS') return;
  return (async () => {
    const current = await expireIfNeeded();
    if (current) throw new Error('A focus session is already active.');
    const lock = message.lock;
    if (!lock || typeof lock.url !== 'string' || !Number.isFinite(lock.endsAt) || lock.endsAt <= Date.now()) throw new Error('Invalid focus session.');
    await api.storage.local.set({ [LOCK_KEY]: lock });
    await api.alarms.create(ALARM_NAME, { when: lock.endsAt });
    await enforce(lock);
    return { ok: true };
  })().catch(error => ({ error: error?.message || 'Could not start focus mode.' }));
});
async function checkTab(tabId, url) {
  const lock = await expireIfNeeded();
  if (lock && url && !url.startsWith(api.runtime.getURL('')) && !isAllowedUrl(url, lock.url)) {
    try { await api.tabs.update(tabId, { url: lock.url }); } catch {}
  }
}
api.tabs.onCreated.addListener(tab => { if (tab.id) void checkTab(tab.id, tab.pendingUrl || tab.url); });
api.tabs.onUpdated.addListener((id, change, tab) => { if (change.url || change.status === 'complete') void checkTab(id, change.url || tab.url); });
api.tabs.onReplaced.addListener((added, removed) => { void api.tabs.get(added).then(t => checkTab(added, t.url)).catch(() => {}); });
void restore();
