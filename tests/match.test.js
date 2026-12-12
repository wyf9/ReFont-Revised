"use strict";
const { test } = require("node:test");
const assert = require("node:assert");

const { resolveMatch } = require("./helpers/match.js");

const library = {
  fonts: [
    { name: "", type: "disabled", use: [""] },
    { name: "Sans Serif", type: "preinstalled", use: ["sans-serif"] },
    { name: "Serif", type: "preinstalled", use: ["serif"] },
    { name: "Ext", type: "external", use: ["'Ext'"], fontLocation: "https://example.com/f.woff2" },
  ]
};
const fontlist = [
  { type: "global", font: "Serif" },
  { type: "site", font: "Ext", resource: "example.com" },
  { type: "url", font: "Serif", resource: "https://example.com/page" },
];
const globalRef = ["serif"];

test("url rule wins over site and global", () => {
  assert.deepEqual(resolveMatch("https://example.com/page", fontlist, library, globalRef), ["serif"]);
});

test("site rule beats global on subpaths", () => {
  assert.deepEqual(resolveMatch("https://example.com/a", fontlist, library, globalRef), ["'Ext'"]);
});

test("global fallback on unrelated host", () => {
  assert.deepEqual(resolveMatch("https://other.org/x", fontlist, library, globalRef), ["serif"]);
});

test("unknown font name falls back to global without throwing", () => {
  const fl = [...fontlist, { type: "site", font: "Ghost", resource: "ghost.io" }];
  assert.deepEqual(resolveMatch("https://ghost.io/", fl, library, globalRef), ["serif"]);
});
