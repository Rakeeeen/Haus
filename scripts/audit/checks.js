// Runs INSIDE the page (passed to page.evaluate): what is measurably wrong on the screen as drawn.
// The ink of each text is measured with the canvas (the real glyph bounds of that string in that font), not guessed
// from the line box, which is how Arabic descenders are found where the box clips them.
/* eslint-disable */
// audit-disable-line fn-size — runs inside the page (page.evaluate): it has to be one self-contained function
export function auditPage() {
  const out = { clipped: [], truncated: [], offCentre: [], smallArabic: [], arabicTracking: [], offGrid: {}, sizes: {}, overflowX: 0 };
  const ctx = document.createElement('canvas').getContext('2d');
  const ARABIC = /[؀-ۿ]/;
  const path = (el) => {
    const parts = [];
    for (let e = el, i = 0; e && e !== document.body && i < 3; e = e.parentElement, i++) {
      let s = e.tagName.toLowerCase();
      const cls = [...e.classList].filter((c) => !c.includes(':') && !c.includes('[')).slice(0, 2);
      if (cls.length) s += '.' + cls.join('.');
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0;
  };
  const inkOf = (node, cs) => {
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(node.textContent.trim());
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    if (!rects.length) return null;
    // The text's line box holds the font's ascent above the baseline; the ink reaches its own ascent and descent.
    const first = rects[0], last = rects[rects.length - 1];
    const lineTop = (r) => r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2;
    return {
      top: lineTop(first) + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent,
      bottom: lineTop(last) + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent,
      lines: rects.length,
    };
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let node; (node = walker.nextNode()); ) {
    const text = node.textContent.trim();
    const el = node.parentElement;
    if (!text || !el || seen.has(el) || !shown(el) || el.closest('svg, script, style, [data-audit-skip]')) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const ar = ARABIC.test(text);
    const sample = text.slice(0, 40);
    const key = `${ar ? 'ar' : 'latin'} ${fs}px / ${cs.lineHeight} / ${cs.fontWeight}`;
    out.sizes[key] = (out.sizes[key] || 0) + 1;
    if (ar && fs < 14) out.smallArabic.push({ text: sample, size: fs, where: path(el) });
    if (ar && cs.letterSpacing !== 'normal' && parseFloat(cs.letterSpacing) !== 0) out.arabicTracking.push({ text: sample, spacing: cs.letterSpacing, where: path(el) });
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.truncated.push({ text: sample, where: path(el) });

    const ink = inkOf(node, cs);
    if (!ink) continue;
    // The nearest box that cuts off what overflows it: is any ink outside it?
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (!/hidden|clip/.test(acs.overflowY) && !/hidden|clip/.test(acs.overflowX)) continue;
      // A preview cut to N lines on purpose (line-clamp) is a truncation, not a fault, but only when it is cut: a
      // title that fits in its lines is measured like any other text, for ink its box cuts off.
      if (acs.webkitLineClamp && acs.webkitLineClamp !== 'none' && a.scrollHeight > a.clientHeight + 1) { out.truncated.push({ text: sample, where: path(a) }); break; }
      const r = a.getBoundingClientRect();
      const top = r.top + parseFloat(acs.borderTopWidth);
      const bottom = r.bottom - parseFloat(acs.borderBottomWidth);
      const below = ink.bottom - bottom, above = top - ink.top;
      if (below > 0.5 || above > 0.5) out.clipped.push({ text: sample, px: +Math.max(below, above).toFixed(1), edge: below > above ? 'bottom' : 'top', script: ar ? 'ar' : 'latin', where: path(a) });
      break;
    }
  }

  // A one-line control: is its text centred between the control's edges (within 1 px)?
  for (const c of document.querySelectorAll('button, [role="tab"], [role="button"], [role="menuitem"], [role="option"], a[class*="btn"], [class*="chip"]')) {
    if (!shown(c) || c.closest('[data-audit-skip]')) continue;
    const r = c.getBoundingClientRect();
    const ccs = getComputedStyle(c);
    const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    let best = null;
    for (let t; (t = tw.nextNode()); ) if (t.textContent.trim() && (!best || t.textContent.trim().length > best.textContent.trim().length)) best = t;
    if (!best) continue;
    const cs = getComputedStyle(best.parentElement);
    const fs = parseFloat(cs.fontSize);
    if (r.height > fs * 3.2) continue; // not a one-line control
    const ink = inkOf(best, cs);
    if (!ink || ink.lines > 1) continue;
    const boxMid = (r.top + parseFloat(ccs.borderTopWidth) + r.bottom - parseFloat(ccs.borderBottomWidth)) / 2;
    const off = (ink.top + ink.bottom) / 2 - boxMid;
    // Underlined tabs (ui/Tabs) keep their text above the line on purpose: reported apart, to compare Arabic with English.
    const kind = c.getAttribute('role') === 'tab' ? 'tab' : 'control';
    if (Math.abs(off) > 1 || kind === 'tab') out.offCentre.push({ kind, text: best.textContent.trim().slice(0, 30), px: +off.toFixed(1), script: ARABIC.test(best.textContent) ? 'ar' : 'latin', height: Math.round(r.height), where: path(c) });
  }

  // Spacing off the 4 px half-grid (the spec's grid is 8, with 4 for tight places).
  for (const el of document.body.querySelectorAll('*')) {
    if (!shown(el) || el.closest('svg')) continue;
    const cs = getComputedStyle(el);
    for (const prop of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
      const v = parseFloat(cs[prop]);
      if (!v || Number.isNaN(v) || Math.abs(v) % 4 === 0) continue;
      const k = `${prop.replace(/(Top|Right|Bottom|Left)$/, '')} ${+v.toFixed(2)}px`;
      out.offGrid[k] = (out.offGrid[k] || 0) + 1;
    }
  }
  out.overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
  return out;
}
