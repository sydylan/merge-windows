<img src="icons/128.png" width="64" alt="">

# Merge Windows

A Chrome extension with one button: click it, and every tab from your other Chrome windows moves into the window you're in.

Chrome has no built-in way to do this. Safari does (Window → Merge All Windows), but in Chrome you're stuck dragging tabs one at a time.

## What it keeps

- **Pages stay loaded.** Tabs are moved, not reopened, so nothing reloads, you stay logged in and scroll positions stay put.
- **Tab groups** move as whole groups and keep their name, colour and collapsed state.
- **Pinned tabs** stay pinned.
- **Order** is kept: your current window's tabs first, then each other window's tabs in their original order.

Works with Chrome's vertical tabs too.

## Install

It isn't on the Chrome Web Store, so you load it yourself. It takes a minute:

1. Download this repo (green **Code** button → **Download ZIP**, then unzip) or `git clone` it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the `merge-windows` folder. (Or drag the folder onto the page.)
4. Click the puzzle-piece icon in the toolbar and pin **Merge Windows**.

Keep the folder where it is, because Chrome loads the extension from there.

## Use

Go to the window you want to keep and click the icon. A badge like `+42` shows how many tabs came over.

Keyboard shortcut: **Option+Shift+M** (Mac) / **Alt+Shift+M** (Windows, Linux). If another extension already uses it, set your own at `chrome://extensions/shortcuts`.

## Limits

- **One profile at a time.** Chrome profiles can't share tabs, so it merges the windows of the profile you click in.
- **Incognito and regular windows are never mixed.**
- **No undo.** To split a window again, drag tabs out.
- **Chrome only, as tested.** Other Chromium browsers like Brave and Edge can load it for their own windows, but I haven't tested them. No extension can pull tabs across different browsers.

## Permissions

It asks for one permission, `tabGroups`, so it can move groups whole. It can't read your URLs, page titles or history, and it makes no network requests. The whole extension is [`background.js`](background.js), under 70 lines.

## Test

```bash
node test/merge.test.mjs
```

This starts a throwaway headless Chrome with a temporary profile (your own browser isn't touched), loads the extension, builds four windows with pinned tabs and tab groups, merges them and checks the result. It needs Node 18+ and Chrome 126+; set `CHROME_PATH` if Chrome isn't at the default macOS location.

## Releasing

`scripts/package.sh` builds the Chrome Web Store upload zip in `dist/`, with only the files the extension needs. Store listing text, privacy answers and images are in [`store/`](store/LISTING.md); `store/render.sh` re-renders the images from `store/src/`.

## Licence

MIT
