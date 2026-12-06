const params = new URLSearchParams(location.search);
const site = params.get("site");
const until = params.get("until");
const limitReached = params.get("reason") === "limit";

if (site) {
  const title = document.getElementById("title");
  const name = document.createElement("span");
  name.className = "site";
  name.textContent = site;
  title.replaceChildren(name, " is on pause");
}

function minutesUntil(hhmm, now) {
  const [h, m] = hhmm.split(":").map(Number);
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  return Math.ceil((target - now) / 60000);
}

function renderCountdown() {
  const left = minutesUntil(until, new Date());
  const hours = Math.floor(left / 60);
  const minutes = left % 60;
  document.getElementById("countdown").textContent =
    hours > 0 ? `in ${hours} h ${String(minutes).padStart(2, "0")} min` : `in ${minutes} min`;
}

if (until) {
  const line = document.getElementById("until");
  const time = document.createElement("strong");
  time.textContent = until;
  if (limitReached) line.append("Daily limit reached · back tomorrow");
  else line.append("Back at ", time);
  renderCountdown();
  setInterval(renderCountdown, 30000);
}

// Fixed seed so the sky looks the same on every visit, like the app's CosmosBackground.
function drawStars() {
  const canvas = document.getElementById("stars");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  let seed = 42;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const count = Math.round((innerWidth * innerHeight) / 5000);
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.15 + random() * 0.6;
    ctx.fillStyle = random() > 0.8 ? "#c4b5fd" : "#ffffff";
    ctx.beginPath();
    ctx.arc(random() * innerWidth, random() * innerHeight, random() * 1.1 + 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

drawStars();
addEventListener("resize", drawStars);
