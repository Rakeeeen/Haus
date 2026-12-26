// What Haus costs a weak computer, in full and running light (lib/performanceMode.ts): built for production against the
// local emulators and run in Chrome, without the graphics card (the nearest thing here to an old laptop) and with it.
// The number is CPU time of Chrome's own processes, as a share of one core of THIS machine; an old laptop is slower.
// Nothing counts frames inside the page (that would wake it on every frame).
//   firebase emulators:exec --only firestore,auth --project demo-haus "node scripts/audit/perf.mjs <out-dir>"
// Needs Java and Google Chrome, like the screen audit.

import path from 'node:path';
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { seed, OWNER_GOOGLE_TOKEN } from './seed.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, 'reports/perf-build'));
const PORT = 5198;
const SECONDS = 10;
const URL_HOME = `http://localhost:${PORT}/`;

process.env.VITE_HAUS_EMULATOR = '1';
await seed();
await build({ root: ROOT, logLevel: 'silent', build: { outDir: OUT, emptyOutDir: true } });
const server = await preview({ root: ROOT, logLevel: 'error', build: { outDir: OUT }, preview: { port: PORT, strictPort: true } });

async function open(browser, mode) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ar-EG', timezoneId: 'Africa/Cairo' });
  await ctx.addInitScript((choice) => {
    localStorage.setItem('haus_lang', 'ar');
    localStorage.setItem('haus_perf', choice);
    localStorage.setItem('biometric_cleared_at', String(Date.now()));
  }, mode);
  const page = await ctx.newPage();
  await page.goto(URL_HOME);
  await page.waitForFunction(() => 'hausEmulatorSignIn' in window, null, { timeout: 30000 });
  await page.evaluate((token) => window.hausEmulatorSignIn(token), OWNER_GOOGLE_TOKEN);
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(8000);
  return { ctx, page };
}

/** CPU seconds used so far by all of Chrome's processes. */
async function cpu(session) {
  const { processInfo } = await session.send('SystemInfo.getProcessInfo');
  return processInfo.reduce((sum, p) => sum + p.cpuTime, 0);
}

/** Share of one core used while `during` runs. */
async function measure(browser, during) {
  const session = await browser.newBrowserCDPSession();
  const before = await cpu(session);
  const start = Date.now();
  await during();
  const share = Math.round(((await cpu(session) - before) / ((Date.now() - start) / 1000)) * 100);
  await session.detach();
  return share;
}

const idle = (page) => () => page.waitForTimeout(SECONDS * 1000);
const moving = (page) => async () => {
  const end = Date.now() + SECONDS * 1000;
  for (let i = 0; Date.now() < end; i++) {
    await page.mouse.move(400 + Math.sin(i / 20) * 300, 380 + Math.cos(i / 27) * 200);
    await page.waitForTimeout(16);
  }
};
const scrolling = (page) => async () => {
  const end = Date.now() + SECONDS * 1000;
  for (let i = 0; Date.now() < end; i++) {
    await page.mouse.wheel(0, Math.floor(i / 40) % 2 ? -60 : 60);
    await page.waitForTimeout(33);
  }
};

const SCENARIOS = [
  { name: 'home, idle', run: idle },
  { name: 'home, pointer moving', run: moving },
  { name: 'settings open', modal: true, run: idle },
  { name: 'tasks, scrolling', url: '#/work/tasks', run: scrolling },
];

for (const gpu of [false, true]) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: gpu ? ['--use-angle=metal'] : ['--disable-gpu'] });
  console.log(gpu ? '\n## with a graphics card' : '\n## without a graphics card');
  for (const s of SCENARIOS) {
    const shares = {};
    for (const mode of ['full', 'light']) {
      const { ctx, page } = await open(browser, mode);
      if (s.url) { await page.goto(URL_HOME + s.url); await page.waitForTimeout(4000); }
      if (s.modal) {
        await page.keyboard.press('Meta+,');
        await page.locator('[role="dialog"]').waitFor({ timeout: 10000 });
        await page.waitForTimeout(2000);
      }
      shares[mode] = await measure(browser, s.run(page));
      await ctx.close();
    }
    console.log(s.name.padEnd(24), `full ${shares.full}%`.padEnd(12), `light ${shares.light}%`);
  }
  await browser.close();
}
await server.close();
