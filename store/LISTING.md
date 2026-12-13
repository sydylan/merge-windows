# Chrome Web Store submission

Everything the Chrome Web Store developer dashboard asks for, in the order it asks. Paste each block into its field.

Build the upload zip with `scripts/package.sh` (it writes `dist/merge-windows-<version>.zip`). Re-render the images with `store/render.sh` after editing `store/src/`.

---

## Package

Upload `dist/merge-windows-1.0.zip`.

The name and the summary (the short line under the name) come from `manifest.json`:

- **Name:** Merge Windows
- **Summary:** One click pulls the tabs from every Chrome window into the window you're in. Keeps tab groups, pins and loaded pages.

## Store listing tab

**Description**

```
Merge Windows does one thing: click its button and every tab from your other Chrome windows moves into the window you're in.

Chrome has no built-in way to do this, so you end up dragging tabs across one at a time. This does it in one click.

WHAT IT KEEPS
• Pages stay loaded. Tabs are moved, not reopened, so nothing reloads, you stay logged in and you keep your place on the page.
• Tab groups move as whole groups and keep their name, colour and collapsed state.
• Pinned tabs stay pinned.
• Order is kept: your current window's tabs first, then each other window's tabs in their original order.
• Works with vertical tabs.

HOW TO USE
1. Pin the extension: click the puzzle-piece icon in the toolbar, then the pin next to Merge Windows.
2. Go to the window you want to keep and click the icon. A badge like +42 shows how many tabs came over.

Keyboard shortcut: Option+Shift+M on Mac, Alt+Shift+M on Windows and Linux. You can change it at chrome://extensions/shortcuts.

GOOD TO KNOW
• It merges the windows of the Chrome profile you click in. Different profiles can't share tabs.
• Incognito and regular windows are never mixed.
• There's no undo. To split a window again, drag tabs out.

PRIVACY
It asks for one permission, tab groups, so it can move groups whole. It can't see your tabs' addresses or titles or your browsing history, it collects nothing, and it makes no network requests.

The code is open source: https://github.com/sydylan/merge-windows
```

**Category:** Productivity → Tools

**Language:** English

**Graphic assets**

| Field | File | Size |
|---|---|---|
| Store icon | `store/icon-store.png` | 128×128 |
| Screenshots | `store/screenshot-1.png`, `store/screenshot-2.png` | 1280×800 |
| Small promo tile | `store/promo-small.png` | 440×280 |
| Marquee promo tile | leave empty (optional) | |
| Promo video | leave empty (optional) | |

**Additional fields**

- **Homepage URL:** https://github.com/sydylan/merge-windows
- **Support URL:** https://github.com/sydylan/merge-windows/issues
- **Mature content:** No

## Privacy practices tab

**Single purpose description**

```
Moves every tab from the user's other Chrome windows into the window they are in, with one click, keeping tab groups, pinned tabs and tab order.
```

**Permission justification: tabGroups**

```
Used to move each tab group from the other windows into the current window as a whole (chrome.tabGroups.move), so the group keeps its name, colour and collapsed state. Groups are not read or changed for any other purpose.
```

**Are you using remote code?** No, I am not using remote code.

**Data usage:** tick none of the data types (it collects nothing). Then tick all three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://github.com/sydylan/merge-windows/blob/main/PRIVACY.md

## Distribution tab

- **Payments:** Free
- **Visibility:** Public
- **Regions:** All regions
