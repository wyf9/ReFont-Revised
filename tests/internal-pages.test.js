"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");

test("no .refont file references remain in code or manifest", () => {
  const manifest = fs.readFileSync(path.join(root, "manifest.json"), "utf8");
  assert.ok(!manifest.includes(".refont"), "manifest still references .refont");
  for (const f of fs.readdirSync(srcDir)) {
    if (!/\.(js|html)$/.test(f)) continue;
    const text = fs.readFileSync(path.join(srcDir, f), "utf8");
    assert.ok(!text.includes(".refont"), `src/${f} still references .refont`);
  }
});

test("internal pages exist as .html with doctype", () => {
  for (const f of ["mgmt.html", "changelog.html", "browserAction.html"]) {
    const text = fs.readFileSync(path.join(srcDir, f), "utf8");
    assert.ok(/<!DOCTYPE html>/i.test(text), `${f} is not HTML`);
  }
});
