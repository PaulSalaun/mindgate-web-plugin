#!/usr/bin/env bash
# Downloads a 64px logo for every site in sites.js that has none yet (developer machine only).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p icons/sites

node -e 'console.log(require("./sites.js").SITES.map((s) => s.domain).join("\n"))' |
  while read -r domain; do
    target="icons/sites/$domain.png"
    [ -f "$target" ] && continue
    if curl -fsSL "https://www.google.com/s2/favicons?domain=$domain&sz=64" -o "$target"; then
      echo "ok      $domain"
    else
      rm -f "$target"
      echo "MISSING $domain"
    fi
  done
