// Haus's own pages stay in its window; any other link opens in the Mac's browser, as from a Mac app. And the page gets
// what a Mac gives a field: a right-click menu to cut, copy, paste and correct spelling.
const { shell, Menu, clipboard } = require('electron');
const { isOurs } = require('./site');

const OUTSIDE = /^(https?|mailto|tel):/i;

function openOutside(address) {
  if (OUTSIDE.test(address)) void shell.openExternal(address);
}

function contextItems(contents, params) {
  const items = [];
  if (params.misspelledWord) {
    for (const word of params.dictionarySuggestions) items.push({ label: word, click: () => contents.replaceMisspelling(word) });
    if (items.length) items.push({ type: 'separator' });
  }
  if (params.isEditable) items.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' });
  else if (params.selectionText.trim()) items.push({ role: 'copy' });
  if (params.linkURL) {
    if (items.length) items.push({ type: 'separator' });
    items.push({ label: 'Copy Link', click: () => clipboard.writeText(params.linkURL) });
  }
  return items;
}

function keepLinksOutside(contents) {
  const hold = (event, address) => {
    if (isOurs(address)) return;
    event.preventDefault();
    openOutside(address);
  };
  contents.on('will-navigate', (event) => hold(event, event.url));
  contents.on('will-redirect', (event) => { if (event.isMainFrame) hold(event, event.url); });
  contents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  contents.on('context-menu', (event, params) => {
    const items = contextItems(contents, params);
    if (items.length) Menu.buildFromTemplate(items).popup();
  });
}

/** The site asks for nothing but to copy text. */
function limitPermissions(session) {
  session.setPermissionRequestHandler((contents, permission, answer) => answer(permission === 'clipboard-sanitized-write'));
}

module.exports = { keepLinksOutside, limitPermissions };
