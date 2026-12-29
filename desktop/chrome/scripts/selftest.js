// Proves the path from the Mac's events to the page (the trackpad's phases, a tapped and a held ⌘Q), and that closing only
// hides the window. For the phases: scroll events with phases are put into the app's own queue and
// must arrive in the page as `haus:scroll`, in order. Run: npm run selftest (with the local site on HAUS_SITE).
const path = require('node:path');
process.env.HAUS_NATIVE = path.join(__dirname, '..', 'build', 'haus-test.node');
const { app, BrowserWindow } = require('electron');
const { createWindow, showWindow } = require('../src/window');
const { watchSwipe } = require('../src/swipe');
const { watchQuit } = require('../src/quit');
const { handleCommands } = require('../src/commands');
const native = require('../src/native');

const BEGAN = 1, CHANGED = 2, ENDED = 4, CANCELLED = 8;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
app.setPath('userData', path.join(app.getPath('temp'), 'haus-selftest'));

app.whenReady().then(async () => {
  handleCommands();
  watchSwipe();
  watchQuit();
  const window = createWindow();
  await new Promise((done) => window.webContents.once('did-finish-load', done));
  window.focus();
  await window.webContents.executeJavaScript("window.seen = []; window.addEventListener('haus:scroll', (e) => window.seen.push(e.detail))");
  for (const phase of [BEGAN, CHANGED, ENDED, BEGAN, CHANGED, CANCELLED]) { native.postScroll(phase); await pause(60); }
  await pause(500);
  const seen = await window.webContents.executeJavaScript('window.seen.join(",")');
  const marked = await window.webContents.executeJavaScript('window.__hausPageSwipe === true && window.__hausOverlay === true && typeof window.__TAURI__.core.invoke');
  // A tapped ⌘Q says "hold" and then "cancel"; a held one (its repeat a second later) asks to quit.
  await window.webContents.executeJavaScript("window.quit = []; window.addEventListener('haus:quit', (e) => window.quit.push(e.detail))");
  native.postQuitKey(true); await pause(80); native.postQuitKey(false); await pause(300);
  const tapped = await window.webContents.executeJavaScript('window.quit.join(",")');
  let asked = false;
  // Noted instead of done, so the rest can be checked.
  app.quit = () => { asked = true; };
  native.postQuitKey(true); await pause(1100); native.postQuitKey(true, true); await pause(300);
  native.postQuitKey(false); await pause(200);
  const state = await window.webContents.executeJavaScript('typeof window.__TAURI__.core.invoke');

  // A tab torn off gets a window of its own that knows it; closing that one leaves the first.
  await window.webContents.executeJavaScript("window.__TAURI__.core.invoke('tear_tab', { tab: { id: 'torn1', entries: ['/'], at: 0 }, at: { x: 400, y: 300 } })");
  await pause(2500);
  const second = BrowserWindow.getAllWindows().find((w) => w !== window);
  const carried = await second?.webContents.executeJavaScript('window.__hausExtraWindow?.id');
  second?.close();
  await pause(500);
  const alone = BrowserWindow.getAllWindows().length === 1;

  window.close();
  await pause(300);
  const hidden = !window.isDestroyed() && !window.isVisible();
  showWindow();
  await pause(300);
  const passed = seen === 'began,ended,began,ended' && marked === 'function' && state === 'function'
    && tapped === 'hold,cancel' && asked && carried === 'torn1' && alone && hidden && window.isVisible();
  console.log(passed ? 'PASS' : 'FAIL', JSON.stringify({ seen, marked, tapped, held: asked, torn: carried, alone, hidden, back: window.isVisible() }));
  app.exit(passed ? 0 : 1);
});
