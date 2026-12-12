"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

test("manifest is valid JSON with expected identity", () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(m.name, "ReFont-Revised");
  assert.equal(m.manifest_version, 2);
  assert.notEqual(m.browser_specific_settings.gecko.id, "refont@c_ext");
  assert.equal(m.background.persistent, true);
});

test("manifest references point to existing files", () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const refs = [
    m.icons[64], m.icons[128], m.browser_action.default_icon,
    m.browser_action.default_popup, m.options_ui.page.split("#")[0],
    ...m.background.scripts, ...m.content_scripts.flatMap(cs => cs.js),
  ];
  for (const r of refs) {
    assert.ok(fs.existsSync(path.join(root, r)), `missing: ${r}`);
  }
});

test("original finder.js is not registered in the manifest", () => {
  const m = fs.readFileSync(path.join(root, "manifest.json"), "utf8");
  assert.ok(!m.includes("finder.js"));
});

test("no hardcoded Google API key in sources", () => {
  for (const f of fs.readdirSync(path.join(root, "src"))) {
    const text = fs.readFileSync(path.join(root, "src", f), "utf8");
    assert.ok(!text.includes("SI_SECRET_APIKEY"), `key found in ${f}`);
  }
});

test("rule deletion uses splice not pop", () => {
  const text = fs.readFileSync(path.join(root, "src", "mgmt.ui.js"), "utf8");
  assert.ok(text.includes("lists.splice(position, 1);"));
  assert.ok(!text.includes("lists.pop(position);"));
});
