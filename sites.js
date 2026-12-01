// Logos live in icons/sites/<domain>.png, bundled so the extension never fetches anything.
// Add a site here, then run scripts/fetch-site-icons.sh.
const SITES = [
  { name: "YouTube", domain: "youtube.com" },
  { name: "Netflix", domain: "netflix.com" },
  { name: "Instagram", domain: "instagram.com" },
  { name: "TikTok", domain: "tiktok.com" },
  { name: "Facebook", domain: "facebook.com" },
  { name: "Messenger", domain: "messenger.com" },
  { name: "X", domain: "x.com" },
  { name: "Twitter", domain: "twitter.com" },
  { name: "Threads", domain: "threads.com" },
  { name: "Bluesky", domain: "bsky.app" },
  { name: "Reddit", domain: "reddit.com" },
  { name: "LinkedIn", domain: "linkedin.com" },
  { name: "Pinterest", domain: "pinterest.com" },
  { name: "Snapchat", domain: "snapchat.com" },
  { name: "Tumblr", domain: "tumblr.com" },
  { name: "Discord", domain: "discord.com" },
  { name: "WhatsApp", domain: "whatsapp.com" },
  { name: "Telegram", domain: "telegram.org" },
  { name: "Tinder", domain: "tinder.com" },
  { name: "9GAG", domain: "9gag.com" },
  { name: "Quora", domain: "quora.com" },
  { name: "Hacker News", domain: "news.ycombinator.com" },
  { name: "Twitch", domain: "twitch.tv" },
  { name: "Kick", domain: "kick.com" },
  { name: "Dailymotion", domain: "dailymotion.com" },
  { name: "Vimeo", domain: "vimeo.com" },
  { name: "Prime Video", domain: "primevideo.com" },
  { name: "Disney+", domain: "disneyplus.com" },
  { name: "Max", domain: "max.com" },
  { name: "Canal+", domain: "canalplus.com" },
  { name: "Crunchyroll", domain: "crunchyroll.com" },
  { name: "Spotify", domain: "spotify.com" },
  { name: "Deezer", domain: "deezer.com" },
  { name: "Amazon", domain: "amazon.com" },
  { name: "Amazon France", domain: "amazon.fr" },
  { name: "eBay", domain: "ebay.com" },
  { name: "AliExpress", domain: "aliexpress.com" },
  { name: "Temu", domain: "temu.com" },
  { name: "Shein", domain: "shein.com" },
  { name: "Vinted", domain: "vinted.fr" },
  { name: "Leboncoin", domain: "leboncoin.fr" },
  { name: "Trade Me", domain: "trademe.co.nz" },
  { name: "Steam", domain: "steampowered.com" },
  { name: "Roblox", domain: "roblox.com" },
  { name: "Chess.com", domain: "chess.com" },
  { name: "Lichess", domain: "lichess.org" },
  { name: "ChatGPT", domain: "chatgpt.com" },
  { name: "Wikipedia", domain: "wikipedia.org" },
  { name: "Google News", domain: "news.google.com" },
  { name: "Le Monde", domain: "lemonde.fr" },
  { name: "Le Figaro", domain: "lefigaro.fr" },
  { name: "BBC", domain: "bbc.com" },
  { name: "CNN", domain: "cnn.com" },
  { name: "NZ Herald", domain: "nzherald.co.nz" },
  { name: "Stuff", domain: "stuff.co.nz" },
];

function siteIcon(domain) {
  return SITES.some((site) => site.domain === domain) ? `icons/sites/${domain}.png` : null;
}

function searchSites(query, limit = 6) {
  const q = query.trim().toLowerCase().replace(/^www\./, "");
  if (!q) return [];
  const rank = (site) => {
    const name = site.name.toLowerCase();
    if (name.startsWith(q) || site.domain.startsWith(q)) return 0;
    if (name.includes(q) || site.domain.includes(q)) return 1;
    return -1;
  };
  return SITES.map((site) => ({ site, score: rank(site) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ site }) => site);
}

if (typeof module !== "undefined") {
  module.exports = { SITES, siteIcon, searchSites };
}
