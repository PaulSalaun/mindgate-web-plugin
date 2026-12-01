// A null link hides its button, or shows it greyed with a "Soon" badge when it has data-soon.
const LINKS = {
  playStore: "https://play.google.com/store/apps/details?id=com.saunaltech.mindgate",
  appStore: null,
  coffee: null,
};

function showLink(id, url) {
  const link = document.getElementById(id);
  if (!link) return;
  const soon = !url && "soon" in link.dataset;
  link.hidden = !url && !soon;
  link.classList.toggle("soon", soon);
  if (url) link.href = url;
  else link.removeAttribute("href");
  if (soon) link.setAttribute("aria-disabled", "true");
  else link.removeAttribute("aria-disabled");
}

showLink("play-store", LINKS.playStore);
showLink("app-store", LINKS.appStore);
showLink("coffee", LINKS.coffee);
