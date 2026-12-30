// The app talking to its page: window events named `haus:<name>`
// (lib/desktopShell.ts listens with `onDesktopEvent`).

/** After each load: back / forward with two fingers is the page's (ui/useHistorySwipe). */
const MARK_PAGE = "window.__hausPageSwipe = true; document.documentElement.setAttribute('data-page-swipe', '')";

function tellPage(window, name, detail) {
  if (!window || window.isDestroyed()) return;
  const event = `new CustomEvent(${JSON.stringify(`haus:${name}`)}, { detail: ${JSON.stringify(detail)} })`;
  window.webContents.executeJavaScript(`window.dispatchEvent(${event})`).catch(() => { /* loading or closing: nobody to tell */ });
}

function markPage(window) {
  window.webContents.executeJavaScript(MARK_PAGE).catch(() => { /* gone before it loaded */ });
}

module.exports = { tellPage, markPage };
