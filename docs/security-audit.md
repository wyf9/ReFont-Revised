# ReFont-Revised Security & Privacy Audit

Scope: recovered source as of the 1.4/1.5resigned1 packages, plus changes made by ReFont-Revised.
Severity scale: Critical / Major / Minor.

## Network activity

All remote endpoints contacted by the extension:

| Endpoint | Purpose | Trigger |
|---|---|---|
| `https://www.googleapis.com/webfonts/v1/webfonts?key=...` (original) / `https://fonts.google.com/metadata/fonts` (revised) | Google Fonts catalogue listing | Management page load |
| `https://fonts.gstatic.com/...` (via font URLs) | Font binary download | Font preview / page load with that font |
| `https://addons.mozilla.org/.../reviews/` (links only) | Feedback links | Navigation only, no fetch |

- **No remotely hosted code is executed.** Font URLs are loaded as CSS `@font-face` resources by
  the browser's font loader, not `eval`'d or injected as scripts.
- A remotely served font file could in principle be crafted to exploit browser font-parsing bugs;
  this is inherent to any web-font usage and not specific to this extension.
- The original package embedded a hardcoded Google API key (`mgmt.ui.js`).
  **Severity: Major (credential exposure / abuse potential).** The key was publicly distributed in
  the XPI and still valid at audit time. Remediation: ReFont-Revised no longer embeds a key; the
  catalogue endpoint was switched to the key-less public metadata endpoint. The old key should be
  revoked by its owner.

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

1. **Hardcoded API key** — Major — `mgmt.ui.js` — fixed (endpoint replaced; key holder should revoke).
2. **Unbounded background retry loop** (`frontend.js`) — Minor (DoS-ish CPU spin on restricted
   pages) — fixed with capped back-off.
3. **Rule deletion removes wrong rule** (`mgmt.ui.js` `pop()` vs `splice()`) — Major (correctness,
   user data integrity) — fixed.
4. **Dead experimental content script on all pages** — Minor (surface area) — removed from
   active manifest.
5. No evidence of data exfiltration, remote code execution, or tracking was found.
