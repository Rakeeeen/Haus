// Gives the site what it looks for in a Mac app (src/lib/desktopShell.ts), and nothing else.
const { contextBridge, ipcRenderer } = require('electron');

// A failure comes back as its own words, as the old app's did (Login reads 'timeout' and 'cancelled').
const call = async (command, args) => {
  const answer = await ipcRenderer.invoke('haus', command, args);
  if (answer.error !== undefined) throw answer.error;
  return answer.value;
};

contextBridge.exposeInMainWorld('__TAURI__', {
  core: { invoke: call },
  window: { getCurrentWindow: () => ({ close: () => call('close') }) },
});
// The window has no title bar of its own: the page's tab strip is it.
contextBridge.exposeInMainWorld('__hausOverlay', true);
// A tab can be dragged off into a window of its own, and this may be such a window.
contextBridge.exposeInMainWorld('__hausWindows', true);
const torn = process.argv.find((arg) => arg.startsWith('--haus-tab='));
if (torn) contextBridge.exposeInMainWorld('__hausExtraWindow', JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(torn.slice('--haus-tab='.length)), (c) => c.charCodeAt(0)))));

// A press on an empty part of the strip (an element marked `data-tauri-drag-region` itself, not one inside it) moves the
// window; a second press zooms it.
window.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || !e.target?.hasAttribute?.('data-tauri-drag-region')) return;
  e.preventDefault();
  void call(e.detail === 2 ? 'toggle_zoom' : 'start_drag');
});
