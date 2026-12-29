// The app talking to its page, as the old app did (desktop/src-tauri/src/lib.rs): window events named `haus:<name>`
// (lib/desktopShell.ts listens with `onDesktopEvent`).

/** After each load: back / forward with two fingers is the page's (ui/useHistorySwipe). */
const MARK_PAGE = "window.__hausPageSwipe = true; document.documentElement.setAttribute('data-page-swipe', '')";

function tellPage(window, name, detail) {
  if (!window || window.isDestroyed()) return;
  const event = `new CustomEvent(${JSON.stringify(`haus:${name}`)}, { detail: ${JSON.stringify(detail)} })`;
  window.webContents.executeJavaScript(`window.dispatchEvent(${event})`).catch(() => {});
}

function markPage(window) {
  window.webContents.executeJavaScript(MARK_PAGE).catch(() => {});
}

module.exports = { tellPage, markPage };
