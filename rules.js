globalThis.browser ??= globalThis.chrome;
// A rule: { domain: "youtube.com", start: "21:00", end: "07:00", days: [0..6] } (0 = Sunday).
// `days` are the days a block window starts; an overnight window spills into the next morning.
// A limit rule: { domain, kind: "limit", minutes: 120, days }, blocking once the day's usage reaches it.
// Usage: { date: "2026-12-05", minutes: { "youtube.com": 37.5 } }, local date, reset each day.

function normalizeDomain(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .split(/[/?#:]/)[0]
    .replace(/^www\./, "");
}

function hostMatches(hostname, domain) {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return host === domain || host.endsWith("." + domain);
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function isScheduleActive(rule, date) {
  const now = date.getHours() * 60 + date.getMinutes();
  const start = toMinutes(rule.start);
  const end = toMinutes(rule.end);
  const today = date.getDay();
  const yesterday = (today + 6) % 7;

  if (start === end) return rule.days.includes(today);
  if (start < end) return rule.days.includes(today) && now >= start && now < end;
  return (rule.days.includes(today) && now >= start) || (rule.days.includes(yesterday) && now < end);
}

function dayKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function minutesUsed(usage, domain, date) {
  return usage && usage.date === dayKey(date) ? usage.minutes[domain] || 0 : 0;
}

function addUsage(usage, domains, minutes, date) {
  const today = dayKey(date);
  const totals = usage && usage.date === today ? { ...usage.minutes } : {};
  for (const domain of domains) totals[domain] = (totals[domain] || 0) + minutes;
  return { date: today, minutes: totals };
}

function isRuleActive(rule, date, usage) {
  if (rule.kind !== "limit") return isScheduleActive(rule, date);
  return rule.days.includes(date.getDay()) && minutesUsed(usage, rule.domain, date) >= rule.minutes;
}

const WARNING_MINUTES = 5;
const MINUTE_MS = 60000;

// A warning is due when the rule isn't blocking yet but will be within WARNING_MINUTES.
function isWarningDue(rule, date, usage) {
  if (isRuleActive(rule, date, usage)) return false;
  if (rule.kind !== "limit") return isScheduleActive(rule, new Date(date.getTime() + WARNING_MINUTES * MINUTE_MS));
  const used = minutesUsed(usage, rule.domain, date);
  return rule.days.includes(date.getDay()) && used > 0 && used >= rule.minutes - WARNING_MINUTES;
}

const UNDO_GRACE_MS = 5 * 60 * 1000;
const LOCK_BEFORE_SCHEDULE_MINUTES = 120;
const LOCK_BEFORE_LIMIT_MINUTES = 60;
const SCAN_LIMIT_MINUTES = 8 * 24 * 60;

function isScheduleActiveWithin(rule, date, minutes) {
  for (let m = 0; m <= minutes; m++) {
    if (isScheduleActive(rule, new Date(date.getTime() + m * MINUTE_MS))) return true;
  }
  return false;
}

// End of the first block window at or after `from`; null if none ends within 8 days.
function firstBlockEnd(rule, from) {
  let m = 0;
  while (m < SCAN_LIMIT_MINUTES && !isScheduleActive(rule, new Date(from + m * MINUTE_MS))) m++;
  while (m < SCAN_LIMIT_MINUTES && isScheduleActive(rule, new Date(from + m * MINUTE_MS))) m++;
  return m < SCAN_LIMIT_MINUTES ? from + m * MINUTE_MS : null;
}

// Locked from creation until the first block is over, and in the run-up to every block.
// The minutes just after creation stay free so a typo is never permanent.
function isRuleLocked(rule, date, usage) {
  if (rule.createdAt && date - rule.createdAt < UNDO_GRACE_MS) return false;
  if (rule.kind === "limit") {
    if (rule.createdAt && dayKey(new Date(rule.createdAt)) === dayKey(date)) return true;
    const used = minutesUsed(usage, rule.domain, date);
    return rule.days.includes(date.getDay()) && used >= rule.minutes - LOCK_BEFORE_LIMIT_MINUTES;
  }
  if (rule.createdAt) {
    const end = firstBlockEnd(rule, rule.createdAt);
    if (end === null || date < end) return true;
  }
  return isScheduleActiveWithin(rule, date, LOCK_BEFORE_SCHEDULE_MINUTES);
}

function findActiveRule(rules, url, date, usage) {
  const hostname = webHostname(url);
  if (!hostname) return null;
  return rules.find((rule) => hostMatches(hostname, rule.domain) && isRuleActive(rule, date, usage)) || null;
}

function webHostname(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.hostname;
  } catch {
    return null;
  }
}

if (typeof module !== "undefined") {
  module.exports = {
    normalizeDomain,
    hostMatches,
    isRuleActive,
    isRuleLocked,
    findActiveRule,
    webHostname,
    minutesUsed,
    addUsage,
    isWarningDue,
  };
}
