var host = browser;
function restore(){
    var element = document.createElement("div");
        var restore = document.createElement("button");
        restore.className = "betaRestore";
        restore.innerText = "Restore Defaults";
    element.appendChild(restore);
    element.appendChild(document.createElement("br"));
        var refresh = document.createElement("button");
        refresh.className = "betaRefresh";
        refresh.innerText = "Refresh Extension";
    element.appendChild(refresh);
    return element;
}

var betaRestore;
var uiContainer;
var currPath;
var fonts = [];
var googleFontCatalog;
var googleFontPending = null;
var googleFontSort = "popularity";
var googleFontRefine = [];
var prLocation;
var numberOfPreviewLoaded = 0;
function googleCssUrl(family, variant) {
    var spec = variant.endsWith("i") ? "ital,wght@1," + variant.slice(0, -1) : "wght@" + variant;
    return "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(family) + ":" + spec + "&display=swap";
}
function normalizeGoogleFonts(payload) {
    var list = payload && payload.familyMetadataList;
    if (!Array.isArray(list)) {
        return null;
    }
    var fonts = [];
    for (var item of list) {
        if (!item || typeof item != "object" || Array.isArray(item) || typeof item.family != "string" || !item.family.trim() || !item.fonts || typeof item.fonts != "object" || Array.isArray(item.fonts)) {
            continue;
        }
        var variants = Object.keys(item.fonts).filter(function (v) {
            return /^(?:[1-9]\d{0,2}|1000)i?$/.test(v) && item.fonts[v] && typeof item.fonts[v] == "object" && !Array.isArray(item.fonts[v]);
        });
        if (!variants.length) {
            continue;
        }
        var categories = { "Sans Serif": "sans-serif", "Serif": "serif", "Monospace": "monospace", "Handwriting": "cursive", "Display": "fantasy", "sans-serif": "sans-serif", "serif": "serif", "monospace": "monospace", "handwriting": "cursive", "display": "fantasy" };
        fonts.push({
            family: item.family,
            category: categories[item.category] || "sans-serif",
            variants: variants,
            popularity: Number.isFinite(item.popularity) ? item.popularity : Infinity
        });
    }
    return fonts.sort(function(a, b) { return a.popularity - b.popularity || a.family.localeCompare(b.family); });
}
function loadFontStylesheet(url) {
    for (var link of document.querySelectorAll('link[rel="stylesheet"]')) {
        if (link.href == url && !link.fontLoadFailed) {
            return;
        }
    }
    var stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = url;
    stylesheet.onerror = function() {
        stylesheet.fontLoadFailed = true;
        showNotConnected("Failed to load a font stylesheet. Manual fonts can still be added.");
    };
    document.head.appendChild(stylesheet);
}
function googleFontItem(font, variant) {
    return {
        name: font.family + " " + variant,
        type: "external",
        use: [JSON.stringify(font.family), font.category],
        location: googleCssUrl(font.family, variant),
        weight: Number(variant.replace("i", "")),
        fontStyle: variant.endsWith("i") ? "italic" : "normal"
    };
}
function showNotConnected(message) {
    var parent = document.querySelector(".localFont");
    if (!parent || document.querySelector("#notConnected")) {
        return;
    }
    var msg = document.createElement("div");
    msg.id = "notConnected";
    msg.innerText = message;
    parent.appendChild(msg);
}
function filterGoogleFonts(value) {
    for (var font of googleFontRefine) {
        font.className = font.id.slice("googleFont-".length).toLowerCase().includes(value.toLowerCase()) ? "" : "hidden";
    }
}
function showFonts(){
    var element = document.createElement("div");
    element.innerHTML = "<div class=\"localFont\"><input id=\"betaInput\" placeholder=\"Search\"><span class=\"tooltiptext\">Enter a font name or URL</span><!--<button id=\"betaInputAdd\">Add local font</button><button id=\"betaInputRemove\">Remove font</button>--></div>";
    document.querySelector("#googleFonts").appendChild(element);
    var all = document.createElement("div");
    all.style.paddingTop = "55px";
    var localFont = document.createElement("p");
    localFont.id = "localFont";
    localFont.className = "hidden";
    localFont.appendChild(document.createElement("a"));
    var localCheck = document.createElement("input");
    localCheck.id = "localFontCheck";
    localCheck.type = "checkbox";
    localFont.appendChild(localCheck);
    all.appendChild(localFont);
    document.querySelector("#googleFonts").appendChild(all);
    document.querySelector("#betaInput").addEventListener("mouseover", function(){
        document.querySelector(".tooltiptext").classList.add("active");
    });
    document.querySelector("#betaInput").addEventListener("mouseout", function(){
        document.querySelector(".tooltiptext").classList.remove("active")
    });
    document.querySelector("#betaInput").addEventListener("input", function(e){
        var value = document.querySelector("#betaInput").value;
        var localRow = document.querySelector("#localFont");
        var localCheckbox = document.querySelector("#localFontCheck");
        if(value === ""){
            localRow.className = "hidden";
            localCheckbox.checked = false;
        }
        else{
            localRow.className = "";
            if(String(localRow.children[0].innerText || "").replace(/ \((local|external)\)$/, "") !== value){
                localCheckbox.checked = false;
            }
            localRow.children[0].innerText = value + (value.includes("/") ? " (external)" : " (local)");
        }
        if(value.includes("/")){
            document.querySelector(".previewFont").innerText = "@font-face{font-family: preview;src: url(" + value + ");}"
            document.querySelector("#betaInput").style.fontFamily = "preview, sans-serif";
        }
        else{
            document.querySelector("#betaInput").style.fontFamily = value + ", sans-serif";
            filterGoogleFonts(value);
        }
    });
    function renderFonts() {
            while (all.children.length > 1) {
                all.removeChild(all.lastChild);
            }
            for(i = 0; i < fonts.length; i++){
                var num = i + 1;
                var element = document.createElement("p");
                element.id = "googleFont-" + fonts[i].family;
                    var text = document.createElement("a");
                    text.innerText = num + ". " + fonts[i].family + " (" + fonts[i].category + ")";
                    text.id = i;
                    text.addEventListener("mouseover", (e) => {
                        var font = fonts[Number(e.currentTarget.id)];
                        var variant = font.variants.includes("400") ? "400" : font.variants[0];
                        previewGoogleFont(font, variant, e.currentTarget);
                    });
                    text.addEventListener("mouseout", (e) => {
                        e.currentTarget.style.fontFamily = "";
                        e.currentTarget.style.fontWeight = "";
                        e.currentTarget.style.fontStyle = "";
                    });
                element.appendChild(text);
                    var button = document.createElement("button");
                    button.id = "expand-" + i;
                    button.innerText = "+";
                    button.addEventListener("click", expandVariants);
                element.appendChild(button);
                var variants = document.createElement("div");
                for(x = 0; x < fonts[i].variants.length; x++){
                    var variant = document.createElement("div");
                    variant.id = i;
                    variant.dataset.variant = fonts[i].variants[x];
                    variant.addEventListener("mouseover", (e) => {
                        previewGoogleFont(fonts[Number(e.currentTarget.id)], e.currentTarget.dataset.variant, e.currentTarget);
                    });
                    variant.addEventListener("mouseout", (e) => {
                        e.currentTarget.style.fontFamily = "";
                        e.currentTarget.style.fontWeight = "";
                        e.currentTarget.style.fontStyle = "";
                    });
                    variant.className = "variant variant-" + i + " indent";
                    var checkbox = document.createElement("input");
                    checkbox.id = "exlib-"+ i + "-" + x;
                    checkbox.type = "checkbox";
                    variant.appendChild(checkbox);
                    variant.appendChild(document.createTextNode(fonts[i].variants[x]));
                    variants.appendChild(variant);
                }
                element.appendChild(variants);
                all.appendChild(element);
            }
            googleFontRefine = document.querySelectorAll("[id^='googleFont-']");
            filterGoogleFonts(document.querySelector("#betaInput").value);
    }
    var container = document.querySelector("#googleFonts");
    function renderIntoContainer() {
        if (!googleFontCatalog) {
            return;
        }
        fonts = googleFontCatalog;
        if (container && container.isConnected) {
            renderFonts();
        }
    }
    if (googleFontCatalog) {
        renderIntoContainer();
        return;
    }
    if (googleFontPending) {
        googleFontPending.push(renderIntoContainer);
        return;
    }
    function finish() {
        var waiters = googleFontPending || [];
        googleFontPending = null;
        for (var k = 0; k < waiters.length; k++) {
            waiters[k]();
        }
    }
    googleFontPending = [renderIntoContainer];
    var xhttp;
    try {
        xhttp = new XMLHttpRequest;
    }
    catch (e) {
        showNotConnected("Failed to connect to Google Fonts. Manual fonts can still be added.");
        finish();
        return;
    }
    xhttp.onreadystatechange = function() {
        if (this.readyState != 4) {
            return;
        }
        if (this.status != 200) {
            showNotConnected("Failed to connect to Google Fonts (HTTP " + this.status + "). Manual fonts can still be added.");
            finish();
            return;
        }
        try {
            var catalog = normalizeGoogleFonts(JSON.parse(this.responseText.replace(/^\)\]\}'\s*/, "")));
            if (!catalog || !catalog.length) {
                throw new Error("Invalid catalogue");
            }
            googleFontCatalog = catalog;
        }
        catch (e) {
            showNotConnected("Google Fonts returned an unexpected response. Manual fonts can still be added.");
            finish();
            return;
        }
        finish();
    };
    xhttp.onerror = function() { showNotConnected("Failed to connect to Google Fonts. Manual fonts can still be added."); finish(); };
    xhttp.ontimeout = function() { showNotConnected("Google Fonts request timed out. Manual fonts can still be added."); finish(); };
    xhttp.onabort = function() { showNotConnected("Google Fonts request was cancelled. Manual fonts can still be added."); finish(); };
    try {
        xhttp.open("GET", "https://fonts.google.com/metadata/fonts", true);
        xhttp.timeout = 15000;
        xhttp.send();
    }
    catch (e) {
        showNotConnected("Failed to connect to Google Fonts. Manual fonts can still be added.");
        finish();
    }
}
function previewGoogleFont(font, variant, element) {
    loadFontStylesheet(googleCssUrl(font.family, variant));
    element.style.fontFamily = JSON.stringify(font.family) + ", " + font.category;
    element.style.fontWeight = variant.replace("i", "");
    element.style.fontStyle = variant.endsWith("i") ? "italic" : "normal";
}
function expandVariants(e){
    e.target.innerText = "-";
    var from = e.target.id.split("-")[1];
    var variants = document.querySelectorAll(".variant-" + from);
    for(variant of variants){
        var q = variant.style.display;
        if(q == "block"){
            variant.style.display = "";
            e.target.innerText = "+";
        }
        else{
            variant.style.display = "block";
            e.target.innerText = "-";
        }
    }
}
function addFont(e){
    var fontObject = fonts[e.target.id.split("-")[1]];
    host.storage.local.get(["library"]).then(function(e){
        var list = e.library.fonts;
        var newItem = googleFontItem(fontObject, fontObject.variants[0]);
        list.push(newItem);
        host.storage.local.set({
            library: {fonts: list}
        });
        window.location.reload();
    });
}
function setLocation(e){
    if(e){
        switch(e.target.innerText){
            case "General":
                window.location.hash = "#/general"
                break;
            case "Library":
                window.location.hash = "#/library"
                break;
            case "Rules":
                window.location.hash = "#/lists"
                break;
        }
    }
    menu();
    currPath = window.location.hash.split("/");
    currPath.splice(0,1)
    //temp
    if(currPath[0] == "library"){

        document.title = "Library";
        for(child of document.querySelector("#menu").children){
            if(child.innerText == "Library"){
                child.style.background = "white";
                child.style.borderRadius = "100%";
            }
        }
        var element = document.createElement("div");
        element.className = "sectcontainer";
        element.innerHTML += "<div class=\"selectorFix\"><h2 class=\"lheading\">Font Library <button id=\"restoreLibrary\">Restore Default Library.</button><button id=\"exportLibrary\">Export Library.</button><button id=\"importLibrary\">Import Library.</button></h2><form id=\"installedFonts\"></form><input id=\"add\" type=\"button\" value=\"<< Add Fonts to Library\"><input id=\"rem\" type=\"button\" value=\"Remove Fonts from Library >>\"><h2 class=\"gheading\">More Fonts</h2><form id=\"googleFonts\"></form></div><div id=\"overlay\"></div><div id=\"editForm\"></div>";
        uiContainer.appendChild(element);
        showFonts();
        function renderLibrary() {
            host.storage.local.get(["library"]).then(function(e){
                var libraryIn = (e && e.library && e.library.fonts) || [];
                var container = document.querySelector("#installedFonts");
                container.innerHTML = "";
                var all = document.createElement("div");
                for(i = 0; i < libraryIn.length; i++){
                    t = Number(i);
                    if( libraryIn[i].name != ""){
                    var element = document.createElement("p");
                        var checkbox = document.createElement("input");
                        checkbox.id = "lib-"+ i;
                        checkbox.type = "checkbox";
                    element.appendChild(checkbox);
                        var name = document.createElement("a");
                        name.innerText = t + ". " + libraryIn[i].name;
                        name.style.fontFamily = libraryIn[i].use;
                        name.style.fontWeight = libraryIn[i].weight || "normal";
                        name.style.fontStyle = libraryIn[i].fontStyle || "normal";
                        if(libraryIn[i].location) {
                            loadFontStylesheet(libraryIn[i].location);
                        }
                        if(libraryIn[i].type == "external" && libraryIn[i].fontLocation) {
                            var fontPreview = document.createElement("style");
                            fontPreview.innerText = `@font-face{font-family: "preview${numberOfPreviewLoaded}"; src: url(${libraryIn[i].fontLocation.replace("http://", "https://")});}`;
                            document.body.appendChild(fontPreview);
                            name.style.fontFamily = `preview${numberOfPreviewLoaded}`;
                            numberOfPreviewLoaded++;
                        }
                    element.appendChild(name);
                        var edit = document.createElement("img");
                        edit.id = "libedit-"+ i;
                        edit.className = "libedit";
                        edit.alt = " [edit]";
                        edit.src = "../assets/edit.png";
                        edit.addEventListener("click", function(e){
                            var editFont = Number(e.target.id.replace("libedit-",""));
                            console.log(editFont);
                            var font = libraryIn[editFont];
                            console.log(font)
                            var overlay = document.querySelector("#overlay");
                            var editForm = document.querySelector("#editForm");
                            editForm.innerHTML = "";
                            editForm.appendChild(document.createTextNode("Name: "));
                                var title = document.createElement("input");
                                title.id = "editTitle";
                                title.value = font.name;
                            editForm.appendChild(title);
                            editForm.appendChild(document.createElement("br"));
                            editForm.appendChild(document.createTextNode("Weight: "));
                                var weightSelect = document.createElement("select");
                                weightSelect.id = "editWeightSelect";
                                if(Number.isFinite(Number(font.weight)) && Number(font.weight) >= 1 && Number(font.weight) <= 1000){
                                    var currentWeight = document.createElement("option");
                                    currentWeight.innerText = font.weight;
                                    currentWeight.value = font.weight;
                                    currentWeight.selected = true;
                                    weightSelect.appendChild(currentWeight);
                                }
                                var lighter = document.createElement("option");
                                lighter.innerText = "Lighter";
                                lighter.value = "lighter";
                                if(font.weight == "lighter"){
                                    lighter.selected = true;
                                }
                                weightSelect.appendChild(lighter);
                                    var normal = document.createElement("option");
                                    normal.innerText = "normal";
                                    normal.value = "normal";
                                    if(font.weight == "normal" || font.weight == undefined){
                                        normal.selected = true;
                                    }
                                weightSelect.appendChild(normal);
                                    var bold = document.createElement("option");
                                    bold.innerText = "bold";
                                    bold.value = "bold";
                                    if(font.weight == "bold"){
                                        bold.selected = true;
                                    }
                                weightSelect.appendChild(bold);
                                    var bolder = document.createElement("option");
                                    bolder.innerText = "bolder";
                                    bolder.value = "bolder";
                                    if(font.weight == "bolder"){
                                        bolder.selected = true;
                                    }
                                weightSelect.appendChild(bolder);
                            editForm.appendChild(weightSelect);
                            editForm.appendChild(document.createElement("br"));
                                var close = document.createElement("button");
                                close.innerText = "Close";
                                close.addEventListener("click",function(){
                                    overlay.classList.remove("active");
                                    editForm.classList.remove("active");
                                    editForm.innerHTML = "";
                                });
                                overlay.addEventListener("click",function(){
                                    overlay.classList.remove("active");
                                    editForm.classList.remove("active");
                                    editForm.innerHTML = "";
                                });
                            editForm.appendChild(close);
                            var save = document.createElement("button");
                            save.innerText = "Save";
                            save.addEventListener("click",function(){
                                browser.storage.local.get(["lists"]).then(function(e){
                                    var fList = e.lists.fontlist;
                                    var editedFont =  Object.assign({}, font);
                                    var newName = document.querySelector("#editTitle").value.trim();
                                    if(newName == ""){
                                        window.alert("Font name cannot be empty.");
                                        return;
                                    }
                                    editedFont.name = newName;
                                    editedFont.weight = document.querySelector("#editWeightSelect").value;
                                    var newLibrary = libraryIn;
                                    newLibrary[editFont] = editedFont;
                                    for(var item of fList){
                                        console.log(item)
                                        if(item.font == font.name){
                                            item.font = editedFont.name;
                                        }
                                    }
                                    browser.storage.local.set({
                                        lists: {
                                            fontlist: fList
                                        },
                                        library: {
                                            fonts: newLibrary
                                        }
                                    }).then(function(){
                                        document.querySelector("#overlay").classList.remove("active");
                                        document.querySelector("#editForm").classList.remove("active");
                                        document.querySelector("#editForm").innerHTML = "";
                                        refreshLibraryView();
                                    });
                                });
                            });
                        editForm.appendChild(save);
                            overlay.classList.add("active");
                            editForm.classList.add("active");
                        });
                    element.appendChild(edit);
                    all.appendChild(element);
                }
            }
            document.querySelector("#installedFonts").appendChild(all);
        });
        }
        renderLibrary();
        function refreshLibraryView() {
            var scroll = document.querySelector("#googleFonts").scrollTop;
            renderLibrary();
            document.querySelector("#googleFonts").scrollTop = scroll;
        }
            var element = document.createElement("div");
            //element.innerHTML = betaExtFont;
            uiContainer.appendChild(element);
            document.querySelector("#restoreLibrary").addEventListener("click",function(){
                var x = window.confirm("This will restore the default font library.");
                if(x == true){
                    host.runtime.sendMessage({
                        settings: "betaNewLibrary"
                    });
                    window.location.reload();
                }
            });
            document.querySelector("#exportLibrary").addEventListener("click",function(){
                browser.storage.local.get("library").then(function(e){
                    var url = URL.createObjectURL(new Blob([JSON.stringify(e.library.fonts)], {type: "application/json"}));
                    var a = document.createElement("a");
                    a.href = url;
                    a.download = "refont-library.json";
                    a.click();
                    setTimeout(function(){ URL.revokeObjectURL(url); }, 0);
                });
            });
            document.querySelector("#importLibrary").addEventListener("click",function(){
                    var input = document.createElement("INPUT");
                    input.setAttribute("type", "file");
                    input.setAttribute("multiple", false);
                    input.setAttribute("accept","application/json");
                    input.click();
                    input.addEventListener("change", function(e){
                        var file = e.target.files[0];
                        if(!file){
                            return;
                        }
                        console.log(file);
                        if(file.type == "application/json"){
                            var content = new FileReader();
                            content.onload = function(e){
                                browser.storage.local.get("lists").then(function(t){
                                    try{
                                        var library = JSON.parse(e.target.result);
                                        console.log(library);
                                    }
                                    catch(e){
                                        window.alert("Failed to import: " + e.message);
                                        return;
                                    }
                                    try{
                                        if(!Array.isArray(library) || !library.length || !library[0] || library[0].type != "disabled"){
                                            if(library[0] && library[0].type == "global"){
                                                window.alert("Failed to import: Rules can't be imported as libraries.");
                                            }
                                            else{
                                                window.alert("Failed to import: Invalid Ruleset.");
                                            }
                                            return;
                                        }
                                        for(font of library){
                                            if(!font || typeof font.name != "string" || !font.type || !Array.isArray(font.use)){
                                                window.alert("Failed to import: Invalid library.");
                                                return;
                                            }
                                            if(font.type == "external" && !font.fontLocation && !font.location){
                                                console.log("er")
                                                window.alert("Failed to import: Invalid library.");
                                                return;
                                            }
                                        }
                                    }
                                    catch(e){
                                        window.alert("Failed to import: Not a ReFont JSON file. " + e.message);
                                        return;
                                    }
                                    library.sort(function(a, b) {
                                        return a.name.localeCompare(b.name);
                                     });
                                     var fontlist = t.lists.fontlist;
                                     var conflicts = 0;
                                     for(item of fontlist){
                                         console.log(item)
                                         var count = 0;
                                         for(font of library){
                                             if(item.font == font.name || item.font == "_inheritGlobalFont"){
                                                 count++;
                                             }
                                         }
                                         if(count == 0){
                                             item.font = "";
                                             conflicts++;
                                             console.log("%c [Settings] Conflicting rules caused an item to be reset.",'background: grey; color: black');
                                         }
                                     }
                                     if(conflicts == 1){
                                         window.alert("1 rule conflicted with this library and had to be removed in order to import it.");
                                     }
                                     if(conflicts > 1){
                                         window.alert(conflicts + " rules conflicted with this library and had to be removed in order to import it.");
                                     }
                                    browser.storage.local.set({
                                        library: {
                                            fonts: library
                                        },
                                        lists: {
                                            fontlist: fontlist
                                        }
                                    }).then(function(){
                                        refreshLibraryView();
                                        window.alert("Library imported. The page was refreshed in place.");
                                    });
                                });
                            }
                            content.readAsText(file);
                        }
                        else{
                            window.alert("Failed to import: Input was not a JSON file.");
                            return;
                        }
                    });
            });
            document.querySelector("#add").addEventListener("click",function(){
                document.querySelector("#add").style.cursor = "progress";
                document.body.style.cursor = "progress";
                var i = 0;
                var animation = setInterval(function(){
                    i = i + 22 - (i / 5.5);
                    var gradient = "linear-gradient(to left, rgba(0, 0, 0, 0.25) " + (i - 50) + "%, rgba(0, 0, 0, 0.5) " + (i - 5) + "%, rgba(0, 0, 0, 0.25) " + i + "%)";
                    if(i > 90){
                        document.querySelector("#add").style.cursor = "wait";
                    }
                    document.querySelector("#add").style.background = gradient;
                }, (100 / 6));
                setTimeout(function(){
                host.storage.local.get(["library","lists"]).then(function(e){
                    var list = (e && e.library && e.library.fonts) || [];
                    var Whitelist = e && e.lists ? e.lists.whitelist : undefined;
                    var check = (e && e.lists && e.lists.fontlist) || [{ type: "global", font: "" }];
                    var librarySelected = [];
                    var inputValue = document.querySelector("#betaInput").value;
                    var localChecked = document.querySelector("#localFontCheck").checked;
                    var before = list.length;
                    try{
                    for(x = 0; x < fonts.length; x++){
                        var boxes = document.querySelectorAll("[id^='exlib-" + x + "-']");
                        for(box of boxes){
                            if(box.checked == true){
                                librarySelected.push(box);
                            }
                        }
                    }
                    for(font of librarySelected){
                        var fontNumber = font.id.split("-")[1];
                        var variantNumber = font.id.split("-")[2];
                        var variantName = fonts[fontNumber].variants[variantNumber];
                        var newItem = googleFontItem(fonts[fontNumber], variantName);
                        list.push(newItem);
                    }
                    if(inputValue != "" && !inputValue.includes(",") && localChecked == true){
                        if(inputValue.includes("/")){
                            var fontName = inputValue.split("/");
                            fontName = fontName[fontName.length - 1];
                            var name = window.prompt("Enter the name of the font at - " + inputValue, fontName);
                            if (name != null && name != "") {
                                var newItem = {
                                    name: name,
                                    type: "external",
                                    use: ["'" + name.replace(" ","").replace(".","") + "'", "sans-serif"],
                                    fontLocation: inputValue.replace("http://","https://")
                                }
                                list.push(newItem);
                            }
                        }
                        else{
                            var newItem = {
                            name: inputValue,
                            type: "local",
                            use: [inputValue, "sans-serif"]
                            }
                            list.push(newItem);
                        }
                    }
                    else if(inputValue.includes(",")){
                        window.alert("Invalid Font Name, cannot contain ' , ' symbol.");
                    }
                    }
                    catch(e){
                        console.log(e);
                    }
                    if(list.length == before){
                        document.querySelector("#add").innerText = "<< Add Fonts to Library";
                        document.querySelector("#add").style.background = "";
                        document.body.style.cursor = "";
                        window.alert("No fonts selected. Tick a font variant, or type a font name/URL and tick the box, then click Add again.");
                        return;
                    }
                    list.sort(function(a, b) {
                        return String(a && a.name || "").localeCompare(String(b && b.name || ""));
                     });
                    host.storage.local.set({
                        library: {fonts: list},
                        lists: {fontlist: check, whitelist: Whitelist}
                    }).then(function(){
                        document.querySelector("#add").innerText = "<< Add Fonts to Library";
                        document.querySelector("#add").style.background = "";
                        document.body.style.cursor = "";
                        refreshLibraryView();
                    });
                });
                /*host.storage.local.get(["library"]).then(function(e){
                    var list = e.library.fonts;
                    if(document.querySelector("#betaInput").value == ""){
                        window.location.reload();
                        return;
                    }
                    if(document.querySelector("#betaInput").value.includes(",")){
                        window.alert("Invalid Font Name, cannot contain ' , ' symbol.");
                        window.location.reload();
                        return;
                    }
                    var newItem = {
                        name: document.querySelector("#betaInput").value,
                        type: "local",
                        use: [document.querySelector("#betaInput").value]
                    }
                    list.push(newItem);
                    console.log(list)
                    host.storage.local.set({
                        library: {fonts: list}
                    });
                    window.location.reload();
                });*/
            }, 250);
            });
            document.querySelector("#rem").addEventListener("click",function(){
                document.querySelector("#rem").style.cursor = "progress";
                document.body.style.cursor = "progress";
                var i = 0;
                var animation = setInterval(function(){
                    i = i + 20 - (i / 7);
                    var gradient = "linear-gradient(to right, rgba(0, 0, 0, 0.25) " + (i - 50) + "%, rgba(0, 0, 0, 0.5) " + (i - 5) + "%, rgba(0, 0, 0, 0.25) " + i + "%)";
                    document.querySelector("#rem").style.background = gradient;
                }, (100 / 6));
                setTimeout(function(){
                host.storage.local.get(["library","lists"]).then(function(e){
                    var list = (e && e.library && e.library.fonts) || [];
                    var Whitelist = e && e.lists ? e.lists.whitelist : undefined;
                    var check = (e && e.lists && e.lists.fontlist) || [{ type: "global", font: "" }];
                    var removeNames = [];
                    for(x = 1; x < list.length; x++){
                        var checkbox = document.querySelector("#lib-" + x);
                        if(checkbox && checkbox.checked == true){
                            removeNames.push(list[x].name);
                        }
                    }
                    if(removeNames.length == 0){
                        clearInterval(animation);
                        document.querySelector("#rem").style.cursor = "";
                        document.body.style.cursor = "";
                        document.querySelector("#rem").style.background = "";
                        window.alert("No fonts selected to remove.");
                        return;
                    }
                    list = list.filter(function(item){
                        return removeNames.indexOf(item.name) == -1;
                    });
                    check = check.filter(function(item, index){
                        if(index == 0){
                            if(removeNames.indexOf(item.font) != -1){
                                item.font = "";
                            }
                            return true;
                        }
                        return removeNames.indexOf(item.font) == -1;
                    });
                    clearInterval(animation);
                    host.storage.local.set({
                        library: {fonts: list},
                        lists: {fontlist: check, whitelist: Whitelist}
                    }).then(function(){
                        document.querySelector("#rem").style.cursor = "";
                        document.body.style.cursor = "";
                        document.querySelector("#rem").style.background = "";
                        refreshLibraryView();
                    });
                }, function(){
                    clearInterval(animation);
                });
            }, 190);
            });
            /*document.querySelector("#betaExtAdd").addEventListener("click",function(){
                host.storage.local.get(["library"]).then(function(e){
                    var list = e.library.fonts;
                    if(document.querySelector("#betaExtUrl").value == ""){
                        return;
                    }
                    console.log("w");
                    var newItem = {
                        name: document.querySelector("#betaExtName").value,
                        type: "external",
                        use: [document.querySelector("#betaExtFont").value, document.querySelector("#betaExtBak").value],
                        location: document.querySelector("#betaExtUrl").value
                    }
                    list.push(newItem);
                    console.log(list)
                    host.storage.local.set({
                        library: {fonts: list}
                    });
                    window.location.reload();
                });
            });*/
    }
    else if(currPath[0] == "lists"){
        document.title = "Rules";
        for(child of document.querySelector("#menu").children){
            if(child.innerText == "Rules"){
                child.style.background = "white";
                child.style.borderRadius = "100%";
            }
        }
        var element = document.createElement("div");
        element.className = "sectcontainer";
        element.innerHTML = "<h2>Rule management <button id=\"restoreLists\">Restore default rules</button><button id=\"exportLists\">Export Rules</button><button id=\"importLists\">Import Rules</button></h2><p></p><table id=\"listManager\"></table>";
        uiContainer.appendChild(element);
        document.querySelector("#exportLists").addEventListener("click",function(){
            browser.storage.local.get("lists").then(function(e){
                var url = URL.createObjectURL(new Blob([JSON.stringify(e.lists.fontlist)], {type: "application/json"}));
                var a = document.createElement("a");
                a.href = url;
                a.download = "refont-rules.json";
                a.click();
                setTimeout(function(){ URL.revokeObjectURL(url); }, 0);
            });
        });
        document.querySelector("#importLists").addEventListener("click",function(){
            browser.storage.local.get("library").then(function(e){
                var input = document.createElement("INPUT");
                input.setAttribute("type", "file");
                input.setAttribute("multiple", false);
                input.setAttribute("accept","application/json");
                input.click();
                input.addEventListener("change", function(e){
                    var file = e.target.files[0];
                    if(!file){
                        return;
                    }
                    if(file.type == "application/json"){
                        var content = new FileReader();
                        content.onload = function(e){
                            browser.storage.local.get("library").then(function(t){
                                try{
                                    var fontlist = JSON.parse(e.target.result);
                                }
                                catch(e){
                                    window.alert("Failed to import: " + e.message);
                                    return;
                                }
                                try{
                                    if(fontlist[0].type != "global"){
                                        console.log("er")
                                        if(fontlist[0].type == "disabled"){
                                            console.log("library");
                                            window.alert("Failed to import: Libraries can't be imported as rules.");
                                        }
                                        else{
                                            window.alert("Failed to import: Invalid ruleset.");
                                        }
                                        return;
                                    }
                                    for(item of fontlist){
                                        if(!item.type || typeof item.font != "string" || (item.type != "global" && typeof item.resource != "string")){
                                            window.alert("Failed to import: Invalid ruleset.");
                                            return;
                                        }
                                    }
                                }
                                catch(e){
                                    console.exception(e)
                                    window.alert("Failed to import: Not a ReFont JSON file. " + e.message);
                                    return;
                                }
                                var library = t.library.fonts;
                                var conflicts = 0;
                                for(item of fontlist){
                                    console.log(item)
                                    var count = 0;
                                    for(font of library){
                                        if(item.font == font.name || item.font == "_inheritGlobalFont"){
                                            count++;
                                        }
                                    }
                                    if(count == 0){
                                        item.font = "";
                                        conflicts++;
                                        console.log("%c [Settings] Conflicting rules caused an item to be reset.",'background: grey; color: black');
                                    }
                                }

                                if(conflicts == 1){
                                    window.alert("1 conflict with the library had to be resolved in order to import these rules.");
                                }
                                if(conflicts > 1){
                                    window.alert(conflicts + " conflicts with the library had to be resolved in order to import these rules.");
                                }
                                browser.storage.local.set({
                                    lists: {
                                        fontlist: fontlist
                                    }
                                });
                                window.location.reload();
                            });
                        }
                        content.readAsText(file);
                    }
                    else{
                        window.alert("Failed to import: Input was not a JSON file.");
                        return;
                    }
                });
            });
        });
        document.querySelector("#restoreLists").addEventListener("click",function(){
            var x = window.confirm("This will restore the default rules.");
            if(x == true){
                host.runtime.sendMessage({
                    settings: "betaNewFontlist"
                });
                window.location.reload();
            }
        });
        browser.storage.local.get(["lists", "library"]).then(function(e){
            var lists = e.lists.fontlist;
            var library = e.library.fonts;
            var table = document.querySelector("#listManager");

            var header = document.createElement("tr");
            header.id = "global";
            var cancelCol = document.createElement("th");
            var cancel = document.createElement("button");
            cancel.textContent = "Delete";
            cancel.id = "globalColFake";
            cancelCol.appendChild(cancel);
            header.appendChild(cancelCol);
                var typeCol = document.createElement("th");
                    var type = document.createElement("a");
                    type.textContent = "Type";
                typeCol.appendChild(type);
                typeCol.className = "listHeader";
            header.appendChild(typeCol);
                var fontCol = document.createElement("th");
                    var font = document.createElement("a");
                    font.textContent = "Font";
                fontCol.appendChild(font);
                fontCol.className = "listHeader";
            header.appendChild(fontCol);
                var valueCol = document.createElement("th");
                    var value = document.createElement("a");
                    value.textContent = "Value";
                valueCol.appendChild(value);
                valueCol.className = "listHeader";
            header.appendChild(valueCol);
            table.appendChild(header);
            function getFontSelect(position){
                var select = document.createElement("select");
                for(let i = 0; i < library.length; i++){
                    if(lists[position].type == "url" && i == 1){
                            let option = document.createElement("option");
                            option.textContent = "Same as Global Font";
                            option.value = "_inheritGlobalFont";
                            option.selected = ("_inheritGlobalFont" == lists[position].font) ? true : false;
                            select.appendChild(option);
                    }
                    let option = document.createElement("option");
                    option.textContent = (library[i].name != "") ? library[i].name : "Default Font";
                    option.value = library[i].name;
                    option.selected = (library[i].name == lists[position].font) ? true : false;
                    select.appendChild(option);
                }
                return select;
            }

            function getGlobalRow(){
                var globalRow = document.createElement("tr");
                globalRow.id = "global";
                globalRow.appendChild(document.createElement("th"));
                    var typeCol = document.createElement("th");
                        var type = document.createElement("a");
                        type.textContent = "Global";
                        type.className = "globalTypeFont"
                    typeCol.appendChild(type);
                globalRow.appendChild(typeCol);
                    var fontCol = document.createElement("th");
                        var font = getFontSelect(0);
                        font.id = "rule-global-font";
                        font.className = "global listForm";
                    fontCol.appendChild(font);
                globalRow.appendChild(fontCol);
                globalRow.appendChild(document.createElement("th"));
                    var applyCol = document.createElement("th");
                        var apply = document.createElement("button");
                        apply.textContent = "Apply";
                        apply.id = "rule-global-apply";
                        apply.className = "apply-cancel";
                        apply.addEventListener("click", function(){
                            lists[0].font = document.querySelector("#rule-global-font").value;
                            browser.storage.local.set({
                                lists: {
                                    fontlist: lists
                                }
                            });
                            setLocation();
                        });
                    applyCol.appendChild(apply);
                globalRow.appendChild(applyCol);
                    var cancelCol = document.createElement("th");
                        var cancel = document.createElement("button");
                        cancel.textContent = "Cancel";
                        cancel.id = "rule-global-cancel";
                        cancel.className = "apply-cancel";
                        cancel.addEventListener("click", function(){
                            document.querySelector(`#rule-global-apply`).classList.remove("active");
                            document.querySelector(`#rule-global-cancel`).classList.remove("active");
                            document.querySelector(`#rule-global-font`).value = lists[0].font;
                        });
                    cancelCol.appendChild(cancel);
                globalRow.appendChild(cancelCol);
                globalRow.addEventListener("input", function(e){
                    document.querySelector("#rule-global-apply").classList.add("active");
                    document.querySelector("#rule-global-cancel").classList.add("active");
                });
                table.appendChild(globalRow);
                return globalRow;
            }


            function getRow(position){
                var rule = lists[position];
                var ruleClass = `rule-${position}`;
                var formClass = " listForm";
                var row = document.createElement("tr");
                row.id = ruleClass;
                    var delCol = document.createElement("th");
                        var del = document.createElement("button");
                        del.textContent = "Delete";
                        del.addEventListener("click", function(){
                            lists.splice(position, 1);
                            browser.storage.local.set({
                                lists: {
                                    fontlist: lists
                                }
                            });
                            setLocation();
                        });
                    delCol.appendChild(del);
                row.appendChild(delCol);
                    var typeCol = document.createElement("th");
                        var type = document.createElement("select");
                        type.id = `${ruleClass}-type`;
                        type.className = ruleClass + formClass;
                            var option = document.createElement("option");
                            option.value = "site";
                            option.textContent = "Site (URL includes value)";
                            option.selected = (rule.type == "site") ? true : false;
                            option.className = ruleClass;
                        type.appendChild(option);
                            var option = document.createElement("option");
                            option.value = "url";
                            option.textContent = "URL (URL matches value)";
                            option.selected = (rule.type == "url") ? true : false;
                            option.className = ruleClass;
                        type.appendChild(option);
                    typeCol.appendChild(type);
                row.appendChild(typeCol);
                    var fontCol = document.createElement("th");
                        var font = getFontSelect(position);
                        font.className = ruleClass + formClass;
                        font.id = `${ruleClass}-font`;
                    fontCol.appendChild(font);
                row.appendChild(fontCol);
                    var resourceCol = document.createElement("th");
                        var resource = document.createElement("input");
                        resource.value = rule.resource.replace("//", ""); //make easier for user to read
                        resource.className = ruleClass + formClass;
                        resource.id = `${ruleClass}-resource`;
                    resourceCol.appendChild(resource);
                row.appendChild(resourceCol);
                    var applyCol = document.createElement("th");
                        var apply = document.createElement("button");
                        apply.textContent = "Apply";
                        apply.id = `${ruleClass}-apply`;
                        apply.className = "apply-cancel";
                        apply.addEventListener("click", function(){
                            lists[position].font = document.querySelector(`#${ruleClass}-font`).value;
                            lists[position].resource = `${(document.querySelector(`#${ruleClass}-type`).value == "url") ? "//" : ""}${document.querySelector(`#${ruleClass}-resource`).value.replace("http://","").replace("https://","")}`;
                            lists[position].type = document.querySelector(`#${ruleClass}-type`).value;

                            browser.storage.local.set({
                                lists: {
                                    fontlist: lists
                                }
                            });
                            setLocation();
                        });
                    applyCol.appendChild(apply);
                row.appendChild(applyCol);
                    var cancelCol = document.createElement("th");
                        var cancel = document.createElement("button");
                        cancel.textContent = "Cancel";
                        cancel.id = `${ruleClass}-cancel`;
                        cancel.className = "apply-cancel";
                        cancel.addEventListener("click", function(e){
                            document.querySelector(`#${ruleClass}-apply`).classList.remove("active");
                            document.querySelector(`#${ruleClass}-cancel`).classList.remove("active");

                            document.querySelector(`#${ruleClass}-type`).value = rule.type;
                            document.querySelector(`#${ruleClass}-font`).value = rule.font;
                            document.querySelector(`#${ruleClass}-resource`).value = rule.resource;
                        });
                    cancelCol.appendChild(cancel);
                row.appendChild(cancelCol);

                row.addEventListener("input", function(e){
                    document.querySelector(`#${ruleClass}-apply`).classList.add("active");
                    document.querySelector(`#${ruleClass}-cancel`).classList.add("active");
                });

                return row;
            }

            table.appendChild(getGlobalRow(0));

            for(let i = 1; i < lists.length; i++){
                table.appendChild(getRow(i));
            }
        });
    }
    else if(currPath[0] == "viewChangelog"){
        var animation = new Image();
        animation.src = "../assets/loading.gif";
        document.body.appendChild(animation);
        setTimeout(function(){
            window.location.replace("changelog.html#v" + browser.runtime.getManifest().version.replace(".","-"));
        }, 275);
    }
    else{
        document.title = "General";
        for(child of document.querySelector("#menu").children){
            if(child.innerText == "General"){
                child.style.background = "white";
                child.style.borderRadius = "100%";
            }
        }

        var element = document.createElement("h2");
        element.className = "sectcontainer";
        element.innerText = "Extension Management";
        uiContainer.appendChild(element);

        var element = document.createElement("div");
        element.appendChild(document.createElement("br"));
        betaRestore = restore();
        element.appendChild(betaRestore);
        uiContainer.appendChild(element)
        document.querySelector(".betaRestore").addEventListener("click",function(){
             var x = window.confirm("Restore extensiondefaults:\nThis will restore all default settings, clear the whitelist and remove all downloaded fonts.\nThis can solve problems you may be experiencing with the exension.\nThe extension will be completely reloaded.\nAre you sure you want to continue?");
             if(x == true){
                host.runtime.sendMessage({
                    settings: "betaRestore"
                });
             }
        });
        document.querySelector(".betaRefresh").addEventListener("click",function(){
            var x = window.confirm("Refresh Extension?");
            if(x == true){
               host.runtime.sendMessage({
                   settings: "betaRefresh"
               });
            }
        });
        var element = document.createElement("div");
        element.innerHTML = "<br><button id=\"backupExt\">Backup Extension</button><br><button id=\"restoreExt\">Restore Extension</button><br><br><button id=\"viewChangelog\">View Changelog</button>";
        uiContainer.appendChild(element);
        document.querySelector("#backupExt").addEventListener("click",function(){
            browser.storage.local.get(["library","lists","systemSettings","browserAction"]).then(function(e){
                var extension = {
                    library: e.library,
                    lists: e.lists,
                    systemSettings: e.systemSettings,
                    browserAction: e.browserAction
                };
                var url = URL.createObjectURL(new Blob([JSON.stringify(extension)], {type: "application/json"}));
                var a = document.createElement("a");
                a.href = url;
                a.download = "refont-backup.json";
                a.click();
                setTimeout(function(){ URL.revokeObjectURL(url); }, 0);
            });
        });
    document.querySelector("#restoreExt").addEventListener("click",function(){
        browser.storage.local.get(["library","lists","systemSettings","browserAction"]).then(function(e){
            var input = document.createElement("INPUT");
            input.setAttribute("type", "file");
            input.setAttribute("multiple", false);
            input.setAttribute("accept","application/json");
            input.click();
            input.addEventListener("change", function(e){
                var file = e.target.files[0];
                if(!file){
                    return;
                }
                if(file.type == "application/json"){
                    var content = new FileReader();
                    content.onload = function(e){
                        var backup;
                        try{
                            backup = JSON.parse(e.target.result);
                        }
                        catch(e){
                            window.alert("Failed to import: " + e.message);
                            return;
                        }
                        if(!backup || !backup.library || !Array.isArray(backup.library.fonts) || !backup.lists || !Array.isArray(backup.lists.fontlist)){
                            window.alert("Failed to import: Not a valid ReFont backup.");
                            return;
                        }
                        var library = backup.library;
                        var lists = backup.lists;
                        var systemSettings = backup.systemSettings;
                        var browserAction = backup.browserAction;
                        var restored = {
                            library: library,
                            lists: lists
                        };
                        if(systemSettings && typeof systemSettings.enabled == "boolean"){
                            restored.systemSettings = systemSettings;
                        }
                        if(browserAction){
                            restored.browserAction = browserAction;
                        }
                        browser.storage.local.set(restored);
                        window.location.reload();
                    }
                    content.readAsText(file);
                }
                else{
                    window.alert("Failed to import: Input was not a JSON file.");
                    return;
                }
            });
        });
    });
    document.querySelector("#viewChangelog").addEventListener("click", function(){
        window.location.assign("mgmt.html#/viewChangelog");
        window.location.reload();
    });
    }
    browser.runtime.sendMessage({
        afterLoad: " "
    });
    resize();
}
function resize(){
    try{
    //feedback

        if(window.innerWidth < 325){
            document.querySelector(".feedback").style.display = "none";
        }
        else if(window.innerWidth < 800){
            document.querySelector(".feedback").style.display = "";
            document.querySelector(".feedback").innerHTML = "<a href=\"https://addons.mozilla.org/en-US/firefox/addon/refont/reviews/\">Send feedback.</a>";
        }
        else{
            document.querySelector(".feedback").style.display = "";
            document.querySelector(".feedback").innerHTML = "Enjoying ReFont? Have a suggestion? Found a bug? <a href=\"https://addons.mozilla.org/en-US/firefox/addon/refont/reviews/\">Send feedback.</a>";
        }
    //add / remove lib
        if(window.innerWidth <= 640){
            document.querySelector("#add").value = "+";
            document.querySelector("#rem").value = "-";
            document.querySelector("#add").style.width = "auto";
            document.querySelector("#rem").style.width = "auto";
        }
        else if(window.innerWidth <= 1024){
            document.querySelector("#add").value = "Add fonts";
            document.querySelector("#rem").value = "Remove fonts";
            document.querySelector("#add").style.width = "auto";
            document.querySelector("#rem").style.width = "auto";
        }
        else{
            document.querySelector("#add").value = "<< Add Fonts to Library";
            document.querySelector("#rem").value = "Remove Fonts from Library >>";
            document.querySelector("#add").style.width = "";
            document.querySelector("#rem").style.width = "";
        }
    //lib buttons
        if(window.innerWidth <= 425){
            var squishQueue = document.querySelector(".lheading");
            if(squishQueue.children[0].tagName != "BR"){
                squishQueue.insertBefore(document.createElement("br"), squishQueue.children[0]);
            }
            if(squishQueue.children[2].tagName != "BR"){
                squishQueue.insertBefore(document.createElement("br"), squishQueue.children[2]);
            }
            if(squishQueue.children[4].tagName != "BR"){
                squishQueue.insertBefore(document.createElement("br"), squishQueue.children[4]);
            }
            document.querySelector("#googleFonts").style.top = "170px";
            document.querySelector("#installedFonts").style.top = "170px";
        }
        else if(window.innerWidth <= 725){
            var squishQueue = document.querySelector(".lheading");
            if(squishQueue.children[0].tagName != "BR"){
                squishQueue.insertBefore(document.createElement("br"), squishQueue.children[0]);
            }
            if(squishQueue.children[2].tagName == "BR"){
                squishQueue.removeChild(squishQueue.children[2]);
            }
            if(squishQueue.children[3].tagName == "BR"){
                squishQueue.removeChild(squishQueue.children[3]);
            }
            document.querySelector("#googleFonts").style.top = "110px";
            document.querySelector("#installedFonts").style.top = "110px";
        }
        else{
            var squishQueue = document.querySelector(".lheading");
            if(squishQueue.children[0].tagName == "BR"){
                squishQueue.removeChild(squishQueue.children[0]);
            }
            try{
                if(squishQueue.children[2].tagName == "BR"){
                    squishQueue.removeChild(squishQueue.children[2]);
                }
                if(squishQueue.children[3].tagName == "BR"){
                    squishQueue.removeChild(squishQueue.children[3]);
                }
            }
            catch(e){
            }
            document.querySelector("#googleFonts").style.top = "75px";
            document.querySelector("#installedFonts").style.top = "75px";
        }
    //edges
        if(window.innerWidth <= 725){
            document.querySelector("#googleFonts").style.right = "0px";
            document.querySelector("#installedFonts").style.left = "0px";
            document.querySelector(".gheading").style.right = "0px";
            document.querySelector(".lheading").style.left = "0px";
            document.querySelector("#googleFonts").classList.add("small");
            document.querySelector("#installedFonts").classList.add("small");
            document.querySelector(".tooltiptext").style.fontSize = "8px";
        }
        else{
            document.querySelector("#googleFonts").style.right = "";
            document.querySelector("#installedFonts").style.left = "";
            document.querySelector(".gheading").style.right = "";
            document.querySelector(".lheading").style.left = "";
            document.querySelector("#googleFonts").classList.remove("small");
            document.querySelector("#installedFonts").classList.remove("small");
            document.querySelector(".tooltiptext").style.fontSize = "";
        }
    //other
        if(window.innerHeight <= 375){
            document.querySelector("#add").style.top = "150px";
            document.querySelector("#rem").style.top = "190px";
            document.querySelector("#installedFonts").style.marginTop = "20px";
            document.querySelector("#googleFonts").style.marginTop = "20px";
        }
        else{
            document.querySelector("#add").style.top = "";
            document.querySelector("#rem").style.top = "";
            document.querySelector("#installedFonts").style.marginTop = "";
            document.querySelector("#googleFonts").style.marginTop = "";
        }
        if(window.innerHeight >= 930){
            document.querySelector("#installedFonts").style.position = "fixed";
            document.querySelector("#installedFonts").style.height = "50%";
            document.querySelector("#installedFonts").style.marginTop = "50px";
            document.querySelector("#googleFonts").style.position = "fixed";
            document.querySelector("#googleFonts").style.height = "50%";
            document.querySelector("#googleFonts").style.marginTop = "50px";
        }
        else{
            document.querySelector("#installedFonts").style.position = "";
            document.querySelector("#installedFonts").style.height = "";
            document.querySelector("#installedFonts").style.marginTop = "";
            document.querySelector("#googleFonts").style.position = "";
            document.querySelector("#googleFonts").style.height = "";
            document.querySelector("#googleFonts").style.marginTop = "";
        }
    }
    catch(e){
        return;
    }
}
function menu(){
    document.body.innerHTML = "";
    var prepare = document.createElement("div");
    prepare.id = "managementUI";
        var menu = document.createElement("div");
        menu.id = "menu";
            var general = document.createElement("button");
            general.innerText = "General";
            general.addEventListener("click", setLocation);
            var library = document.createElement("button");
            library.innerText = "Library";
            library.addEventListener("click", setLocation);
            var lists = document.createElement("button");
            lists.innerText = "Rules";
            lists.addEventListener("click", setLocation);
        menu.appendChild(general);
        menu.appendChild(library);
        menu.appendChild(lists);
        prepare.appendChild(menu);
    document.body.appendChild(prepare);
    uiContainer = document.querySelector("#managementUI");
    var element = document.createElement("p");
    element.className = "feedback";
    element.innerHTML = "Enjoying ReFont? Have a suggestion? Found a bug? <a href=\"https://addons.mozilla.org/en-US/firefox/addon/refont/reviews/\">Send feedback!</a>";
    uiContainer.appendChild(element);
}
function prepareDocument(e){
    menu();
    setLocation();
    if(!prepareDocument.resizing){
        prepareDocument.resizing = true;
        window.addEventListener("resize", resize);
    }
}
host.runtime.onMessage.addListener((e) => {
    if(e.mgmtURL){
        window.location.hash = e.mgmtURL;
        setLocation();
    }
});
function boot(){
    try{
        prepareDocument();
    }
    catch(e){
        console.exception(e);
        var message = document.createElement("h2");
        message.innerText = "ReFont settings failed to load: " + e.message;
        document.body.appendChild(message);
    }
}
if(document.readyState == "loading"){
    document.addEventListener("DOMContentLoaded", boot);
}
else if(typeof document.readyState == "string"){
    boot();
}
setTimeout(function(){
    if(document.querySelector('img[src="../assets/loading.gif"]')){
        var message = document.createElement("h2");
        message.innerText = "ReFont settings did not finish loading. Reload the page to try again.";
        document.body.appendChild(message);
    }
}, 3000);
