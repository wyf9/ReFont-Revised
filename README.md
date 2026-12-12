# ReFont-Revised

A community-maintained fork of **ReFont**, a Firefox extension that changes the font of any
website to one of your choice.

- Original extension: https://addons.mozilla.org/firefox/addon/refont/
- This fork is **not** endorsed by or affiliated with the original developer.

## Status

Recovery phase: the original 1.4/1.5resigned1 sources have been recovered, audited, and minimally
fixed. See [docs/recovery-notes.md](docs/recovery-notes.md) and
[docs/security-audit.md](docs/security-audit.md).

## Features (inherited from the original, verified by source review)

- Global, per-site and per-page font rules.
- Font library: preinstalled families, local fonts, external font URLs.
- Google Fonts catalogue browsing with previews.
- Toolbar popup with quick font switching and enable/disable toggle.
- Configuration import/export (JSON backup).
- Persistent configuration via `browser.storage.local`.

## Installation (from source)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select this repository's `manifest.json`.

Note: temporary add-ons are removed when Firefox restarts. A signed build is required for
permanent installation; see *Building* below.

## Development

```
npm run lint      # eslint over src/*.js
npm run validate  # JSON manifest validation
npm run build     # produce dist/refont-revised.xpi
npm test          # node-based test runner (tests/)
```

Requires Node.js. Firefox (`web-ext run`) can be used for interactive testing if installed.

## Building

`npm run build` produces an **unsigned** XPI at `dist/refont-revised.xpi`, excluding `.git/`,
docs, tests and development files. Unsigned XPIs can be loaded temporarily in Firefox or
submitted to [addons.mozilla.org](https://addons.mozilla.org/) for signing.

## Compatibility

Firefox (Manifest V2). Declared minimum: Gecko 115 (untested in this environment — see
[docs/compatibility.md](docs/compatibility.md)). No MV3 migration has been performed.

## Privacy & permissions

- `<all_urls>`: needed to inject CSS into arbitrary sites (the extension's core function).
- `storage`: persists your font rules and library locally, on your device.
- `tabs`: reads the active tab's URL to resolve per-site rules; opens the management page.
- The extension does not implement browsing-data collection. Font browsing and use can contact
  Google's catalogue, stylesheet and font servers, as well as user-configured external font URLs.
  These requests expose normal network metadata to their respective servers.
- Original privacy policy: https://addons.mozilla.org/firefox/addon/refont/privacy/

## License

MPL-2.0 — see [LICENSE](LICENSE) and [NOTICE](NOTICE). Modifications carry the same license.

## Known limitations

- Cannot modify restricted domains (e.g. addons.mozilla.org).
- Font previews and the Google Fonts catalogue require network access.
- `finder.js` (font detection helper) is inactive; it may be reintegrated in future releases.
