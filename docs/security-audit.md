# ReFont-Revised Security & Privacy Audit

Scope: recovered source as of the 1.4/1.5resigned1 packages, plus changes made by ReFont-Revised.
Severity scale: Critical / Major / Minor.

## Network activity

All remote endpoints contacted by the extension:

| Endpoint | Purpose | Trigger |
|---|---|---|
| `https://fonts.google.com/metadata/fonts` (revised) | Public Google Fonts catalogue metadata (no key) | Management page load |
| `https://fonts.googleapis.com/css2?family=...` (revised) | Official variant stylesheet, preserving unicode-range slices without parsing CSS | Font preview / page load with that font |
| `https://fonts.gstatic.com/...` (via font URLs) | Font binary download | Font preview / page load with that font |
| User-configured font URLs | Custom external font download or imported stylesheet | Font preview / page load with that font |
| `https://addons.mozilla.org/.../reviews/` (links only) | Feedback links | Navigation only, no fetch |

- **No remotely hosted code is executed.** Font URLs are loaded as CSS `@font-face` resources by
  the browser's font loader, not `eval`'d or injected as scripts.
- A remotely served font file could in principle be crafted to exploit browser font-parsing bugs;
  this is inherent to any web-font usage and not specific to this extension.
- The original package embedded a hardcoded Google API key (`mgmt.ui.js`).
  The key identifies a Google Cloud project for API quota and was publicly distributed in the XPI.
  A successful Fonts API request does not establish its API restrictions or permissions elsewhere.
  ReFont-Revised no longer embeds or depends on the key; the owner can review its restrictions,
  usage and quota before deciding whether rotation or revocation is needed. The catalogue uses
  Google's key-less metadata endpoint; new font variants import the official CSS2 stylesheet.
  Catalogue data is cached in memory only for the management page session, not persisted.

## DOM and content-script security

- `mgmt.ui.js` renders internal state with `innerHTML`/`createElement`; audited inputs
  (font family names, URLs) come from the user's own storage, not from remote pages. Risk is low
  but a malicious *website the user visits* cannot inject into the management page (no
  `externally_connectable`-equivalent surface; Firefox content scripts are isolated).
- `finder.js` ran on every page and introspected the DOM; it did not exfiltrate data, but added
  attack surface and overhead for no user-facing feature. **ReFont-Revised excludes it.**
- CSS injection path (`tabs.insertCSS` with user/site-derived values) is bounded by what the
  background constructs; site-controlled strings are not concatenated into the CSS.

## Storage and privacy

- Persisted keys: `lists`, `library`, `systemSettings`, `browserAction`, `lastVersion`.
  All are font/UI preference data stored in `browser.storage.local` (on-device only).
- **No browsing history, visited URLs, or telemetry are transmitted anywhere.** The `tabs`
  permission is used to read the active tab URL (for the popup's rule context) and to open/focus
  the management page — it is not used to collect history.
- Original author's privacy policy (AMO) states no data collection; the audited code is consistent
  with that for the local/device dimension (no network exfiltration path exists in the code).

## Permissions

| Permission | Justification | Could it be dropped? |
|---|---|---|
| `<all_urls>` (host) | Required to inject CSS into arbitrary sites — the extension's entire purpose | No |
| `storage` | Persist font rules/library | No |
| `tabs` | Read active-tab URL for per-site rules; open management page | Could be narrowed with `activeTab` + optional host permissions, but that degrades UX (per-site rules need the URL without user gesture). Kept. |

## Findings summary

1. **Hardcoded project API key** — `mgmt.ui.js` — dependency removed; actual restrictions and quota
   exposure require review by the key owner, not assumptions based on the key string.
2. **Google Fonts catalogue broke after the key removal** — Major (functional regression introduced
   by ReFont-Revised 1.5.1, caught before any release) — `mgmt.ui.js` — fixed. The public metadata
   endpoint returns a different schema (`familyMetadataList`, no `files`/`variants`), so the first
   replacement rendered nothing and would have stored invalid font URLs. The metadata is now
   validated and sorted by popularity. New variants store CSS2 import URLs with matching real
   family, weight and style. Requests time out after 15 seconds and failures leave manual adding available.
3. **Unbounded background retry loop** (`frontend.js`) — Minor (DoS-ish CPU spin on restricted
   pages) — fixed with capped back-off.
4. **Rule deletion removes wrong rule** (`mgmt.ui.js` `pop()` vs `splice()`) — Major (correctness,
   user data integrity) — fixed.
5. **Dead experimental content script on all pages** — Minor (surface area) — removed from
   active manifest.
6. No evidence of data exfiltration, remote code execution, or tracking was found.
