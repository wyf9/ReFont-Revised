#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const out = path.join(dist, "refont-revised.xpi");

fs.mkdirSync(dist, { recursive: true });
fs.rmSync(out, { force: true });

const include = [
  "manifest.json",
  "LICENSE",
  "NOTICE",
  ...fs.readdirSync(path.join(root, "src")).filter(f => f !== "finder.js").map(f => `src/${f}`),
  ...fs.readdirSync(path.join(root, "assets")).map(f => `assets/${f}`),
];

const tmp = fs.mkdtempSync("/tmp/opencode/xpi-");
for (const f of include) {
  fs.copyFileSync(path.join(root, f), path.join(tmp, path.basename(f)));
}
execFileSync("zip", ["-q", "-r", "-X", out, "."], { cwd: tmp });
fs.rmSync(tmp, { recursive: true, force: true });

console.log("built", out, include.length, "files");
