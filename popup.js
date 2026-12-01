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

function describeDays(days) {
  if (days.length === 7) return "Every day";
  return DAYS.filter((day) => days.includes(day.index))
    .map((day) => day.name.slice(0, 3))
    .join(", ");
}

async function render() {
  const rules = await loadRules();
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
      when.textContent = `${rule.start} – ${rule.end} · ${describeDays(rule.days)}`;
      if (isRuleActive(rule, now)) {
        const active = document.createElement("span");
        active.className = "active";
        active.textContent = " · blocked now";
        when.append(active);
      }
      info.append(domain, when);

      const remove = document.createElement("button");
      remove.textContent = "✕";
      remove.setAttribute("aria-label", `Remove ${rule.domain}`);
      remove.addEventListener("click", async () => {
        const current = await loadRules();
        current.splice(index, 1);
        await browser.storage.local.set({ rules: current });
        render();
      });

      item.append(info, remove);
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
  rules.push({ domain, start: startInput.value, end: endInput.value, days });
  await browser.storage.local.set({ rules });
  domainInput.value = "";
  render();
});

render();
