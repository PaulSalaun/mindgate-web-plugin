const test = require("node:test");
const assert = require("node:assert");
const { normalizeDomain, hostMatches, isRuleActive, isRuleLocked, findActiveRule } = require("./rules.js");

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
