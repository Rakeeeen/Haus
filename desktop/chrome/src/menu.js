// The Mac's usual menus, with "Settings…" (⌘,) where every Mac app has it. No "Close Window": ⌘W closes a tab in the
// page (app/useTabs), which closes the window after the last one.
const { app, Menu } = require('electron');
const { showWindow, frontWindow, mainWindow } = require('./window');
const { tellPage } = require('./page');

function openSettings() {
  // Over whichever window is in use; with none on screen, the first is brought up for it.
  if (!frontWindow()?.isVisible()) showWindow();
  tellPage(frontWindow() ?? mainWindow(), 'settings', 'open');
}

function setMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Haus', submenu: [
      { role: 'about', label: 'About Haus' },
      { label: 'Settings…', accelerator: 'CmdOrCtrl+,', click: openSettings },
      { type: 'separator' },
      { role: 'services' },
      { type: 'separator' },
      { role: 'hide', label: 'Hide Haus' }, { role: 'hideOthers' }, { role: 'unhide' },
      { type: 'separator' },
      // Reached by a click: ⌘Q itself is taken before the menu sees it, and must be held.
      { label: 'Quit Haus', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
    ] },
    { role: 'editMenu' },
    { label: 'View', submenu: [
      ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }]),
      { role: 'togglefullscreen' },
    ] },
    { label: 'Window', role: 'window', submenu: [{ role: 'minimize' }, { role: 'zoom' }] },
  ]));
}

module.exports = { setMenu };
