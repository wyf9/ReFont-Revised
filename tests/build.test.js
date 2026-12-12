"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

test("XPI retains source paths, exact file bytes and no tests or META-INF", () => {
  const root = path.resolve(__dirname, "..");
  execFileSync(process.execPath, ["scripts/build-xpi.js"], { cwd: root });
  const archive = path.join(root, "dist/refont-revised.xpi");
  const entries = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" }).trim().split("\n");
  const expected = ["manifest.json", "LICENSE", "NOTICE", ...fs.readdirSync(path.join(root, "src")).filter(file => file !== "finder.js").map(file => `src/${file}`), ...fs.readdirSync(path.join(root, "assets")).map(file => `assets/${file}`)];
  assert.deepEqual(entries.slice().sort(), expected.slice().sort());
  assert.ok(entries.includes("src/refont.js"));
  assert.ok(entries.includes("src/mgmt.ui.js"));
  assert.ok(!entries.some(entry => /(^|\/)(tests|META-INF)(\/|$)/.test(entry)));
  for (const entry of entries) {
    const actual = execFileSync("unzip", ["-p", archive, entry]);
    assert.ok(actual.equals(fs.readFileSync(path.join(root, entry))), entry);
  }
});
