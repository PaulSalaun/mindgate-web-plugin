const test = require("node:test");
const assert = require("node:assert");
const {
  normalizeDomain,
  hostMatches,
  isRuleActive,
  isRuleLocked,
  findActiveRule,
  minutesUsed,
  addUsage,
  isWarningDue,
} = require("./rules.js");

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
// 2026-12-02 is a Wednesday (day 3).
const at = (hhmm, day = 2) => new Date(`2026-12-0${day} ${hhmm}`);

test("normalizeDomain strips scheme, www, path and port", () => {
  assert.equal(normalizeDomain("https://www.YouTube.com/watch?v=1"), "youtube.com");
  assert.equal(normalizeDomain("  reddit.com:443/r/x "), "reddit.com");
});

test("hostMatches covers subdomains but not lookalikes", () => {
  assert.ok(hostMatches("m.youtube.com", "youtube.com"));
  assert.ok(hostMatches("www.youtube.com", "youtube.com"));
  assert.ok(!hostMatches("notyoutube.com", "youtube.com"));
});

test("same-day window", () => {
  const rule = { start: "09:00", end: "17:00", days: [3] };
  assert.ok(isRuleActive(rule, at("12:00")));
  assert.ok(!isRuleActive(rule, at("17:00")));
  assert.ok(!isRuleActive(rule, at("12:00", 3)));
});

test("overnight window spills into the next morning", () => {
  const rule = { start: "21:00", end: "07:00", days: [3] };
  assert.ok(isRuleActive(rule, at("22:30")));
  assert.ok(isRuleActive(rule, at("06:59", 3)));
  assert.ok(!isRuleActive(rule, at("07:00", 3)));
  assert.ok(!isRuleActive(rule, at("06:00")));
});

test("equal start and end blocks the whole day", () => {
  assert.ok(isRuleActive({ start: "00:00", end: "00:00", days: [3] }, at("15:00")));
});

test("active rules are locked, except during the undo grace period", () => {
  const now = at("22:00");
  const rule = { start: "21:00", end: "07:00", days: EVERY_DAY };
  assert.ok(isRuleLocked(rule, now));
  assert.ok(!isRuleLocked({ ...rule, createdAt: now - 60_000 }, now));
  assert.ok(isRuleLocked({ ...rule, createdAt: now - 6 * 60_000 }, now));
  assert.ok(!isRuleLocked(rule, at("12:00")));
});

test("findActiveRule ignores non-web URLs and inactive rules", () => {
  const rules = [{ domain: "youtube.com", start: "21:00", end: "07:00", days: EVERY_DAY }];
  assert.ok(findActiveRule(rules, "https://www.youtube.com/watch?v=1", at("22:00")));
  assert.equal(findActiveRule(rules, "https://www.youtube.com/", at("12:00")), null);
  assert.equal(findActiveRule(rules, "about:blank", at("22:00")), null);
});

const limit = { domain: "youtube.com", kind: "limit", minutes: 120, days: EVERY_DAY };
const used = (minutes, day = 2) => ({ date: `2026-12-0${day}`, minutes: { "youtube.com": minutes } });

test("addUsage adds to today's totals and resets on a new day", () => {
  const usage = addUsage(used(10), ["youtube.com"], 1.5, at("12:00"));
  assert.equal(minutesUsed(usage, "youtube.com", at("12:00")), 11.5);
  assert.equal(minutesUsed(addUsage(usage, ["youtube.com"], 1, at("00:01", 3)), "youtube.com", at("00:01", 3)), 1);
  assert.equal(minutesUsed(usage, "youtube.com", at("12:00", 3)), 0);
});

test("a limit blocks once the day's usage reaches it, on its days only", () => {
  assert.ok(!isRuleActive(limit, at("12:00"), used(119)));
  assert.ok(isRuleActive(limit, at("12:00"), used(120)));
  assert.ok(!isRuleActive({ ...limit, days: [1] }, at("12:00"), used(120)));
  assert.ok(findActiveRule([limit], "https://m.youtube.com/", at("12:00"), used(130)));
  assert.equal(findActiveRule([limit], "https://m.youtube.com/", at("12:00", 3), used(130)), null);
});

test("a schedule locks from creation until its first block ends, then 2 h before each block", () => {
  const rule = { domain: "youtube.com", start: "21:00", end: "07:00", days: EVERY_DAY, createdAt: at("14:00").getTime() };
  assert.ok(!isRuleLocked(rule, at("14:03")));
  assert.ok(isRuleLocked(rule, at("16:00")));
  assert.ok(isRuleLocked(rule, at("06:59", 3)));
  assert.ok(!isRuleLocked(rule, at("07:00", 3)));
  assert.ok(!isRuleLocked(rule, at("18:59", 3)));
  assert.ok(isRuleLocked(rule, at("19:00", 3)));
});

test("a limit locks on its creation day, then once 1 h or less is left", () => {
  const created = { ...limit, createdAt: at("10:00").getTime() };
  assert.ok(!isRuleLocked(created, at("10:03"), used(0)));
  assert.ok(isRuleLocked(created, at("23:59"), used(0)));
  assert.ok(!isRuleLocked(created, at("12:00", 3), used(59, 3)));
  assert.ok(isRuleLocked(created, at("12:00", 3), used(60, 3)));
  assert.ok(!isRuleLocked({ ...created, days: [1] }, at("12:00", 3), used(60, 3)));
});

test("warnings come 5 minutes before a block, never during it", () => {
  const schedule = { domain: "youtube.com", start: "21:00", end: "07:00", days: EVERY_DAY };
  assert.ok(isWarningDue(schedule, at("20:56")));
  assert.ok(!isWarningDue(schedule, at("20:50")));
  assert.ok(!isWarningDue(schedule, at("21:30")));
  assert.ok(isWarningDue(limit, at("12:00"), used(116)));
  assert.ok(!isWarningDue(limit, at("12:00"), used(110)));
  assert.ok(!isWarningDue(limit, at("12:00"), used(120)));
  assert.ok(!isWarningDue({ ...limit, minutes: 3 }, at("12:00"), used(0)));
});
