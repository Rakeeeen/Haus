// A tab torn off into a window of its own: what the page hands over (checked here, it becomes that window's first tab),
// and where the new window stands.

/** The tab as domain/tabs keeps it, or null when it can't be one. */
function readTab(value) {
  const { id, entries, at, pinned } = value ?? {};
  const places = Array.isArray(entries) && entries.length > 0 && entries.length <= 50
    && entries.every((e) => typeof e === 'string' && e.startsWith('/') && e.length < 300);
  if (typeof id !== 'string' || !/^[a-z0-9]{1,20}$/i.test(id) || !places || !Number.isInteger(at) || at < 0 || at >= entries.length) return null;
  return { id, entries, at, ...(pinned ? { pinned: true } : {}) };
}

/** So that the drop is about where the new window's strip is, and the window is on that screen. */
function windowAt(drop, size, area) {
  const clamp = (value, low, high) => Math.round(Math.max(low, Math.min(value, Math.max(low, high))));
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  return {
    width, height,
    x: clamp(Number(drop?.x) - 220 || area.x, area.x, area.x + area.width - width),
    y: clamp(Number(drop?.y) - 28 || area.y, area.y, area.y + area.height - height),
  };
}

module.exports = { readTab, windowAt };
