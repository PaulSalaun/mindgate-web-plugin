// A rule: { domain: "youtube.com", start: "21:00", end: "07:00", days: [0..6] } (0 = Sunday).
// `days` are the days a block window starts; an overnight window spills into the next morning.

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

function isRuleActive(rule, date) {
  const now = date.getHours() * 60 + date.getMinutes();
  const start = toMinutes(rule.start);
  const end = toMinutes(rule.end);
  const today = date.getDay();
  const yesterday = (today + 6) % 7;

  if (start === end) return rule.days.includes(today);
  if (start < end) return rule.days.includes(today) && now >= start && now < end;
  return (rule.days.includes(today) && now >= start) || (rule.days.includes(yesterday) && now < end);
}

function findActiveRule(rules, url, date) {
  let hostname;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    hostname = parsed.hostname;
  } catch {
    return null;
  }
  return rules.find((rule) => hostMatches(hostname, rule.domain) && isRuleActive(rule, date)) || null;
}

if (typeof module !== "undefined") {
  module.exports = { normalizeDomain, hostMatches, isRuleActive, findActiveRule };
}
