// Haus's windows, as the old app made its one (desktop/src-tauri/src/lib.rs): the tab strip is the title bar, the page
// keeps running out of sight, and there is a rubber band at a page's ends. Closing the first window only hides it; a
// window a tab was torn into closes for good.
const { app, BrowserWindow, nativeTheme, screen } = require('electron');
const path = require('node:path');
const { HOME } = require('./site');
const { markPage } = require('./page');
const { keepLinksOutside } = require('./links');
const { windowAt } = require('./tornTab');

let main = null;
let quitting = false;
app.on('before-quit', () => { quitting = true; });

function makeWindow({ place = { width: 1280, height: 860 }, show = true, route = '/', torn = null }) {
  const window = new BrowserWindow({
    ...place, minWidth: 380, minHeight: 560,
    show,
    title: 'Haus',
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 14, y: 21 },
    // The page's own --bg, so nothing flashes before it paints.
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0a0a0a' : '#d6d6d6',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      additionalArguments: torn ? [`--haus-tab=${Buffer.from(JSON.stringify(torn)).toString('base64')}`] : [],
      // Reminders, the end of a focus session and a bank message must not wait for the window to be seen.
      backgroundThrottling: false,
      scrollBounce: true,
    },
  });
  keepLinksOutside(window.webContents);
  // Quitting is never refused by the page: it has had its chance to save (the old app ended it outright).
  window.webContents.on('will-prevent-unload', (event) => { if (quitting) event.preventDefault(); });
  window.webContents.on('did-finish-load', () => markPage(window));
  void window.loadURL(`${HOME}/#${route}`);
  return window;
}

function createWindow({ show = true } = {}) {
  main = makeWindow({ show });
  main.on('close', (event) => {
    if (quitting) return;
    event.preventDefault();
    // A window in full screen would leave a black space behind it if hidden as it is.
    if (main.isFullScreen()) { main.once('leave-full-screen', () => main.hide()); main.setFullScreen(false); }
    else main.hide();
  });
  return main;
}

/** A window for a tab dropped at `drop` on the screen, the size of the one it left. */
function createTabWindow(torn, drop, from) {
  const [width, height] = (from ?? main).getSize();
  const { workArea } = screen.getDisplayNearestPoint({ x: Math.round(drop?.x ?? 0), y: Math.round(drop?.y ?? 0) });
  return makeWindow({ place: windowAt(drop, { width, height }, workArea), route: torn.entries[torn.at], torn });
}

const mainWindow = () => main;
/** The window in use: the one in front, else the first. */
const frontWindow = () => BrowserWindow.getFocusedWindow() ?? main;
/** The window the Mac numbers `number` (where a scroll happened, in front or not). */
const windowNumbered = (number) => BrowserWindow.getAllWindows().find((w) => w.getMediaSourceId().split(':')[1] === String(number)) ?? frontWindow();

/** Shows the first window and brings Haus to the front. */
function showWindow() {
  if (!main || main.isDestroyed()) return;
  if (main.isMinimized()) main.restore();
  main.show();
  app.focus({ steal: true });
}

module.exports = { createWindow, createTabWindow, mainWindow, frontWindow, windowNumbered, showWindow };
