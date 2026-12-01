// A null link hides its button.
const LINKS = {
  playStore: "https://play.google.com/store/apps/details?id=com.saunaltech.mindgate",
  appStore: null,
  coffee: null,
};

function showLink(id, url) {
  const link = document.getElementById(id);
  if (!link) return;
  link.hidden = !url;
  if (url) link.href = url;
}

showLink("play-store", LINKS.playStore);
showLink("app-store", LINKS.appStore);
showLink("coffee", LINKS.coffee);
