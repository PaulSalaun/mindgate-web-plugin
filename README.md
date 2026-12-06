# MindGate

Firefox and Chrome extension that blocks a website, its subdomains and all its pages on a schedule
(for example `youtube.com` from 21:00 to 07:00) or once a daily time limit is used up
(for example 2 h of `youtube.com` a day). Companion to the MindGate Android app.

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
- A daily limit counts the minutes its site is the active tab of the focused window, checked each
  minute, and blocks the site until midnight once the limit is reached.
- A system notification warns 5 minutes before a schedule starts (only if the site is open) and
  5 minutes before a daily limit runs out, once per rule per day.
- A rule can't be removed, except in the 5 minutes after it was added:
  - from its creation until its first block is over (for a daily limit, until midnight that day);
  - for a schedule, from 2 h before each block until it ends;
  - for a daily limit, once 1 h or less is left that day, until midnight.
