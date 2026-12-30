// The screen audit: every screen of Haus, in Arabic and English, light and dark, on a desktop and a phone, taken from
// a local copy filled with test data. It saves a picture of each and measures what is wrong in it (scripts/audit/checks.js),
// then writes reports/screen-audit/report.md. Run with `npm run audit:screens` (it starts and stops the emulators itself).
//
// It never touches the real project: the app is built with VITE_HAUS_EMULATOR=1 (data/firebase.ts), which points it at
// the local emulators under the `demo-haus` project.

import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { seed, OWNER_GOOGLE_TOKEN, NOW } from './seed.mjs';
import { auditPage } from './checks.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'reports/screen-audit');
const PORT = 5199;

const SCREENS = [
  ['home', '/'], ['water', '/water'], ['focus', '/pomodoro'], ['finance', '/finance'], ['health', '/health'],
  ['work', '/work'], ['tasks', '/work/tasks'], ['projects', '/work/projects'], ['project', '/work/projects/p-hawlaha'],
  ['sprints', '/work/sprints'], ['notes', '/work/notes'], ['note', '/work/notes/n-1'], ['pages', '/work/pages'], ['page', '/work/pages/pg-1'], ['subpage', '/work/pages/pg-2'], ['page-empty', '/work/pages/pg-3'], ['activity', '/work/activity'],
];
/** Home's sections whose open card is worth its own picture (Time is the one Home opens on). */
const HERO_CARDS = ['water', 'tasks', 'pomodoro', 'finance', 'health', 'pages'];
/** Screens whose header tabs hold more of the page than the address says: each other tab gets its own picture. */
const TABBED = ['water', 'focus', 'finance', 'health'];
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const LANGS = ['ar', 'en'];
const THEMES = ['light', 'dark'];
const only = process.env.AUDIT_ONLY?.split(',');

process.env.VITE_HAUS_EMULATOR = '1';
console.log('seeding the emulators…', await seed());
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: PORT, strictPort: true } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

/** The whole page in one picture. Not `fullPage`: that stretches the window just before it shoots, and a screen that lays
 *  itself out by the window's height (home) starts its entrance again and was caught blank. The window is stretched first,
 *  left to settle, then shot, and put back. */
const shoot = async (page, file) => {
  const size = page.viewportSize();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > size.height) { await page.setViewportSize({ width: size.width, height }); await page.waitForTimeout(1500); }
  // Headless Chrome now and then shows only the page's texture layer at the instant it shoots (the page itself is drawn and
  // visible in the DOM): a picture that is all one tone is taken again, and named in the log if it stays that way.
  for (let attempt = 0; attempt < 4; attempt++) {
    const png = await page.screenshot({ path: file });
    if (!(await isBlank(page, png))) break;
    if (attempt === 3) console.warn(`blank picture: ${file}`);
    await page.waitForTimeout(1500);
  }
  if (height > size.height) { await page.setViewportSize(size); await page.waitForTimeout(300); }
};

/** Is the picture all one tone? Read in the page's own canvas, on a 64-pixel-wide copy. */
const isBlank = (page, png) => page.evaluate(async (b64) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 64; c.height = Math.max(1, Math.round((64 * img.height) / img.width));
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let sum = 0, sq = 0;
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += v; sq += v * v; }
  return Math.sqrt(sq / n - (sum / n) ** 2) < 6;
}, png.toString('base64'));

const settle = async (page) => {
  // Not 'networkidle': Firestore's long polling keeps the network busy for good. Data from the local emulator is quick.
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready);
  // The page is held see-through until its fonts are in (lib/holdForFonts.ts): wait for it to be let go and drawn.
  await page.waitForFunction(() => !document.documentElement.classList.contains('fonts-pending')
    && document.body.innerText.trim().length > 20, null, { timeout: 15000 }).catch(() => { /* a screen with little text is shot as it is */ });
  await page.waitForTimeout(2500);
};

