import type { FinanceBanks } from '@/domain/finance/types';

/** A movement of money, as a bank's text message reports it. */
export interface BankSms {
  bank: keyof FinanceBanks;
  type: 'deposit' | 'withdraw';
  amount: number;
  /** An instant (InstaPay) transfer: sending one costs a fee the message does not mention. */
  instant: boolean;
  /** The other side — a person or a shop, as the bank wrote it. */
  party?: string;
  /** The bank's reference. Both ends of a transfer between two accounts usually carry the same one. */
  ref?: string;
  /** What the bank says is left, when the message tells (card payments do). */
  balance?: number;
}

/** Arabic-Indic digits to Western ones, direction marks out, one space between words. */
const tidy = (text: string) => text
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/[‎‏‪-‮⁦-⁩]/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const NUMBER = '([\\d,]+(?:\\.\\d+)?)';
/** The wordings that move money, and where each keeps the amount and the other side. Anything else is not read. */
const WORDINGS: ReadonlyArray<{ type: BankSms['type']; instant: boolean; match: RegExp; amount: RegExp; party?: RegExp }> = [
  { type: 'deposit', instant: true, match: /إضافة تحويل لحظي/, amount: new RegExp(`بمبلغ ${NUMBER} ?جم`), party: /جم من (.+?) رقم مرجعي/ },
  { type: 'withdraw', instant: true, match: /تنفيذ تحويل لحظي/, amount: new RegExp(`بمبلغ ${NUMBER} ?جم`), party: /جم إلى (.+?) رقم مرجعي/ },
  // Card payments: National Bank's prepaid card, Banque Misr's in English and in Arabic.
  // National Bank writes the currency on either side of the amount: "EGP 40" and "40 EGP".
  { type: 'withdraw', instant: false, match: /تم خصم (?:EGP|[\d,.]+ ?EGP)/i, amount: new RegExp(`تم خصم (?:EGP ?)?${NUMBER}`, 'i'), party: /عند (.+?) يوم/ },
  { type: 'withdraw', instant: false, match: /Debited by EGP/i, amount: new RegExp(`Debited by EGP ?${NUMBER}`, 'i'), party: / at (.+?) on \d/i },
  { type: 'withdraw', instant: false, match: /تم خصم مبلغ/, amount: new RegExp(`تم خصم مبلغ ${NUMBER} ?جم`), party: /لدى (.+?) في تاريخ/ },
  // CIB's salary notice.
  { type: 'deposit', instant: false, match: /تم تحويل مبلغ .*من جهة العمل/, amount: new RegExp(`مبلغ EGP ?${NUMBER}`) },
];

/** Which of Haus's banks sent it: told by the number it asks you to call, or by the sender's name. */
function bankOf(text: string, sender: string): keyof FinanceBanks | null {
  if (/19888|BM card/i.test(text) || /misr/i.test(sender)) return 'bm';
  if (/19666|من جهة العمل/.test(text) || /^cib$/i.test(sender.trim())) return 'cib';
  if (!/19623/.test(text) && !/ahly/i.test(sender)) return null;
  // National Bank writes about two things: the prepaid (Meeza) card and the account.
  if (/مسبقة الدفع|المدفوعة مقدما/.test(text)) return 'ahly_meeza';
  return /حساب/.test(text) ? 'ahly_main' : null;
}

/** Tells one message from another, to notice the same one pasted twice (FNV-1a over the tidied text). */
export function smsKey(message: string): string {
  let hash = 0x811c9dc5;
  for (const char of tidy(message)) hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193) >>> 0;
  return hash.toString(36);
}

/**
 * Reads a bank's text message. Null for anything that moved no money (a refused payment, an advert, a notice) and for a
 * wording that is not known yet: a guess here would put a wrong figure in the books.
 */
export function readBankSms(message: string, sender = ''): BankSms | null {
  const text = tidy(message);
  if (/تم رفض|declined|rejected/i.test(text)) return null;
  const wording = WORDINGS.find((w) => w.match.test(text));
  const bank = bankOf(text, sender);
  if (!wording || !bank) return null;
  const amount = Number(wording.amount.exec(text)?.[1]?.replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const party = wording.party?.exec(text)?.[1]?.trim();
  const ref = /رقم مرجعي ([0-9a-z]+)/i.exec(text)?.[1];
  const left = /(?:المتاح|available now EGP) ?([\d,]+(?:\.\d+)?)/i.exec(text)?.[1];
  return {
    bank, type: wording.type, amount, instant: wording.instant,
    ...(party ? { party } : {}), ...(ref ? { ref } : {}), ...(left ? { balance: Number(left.replace(/,/g, '')) } : {}),
  };
}
