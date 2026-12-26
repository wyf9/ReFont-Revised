"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createManagement, createBackground, openLibrary } = require("./helpers/source-vm");

function respond(request, status, responseText) {
  Object.assign(request, { readyState: 4, status, responseText });
  request.onreadystatechange();
}

test("saved Google variants reach real matcher and frontend CSS without losing style updates", async () => {
  const app = createManagement();
  app.context.googleFontCatalog = [{ family: "Roboto", category: "sans-serif", variants: ["400", "400i", "700"] }];
  await openLibrary(app);
  for (const checkbox of app.document.querySelectorAll("[id^='exlib-']")) checkbox.checked = true;
  app.document.querySelector("#add").click();
  await Promise.resolve();
  const saved = app.state.library.fonts.filter(font => font.type === "external");
  assert.equal(saved.length, 3);
  const backend = createBackground(saved);
  let last = [];
  for (const item of saved) {
    backend.context.fontlist[0].font = item.name;
    const response = backend.apply(last);
    assert.ok(response, "variant switch must update CSS");
    assert.ok(response.exec.includes(`@import url('${item.location}');`));
    assert.ok(response.exec.includes(`font-weight: ${item.weight} !important`));
    assert.ok(response.exec.includes(`font-style: ${item.fontStyle} !important`));
    assert.ok(response.exec.includes('font-family: "Roboto",sans-serif'));
    assert.ok(!response.exec.includes("@font-face"));
    last = response.last;
    assert.equal(backend.apply(last), undefined);
  }
  assert.equal(backend.inserted.length, 3);
  assert.equal(backend.inserted[0].allFrames, true);
});

test("legacy last tuples cannot suppress explicit normal style or italic-to-normal updates", () => {
  const item = createManagement().context.googleFontItem({ family: "Roboto", category: "sans-serif" }, "400");
  const backend = createBackground([item]);
  assert.ok(backend.apply(['"Roboto"', 400]));
  assert.ok(backend.apply(['"Roboto"', 400, "italic"]));
  assert.equal(backend.apply(['"Roboto"', 400, "normal"]), undefined);
});

test("split Google CSS retains full import rather than first unicode slice", () => {
  const fixture = fs.readFileSync(path.join(__dirname, "fixtures/css-roboto-400.css"), "utf8");
  assert.ok((fixture.match(/@font-face/g) || []).length > 1);
  const item = createManagement().context.googleFontItem({ family: "Roboto", category: "sans-serif" }, "400");
  const response = createBackground([item]).apply();
  assert.ok(response.exec.startsWith(`@import url('${item.location}');`));
  assert.ok(!response.exec.includes("fonts.gstatic.com"));
});

test("legacy external fontLocation preserves font-face and two-field last behavior", () => {
  const backend = createBackground([{ name: "Old", type: "external", use: ["Old", "serif"], fontLocation: "https://example.com/old.woff2" }]);
  const response = backend.apply();
  assert.ok(response.exec.includes("@font-face{font-family: Old;src: url(https://example.com/old.woff2);}"));
  assert.ok(!response.exec.includes("font-style:"));
  assert.ok(!response.exec.includes("@import"));
  assert.equal(backend.apply(["Old", "normal"]), undefined);
});

test("preview currentTarget handles child checkbox, deduplicates active URLs and retries failed loads", async () => {
  const app = createManagement();
  app.context.googleFontCatalog = [{ family: "Only Bold", category: "serif", variants: ["700i", "800"] }];
  await openLibrary(app);
  const variant = app.document.querySelector(".variant");
  const child = variant.children[0];
  variant.dispatchEvent({ type: "mouseover", target: child });
  variant.dispatchEvent({ type: "mouseover", target: child });
  assert.equal(variant.style.fontFamily, '"Only Bold", serif');
  assert.equal(variant.style.fontWeight, "700");
  assert.equal(variant.style.fontStyle, "italic");
  assert.equal(child.style.fontFamily, undefined);
  assert.equal(app.document.querySelectorAll('link[rel="stylesheet"]').length, 1);
  const title = app.document.querySelector("#googleFont-Only Bold").children[0];
  title.dispatchEvent({ type: "mouseover" });
  assert.equal(app.document.querySelectorAll('link[rel="stylesheet"]').length, 1);
  const link = app.document.querySelector('link[rel="stylesheet"]');
  assert.ok(link.href.includes("ital,wght@1,700"));
  link.onerror();
  assert.ok(app.document.querySelector("#notConnected"));
  variant.dispatchEvent({ type: "mouseover", target: child });
  assert.equal(app.document.querySelectorAll('link[rel="stylesheet"]').length, 2);
  variant.dispatchEvent({ type: "mouseover", target: child });
  assert.equal(app.document.querySelectorAll('link[rel="stylesheet"]').length, 2);
  app.context.loadFontStylesheet(app.context.googleCssUrl("Only Bold", "800"));
  assert.equal(app.document.querySelectorAll('link[rel="stylesheet"]').length, 3);
  variant.dispatchEvent({ type: "mouseout", target: child });
  assert.deepEqual(variant.style, { fontFamily: "", fontWeight: "", fontStyle: "" });
});

