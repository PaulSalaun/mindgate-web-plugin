const DAYS = [
  { index: 1, short: "M", name: "Monday" },
  { index: 2, short: "T", name: "Tuesday" },
  { index: 3, short: "W", name: "Wednesday" },
  { index: 4, short: "T", name: "Thursday" },
  { index: 5, short: "F", name: "Friday" },
  { index: 6, short: "S", name: "Saturday" },
  { index: 0, short: "S", name: "Sunday" },
];

const form = document.getElementById("add-rule");
const domainInput = document.getElementById("domain");
const startInput = document.getElementById("start");
const endInput = document.getElementById("end");
const daysField = document.getElementById("days");
const errorText = document.getElementById("error");
const list = document.getElementById("rules");
const emptyText = document.getElementById("empty");
const suggestionList = document.getElementById("suggestions");
const kindField = document.getElementById("kind");
const timesField = document.getElementById("times");
const limitField = document.getElementById("limit-field");
const maxMinutesInput = document.getElementById("max-minutes");

function selectedKind() {
  return kindField.querySelector("input:checked").value;
}

kindField.addEventListener("change", () => {
  const limit = selectedKind() === "limit";
  timesField.hidden = limit;
  limitField.hidden = !limit;
});

let suggestions = [];
let highlighted = -1;

function iconElement(domain) {
  const src = siteIcon(domain);
  if (!src) return null;
  const img = document.createElement("img");
  img.className = "site-icon";
  img.src = src;
  img.alt = "";
  return img;
}

function closeSuggestions() {
  suggestions = [];
  highlighted = -1;
  suggestionList.hidden = true;
  domainInput.setAttribute("aria-expanded", "false");
  domainInput.removeAttribute("aria-activedescendant");
}

function renderSuggestions() {
  if (suggestions.length === 0) return closeSuggestions();
  suggestionList.replaceChildren(
    ...suggestions.map((site, index) => {
      const option = document.createElement("li");
      option.id = `suggestion-${index}`;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(index === highlighted));
      const name = document.createElement("span");
      name.textContent = site.name;
      const domain = document.createElement("span");
      domain.className = "site-domain";
      domain.textContent = site.domain;
      option.append(iconElement(site.domain), name, domain);
      // mousedown, not click: the input's blur would close the list before click fires.
      option.addEventListener("mousedown", (event) => {
        event.preventDefault();
        pickSuggestion(index);
      });
      return option;
    }),
  );
  suggestionList.hidden = false;
  domainInput.setAttribute("aria-expanded", "true");
  if (highlighted >= 0) domainInput.setAttribute("aria-activedescendant", `suggestion-${highlighted}`);
  else domainInput.removeAttribute("aria-activedescendant");
}

function pickSuggestion(index) {
  domainInput.value = suggestions[index].domain;
  closeSuggestions();
  startInput.focus();
}

domainInput.addEventListener("input", () => {
  suggestions = searchSites(domainInput.value);
  highlighted = suggestions.length > 0 ? 0 : -1;
  renderSuggestions();
});

domainInput.addEventListener("keydown", (event) => {
  if (suggestions.length === 0) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    highlighted = (highlighted + step + suggestions.length) % suggestions.length;
    renderSuggestions();
  } else if (event.key === "Enter" && highlighted >= 0) {
    event.preventDefault();
    pickSuggestion(highlighted);
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeSuggestions();
  }
});

domainInput.addEventListener("blur", closeSuggestions);

for (const day of DAYS) {
  const label = document.createElement("label");
  label.className = "day";
  label.title = day.name;
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.value = day.index;
  checkbox.checked = true;
  checkbox.setAttribute("aria-label", day.name);
  const letter = document.createElement("span");
  letter.textContent = day.short;
  label.append(checkbox, letter);
  daysField.append(label);
}

async function loadRules() {
  const { rules = [] } = await browser.storage.local.get("rules");
  return rules;
}

async function loadUsage() {
  const { usage } = await browser.storage.local.get("usage");
  return usage;
}

function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.floor(minutes % 60);
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

function describeRule(rule, usage, now) {
  const days = describeDays(rule.days);
  if (rule.kind !== "limit") return `${rule.start} – ${rule.end} · ${days}`;
  const used = formatMinutes(minutesUsed(usage, rule.domain, now));
  return `${used} of ${formatMinutes(rule.minutes)} today · ${days}`;
}

function describeDays(days) {
  if (days.length === 7) return "Every day";
  return DAYS.filter((day) => days.includes(day.index))
    .map((day) => day.name.slice(0, 3))
    .join(", ");
}

const SVG_NS = "http://www.w3.org/2000/svg";
const LOCK_PATH =
  "M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z";

function lockIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("fill", "currentColor");
  path.setAttribute("d", LOCK_PATH);
  svg.append(path);
  return svg;
}

function lockBadge(rule) {
  const badge = document.createElement("span");
  badge.className = "lock";
  badge.append(lockIcon(), rule.kind === "limit" ? "Locked today" : `Locked until ${rule.end}`);
  return badge;
}

function removeButton(rule, index) {
  const remove = document.createElement("button");
  remove.textContent = "✕";
  remove.setAttribute("aria-label", `Remove ${rule.domain}`);
  remove.addEventListener("click", async () => {
    const current = await loadRules();
    // The window may have started while the popup was open.
    if (!isRuleLocked(current[index], new Date(), await loadUsage())) {
      current.splice(index, 1);
      await browser.storage.local.set({ rules: current });
    }
    render();
  });
  return remove;
}

async function render() {
  const rules = await loadRules();
  const usage = await loadUsage();
  const now = new Date();
  list.replaceChildren(
    ...rules.map((rule, index) => {
      const item = document.createElement("li");
      const info = document.createElement("div");
      info.className = "info";
      const domain = document.createElement("div");
      domain.className = "domain";
      domain.textContent = rule.domain;
      const when = document.createElement("div");
      when.className = "when";
      when.textContent = describeRule(rule, usage, now);
      info.append(domain, when);

      const icon = iconElement(rule.domain);
      if (icon) item.append(icon);
      item.append(info, isRuleLocked(rule, now, usage) ? lockBadge(rule) : removeButton(rule, index));
      return item;
    }),
  );
  emptyText.hidden = rules.length > 0;
}

function showError(message) {
  errorText.textContent = message;
  errorText.hidden = !message;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const domain = normalizeDomain(domainInput.value);
  const days = [...daysField.querySelectorAll("input:checked")].map((input) => Number(input.value));

  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return showError("Enter a website like youtube.com");
  if (days.length === 0) return showError("Pick at least one day");
  showError("");

  const rules = await loadRules();
  const createdAt = Date.now();
  rules.push(
    selectedKind() === "limit"
      ? { domain, kind: "limit", minutes: Number(maxMinutesInput.value), days, createdAt }
      : { domain, start: startInput.value, end: endInput.value, days, createdAt },
  );
  await browser.storage.local.set({ rules });
  domainInput.value = "";
  render();
});

render();
setInterval(render, 30000);
