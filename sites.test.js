const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { SITES, siteIcon, searchSites } = require("./sites.js");

test("every site has a bundled logo", () => {
  const missing = SITES.filter((site) => !fs.existsSync(path.join(__dirname, siteIcon(site.domain))));
  assert.deepEqual(missing, []);
});

test("every domain is unique", () => {
  const domains = SITES.map((site) => site.domain);
  assert.equal(new Set(domains).size, domains.length);
});

test("search matches name or domain, prefix matches first", () => {
  assert.equal(searchSites("you")[0].domain, "youtube.com");
  assert.equal(searchSites("YouTube.com")[0].domain, "youtube.com");
  assert.equal(searchSites("tube")[0].domain, "youtube.com");
  assert.equal(searchSites("ama")[0].name, "Amazon");
});

test("search returns nothing for blank or unknown input", () => {
  assert.deepEqual(searchSites("  "), []);
  assert.deepEqual(searchSites("zzzz"), []);
});

test("unknown domains have no logo", () => {
  assert.equal(siteIcon("example.org"), null);
});
