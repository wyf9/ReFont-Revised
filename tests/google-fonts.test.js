"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const { createManagement } = require("./helpers/source-vm");
const { googleCssUrl, normalizeGoogleFonts, googleFontItem } = createManagement().context;

const metaPayload = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "google-metadata.json"), "utf8"));

test("normalizes real Google metadata into variants", () => {
  const fonts = normalizeGoogleFonts(metaPayload);
  assert.ok(Array.isArray(fonts));
  const roboto = fonts.find(f => f.family === "Roboto");
  assert.ok(roboto, "Roboto missing");
  assert.ok(roboto.variants.includes("400"));
  assert.ok(roboto.variants.includes("400i"));
  assert.ok(roboto.variants.every(v => /^\d+i?$/.test(v)), "non-weight variant leaked");
  assert.equal(roboto.files, undefined);
  assert.ok(fonts.every((font, index) => !index || fonts[index - 1].popularity <= font.popularity));
});

test("returns null on unexpected payload instead of throwing", () => {
  assert.equal(normalizeGoogleFonts({ items: [] }), null);
  assert.equal(normalizeGoogleFonts(null), null);
  assert.equal(normalizeGoogleFonts({ familyMetadataList: [null, {}, { family: 42 }] }).length, 0);
});

test("css2 url is built from family and variant", () => {
  assert.equal(
    googleCssUrl("Roboto", "700"),
    "https://fonts.googleapis.com/css2?family=Roboto:wght@700&display=swap"
  );
  assert.equal(
    googleCssUrl("Lora", "400i"),
    "https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,400&display=swap"
  );
  assert.ok(googleCssUrl("Noto Sans SC", "400").includes("family=Noto%20Sans%20SC"));
});

test("metadata rejects arrays, invalid objects and invalid variants without inventing 400", () => {
  for (const payload of [[], {}, { familyMetadataList: {} }, { items: [] }]) assert.equal(normalizeGoogleFonts(payload), null);
  const malformed = [null, [], {}, { family: " " }, { family: "X", fonts: [] }, { family: "X", fonts: { 400: null, 700: [], 900: "url" } }];
  assert.equal(normalizeGoogleFonts({ familyMetadataList: malformed }).length, 0);
  const fonts = normalizeGoogleFonts({ familyMetadataList: [{ family: "Only Bold", fonts: { 700: {}, "700i": {}, 0: {}, 1001: {}, "0400": {}, regular: {}, "400i": false } }] });
  assert.deepEqual(Array.from(fonts[0].variants), ["700", "700i"]);
});

test("categories and popularity use normalized fallbacks and deterministic ordering", () => {
  const categories = { "Sans Serif": "sans-serif", Serif: "serif", Monospace: "monospace", Handwriting: "cursive", Display: "fantasy", unknown: "sans-serif" };
  const list = Object.keys(categories).map((category, index) => ({ family: String(index), category, fonts: { 700: {} }, popularity: index }));
  const fonts = normalizeGoogleFonts({ familyMetadataList: list });
  fonts.forEach((font, index) => assert.equal(font.category, Object.values(categories)[index]));
  const sorted = normalizeGoogleFonts({ familyMetadataList: [
    { family: "Z", fonts: { 700: {} }, popularity: "1" },
    { family: "B", fonts: { 700: {} }, popularity: 2 },
    { family: "A", fonts: { 700: {} }, popularity: 2 },
    { family: "C", fonts: { 700: {} }, popularity: NaN }
  ] });
  assert.deepEqual(Array.from(sorted, font => font.family), ["A", "B", "C", "Z"]);
});

test("every real metadata variant saves CSS2 URL, numeric weight, style and real family", () => {
  for (const font of normalizeGoogleFonts(metaPayload)) {
    for (const variant of font.variants) {
      const item = googleFontItem(font, variant);
      assert.equal(item.location, googleCssUrl(font.family, variant));
      assert.equal(item.fontLocation, undefined);
      assert.equal(item.type, "external");
      assert.equal(item.weight, Number(variant.replace("i", "")));
      assert.equal(item.fontStyle, variant.endsWith("i") ? "italic" : "normal");
      assert.equal(item.use[0], JSON.stringify(font.family));
      assert.equal(item.use[1], font.category);
    }
  }
});

test("valid boundary weights and quoted family names retain CSS2 encoding and family identity", () => {
  const family = 'A "Quoted" & Font';
  const font = normalizeGoogleFonts({ familyMetadataList: [{ family, fonts: { 1: {}, 1000: {}, "1i": {}, "1000i": {} } }] })[0];
  assert.equal(font.variants.length, 4);
  for (const variant of font.variants) {
    const item = googleFontItem(font, variant);
    assert.equal(item.use[0], JSON.stringify(family));
    assert.ok(item.location.includes(encodeURIComponent(family)));
    assert.equal(new URL(item.location).searchParams.get("family").split(":")[0], family);
    assert.equal(item.weight, Number(variant.replace("i", "")));
  }
});
