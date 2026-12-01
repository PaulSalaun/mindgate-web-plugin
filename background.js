const SWEEP_ALARM = "sweep";

async function loadRules() {
  const { rules = [] } = await browser.storage.local.get("rules");
  return rules;
}

function blockedPageUrl(rule) {
  const params = new URLSearchParams({ site: rule.domain, until: rule.end });
  return browser.runtime.getURL("blocked.html") + "?" + params;
}

async function blockIfNeeded(tabId, url) {
  const rule = findActiveRule(await loadRules(), url, new Date());
  if (rule) await browser.tabs.update(tabId, { url: blockedPageUrl(rule) });
}

// Catches tabs already open on a site when its block window begins.
async function sweepOpenTabs() {
  const tabs = await browser.tabs.query({});
  await Promise.all(tabs.filter((tab) => tab.url).map((tab) => blockIfNeeded(tab.id, tab.url)));
}

browser.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId === 0) blockIfNeeded(details.tabId, details.url);
});

// Single-page apps change the URL without a new navigation.
browser.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId === 0) blockIfNeeded(details.tabId, details.url);
});

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SWEEP_ALARM) sweepOpenTabs();
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.rules) sweepOpenTabs();
});

function scheduleSweep() {
  browser.alarms.create(SWEEP_ALARM, { periodInMinutes: 1 });
  sweepOpenTabs();
}

browser.runtime.onInstalled.addListener(scheduleSweep);
browser.runtime.onStartup.addListener(scheduleSweep);
