// Proves the audit's checks catch what they claim to: a page with known faults, measured. `node scripts/audit/selftest.mjs`
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { auditPage } from './checks.js';

const font = fs.readFileSync(new URL('../../src/assets/fonts/thmanyah-serif-400.woff2', import.meta.url)).toString('base64');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.setContent(`<html dir="rtl"><style>@font-face{font-family:T;src:url(data:font/woff2;base64,${font})} body{font-family:T;margin:0}</style>
<div id="clip" style="overflow:hidden;line-height:1;font-size:32px;width:300px">يجي عيني</div>
<div style="overflow:hidden;line-height:2;font-size:32px;width:300px">يجي عيني</div>
<button style="height:40px;font:16px/1 T;padding:0 16px;display:inline-flex;align-items:center">زوّد كوباية</button>
<button style="height:40px;font:16px/1 T;padding:0 16px;display:inline-flex;align-items:flex-start">مرتفع</button>`);
await page.evaluate(() => document.fonts.ready);
const r = await page.evaluate(auditPage);
await browser.close();

const expect = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) process.exitCode = 1; };
expect(r.clipped.length === 1 && r.clipped[0].text === 'يجي عيني', `a tight box clips Arabic descenders (${JSON.stringify(r.clipped)})`);
expect(r.offCentre.some((x) => x.text === 'مرتفع' && x.px < -5), `text pinned to the top is off-centre (${JSON.stringify(r.offCentre)})`);
console.log('centred-by-flex button:', JSON.stringify(r.offCentre.find((x) => x.text === 'زوّد كوباية') ?? 'within 1 px'));
