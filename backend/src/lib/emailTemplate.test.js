import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import { IMAGE_FILES, MAX_LISTED, assetsOf, daysPhrase, esc, invitationEmail, pageInviteEmail, prettyDay, snippet, tasksAssignedEmail, tasksCount, tasksOverdueEmail, tasksPhrase, whenOf, whenSent } from './emailTemplate.js';

const APP = 'https://example.com/Haus/';
const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'public', 'mail');
const picture = (file) => `${assetsOf(APP)}/${file}`;

describe('small helpers', () => {
  it('escapes anything that could become markup', () => {
    expect(esc('<img src=x onerror="a()"> & \'q\'')).toBe('&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; &#39;q&#39;');
    expect(esc(undefined)).toBe('');
  });
  it('writes a day in Arabic', () => {
    expect(prettyDay('2026-11-12')).toBe('الخميس 12 نوفمبر');
    expect(prettyDay('soon')).toBe('soon');
  });
  it('says when a task is for', () => {
    expect(whenOf({ date: '2026-11-12', endDate: null })).toBe('الخميس 12 نوفمبر');
    expect(whenOf({ date: '2026-11-12', endDate: '2026-11-12' })).toBe('الخميس 12 نوفمبر');
    expect(whenOf({ date: '2026-11-12', endDate: '2026-11-14' })).toBe('من الخميس 12 نوفمبر لحد السبت 14 نوفمبر');
    expect(whenOf({ date: null, endDate: null })).toBeNull();
  });
  it('counts tasks the way Arabic does', () => {
    expect(tasksPhrase(1)).toBe('تاسك جديدة');
    expect(tasksPhrase(2)).toBe('تاسكتين جداد');
    expect(tasksPhrase(5)).toBe('5 تاسكات جديدة');
    expect(tasksPhrase(12)).toBe('12 تاسك جديدة');
  });
  it('writes a moment in Cairo time', () => {
    expect(whenSent('2026-11-10T09:05:00Z')).toBe('التلات 10 نوفمبر، 11:05 ص');
    expect(whenSent('2026-11-10T21:30:00Z')).toBe('التلات 10 نوفمبر، 11:30 م');
    expect(whenSent('not a time')).toBe('');
    expect(whenSent(undefined)).toBe('');
  });
  it('cuts a long note at a word', () => {
    expect(snippet('short')).toBe('short');
    const cut = snippet('word '.repeat(100), 50);
    expect(cut.endsWith('…')).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(51);
  });
});

describe('counting in Arabic', () => {
  it('days and tasks', () => {
    expect([1, 2, 3, 10, 11].map(daysPhrase)).toEqual(['يوم', 'يومين', '3 أيام', '10 أيام', '11 يوم']);
    expect([1, 2, 3, 11].map(tasksCount)).toEqual(['تاسك', 'تاسكتين', '3 تاسكات', '11 تاسك']);
  });
});

describe('tasksOverdueEmail', () => {
  const task = { title: 'Send the guide', date: '2026-11-10', endDate: '2026-11-11', priority: 'high' };
  it('says one task is late, by how much, and links to the app', () => {
    const mail = tasksOverdueEmail({ name: 'Sara', items: [{ task, projectName: 'Brand', late: 2 }], appUrl: APP });
    expect(mail.subject).toBe('فات ميعاد التاسك: Send the guide');
    expect(mail.html).toContain('Sara، فات ميعاد التاسك دي ولسه مخلصتش');
    expect(mail.html).toContain('يومين');
    expect(mail.html).toContain(picture('hero-overdue.jpg'));
    expect(mail.html).toContain(`href="${APP}"`);
    expect(mail.text).toContain('متأخرة يومين');
  });
  it('lists several in one mail, longest late first as given, and counts the rest', () => {
    const items = Array.from({ length: MAX_LISTED + 2 }, (_, i) => ({ task: { title: `Task ${i}`, date: '2026-11-10' }, projectName: null, late: 1 }));
    const mail = tasksOverdueEmail({ name: 'Sara', items, appUrl: APP });
    expect(mail.subject).toBe('فات ميعاد 10 تاسكات');
    expect(mail.html).toContain('و2 كمان');
  });
});

