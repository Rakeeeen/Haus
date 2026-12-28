import { describe, expect, it } from 'vitest';
import { egyptHijriDay } from './hijri.js';

const header = (date) => `<div class="col-8 col-md-auto text-center date"> ${date} </div>`;
const answering = (body, status = 200) => async () => ({ ok: status === 200, status, text: async () => body });

describe("Dar al-Ifta's date", () => {
  it('reads the Hijri day from the date at the top of their page', async () => {
    expect(await egyptHijriDay(answering(header('الإثنين, 28 ديسمبر 2026 – \uFEFF19 رجب 1448 هـ')))).toBe(19);
    // As the page is really written: the dash as an entity, an invisible mark before the day, two spaces after the month.
    expect(await egyptHijriDay(answering(header('الأحد, 7 مارس 2027 &ndash; \uFEFF29 رمضان  1448 هـ')))).toBe(29);
  });

  it('is nothing when the site fails or says no date', async () => {
    expect(await egyptHijriDay(answering(header('28 ديسمبر 2026 – 19 رجب 1448 هـ'), 500))).toBeNull();
    expect(await egyptHijriDay(answering('<html><span class="date">30 ديسمبر 2025 م</span></html>'))).toBeNull();
  });
});
