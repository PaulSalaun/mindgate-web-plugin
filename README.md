# MindGate Focus

Firefox extension that blocks a website, its subdomains and all its pages on a schedule
(for example `youtube.com` from 21:00 to 07:00). Companion to the MindGate Android app.

Rules are stored locally in the browser (`browser.storage.local`); nothing leaves the machine.

## Try it

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. **Load Temporary Add-on…** and pick `manifest.json`.
3. Click the MindGate icon in the toolbar, add a website and a time window.

## Test

```
node --test
npx web-ext lint
```

## How blocking works

- A navigation to a matching host during an active window is redirected to `blocked.html`.
- A one-minute alarm sweeps open tabs, so a tab already on the site gets blocked when the window starts.
- Days are the days a window starts; a window ending before it starts (21:00 to 07:00) runs overnight.
- A window whose start equals its end blocks the whole day.
- A rule can't be removed while its window is active, except in the 5 minutes after it was added.
