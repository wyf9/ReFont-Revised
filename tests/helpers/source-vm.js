"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Element {
  constructor(tag, document) {
    this.tagName = tag.toLowerCase();
    this.document = document;
    this.children = [];
    this.style = {};
    this.dataset = {};
    this.listeners = {};
    this.className = "";
    this.value = "";
    this.checked = false;
    this.classList = { add() {}, remove() {} };
  }
  get isConnected() {
    return this === this.document.body || this === this.document.head || Boolean(this.parentNode && this.parentNode.isConnected);
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child) {
    child.parentNode = null;
    this.children = this.children.filter(item => item !== child);
    return child;
  }
  get lastChild() {
    return this.children[this.children.length - 1] || null;
  }
  remove() {
    if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(child => child !== this);
    this.parentNode = null;
  }
  set innerHTML(html) {
    this.children = [];
    const stack = [this];
    for (const match of html.matchAll(/<!--[^]*?-->|<\/(\w+)>|<(\w+)([^>]*?)>/g)) {
      if (match[0].startsWith("<!--")) continue;
      if (match[1]) {
        if (stack.length > 1) stack.pop();
        continue;
      }
      const child = this.document.createElement(match[2]);
      for (const attr of match[3].matchAll(/([\w-]+)="([^"]*)"/g)) child.setAttribute(attr[1], attr[2]);
      stack[stack.length - 1].appendChild(child);
      if (!["input", "img", "br", "link"].includes(child.tagName)) stack.push(child);
    }
  }
  get innerHTML() { return ""; }
  setAttribute(name, value) { this[name === "class" ? "className" : name] = value; }
  addEventListener(name, handler) { (this.listeners[name] ||= []).push(handler); }
  dispatchEvent(event) {
    event.target ||= this;
    event.currentTarget = this;
    for (const handler of this.listeners[event.type] || []) handler(event);
    return true;
  }
  click() {
    this.document.clicked = this;
    this.dispatchEvent({ type: "click" });
  }
}

function createDocument() {
  const document = { createElement: tag => new Element(tag, document), createTextNode: text => ({ textContent: text }) };
  document.body = document.createElement("body");
  document.head = document.createElement("head");
  document.querySelectorAll = selector => {
    const elements = [];
    const visit = node => {
      if (!node.tagName) return;
      elements.push(node);
      node.children.forEach(visit);
    };
    visit(document.head);
    visit(document.body);
    return elements.filter(node => {
      const prefix = selector.match(/^\[id\^=['"]([^'"]+)['"]\]$/);
      if (prefix) return String(node.id || "").startsWith(prefix[1]);
      if (selector[0] === "#") return String(node.id) === selector.slice(1);
      if (selector[0] === ".") return node.className.split(" ").includes(selector.slice(1));
      if (selector === 'link[rel="stylesheet"]') return node.tagName === "link" && node.rel === "stylesheet";
      return node.tagName === selector;
    });
  };
  document.querySelector = selector => document.querySelectorAll(selector)[0] || null;
  return document;
}

function loadSource(file, context) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../..", "src", file), "utf8"), context, { filename: path.resolve(__dirname, "../..", "src", file) });
}

function createManagement() {
  const document = createDocument();
  const preview = document.createElement("style");
  preview.className = "previewFont";
  document.head.appendChild(preview);
  const state = { library: { fonts: [{ name: "", type: "disabled", use: [""] }] }, lists: { fontlist: [{ type: "global", font: "" }], whitelist: [] } };
  const requests = [];
  const alerts = [];
  const browser = { runtime: { onMessage: { addListener() {} }, sendMessage: async () => {} }, storage: { local: {
    get: async () => state,
    set: value => { Object.assign(state, value); return Promise.resolve(); }
  } } };
  const context = vm.createContext({
    browser, document, console: { log() {} }, Event: class { constructor(type) { this.type = type; } },
    window: { location: { hash: "#/library", reload() {} }, addEventListener() {}, alert: text => alerts.push(text), prompt: () => "Manual Font" },
    setInterval: () => 1, clearInterval() {}, setTimeout: handler => handler(),
    XMLHttpRequest: class {
      constructor() { requests.push(this); }
      open(method, url) { this.method = method; this.url = url; }
      send() {}
    },
    FileReader: class {
      readAsText(file) { this.onload({ target: { result: file.content } }); }
    }
  });
  loadSource("mgmt.ui.js", context);
  return { context, document, state, requests, alerts };
}

async function openLibrary(app) {
  app.context.setLocation();
  await Promise.resolve();
  await Promise.resolve();
}

function createBackground(fonts) {
  const inserted = [];
  const noop = () => {};
  const context = vm.createContext({ console: { log: noop }, browser: {
    storage: { local: { get: () => ({ then: noop }) } },
    tabs: { insertCSS: (id, css) => inserted.push({ id, ...css }), removeCSS: noop, onUpdated: { addListener: noop }, onHighlighted: { addListener: noop } }
  } });
  loadSource("refont.js", context);
  context.library = { fonts };
  context.fontlist = [{ type: "global", font: fonts[0].name }];
  function apply(last = []) {
    let response;
    context.frontEndHandler({ reFont: "!", last }, { url: "https://example.com/page", tab: { id: 7 } }, value => { response = value; });
    return response;
  }
  return { context, inserted, apply };
}

module.exports = { createManagement, createBackground, openLibrary };
