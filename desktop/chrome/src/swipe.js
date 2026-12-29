// Tells the page when two fingers touch the trackpad to scroll and when they lift (`haus:scroll`), which is what
// ui/useHistorySwipe goes by. HAUS_LOG keeps a list of them in a file, to check a real trackpad's.
const fs = require('node:fs');
const native = require('./native');
const { tellPage } = require('./page');
const { windowNumbered } = require('./window');

function watchSwipe() {
  native.watchScroll((phase, number) => {
    if (process.env.HAUS_LOG) fs.appendFileSync(process.env.HAUS_LOG, `${new Date().toISOString()} scroll ${phase}\n`);
    tellPage(windowNumbered(number), 'scroll', phase);
  });
}

module.exports = { watchSwipe };
