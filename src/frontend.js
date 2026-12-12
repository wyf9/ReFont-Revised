var curr = {
  exec: "!",
  last: [null, "normal"]
}
var retryCount = 0;
var retryPending = false;
function error(error) {
  if (retryPending) {
    return;
  }
  retryPending = true;
  retryCount++;
  if (retryCount <= 20) {
    setTimeout(function () {
      retryPending = false;
      getFontData();
    }, 100 * retryCount);
  } else {
    retryPending = false;
  }
}
function handleFontResponse(message) {
  if (message) {
    retryCount = 0;
  }
  if (message && message.exec) {
    curr.exec = message.exec;
  }
  if (message && message.last) {
    curr.last = message.last;
  }
}
function getFontData() {
  var data = browser.runtime.sendMessage({
    reFont: curr.exec,
    last: curr.last
  });
  data.then(handleFontResponse, error);
}
getFontData();
function backgroundHandler(request, sender, sendResponse) {
  getFontData();
  sendResponse(null);
}
browser.runtime.onMessage.addListener(backgroundHandler);
