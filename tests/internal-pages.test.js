"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { createBackground } = require("./helpers/source-vm");

const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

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

test("manifest popup image and CSS URLs resolve to packaged files", () => {
  const popup = new URL(manifest.browser_action.default_popup, "https://extension.test/");
  const html = fs.readFileSync(path.join(root, popup.pathname), "utf8");
  const images = Array.from(html.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi), match => match[1]);
  const cssUrls = Array.from(html.matchAll(/url\(\s*["']?([^\s)"']+)["']?\s*\)/gi), match => match[1]);
  assert.ok(images.length > 0);
  assert.ok(cssUrls.length > 0);
  for (const reference of [...images, ...cssUrls]) {
    const resource = new URL(reference, popup);
    assert.equal(resource.origin, popup.origin);
    assert.ok(fs.statSync(path.join(root, resource.pathname)).isFile(), reference);
  }
});

for (const [open, hash] of [["mgmt", "#/general"], ["getFonts", "#/library"]]) {
  for (const shouldReuse of [false, true]) {
    test(`${open} ${shouldReuse ? "reuses" : "creates"} management tab and ignores missing or misleading URLs`, async () => {
      const { context } = createBackground([{ name: "", use: [""] }]);
      const managementPage = "moz-extension://test-extension/src/mgmt.html";
      const tabs = [
        { id: 1 },
        { id: 2, url: "https://example.com/src/mgmt.html" },
        { id: 3, url: managementPage + ".backup" },
        { id: 4, url: "https://example.com/?page=" + managementPage },
        { id: 5, url: "moz-extension://other-extension/src/mgmt.html" }
      ];
      if (shouldReuse) tabs.push({ id: 6, url: managementPage + "#/lists" });
      const created = [];
      const updated = [];
      const messages = [];
      context.browser.runtime = {
        getManifest: () => manifest,
        getURL: reference => "moz-extension://test-extension/" + reference,
        sendMessage: message => messages.push(message)
      };
      Object.assign(context.browser.tabs, {
        query: async () => tabs,
        create: options => created.push(options),
        update: (id, options) => updated.push({ id, ...options })
      });
      context.frontEndHandler({ open }, {}, () => assert.fail("unexpected response"));
      await Promise.resolve();
      assert.deepEqual(created.map(tab => tab.url), shouldReuse ? [] : [managementPage + hash]);
      assert.deepEqual(updated, shouldReuse ? [{ id: 6, active: true }] : []);
      assert.deepEqual(messages.map(message => message.mgmtURL), shouldReuse ? [hash] : []);
    });
  }
}
