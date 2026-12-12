# Changelog

All notable changes to ReFont-Revised are documented here. The project started from ReFont
v1.5resigned1 (code-identical to v1.4); earlier history is in the original project's
`changelog.html` (原名 `changelog.refont`).

## 1.5.1 (unreleased)

### Changed
- Rebranded to ReFont-Revised; new extension ID (`refont-revised@revised.c_ext`).
- Source tree restructured (`src/`, `assets/`, `docs/`); manifest paths updated accordingly.

### Fixed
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
- Removed dependency on the hardcoded Google Fonts API key embedded in `mgmt.ui.js`; the Google
  Fonts catalogue is now loaded via the public key-less endpoint.

### Removed
- Experimental/unused `finder.js` content script is no longer registered (file retained for
  reference in the source tree history).