for (const scenario of ["http", "parse", "schema", "empty", "timeout", "error", "abort"]) {
  test(`catalogue ${scenario} failure leaves real local and external add handlers usable offline`, async () => {
    for (const value of ["Offline Local", "http://example.com/font.woff2"]) {
      const app = createManagement();
      await openLibrary(app);
      const request = app.requests[0];
      assert.equal(request.url, "https://fonts.google.com/metadata/fonts");
      assert.equal(request.timeout, 15000);
      if (scenario === "http") respond(request, 503, "");
      else if (scenario === "parse") respond(request, 200, "not json");
      else if (scenario === "schema") respond(request, 200, '{"items":[]}');
      else if (scenario === "empty") respond(request, 200, '{"familyMetadataList":[]}');
      else request[`on${scenario}`]();
      assert.ok(app.document.querySelector("#notConnected"));
      const input = app.document.querySelector("#betaInput");
      input.value = value;
      input.dispatchEvent({ type: "input" });
      app.document.querySelector("#localFontCheck").checked = true;
      app.document.querySelector("#add").click();
      await Promise.resolve();
      const item = app.state.library.fonts.find(font => font.name !== "");
      assert.ok(item);
      assert.equal(item.type, value.includes("/") ? "external" : "local");
      if (item.type === "external") assert.equal(item.fontLocation, "https://example.com/font.woff2");
    }
  });
}

test("metadata XSSI response preserves manual selection, filters search and caches directory", async () => {
  const app = createManagement();
  await openLibrary(app);
  const input = app.document.querySelector("#betaInput");
  input.value = "Roboto";
  input.dispatchEvent({ type: "input" });
  app.document.querySelector("#localFontCheck").checked = true;
  const fixture = fs.readFileSync(path.join(__dirname, "fixtures/google-metadata.json"), "utf8");
  respond(app.requests[0], 200, ")]}'\n" + fixture);
  assert.equal(app.document.querySelector("#localFontCheck").checked, true);
  assert.ok(app.context.fonts.length > 0);
  const rows = app.document.querySelectorAll("[id^='googleFont-']");
  assert.equal(rows.length, app.context.fonts.length);
  for (const row of rows) assert.equal(row.className, row.id.toLowerCase().includes("roboto") ? "" : "hidden");
  await openLibrary(app);
  assert.equal(app.requests.length, 1);
});

for (const field of ["location", "fontLocation"]) {
  test(`library import accepts external ${field} and frontend preserves semantics`, async () => {
    const app = createManagement();
    await openLibrary(app);
    const item = { name: "Imported", type: "external", use: ["Imported", "sans-serif"], [field]: "https://example.com/font" };
    app.document.querySelector("#importLibrary").click();
    const input = app.document.clicked;
    input.files = [{ type: "application/json", content: JSON.stringify([app.state.library.fonts[0], item]) }];
    input.dispatchEvent({ type: "change" });
    await Promise.resolve();
    assert.equal(app.alerts.length, 0);
    const imported = app.state.library.fonts.find(font => font.name === "Imported");
    assert.ok(imported);
    const response = createBackground([imported]).apply();
    assert.ok(response.exec.includes(field === "location" ? "@import url('https://example.com/font');" : "src: url(https://example.com/font)"));
  });
}

test("unrelated URL inheritance cannot override site, but matching inheritance has URL priority", () => {
  const backend = createBackground([{ name: "Global", use: ["Global"] }, { name: "Site", use: ["Site"] }]);
  backend.context.fontlist.push({ type: "site", resource: "example.com", font: "Site" });
  const inherit = { type: "url", resource: "//unrelated.com/page", font: "_inheritGlobalFont" };
  backend.context.fontlist.push(inherit);
  assert.ok(backend.apply().exec.includes("font-family: Site"));
  inherit.resource = "//example.com/page";
  assert.ok(backend.apply().exec.includes("font-family: Global"));
});

test("library previews saved CSS2 stylesheets and legacy external files without undefined URLs", async () => {
  const app = createManagement();
  const google = app.context.googleFontItem({ family: "Roboto", category: "sans-serif" }, "700i");
  app.state.library.fonts.push(google, { name: "Old", type: "external", use: ["Old"], fontLocation: "http://example.com/old.woff2" });
  await openLibrary(app);
  const links = app.document.querySelectorAll('link[rel="stylesheet"]');
  assert.equal(links.length, 1);
  assert.equal(links[0].href, google.location);
  const labels = app.document.querySelector("#installedFonts").children[0].children.map(row => row.children[1]);
  assert.ok(labels.some(label => label.style.fontWeight === 700 && label.style.fontStyle === "italic"));
  assert.ok(app.document.querySelectorAll("style").some(style => String(style.innerText).includes("https://example.com/old.woff2")));
  assert.ok(!app.document.querySelectorAll("style").some(style => String(style.innerText).includes("url(undefined)")));
});

test("synchronous catalogue transport failure keeps manual controls and duplicate errors add one message", async () => {
  const app = createManagement();
  app.context.XMLHttpRequest = class { open() { throw new Error("blocked"); } };
  await openLibrary(app);
  assert.ok(app.document.querySelector("#localFontCheck"));
  assert.ok(app.document.querySelector("#notConnected"));
  app.context.showNotConnected("another error");
  assert.equal(app.document.querySelectorAll("#notConnected").length, 1);
});
