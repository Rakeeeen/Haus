// The site the window shows: the live one, or a local one while trying a change (HAUS_SITE).
const SITE = process.env.HAUS_SITE || 'https://haus.rakeeeen.com';
const HOME = new URL(SITE).origin;

/** Whether an address is Haus's own: it stays in the window and may ask the app for things. */
function isOurs(address) {
  try { return new URL(address).origin === HOME; } catch { return false; }
}

module.exports = { HOME, isOurs };
