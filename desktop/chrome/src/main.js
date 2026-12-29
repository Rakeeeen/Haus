// Haus on the Mac, on Chromium: the live site in a window of its own, plus what only an app can do.
const { app, session } = require('electron');
const path = require('node:path');
const { createWindow, showWindow } = require('./window');
const { handleCommands } = require('./commands');
const { watchSwipe } = require('./swipe');
const { setMenu } = require('./menu');
const { watchQuit } = require('./quit');
const { watchForUpdates } = require('./updater');
const { limitPermissions } = require('./links');
const { getSettings } = require('./settings');
const native = require('./native');

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showWindow);
  // A click on the Dock icon with no window on screen.
  app.on('activate', (event, hasVisibleWindows) => { if (!hasVisibleWindows) showWindow(); });
  // Asked as the app comes up, while the event it was started with is still the current one.
  let atLogin = false;
  app.on('ready', () => { atLogin = native.launchedAtLogin(); });
  app.whenReady().then(() => {
    // From source the Dock would show Electron's own icon.
    if (!app.isPackaged) app.dock?.setIcon(path.join(__dirname, '..', '..', 'src-tauri', 'icons', '128x128@2x.png'));
    limitPermissions(session.defaultSession);
    handleCommands();
    watchSwipe();
    watchQuit();
    watchForUpdates();
    setMenu();
    // Started at login, Haus can wait in the Dock with no window.
    createWindow({ show: !atLogin || getSettings().loginShowsWindow });
  });
}
