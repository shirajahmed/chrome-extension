chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'pomodoroEnd') return;
  const data = await chrome.storage.local.get(['sessionsCompleted']);
  const count = (data.sessionsCompleted || 0) + 1;
  await chrome.storage.local.set({
    focusActive: false,
    focusEndTime: null,
    sessionsCompleted: count
  });
  chrome.notifications.create({
    type: 'basic',
    title: 'Focus Session Complete!',
    message: `Great work! You have completed ${count} focus session${count === 1 ? '' : 's'}.`
  });
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo.url && changeInfo.status !== 'loading') return;
  const url = changeInfo.url || tab.url || '';
  if (!url.startsWith('http://') && !url.startsWith('https://')) return;

  const data = await chrome.storage.local.get(['focusActive', 'focusEndTime', 'blockedDomains']);
  if (!data.focusActive || !data.focusEndTime || Date.now() > data.focusEndTime) return;

  const domains = Array.isArray(data.blockedDomains) ? data.blockedDomains : [];
  let hostname = '';
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return;
  }

  const isBlocked = domains.some((d) => hostname === d || hostname.endsWith(`.${d}`));
  if (isBlocked) {
    chrome.tabs.update(tabId, { url: chrome.runtime.getURL('blocked.html') });
  }
});
