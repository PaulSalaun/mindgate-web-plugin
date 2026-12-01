const params = new URLSearchParams(location.search);
const site = params.get("site");
const until = params.get("until");

if (site) document.getElementById("title").textContent = `${site} is on pause`;
if (until) {
  const line = document.getElementById("until");
  line.append("Back at ");
  const time = document.createElement("strong");
  time.textContent = until;
  line.append(time);
}