describe('the pictures', () => {
  it('are all in public/mail, which the site serves', () => {
    for (const file of IMAGE_FILES) expect(fs.existsSync(path.join(ASSETS, file)), file).toBe(true);
    for (const font of ['GeneralSans-500.ttf', 'GeneralSans-700.ttf', 'Thmanyah-400.woff2', 'Thmanyah-700.woff2', 'Thmanyah-900.woff2']) expect(fs.existsSync(path.join(ASSETS, 'fonts', font)), font).toBe(true);
  });
  it('are loaded from the app by address, whatever the slashes at the end', () => {
    expect(assetsOf('https://x.test/Haus/')).toBe('https://x.test/Haus/mail');
    expect(assetsOf('https://x.test/Haus')).toBe('https://x.test/Haus/mail');
  });
});

describe('invitationEmail', () => {
  const mail = invitationEmail({ inviter: 'حامد', name: 'Sara Ahmed', email: 'sara@example.com', appUrl: APP });
  it('is in Arabic, right to left, and says who invited', () => {
    expect(mail.subject).toBe('عزومة لهاوس من حامد');
    expect(mail.html).toContain('lang="ar" dir="rtl"');
    expect(mail.html).toContain('Sara، اتعزمت ضيف في هاوس من حامد');
  });
  it('links to the app, keeps the next step, and carries no sign-in line and no code', () => {
    expect(mail.html).toContain(`href="${APP}"`);
    expect(mail.html).toContain('بعدها هيوصلك من حامد كود دخول لمرة واحدة');
    expect(mail.html).not.toContain('sara@example.com');
    expect(mail.html).not.toContain('Google');
    expect(mail.text).not.toMatch(/\d{6,}/);
  });
  it('uses the hero, the lock and the black logo, loaded from the site, with nothing attached', () => {
    for (const file of ['hero-invitation.jpg', 'icon-lock.gif', 'logo-black.png']) expect(mail.html).toContain(`src="${picture(file)}"`);
    expect(mail.html).not.toContain('cid:');
    expect(Object.keys(mail).sort()).toEqual(['html', 'subject', 'text']);
  });
  it('sets its words as real text, in the app fonts with a system face behind them', () => {
    expect(mail.html).not.toContain('words-');
    expect(mail.html).toContain("font-family:'General Sans','Thmanyah','Geeza Pro'");
    expect(mail.html).toContain(`@font-face{font-family:'Thmanyah';font-weight:900;src:url('${assetsOf(APP)}/fonts/Thmanyah-900.woff2')`);
    expect(mail.html).toContain('alt="Haus"');
  });
  it('is dark, and has no row of dots', () => {
    expect(mail.html).toContain('color-scheme" content="dark"');
    expect(mail.html).not.toContain('px-on');
  });
  it('works without a name', () => {
    expect(invitationEmail({ inviter: 'حامد', email: 'a@b.co', appUrl: APP }).html).toContain('اتعزمت ضيف في هاوس من حامد');
  });
  it('never lets a name become markup', () => {
    const evil = invitationEmail({ inviter: 'حامد', name: '<script>alert(1)</script>', email: 'a@b.co', appUrl: APP });
    expect(evil.html).not.toContain('<script>alert');
    expect(evil.html).toContain('&lt;script&gt;');
  });
});

