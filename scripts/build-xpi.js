#!/usr/bin/env node
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const out = path.join(dist, "refont-revised.xpi");

fs.mkdirSync(dist, { recursive: true });

const include = [
  "manifest.json",
  "LICENSE",
  "NOTICE",
  ...fs.readdirSync(path.join(root, "src")).filter(f => f !== "finder.js").map(f => `src/${f}`),
  ...fs.readdirSync(path.join(root, "assets")).map(f => `assets/${f}`),
];

const tmp = fs.mkdtempSync("/tmp/opencode/xpi-");
try {
  for (const f of include) {
    const destination = path.join(tmp, f);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(root, f), destination);
  }
  const archive = path.join(tmp, "refont-revised.xpi");
  execFileSync("zip", ["-q", "-X", archive, ...include], { cwd: tmp });
  const extracted = path.join(tmp, "verified");
  execFileSync("unzip", ["-q", archive, "-d", extracted]);
  const entries = execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" }).trim().split("\n");
  if (JSON.stringify(entries.slice().sort()) !== JSON.stringify(include.slice().sort())) {
    throw new Error("XPI contents do not match the build allowlist");
  }
  for (const f of include) {
    if (!fs.readFileSync(path.join(root, f)).equals(fs.readFileSync(path.join(extracted, f)))) {
      throw new Error(`XPI verification failed: ${f}`);
    }
  }
  fs.copyFileSync(archive, out);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("built", out, include.length, "files");
