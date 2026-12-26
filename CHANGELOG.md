# Changelog

All notable changes to ReFont-Revised are documented here. The project started from ReFont
v1.5resigned1 (code-identical to v1.4); earlier history is in the original project's
`changelog.html` (原名 `changelog.refont`).

## 1.5.1 (unreleased)

### Changed
- Rebranded to ReFont-Revised; new extension ID (`refont-revised@revised.c_ext`).
- Source tree restructured (`src/`, `assets/`, `docs/`); manifest paths updated accordingly.

### Fixed
- Popup sometimes stuck on "Loading": the background did not initialise `library`/`fontlist`
  until a storage change event, and `system.enabled` was never restored from storage, so the popup
  raced against unready state and a closed extension could still restyle pages. The background now
  loads its state directly at startup, guards message handlers, and the popup waits for readiness.
- Adding a font no longer reloads the whole Library page (which dropped the search term, scroll
  position and ticked variants). Adding, removing, editing and importing fonts/rules refresh in
  place; empty selections give feedback instead of silently resetting.
- Rules/weights saves and font edits no longer force `systemSettings.enabled` back to `true`,
  so turning the extension off is respected.
- Export Rules, Export Library and Backup now download a file instead of navigating the settings
  tab to a blob page.
- Library/rules import validation fixed (`!font.name == undefined` bug), accepts empty fonts and
  validates `resource`; backup restore validates structure before writing.
- Font delete rewritten to remove exactly the selected entries (previously could throw or delete
  the wrong fonts/rules); edit form resets between fonts and rejects empty names.
- Restore/Refresh buttons no longer accumulate duplicate listeners across page switches; the popup
  no longer duplicates font options or spams the error channel.
- Settings page shows an error/retry message if it fails to load or stalls, instead of an endless
  "Loading" image.
- Resolve popup images from `assets/` and open or reuse the settings page at the manifest's
  `src/mgmt.html` path for both Settings and Add More Fonts.
- `refont.js`: URL rules using `_inheritGlobalFont` now require an exact resource match, so
  unrelated URL rules cannot override site rules.
- `mgmt.ui.js`: a failed font stylesheet can be retried on the next preview; pending and
  successful stylesheet requests remain deduplicated without automatic retries.
- `mgmt.ui.js`: catalogue loading filters Google Fonts without clearing a manually selected font.
- `mgmt.ui.js`: deleting a rule from the Rules page deleted the last rule instead of the selected
  one (`Array.pop(position)` → `Array.splice(position, 1)`).
- `frontend.js`: unbounded 100 ms retry loop when the background could not be reached; now capped
  with a capped back-off.
- `refont.js`: stale loop-index bug in `_inheritGlobalFont` handling that could throw and skip
  rule resolution.
- Internal pages renamed `mgmt.refont`/`changelog.refont` → `mgmt.html`/`changelog.html`.
  Firefox 148+ (Bug 2008426 / CVE-2026-2790) no longer content-sniffs jar-backed
  `moz-extension://` resources, so unknown extensions triggered a download instead of rendering;
  `.html` files are served as `text/html` by extension alone and render on all versions.

### Security
- Removed dependency on the hardcoded Google Fonts API key embedded in `mgmt.ui.js`. The
  catalogue is loaded from Google's key-less public metadata endpoint and cached only in memory
  for the management page session; reloading the page fetches it again.
- New Google Fonts variants store the official CSS2 URL as `location` (CSS `@import`), the real
  family name, numeric weight and font style. Google serves the complete unicode-range stylesheet;
  the extension neither parses CSS nor guesses font file URLs. Existing library entries are unchanged.

### Removed
- Experimental/unused `finder.js` content script is no longer registered (file retained for
  reference in the source tree history).