describe('pageInviteEmail', () => {
  const mail = pageInviteEmail({ inviter: 'حامد', title: 'البحث <b>', role: 'comment', appUrl: APP, pageId: 'nt_1', at: '2026-12-20T10:00:00Z' });

  it('says who shared which page, what may be done, and opens it straight', () => {
    expect(mail.subject).toBe('حامد شارك معاك صفحة «البحث <b>»');
    expect(mail.html).toContain('تقراها وتعلّق عليها');
    expect(mail.text).toContain(`${APP.replace(/\/+$/, '')}/#/shared/nt_1`);
  });

  it('never lets a title become markup', () => {
    expect(mail.html).not.toContain('البحث <b>');
    expect(mail.html).toContain('&lt;b&gt;');
  });
});

describe('tasksAssignedEmail', () => {
  const task = { title: 'Send the guide', description: 'With the new tokens.', date: '2026-11-12', endDate: '2026-11-14', priority: 'high' };
  it('gives one task its own box with the details', () => {
    const mail = tasksAssignedEmail({ giver: 'حامد', name: 'Sara', items: [{ task, projectName: 'Brand refresh' }], appUrl: APP });
    expect(mail.subject).toBe('تاسك جديدة: Send the guide');
    expect(mail.html).toContain('Brand refresh');
    expect(mail.html).toContain('من الخميس 12 نوفمبر لحد السبت 14 نوفمبر');
    expect(mail.html).toContain('عالية');
    expect(mail.html).toContain('With the new tokens.');
    expect(mail.html).toContain(picture('hero-task.jpg'));
    expect(mail.html).toContain(picture('icon-tasks.gif'));
    expect(mail.text).toContain('• Send the guide (Brand refresh)');
  });
  it('leaves out what a task does not have', () => {
    const mail = tasksAssignedEmail({ giver: 'حامد', name: 'Sara', items: [{ task: { title: 'Plain' }, projectName: null }], appUrl: APP });
    expect(mail.html).not.toContain('الأولوية');
    expect(mail.html).not.toContain('المشروع');
  });
  it('sends several as one email, and counts the ones it does not list', () => {
    const items = Array.from({ length: MAX_LISTED + 3 }, (_, i) => ({ task: { title: `Task ${i}` }, projectName: null }));
    const mail = tasksAssignedEmail({ giver: 'حامد', name: 'Sara', items, appUrl: APP });
    expect(mail.subject).toBe(`${items.length} تاسك جديدة من حامد`);
    expect(mail.html).toContain('و3 كمان');
    expect(mail.html).toContain(picture('hero-tasks.jpg'));
    expect(mail.html).toContain('Task 0');
    expect(mail.html).not.toContain(`Task ${MAX_LISTED}<`);
  });
  it('keeps a subject on one line and a title from becoming markup', () => {
    const mail = tasksAssignedEmail({ giver: 'حامد', items: [{ task: { title: 'Line one\r\nBcc: x@y.z <b>' }, projectName: null }], appUrl: APP });
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.html).not.toContain('<b>');
  });

  it('says when it was given, when told', () => {
    const mail = tasksAssignedEmail({ giver: 'حامد', name: 'Sara', items: [{ task, projectName: null }], appUrl: APP, at: '2026-11-10T09:05:00Z' });
    expect(mail.html).toContain('اتبعتت التلات 10 نوفمبر، 11:05 ص');
    expect(mail.text).toContain('اتبعتت التلات 10 نوفمبر، 11:05 ص');
    expect(tasksAssignedEmail({ giver: 'حامد', items: [{ task, projectName: null }], appUrl: APP }).html).not.toContain('اتبعتت');
  });
  it('tells Hamed when a guest who runs a project gave someone else a task', () => {
    const mail = tasksAssignedEmail({ giver: 'سارة', name: 'حامد', forName: 'عمر', items: [{ task, projectName: 'Brand' }], appUrl: APP, at: '2026-11-10T09:05:00Z' });
    expect(mail.subject).toBe('تاسك جديدة: Send the guide من سارة على عمر');
    expect(mail.html).toContain('تاسك جديدة من سارة على عمر');
    expect(mail.html).toContain(picture('hero-notice.jpg'));
  });
});
