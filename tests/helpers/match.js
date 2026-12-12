"use strict";
// Testable extraction of the rule-resolution logic from src/refont.js match().
// Mirrors precedence: url rules > site rules > global font.
function resolveMatch(url, fontlist, library, globalFontRef) {
  let matched = null;
  for (const font of fontlist) {
    if (font.type == "url" && font.resource == url) {
      const entry = library.fonts.find(f => f.name == font.font);
      matched = entry ? entry.use : null;
      break;
    }
  }
  if (!matched) {
    for (const font of fontlist) {
      if (font.type == "site" && url.includes(font.resource) === true) {
        const entry = library.fonts.find(f => f.name == font.font);
        matched = entry ? entry.use : null;
        break;
      }
    }
  }
  if (!matched) {
    matched = globalFontRef;
  }
  return matched;
}
module.exports = { resolveMatch };
