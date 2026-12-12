# Compatibility

Target: Firefox (desktop). Original minimum: Gecko 52 (EOL, unsupported).

## Current status (MV2)

- Firefox continues to support Manifest V2 extensions as of the current release line; the original
  background-script + `browser_action` + `tabs.insertCSS` architecture remains available.
- ReFont-Revised sets `strict_min_version: 115.0` (oldest current ESR baseline at time of
  revision). **This baseline has not been verified by automated testing in this environment**
  (Firefox was not installed during recovery); it is a conservative declaration, not a claim.
- Known Firefox-side restrictions that affect the original design (unchanged):
  - Content scripts and CSS injection cannot run on `addons.mozilla.org` and other restricted
    domains. The original popup already warns about this; behavior preserved.
  - `tabs.insertCSS` requires host permissions — `<all_urls>` is retained for this reason.

## MV2 vs MV3

MV3 migration is **not** performed. Assessment summary:

- MV3 in Firefox replaces persistent background scripts with event pages; ReFont's background is
  essentially stateless-per-event (state lives in `storage.local`), so an event page is feasible.
- `browser_action` → `action`; `tabs.insertCSS` is replaced by `scripting.insertCSS` in MV3.
- Content-script changes are minimal.
- Potential regressions: popup↔background message flows that assume a long-lived background
  (`runtime.sendMessage` from background to popup) would need rework.

Migration is deferred until Firefox announces MV2 deprecation for release-channel extensions.
