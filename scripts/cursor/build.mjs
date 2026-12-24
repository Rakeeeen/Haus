// Draws Haus's pointer into src/assets/cursor/: the pictures the system itself shows as the cursor (global.css).
// Run: node scripts/cursor/build.mjs
import path from 'node:path';
import { chromium } from 'playwright-core';

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), '../../src/assets/cursor');
/** The arrow on a 24-unit grid, drawn 28 px wide. */
const ARROW = 'M5.4 4.4L17.2 11.3L11.5 12.7L9.3 18.2L5.4 4.4Z';
const SIZE = 28;
/** The point it leans and squeezes about: by its tip, so the tip (the hot spot, `4 3` in global.css) hardly moves. */
const ORIGIN = { x: 0.19 * SIZE, y: 0.12 * SIZE };
/** The paper's edge and the ink body, in each theme (`--paper-dark` and `--ink` of global.css). */
const THEMES = { light: { edge: '#F2F2F2', ink: '#141413' }, dark: { edge: '#000000', ink: '#EDEDED' } };
const SHAPES = { arrow: 1, 'arrow-pressed': 0.84 };

const svg = ({ edge, ink }, scale) => `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
  <g transform="translate(${ORIGIN.x} ${ORIGIN.y}) rotate(10) translate(-2 -2) scale(${scale}) translate(${-ORIGIN.x} ${-ORIGIN.y})">
    <g transform="scale(${SIZE / 24})" stroke-linejoin="round">
      <path d="${ARROW}" fill="${edge}" stroke="${edge}" stroke-width="4.2"/>
      <path d="${ARROW}" fill="${ink}" stroke="${ink}" stroke-width="2.2"/>
    </g>
  </g>
</svg>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const density of [1, 2]) {
  const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: density });
  for (const [theme, colours] of Object.entries(THEMES)) {
    for (const [shape, scale] of Object.entries(SHAPES)) {
      await page.setContent(`<body style="margin:0">${svg(colours, scale)}</body>`);
      await page.screenshot({ path: path.join(OUT, `${shape}-${theme}${density === 2 ? '@2x' : ''}.png`), omitBackground: true });
    }
  }
  await page.close();
}
await browser.close();
console.log('wrote the pointer to src/assets/cursor/');
