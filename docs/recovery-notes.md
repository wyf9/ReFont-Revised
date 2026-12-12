# ReFont Recovery Notes

## Original packages

| File | SHA-256 |
|---|---|
| `/tmp/refont/refont-1.4.xpi` | `de5a7c8f5688709605e4a39155fba38131563cf2d76ab8db204c68c2052cd603` |
| `/tmp/refont/refont-1.5resigned1.xpi` (directory as provided) | see per-file hashes below |

The 1.5resigned1 input was supplied as an already-extracted directory, not a zip archive,
so no single package hash could be computed for it.

## Version comparison

Both packages contain the same 23-file layout (source files, PNG/GIF assets, `META-INF/` signing data).

Per-file SHA-256 comparison of 1.4 vs 1.5resigned1:

- **Identical** (SHA-256 match): `action.ui.js`, `frontend.js`, `finder.js`, `refont.js`, `mgmt.ui.js`, `mgmt.refont`, `changelog.refont`, `browserAction.html`, and all PNG/GIF assets.
- **Different**: `manifest.json` (version string `1.4` → `1.5resigned1` only; no other manifest change) and all `META-INF/*` files (1.4 uses the older PKCS#7 `manifest.mf`/`mozilla.rsa`/`mozilla.sf` layout; 1.5resigned1 additionally carries `cose.manifest`/`cose.sig` COSE signatures).

**Conclusion:** `1.5resigned1` is a pure re-signature release with **zero substantive code changes** over 1.4. Version-history observations are based on the in-package `changelog.refont` (v1.2: new logo, dynamic icon, rules page, export/backup; v1.4: redesigned popup, font previews, weight bugfix). No intermediate 1.3 XPI was available for verification.

## File inventory (1.4)

See `docs/security-audit.md` for the security view. Full hash listings were computed during recovery
(both sets recorded in the recovery session; identical files share hashes as noted above).

## Provenance of recovered files

- `src/refont.js`, `src/frontend.js`, `src/finder.js`, `src/action.ui.js`, `src/mgmt.ui.js`,
  `src/browserAction.html`, `src/mgmt.html` (原 `mgmt.refont`), `src/changelog.html` (原 `changelog.refont`) — recovered from the original
  XPI, minimally modified by ReFont-Revised (modifications documented in `CHANGELOG.md`).
- `assets/*.png`, `assets/loading.gif` — original visual assets, redistributed under the extension's
  declared MPL-2.0 license with attribution to the original ReFont developer.
- `archive/manifest-original-1.4.json` — untouched copy of the original 1.4 manifest for reference.

## Uncertainties

- The original author's exact copyright line was never present in the source files; no copyright
  dates have been fabricated. Attribution is by project and AMO listing link only.
- The AMO listing declares MPL-2.0. Source files carry no explicit license headers; we treat the
  AMO declaration as authoritative for the code, but the PNG/GIF assets' individual licensing is
  not stated anywhere in the package. They are retained under the MPL-2.0 distribution claim, and
  flagged in `NOTICE` for review.
- The 1.5resigned1 package was provided pre-extracted; its zip-level integrity could not be verified.

## Significance findings for the fork

1. `finder.js` is non-functional experimental/debug code that runs on **every page** at
   `document_end` (see security audit). ReFont-Revised removes it from the manifest.
2. `mgmt.ui.js` embeds a hardcoded Google Fonts API key (`AIzaSyACvKvkismTWoHxP1MGLzzn32EN7A5fR_4`). The key was
   still live at audit time. ReFont-Revised replaces the endpoint with the public
   `fonts.google.com/metadata/fonts` list, which needs no key.
3. The rule-delete button used `Array.pop(position)` — pop ignores its argument, so deleting any
   rule removes the **last** rule. Fixed with `splice()`.
4. `frontend.js` retried failed background messages every 100 ms without bound (e.g. on
   restricted pages where the background cannot respond), producing a retry storm. Fixed with a
   capped, back-off retry.
5. `refont.js` `match()` read `library.fonts[f]` in the `_inheritGlobalFont` branch using a stale
   loop index from a different loop (`f` may be `"0"` of an unrelated scope or a leftover
   `for...in` key), risking a TypeError against every page load with such a rule. Fixed to use
   the already-computed global weight.