async function context(device, lang, theme, signedIn) {
  const ctx = await browser.newContext({
    ...VIEWPORTS[device], locale: lang === 'ar' ? 'ar-EG' : 'en-US', timezoneId: 'Africa/Cairo',
    colorScheme: theme, reducedMotion: 'reduce',
  });
  // Only the date is moved to the fixed moment. A faked clock (`ctx.clock`) also takes over `performance.now`, which the
  // app's animations run on: they stopped half way and Home's cards were shot see-through.
  await ctx.addInitScript((offset) => {
    const Real = Date;
    globalThis.Date = class extends Real {
      constructor(...args) { if (args.length) super(...args); else super(Real.now() + offset); }
      static now() { return Real.now() + offset; }
    };
  }, new Date(NOW).getTime() - Date.now());
  await ctx.addInitScript(([l, t]) => {
    localStorage.setItem('haus_lang', l);
    localStorage.setItem('theme', t);
    localStorage.setItem('biometric_cleared_at', String(Date.now()));
  }, [lang, theme]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${PORT}/`);
  if (signedIn) {
    await page.waitForFunction(() => 'hausEmulatorSignIn' in window, null, { timeout: 30000 });
    await page.evaluate((token) => window.hausEmulatorSignIn(token), OWNER_GOOGLE_TOKEN);
    await page.waitForTimeout(1500);
    // Signing in resets the fingerprint on this page; a reload reads the "already confirmed" mark the init script sets.
    // (The screens are then reached by their #route, which doesn't reload.)
    await page.reload();
  }
  return { ctx, page, errors };
}

const results = [];
const variants = [];
for (const device of Object.keys(VIEWPORTS)) for (const lang of LANGS) for (const theme of THEMES) variants.push({ device, lang, theme });

for (const v of variants) {
  const dir = path.join(OUT, `${v.device}-${v.lang}-${v.theme}`);
  fs.mkdirSync(dir, { recursive: true });

  // Signed out: the sign-in screen.
  if (!only || only.includes('signin')) {
    const out = await context(v.device, v.lang, v.theme, false);
    await settle(out.page);
    results.push({ ...v, screen: 'signin', ...(await out.page.evaluate(auditPage)), errors: out.errors });
    await shoot(out.page, path.join(dir, 'signin.png'));
    await out.ctx.close();
  }

  const { ctx, page, errors } = await context(v.device, v.lang, v.theme, true);
  for (const [name, url] of SCREENS) {
    if (only && !only.includes(name)) continue;
    errors.length = 0;
    await page.goto(`http://localhost:${PORT}/#${url}`);
    await settle(page);
    // Measured first, at the window's own size: the picture stretches the window, and what animates its height back
    // afterwards (AutoHeight) would be measured half-way.
    results.push({ ...v, screen: name, ...(await page.evaluate(auditPage)), errors: [...errors] });
    await shoot(page, path.join(dir, `${name}.png`));
    process.stdout.write(`${v.device}-${v.lang}-${v.theme}/${name} `);
    // Finance hides every amount until its switch is thrown: the amounts are the page, so its tabs are measured shown.
    if (name === 'finance') {
      await page.locator('button:has(.metal-knob)').first().click();
      await page.waitForTimeout(800);
      results.push({ ...v, screen: 'finance-shown', ...(await page.evaluate(auditPage)), errors: [...errors] });
      await shoot(page, path.join(dir, 'finance-shown.png'));
    }
    if (TABBED.includes(name)) {
      const tabs = page.locator('[role="tablist"]').first().locator('[role="tab"]');
      const count = await tabs.count();
      for (let i = 1; i < count; i++) {
        errors.length = 0;
        await tabs.nth(i).click();
        await page.waitForTimeout(1500);
        results.push({ ...v, screen: `${name}-tab${i}`, ...(await page.evaluate(auditPage)), errors: [...errors] });
        await shoot(page, path.join(dir, `${name}-tab${i}.png`));
      }
    }
    // Home opens one section at a time as its card: one picture and measurement for each.
    if (name === 'home') {
      for (const card of HERO_CARDS) {
        const target = page.locator(`[data-section="${card}"]`).first();
        if (!(await target.count())) continue;
        errors.length = 0;
        await target.click();
        await page.waitForTimeout(1500);
        results.push({ ...v, screen: `home-${card}`, ...(await page.evaluate(auditPage)), errors: [...errors] });
        await shoot(page, path.join(dir, `home-${card}.png`));
      }
    }
  }
  await ctx.close();
  console.log();
}

await browser.close();
await server.close();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
const { writeReport } = await import('./report.mjs');
writeReport(results, OUT);
console.log(`done — ${results.length} screens, report in reports/screen-audit/report.md`);
