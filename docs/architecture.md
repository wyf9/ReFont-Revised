# ReFont-Revised Architecture

## Overview

ReFont-Revised is a Firefox WebExtension (Manifest V2) that applies user-chosen fonts to websites
by injecting CSS. It consists of a background event/messaging hub, a content script injected into
all pages, a popup UI, and a management page.

```
+-------------------+        runtime messages         +--------------------+
|  frontend.js      | <-----------------------------> |  refont.js         |
|  (content script, |    reFont / checklist msgs      |  (background,      |
|   all pages)      |                                 |   persistent)      |
+-------------------+                                 +--------------------+
        |                                                     |  ^
        | DOM injection                                       |  |
        v                                                     v  v
+-------------------+        runtime messages         +--------------------+
| finder.js (opt,   |                                 |  action.ui.js      |
| removed by default|                                 |  (popup)           |
+-------------------+                                 +--------------------+
                                                              |
                                                        storage.local
                                                              |
                                                      +---------------+
                                                      | mgmt.ui.js    |
                                                      | (options page)|
                                                      +---------------+
```

## Components

### `refont.js` (background)

- Central state: `fontlist` (rules), `library` (font definitions), `systemSettings`.
- On startup loads stored lists; on `storage.onChanged` re-reads them and notifies the popup.
- `match(url, preprocessor)` resolves a URL against the rule list:
  - `type: "url"` rules match the exact page URL,
  - `type: "site"` rules match any URL that includes the resource string,
  - the global font is the fallback; per-page rules beat per-site rules.
- Builds CSS (`*{font-family: ... !important}`) and injects via `tabs.insertCSS`.
- Handles the popup's `checkList` query and tab-change broadcasts.

### `frontend.js` (content script)

- On load and on every `backgroundHandler` wake-up, sends `{reFont, last}` to the background.
- Receives nothing itself that it acts on besides bookkeeping; the actual CSS application is done
  by the background through `tabs.insertCSS` (the content script is the trigger and the
  change-detection source, comparing `curr.exec` so re-injection only happens when the resolved
  font changes).

### `finder.js` (optional/legacy)

- Experimental font-detection helper (lists `@font-face` rules, measures rendered font). Not wired
  into any user flow and requires re-enabling in code. Presently dead weight; ReFont-Revised
  excludes it from builds by default.

### `action.ui.js` + `browserAction.html` (popup)

- Shows global/site/page font selectors, writes through `browser.storage.local` and notifies the
  background via `runtime.sendMessage({open|checkList|afterLoad})`.
- The background's response drives the "enabled" toggle and overlay UI.

### `mgmt.ui.js` + `mgmt.refont` (management page)

- Hash-routed single page (`#/general`, `#/library`, `#/lists`, `#/viewChangelog`).
- Library page: add/remove fonts, external-URL fonts, Google Fonts catalogue browsing, previews.
- Rules page: CRUD over `lists.fontlist`.
- Import/export of the full configuration as JSON.

## Storage schema (browser.storage.local)

```
lists: {
  fontlist: [
    { type: "global"|"site"|"url", font: "<family>"|"_inheritGlobalFont", resource?: "<url>" }
  ]
}
library: {
  fonts: [
    { name, type: "preinstalled"|"external"|"local", use: ["<css-family>"], fontLocation?, location? }
  ]
}
systemSettings: { enabled: boolean }
browserAction:  { more: "Show More"|"Show Less" }
lastVersion:    "<semver>"
```

## Execution paths

1. **Install/update**: background `restoreDefaults()` seeds the schema → popup shows update note.
2. **Page load**: content script fires → background resolves rules → `tabs.insertCSS` applies font.
3. **Popup change**: `preSave()` → `storage.local.set` → background `sysInfo` listener → popup and
   content scripts refresh.
4. **Management page**: standalone UI; writes rules/library, background picks up changes via
   `storage.onChanged` on the next page event.

## Known limitations

- `tabs.insertCSS` only injects into frames the extension has host permissions for; cross-origin
  iframes are covered only insofar as Firefox allows.
- Font rendering depends on remote font availability; no fallback beyond `sans-serif`.
- The Google Fonts catalogue endpoint is fetched at runtime; offline use falls back to a static
  message and no font list.
