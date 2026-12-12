function mouseover (e) {
    const target = e.target;
    const rect = target.getBoundingClientRect();
    var div = document.createElement("div");
    div.style.left = rect.left + 'px';
    div.style.top = rect.top + 'px';
    div.style.width = rect.width + 'px';
    div.style.height = rect.height + 'px';
    div.style.display = 'block';
    div.dataset.iframe = target.localName === 'iframe';
    div.dataset.type = target.localName;
    div.style.background = "black";
    document.body.appendChild(div)
}
//document.addEventListener('mouseover', mouseover);
function getFontFamily(e){
    var family = window.getComputedStyle(e).getPropertyValue('font-family');
    family.replace(';', '');
    return family.split(",");
}
function getFontRendered(fonts){
    const node = document.createElement('span');
    node.textContent = 'QQwWeErRtTyYuUiIoOpP1!2@3#4$5%6^7&8*9(0)<>.-_';
    node.style.fontFamily = fonts;
    document.body.appendChild(node);
    const ref = node.getBoundingClientRect();
    const rtn = fonts.filter(font => {
      node.style.fontFamily = font;
      const rect = node.getBoundingClientRect();
      return rect.width === ref.width && rect.height === ref.height;
    });
    document.body.removeChild(node);
    return rtn.shift() || 'System Default';
}
function getRules(obj) {
    try{
        var sheets = document.styleSheets,
        rules = null,
        list = [],
        i = 0;
        console.log(sheets)
        for(sheet of sheets){
            console.log(0)
            try{
                dchwgy;
                rules = sheet.cssRules;
                for(rule of rules){
                    if(rule.type == 5){
                        var name = /font-family:(.*)/.exec(rule.cssText)[1].replace(/[ ;]/gi,"");
                        var font = /url\("([^\)]+?\.(woff2|woff|ttf|otf)[^"]*)/i.exec(rule.cssText)[1];
                        if(font.includes("http://") == false && font.includes("https://") == false){
                            var pathname = window.location.pathname.split("/");
                            if(pathname[pathname.length - 1].includes(".")){
                                pathname.pop();
                            }
                            font = window.location.protocol + "//" + window.location.host + pathname.join().replace(",","/") + font;
                        }
                        list[i] = {
                            name: name,
                            font: font
                        }
                        i++;
                    }
                }
            }
            catch(e){
                var x = "@font-face{font-family:there ; url:\"aewome.otf\"}@font-face{font-family:there ; url:\"aewome.otf\"}";
                var fontrules = /font-family:(.*);*/.exec(x);
                //var others = "";
                //var others = /url\("([^\)]+?\.(woff2|woff|ttf|otf)[^"]*)/i.exec(x)[1];
                console.log(fontrules);
                /*                var x = "@font-face{font-family:there ; url:\"aewome.otf\"}";
                var fontrules = /font-family:(.*);/.exec(x)[1];
                //var others = /url\("([^\)]+?\.(woff2|woff|ttf|otf)[^"]*)/i.exec(x)[1];
                console.log(fontrules);*/
            }
        }
    }
    catch(e){
        console.log("failed",e);
    }
    return list;
}

function init(){
    console.log(getRules());
    var fontFamily = getFontFamily(document.body);
    var fontUsed = getFontRendered(fontFamily);
    console.log(fontUsed)
    console.log(getFont(window.getComputedStyle(e).getPropertyValue('font-family')));
}
init();
setInterval(init,5000)
/*function getFonts (obj) {
    var o = obj || {},
        sheets = document.styleSheets,
        rules = null,
        i = sheets.length, j;
    while( 0 <= --i ){
        rules =  sheets[i].cssRules; // I swapped those two, IE would go wrong
        j = rules.length;
        console.log(rules,j)
        while( 0 <= --j ){
            if( rules[j].type == 5){  // This works in IE and FF too
                console.log(rules[j].style[3])
                o[0] = rules[j].style.src;
            };
        }
    }
    return o;
}
console.log(getFonts());*/




//console.log(document.styleSheets);
/*function mouseover(e){
    const target = e.target;
    const rect = target.getBoundingClientRect();
    div.style.left = rect.left + 'px';
    div.style.top = rect.top + 'px';
    div.style.width = rect.width + 'px';
    div.style.height = rect.height + 'px';
    div.style.display = 'block';
}
function getFont(e){
    var style = window.getComputedStyle(e).getPropertyValue('font-family')
    console.log(style);
}
getFont(document.body)


function getFont (fonts) {*/
//fonts = fonts.replace(';', '').split(/\s*,\s*/);

/*const node = document.createElement('span');
node.textContent = 'QQwWeErRtTyYuUiIoOpP1!2@3#4$5%6^7&8*9(0)<>.-_';
node.style.fontFamily = fonts;
document.body.appendChild(node);
const ref = node.getBoundingClientRect();
const rtn = fonts.filter(font => {
  node.style.fontFamily = font;
  const rect = node.getBoundingClientRect();
  return rect.width === ref.width && rect.height === ref.height;
});
document.body.removeChild(node);
return rtn.shift() || 'System Default' ;
}

var style = window.getComputedStyle(window.aElement);

if (window.aElement) {
chrome.runtime.sendMessage({
  cmd: 'analyzed',
  url: document.location.href,
  getComputedStyle: {
    'color': style.color,
    'background-color': style['background-color'],
    'font-family': style['font-family'],
    'font-family-rendered': getFont(style['font-family']),
    'font-size': style['font-size'],
    'line-height': style['line-height'],
    'vertical-align': style['vertical-align'],
    'letter-spacing': style['letter-spacing'],
    'word-spacing': style['word-spacing'],
    'font-weight': style['font-weight'],
    'font-style': style['font-style'],
    'font-variant': style['font-variant'],
    'text-transform': style['text-transform'],
    'text-decoration': style['text-decoration'],
    'text-align': style['text-align'],
    'text-indent': style['text-indent'],
    'element-type': window.aElement.localName,
    'element-id': window.aElement.id || 'Not Applicable',
    'element-class': Array.from(window.aElement.classList).join(', ')
  }
});
}
var fonts = {};

function getFonts (obj) {
    var o = obj || {},
        sheets = document.styleSheets,
        rules = null,
        i = sheets.length, j;
    while( 0 <= --i ){
        rules =  sheets[i].cssRules || sheets[i].rules || []; // I swapped those two, IE would go wrong
        j = rules.length;
        while( 0 <= --j ){
            if( rules[j].toString() == "[object CSSFontFaceRule]" ){  // This works in IE and FF too
                o[ rules[j].style.fontFamily ] = rules[j].style.src;
            };
        }
    }
    return o;
}

getFonts(fonts);
console.log(fonts);*/
