#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const errors = [];
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

for (const ref of [manifest.icons && manifest.icons[64], manifest.icons && manifest.icons[128],
  manifest.browser_action && manifest.browser_action.default_icon,
  manifest.browser_action && manifest.browser_action.default_popup,
  manifest.options_ui && manifest.options_ui.page.split("#")[0],
  ...manifest.background.scripts,
  ...manifest.content_scripts.flatMap(cs => cs.js)]) {
  if (!ref || !fs.existsSync(path.join(root, ref))) {
    errors.push(`missing file referenced by manifest: ${ref}`);
  }
}

console.log(errors.length ? errors.join("\n") : "manifest references OK");
process.exit(errors.length ? 1 : 0);
