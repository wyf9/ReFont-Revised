var host = browser;
var isReady = false;
var browserActionLastMessage;
var system = {
    enabled: true
}
function restoreLast(is) {
    host.storage.local.set({
        systemSettings: is.systemSettings,
        lists: is.lists
    });
}
function hostURL(e) {
    return browser.runtime.getURL(e);
}
function error(error) {
    //debug
}

var fontlist = [];
var library;
function globalFont() {
    if (!library || !Array.isArray(library.fonts) || !fontlist || !fontlist[0]) {
        return [null, null, "normal"];
    }
    for (i in library.fonts) {
        if (library.fonts[i].name == fontlist[0].font) {
            var weight = "normal";
            if (library.fonts[i].weight) weight = library.fonts[i].weight;
            return [library.fonts[i].use, library.fonts[i].name, weight];
        }
    }
    return [null, null, "normal"];
}
var match = function (e, preprocessor) {
    if (typeof e != "string" || !library || !Array.isArray(library.fonts) || !Array.isArray(fontlist)) {
        var empty = { global: { ref: null, font: null, weight: "normal", position: 0 }, url: { font: null, ref: null, weight: "normal", position: null }, site: { font: null, ref: null, weight: "normal", position: null } };
        return preprocessor == true ? { f: [null], w: "normal" } : empty;
    }
    var url = e.split(":").splice(1)[0].split("?")[0];
    var global = globalFont();
    var value = {
        global: {
            ref: global[0],
            font: global[1],
            weight: global[2],
            position: 0
        },
        url: {
            font: null,
            ref: null,
            weight: "normal",
            position: null,
        },
        site: {
            font: null,
            ref: null,
            weight: "normal",
            position: null,
        },
    }
    for (i in fontlist) {
        var font = fontlist[i];
        if (font.type == "url" && font.resource == url) {
            for (f in library.fonts) {
                if (font.font == library.fonts[f].name) {
                    value.url.ref = library.fonts[f].use;
                    value.url.font = library.fonts[f].name;
                    if (library.fonts[f].weight) {
                        value.url.weight = library.fonts[f].weight;
                    }
                }
            }
            value.url.position = i;
        }
        if (font.type == "url" && font.resource == url && font.font == "_inheritGlobalFont") {
            value.url.ref = global[0];
            value.url.font = "_inheritGlobalFont";
            value.url.weight = global[2];
            value.url.position = i;
        }
        else if (font.type == "site" && url.includes(font.resource) == true) {
            for (f in library.fonts) {
                if (font.font == library.fonts[f].name) {
                    value.site.ref = library.fonts[f].use;
                    value.site.font = library.fonts[f].name;
                    if (library.fonts[f].weight) {
                        value.site.weight = library.fonts[f].weight;
                    }
                }
            }
            value.site.position = i;
        }
    }
    if (preprocessor == true) {
        var returnValue;
        if (value.url.font != null) {
            returnValue = [value.url.ref, value.url.weight];
        }
        else if (value.site.font != null) {
            returnValue = [value.site.ref, value.site.weight];
        }
        else {
            returnValue = [value.global.ref, value.global.weight];
        }
        return {
            f: returnValue[0],
            w: returnValue[1]
        };
    }
    else {
        return value;
    }
}
function assignLists(e) {
    console.log("%c [Settings] Lists were updated", "background: grey; color: black;");
    whitelist = e.lists.whitelist;
    fontlist = e.lists.fontlist;
    library = e.library;
    console.log("[System] Status:\n\tFontlist[", fontlist, "];\n\tLibrary[", library, "];");
}
function getLists(e) {
    var gettingItem = host.storage.local.get([
        "lists", "library"
    ]);
    gettingItem.then(assignLists, error);
    return;
}
function restoreDefaults(e) {
    if (e == "library") {
        host.storage.local.set({
            library: {
                fonts: [
                    {
                        name: "",
                        type: "disabled",
                        use: [""]
                    },
                    {
                        name: "Cursive",
                        type: "preinstalled",
                        use: ["cursive"]

                    },
                    {
                        name: "Monospace",
                        type: "preinstalled",
                        use: ["monospace"]
                    },
                    {
                        name: "Sans Serif",
                        type: "preinstalled",
                        use: ["sans-serif"]
                    },
                    {
                        name: "Script",
                        type: "preinstalled",
                        use: ["script"]
                    },
                    {
                        name: "Serif",
                        type: "preinstalled",
                        use: ["serif"]
                    }
                ],
                systemSettings: {
                    enabled: true
                },
            }
        });
        console.log("%c [Settings] Created new font library.", 'background: grey; color: black');
        var getting = host.storage.local.get([
            "lists", "library"
        ]);
        getting.then(function (e) {
            var fontlist = e.lists.fontlist;
            var library = e.library.fonts;
            for (item of fontlist) {
                var count = 0;
                for (font of library) {
                    if (item.font == font.name || item.font == "_inheritGlobalFont") {
                        count++;
                    }
                }
                if (count == 0) {
                    item.font = "";
                    console.log("%c [Settings] Conflicting lists caused an item to be reset.", 'background: grey; color: black');
                }
            }
            host.storage.local.set({
                lists: {
                    fontlist: fontlist
                }
            });
        }, error);
        return;
    }
    if (e == "lists") {
        host.storage.local.set({
            lists: {
                fontlist: [
                    {
                        type: "global",
                        font: ""
                    },
                ]
            },
            systemSettings: {
                enabled: true
            }
        });
        console.log("%c[Settings] Created new fontlist.", 'background: grey; color: black');
        return;
    }
    host.storage.local.set({
        lastVersion: browser.runtime.getManifest().version,
        systemSettings: {
            enabled: true,
        },
        browserAction: {
            more: "Show Less"
        },
        lists: {
            fontlist: [
                {
                    type: "global",
                    font: ""
                },
            ]
        },
        library: {
            fonts: [
                {
                    name: "",
                    type: "disabled",
                    use: [""],
                },
                {
                    name: "Cursive",
                    type: "preinstalled",
                    use: ["cursive"]

                },
                {
                    name: "Monospace",
                    type: "preinstalled",
                    use: ["monospace"]
                },
                {
                    name: "Sans Serif",
                    type: "preinstalled",
                    use: ["sans-serif"]
                },
                {
                    name: "Script",
                    type: "preinstalled",
                    use: ["script"]
                },
                {
                    name: "Serif",
                    type: "preinstalled",
                    use: ["serif"]
                }
            ]
        }
    });
    console.log("%c[System] Created new settings lists.", 'background: black');
}
function frontEndHandler(request, sender, sendResponse) {
    if (request.reFont) {
        if (!library || !Array.isArray(library.fonts)) {
            sendResponse({ last: [false] });
            return;
        }
        console.log("");
        console.log("%c[System] Preparing Data for: '" + sender.url + "'", 'color: lightblue');
        var sendFont = match(sender.url, true);
        var fontStyle = null;
        for (var font of library.fonts) {
            if (font.use == sendFont.f && (font.fontStyle == "italic" || font.fontStyle == "normal")) {
                fontStyle = font.fontStyle;
            }
        }
        if (request.last[0] == sendFont.f[0] && request.last[1] == sendFont.w && (request.last[2] || null) == fontStyle && system.enabled == true) {
            console.log("%c[System] Not modified - " + sender.url, 'color: red');
            return;
        }
        var fontCode = "";
        var externalFont = null;
        var hasFont = Array.isArray(sendFont.f) && sendFont.f[0];
        for (i = 0; hasFont && i < library.fonts.length; i++) {
            if (library.fonts[i].use == sendFont.f && library.fonts[i].location) {
                console.log("%c[System] Matched Font for '" + sendFont.f[0] + "' to '" + library.fonts[i].location + "'", 'color: lightblue');
                externalFont = library.fonts[i].location;
                fontCode += "@import url('" + externalFont + "');";
            }
            if (library.fonts[i].use == sendFont.f && library.fonts[i].fontLocation) {
                console.log("%c[System] Matched Font for '" + sendFont.f[0] + "' to '" + library.fonts[i].fontLocation + "'", 'color: lightblue');
                externalFont = library.fonts[i].fontLocation;
                fontCode += "@font-face{font-family: " + library.fonts[i].use[0] + ";src: url(" + externalFont + ");}";
            }
        }
        if (hasFont) {
            fontCode += "*{font-family: " + sendFont.f + ", fontAwesome !important;}";
            if (sendFont.w != "normal") {
                fontCode += "*{font-weight: " + sendFont.w + " !important;}"
            }
            if (fontStyle) {
                fontCode += "*{font-style: " + fontStyle + " !important;}";
            }
        }
        console.log("%c[System] Exec " + fontCode, 'background: black; color: blue');
        if (system.enabled == true) {
            host.tabs.insertCSS(
                sender.tab.id,
                {
                    code: fontCode,
                    runAt: "document_start",
                    allFrames: true
                }
            );
            sendResponse({
                exec: fontCode,
                last: [sendFont.f[0], sendFont.w, fontStyle]
            });
            console.log("%c[System] Modified - " + sender.url, 'color: green;');
        }
        else if (system.enabled == false) {
            console.log("%c[System] Disabled - " + sender.url, 'color: red')
            sendResponse({
                last: [false]
            });
        }
        console.log("");
        if ((request.reFont != fontCode && request.reFont != "!") || system.enabled == false) {
            console.log("%c[System] Removed CSS Junk", 'color: darkred')
            host.tabs.removeCSS(
                sender.tab.id,
                {
                    code: request.reFont,
                    allFrames: true
                }
            );
        }
    }
    if (request.checkList) {
        var x = host.tabs.query({
            currentWindow: true,
            active: true
        })
        x.then(function (tabs) {
            console.log("%c[System] Preparing Data for Browser Action.", 'color: white; background: black');
            if (!tabs || !tabs[0] || !tabs[0].url) {
                sendResponse(null);
                return;
            }
            browserActionLastMessage = tabs[0].url;
            var f = match(tabs[0].url);
            host.runtime.sendMessage({ font: f, curr: tabs[0].url }).catch(function () {});
            sendResponse(null);
        }).catch(function () {
            sendResponse(null);
        });
        return true;
    }
    if (request.message) {
        if (request.messageType == "reFonted") {
            console.log("[System] reFonted: '" + sender.url + "' to", "'" + request.message + "'");
        }
        else if (request.messageType == "err") {
            console.exception("[System] Was not ready for request.");
        }
        else {
            console.log(request.message);
        }
    }
    if (request.afterLoad) {
        try {
            host.tabs.query({
                active: false,
                discarded: false,
            }).then(frontEnd, error);
        }
        catch (e) {
            console.exception(e.message)
            host.tabs.query({
                active: false
            }).then(frontEnd, error);
        };
    }
    if (request.open) {
        var url = "";
        switch (request.open) {
            case "mgmt":
                url = "#/general";
                break;
            case "whitelist":
                url = "#/whitelistManagement";
                break;
            case "font":
                url = "#/fontManagement";
                break;
            case "getFonts":
                url = "#/library";
                break;
            case "changelog":
                url = "#/viewChangelog"
                break;
        }
        const managementPage = hostURL(host.runtime.getManifest().options_ui.page.split("#")[0]);
        host.tabs.query({}).then(function (tabs) {
            for (let i = 0; i < tabs.length; i++) {
                if (tabs[i].url && tabs[i].url.split("#")[0] === managementPage) {
                    host.tabs.update(tabs[i].id,{active: true});
                    host.runtime.sendMessage({mgmtURL: url});
                    return;
                }
            }
            host.tabs.create({
                url: managementPage + url
            });
        });
    }
    //beta UI 
    if (request.settings == "betaRestore") {
        restoreDefaults();
    }
    if (request.settings == "betaRefresh") {
        host.runtime.reload();
    }
    if (request.settings == "betaNewLibrary") {
        var sync = restoreDefaults("library");
    }
    if (request.settings == "betaNewFontlist") {
        var sync = restoreDefaults("lists");
    }
    else {
        return;
    }
}
function frontEnd(tabs) {
    console.log("[System] Other Tabs:", tabs);
    var doLater = [];
    for (let tab of tabs) {
        if (tab.status == "complete") {
            host.tabs.sendMessage(tab.id, "msg").catch(function (e) {
                console.log("[System] Could not access tab.", tab.id);
            });
        }
        else {
            doLater.push(tab);
        }
    }
    console.log("[System] Reserved Tabs:", doLater);
    for (let tab of doLater) {
        host.tabs.sendMessage(tab.id, "msg").catch(function (e) {
            console.log("[System] Could not access tab.", tab.id);
        });
    }
    switch (system.enabled) {
        case true:
            console.warn("%c [System] Enabled ", "color: green; background: black;");
            browser.browserAction.setIcon({
                path: {
                    128: "/assets/Pict128.png",
                    64: "/assets/Pict64.png"
                }
            });
            break;
        case false:
            console.warn("%c [System] Disabled ", "color: red; background: black;");
            browser.browserAction.setIcon({
                path: {
                    128: "/assets/Pict128d.png",
                    64: "/assets/Pict64d.png"
                }
            });
            break;
    }

}
function sysInfo(e) {
    if (e.lists || e.library) {
        getLists(e);
    }
    if (e.systemSettings) {
        var getting = host.storage.local.get(
            "systemSettings"
        );
        getting.then(function (e) {
            system = e.systemSettings;
            browser.tabs.query({
                active: true
            }).then(function (tabs) {
                console.log("[System] Active Tabs:", tabs);
                for (let tab of tabs) {
                    host.tabs.sendMessage(tab.id, "msg").catch(function () {
                        console.log("[System] Could not access tab.", tab.id);
                    });
                }
                browser.runtime.sendMessage({
                    reloadBrowserAction: " "
                }).catch(function (e) {
                    if (isReady == false) {
                        isReady = true;
                        return;
                    }
                    try {
                        host.tabs.query({
                            active: false,
                            discarded: false,
                        }).then(frontEnd, error);
                    }
                    catch (e) {
                        console.exception(e.message)
                        host.tabs.query({
                            active: false
                        }).then(frontEnd, error);
                    };
                });
            });
        }, error);
        return;
    }
}
var dataExistanceQuery = host.storage.local.get([
    "lists", "library", "systemSettings"
]);
dataExistanceQuery.then(function (value) {
    host.storage.onChanged.addListener(sysInfo);
    host.runtime.onMessage.addListener(frontEndHandler);
    system = value.systemSettings || { enabled: true };
    if (value.lists == undefined || value.library == undefined) {
        restoreDefaults();
    }
    else {
        assignLists(value);
        console.log("%c[System] Restored settings from previous session.", 'color: white; background: black');
    }
}, function (error) { console.exception(`${error}`) });

browser.tabs.onUpdated.addListener(function (id, change, e) {
    host.tabs.query({
        currentWindow: true,
        active: true
    }).then(function (activeTab) {
        if (activeTab[0].id == e.id) {
            browser.tabs.get(e.id).then(function (tab) {
                if (browserActionLastMessage != tab.url) {
                    browserActionLastMessage = tab.url;
                    browser.runtime.sendMessage({
                        tabChange: " "
                    }).then(function () {
                        console.log("[System] Tab change was sent.");
                    }).catch(function () {
                        console.log("[System] Tab change was not sent.");
                    });
                }
            });
        }
    });
});
browser.tabs.onHighlighted.addListener(function (e) {
    browser.runtime.sendMessage({
        tabChange: " "
    }).then(function () {
        console.log("[System] Tab change was sent.");
    }).catch(function () {
        console.log("[System] Tab change was not sent.");
    });
});
