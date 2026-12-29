// The held ⌘Q (native/quit.mm): the page shows "Hold ⌘Q to quit" (app/QuitHold) and Haus ends once it has been held.
const { app } = require('electron');
const native = require('./native');
const { tellPage } = require('./page');
const { frontWindow } = require('./window');

function watchQuit() {
  native.watchQuit((state) => {
    if (state === 'quit') app.quit();
    else tellPage(frontWindow(), 'quit', state);
  });
  // Out of front: whatever was held no longer counts.
  app.on('browser-window-blur', () => native.cancelQuit());
}

module.exports = { watchQuit };
