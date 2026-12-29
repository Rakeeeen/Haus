// The app's own settings (ui/MacSettingsFields), as the old app kept them (settings.rs): they belong to this Mac, so
// they are a file in the app's folder. "Open at login" is macOS's own login item, read back from there.
const fs = require('node:fs');
const path = require('node:path');
const { app, shell } = require('electron');

const file = () => path.join(app.getPath('userData'), 'settings.json');
// The old app's file, read once: what was chosen there is kept.
const oldFile = () => path.join(app.getPath('appData'), 'com.rakeeeen.haus', 'settings.json');
const LOGIN_ITEMS = 'x-apple.systempreferences:com.apple.LoginItems-Settings.extension';

function saved() {
  for (const from of [file(), oldFile()]) {
    try { return JSON.parse(fs.readFileSync(from, 'utf8')); } catch { /* none yet */ }
  }
  return {};
}

const isOn = () => ['enabled', 'requires-approval'].includes(app.getLoginItemSettings().status);

function getSettings() {
  const kept = saved();
  return {
    // Run from source, the login item would be Electron's own: there the file answers.
    openAtLogin: app.isPackaged ? isOn() : kept.openAtLogin === true,
    loginShowsWindow: kept.loginShowsWindow === true,
  };
}

function setSettings({ openAtLogin, loginShowsWindow }) {
  if (app.isPackaged && openAtLogin !== isOn()) {
    app.setLoginItemSettings({ openAtLogin });
    if (openAtLogin && app.getLoginItemSettings().status === 'requires-approval') void shell.openExternal(LOGIN_ITEMS);
  }
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify({ openAtLogin: openAtLogin === true, loginShowsWindow: loginShowsWindow === true }, null, 2));
  return getSettings();
}

module.exports = { getSettings, setSettings };
