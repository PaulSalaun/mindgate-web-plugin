const SWEEP_ALARM = "sweep";
// A longer gap between ticks means the browser was closed or asleep, not in use.
const MAX_TICK_MINUTES = 2;

async function loadState() {
  const { rules = [], usage, warned, lastTick } = await browser.storage.local.get(["rules", "usage", "warned", "lastTick"]);
  return { rules, usage, warned, lastTick };
}

function blockedPageUrl(rule) {
  const params = new URLSearchParams({ site: rule.domain, until: rule.kind === "limit" ? "00:00" : rule.end });
  if (rule.kind === "limit") params.set("reason", "limit");
  return browser.runtime.getURL("blocked.html") + "?" + params;
}

async function blockIfNeeded(tabId, url, state) {
  const { rules, usage } = state || (await loadState());
  const rule = findActiveRule(rules, url, new Date(), usage);
  if (rule) await browser.tabs.update(tabId, { url: blockedPageUrl(rule) });
}

// Catches tabs already open on a site when its block window begins.
async function sweepOpenTabs(state) {
  state ||= await loadState();
  const tabs = await browser.tabs.query({});
  await Promise.all(tabs.filter((tab) => tab.url).map((tab) => blockIfNeeded(tab.id, tab.url, state)));
  return tabs;
}

async function foregroundHostname() {
  const win = await browser.windows.getLastFocused();
  if (!win.focused) return null;
  const [tab] = await browser.tabs.query({ active: true, windowId: win.id });
  return tab && webHostname(tab.url);
}

async function countUsage(state, now) {
  const elapsed = state.lastTick ? (now - state.lastTick) / 60000 : 0;
  const hostname = elapsed > 0 && elapsed <= MAX_TICK_MINUTES ? await foregroundHostname() : null;
  const domains = hostname
    ? [...new Set(state.rules.filter((r) => r.kind === "limit" && hostMatches(hostname, r.domain)).map((r) => r.domain))]
    : [];
  state.usage = addUsage(state.usage, domains, hostname ? elapsed : 0, now);
  state.lastTick = now.getTime();
  await browser.storage.local.set({ usage: state.usage, lastTick: state.lastTick });
}

function warningMessage(rule) {
  return rule.kind === "limit"
    ? `5 minutes of ${rule.domain} left today.`
    : `${rule.domain} will be blocked in 5 minutes.`;
}

const warningKey = (rule) => `${rule.domain}|${rule.kind || rule.start}`;

async function sendWarnings(state, tabs, now) {
  const today = now.toDateString();
  const sent = state.warned && state.warned.date === today ? state.warned.keys : [];
  const openHosts = tabs.map((tab) => webHostname(tab.url)).filter(Boolean);
  const due = state.rules.filter((rule) => {
    if (sent.includes(warningKey(rule)) || !isWarningDue(rule, now, state.usage)) return false;
    return rule.kind === "limit" || openHosts.some((host) => hostMatches(host, rule.domain));
  });
  if (due.length === 0) return;
  for (const rule of due) {
    sent.push(warningKey(rule));
    browser.notifications.create({
      type: "basic",
      iconUrl: browser.runtime.getURL("icons/icon-96.png"),
      title: "MindGate",
      message: warningMessage(rule),
    });
  }
  await browser.storage.local.set({ warned: { date: today, keys: sent } });
}

async function tick() {
  const state = await loadState();
  const now = new Date();
  await countUsage(state, now);
  const tabs = await sweepOpenTabs(state);
  await sendWarnings(state, tabs, now);
}

browser.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId === 0) blockIfNeeded(details.tabId, details.url);
});

// Single-page apps change the URL without a new navigation.
browser.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId === 0) blockIfNeeded(details.tabId, details.url);
});

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SWEEP_ALARM) tick();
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
