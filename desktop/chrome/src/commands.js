// What the page may ask the app to do (the same names as the old app's commands), and only Haus's own page.
const { ipcMain, BrowserWindow } = require('electron');
const { isOurs } = require('./site');
const native = require('./native');
const { signIn } = require('./signIn');
const { getSettings, setSettings } = require('./settings');
const { createTabWindow } = require('./window');
const { readTab } = require('./tornTab');
const { pendingUpdate, installUpdate } = require('./updater');

const commands = {
  pending_update: () => pendingUpdate(),
  install_update: () => installUpdate(),
  tear_tab: ({ tab, at }, window) => {
    const torn = readTab(tab);
    if (torn) createTabWindow(torn, at, window);
    return torn !== null;
  },
  get_settings: () => getSettings(),
  set_settings: ({ settings }) => setSettings(settings ?? {}),
  notify: async ({ title, body }) => {
    const said = await native.notify(String(title ?? ''), String(body ?? ''));
    if (said !== 'shown') console.warn(`banner: ${said}`);
  },
  start_google_sign_in: () => signIn(),
  touch_id: ({ reason }) => native.touchId(String(reason ?? '')),
  // The page draws its own pointer and blanks the system's itself; nothing for the app to hold here.
  set_own_pointer: () => null,
  close: (args, window) => { window?.close(); },
  start_drag: () => { native.startDrag(); },
  toggle_zoom: (args, window) => { if (window?.isMaximized()) window.unmaximize(); else window?.maximize(); },
};

function handleCommands() {
  native.watchPresses();
  ipcMain.handle('haus', (event, command, args) => {
    const fromMainPage = event.senderFrame && event.senderFrame === event.sender.mainFrame;
    if (!fromMainPage || !isOurs(event.senderFrame.url) || !Object.hasOwn(commands, command)) {
      throw new Error('refused');
    }
    return Promise.resolve(commands[command](args ?? {}, BrowserWindow.fromWebContents(event.sender)))
      .then((value) => ({ value }), (error) => ({ error: error.message ?? String(error) }));
  });
}

module.exports = { handleCommands };
