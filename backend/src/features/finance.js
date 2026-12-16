import { randomUUID } from 'crypto';
import { getDashboardValue, setDashboardValue } from '../lib/firestore.js';
import { instapayFee } from '../lib/fees.js';
import { formatEGP } from '../lib/format.js';
import { card, row, ButtonStyle } from '../lib/ui.js';
import { bucketNamesOf, futureFundOf } from './report/data.js';

// Kept in sync by hand with src/features/finance/components/visuals.tsx (BANK_LABELS) and
// src/features/finance/useFinance.ts (defaults).
const BANK_LABELS = { cib: 'CIB', ahly_main: 'Ahly Main', ahly_meeza: 'Ahly Meeza', bm: 'Banque Misr' };
const DEFAULT_BANKS = { cib: 0, ahly_main: 0, ahly_meeza: 0, bm: 0 };
const DEFAULT_BUCKETS = {};

// Hamed makes, renames and removes buckets in the app (`finance_bucket_list`). Their names, as last read: every screen that
// lists buckets reads them first, so the buttons and the amount form that follow them can check a bucket without waiting.
let bucketNames = bucketNamesOf(null);
async function readBucketNames() {
  bucketNames = bucketNamesOf(await getDashboardValue('finance_bucket_list', null));
  return bucketNames;
}
const bucketLabel = (key) => bucketNames[key] ?? key;

const cents = (n) => Math.round(n * 100) / 100;
const sum = (obj) => Object.values(obj).reduce((a, b) => a + (b || 0), 0);
const sumBuckets = (buckets) => Object.keys(bucketNames)
  .reduce((total, key) => total + (Number(buckets?.[key]) || 0), 0);

/** Platform-neutral readers — the Discord cards draw from these. */
export async function readFinanceSummary() {
  const [banks, buckets] = await Promise.all([
    getDashboardValue('finance_banks', DEFAULT_BANKS),
    getDashboardValue('finance_buckets', DEFAULT_BUCKETS),
    readBucketNames(),
  ]);
  return { banks, buckets, total: sum(banks), allocated: sumBuckets(buckets) };
}

export async function readBanks() {
  return getDashboardValue('finance_banks', DEFAULT_BANKS);
}

export async function readBucketsDetail() {
  const [buckets, , gold, goldPrices, thndr, thndrFlows] = await Promise.all([
    getDashboardValue('finance_buckets', DEFAULT_BUCKETS),
    readBucketNames(),
    getDashboardValue('finance_gold', []),
    getDashboardValue('gold_prices', null),
    getDashboardValue('finance_thndr', []),
    getDashboardValue('finance_thndr_flows', []),
  ]);
  // The Future bucket holds cash only; the fund as a whole also counts the gold and Thndr —
  // the same total the Finance screen shows beside it.
  return { buckets, future: futureFundOf({ buckets, gold, goldPrices, thndr, thndrFlows }) };
}

export async function buildHomeView() {
  const { total, allocated } = await readFinanceSummary();
  // Buckets are a virtual split of the same bank money, not money on top of
  // it — the real balance is the banks total; buckets just show how it's
  // allocated. Matches Finance.tsx, which shows these as two separate
  // figures and never adds them into one grand total.
  return {
    embeds: [card({
      domain: 'finance',
      headline: 'Real balance (banks) — buckets are how it\'s split, not extra money',
      big: formatEGP(total),
      rows: [['Allocated across buckets', formatEGP(allocated), true]],
    })],
    components: [row([
      { id: 'finance:banks', label: 'Banks', style: ButtonStyle.Primary },
      { id: 'finance:buckets', label: 'Buckets' },
      { id: 'bommy:home', label: 'Main Menu' },
    ])],
  };
}

export async function buildBanksView() {
  const banks = await readBanks();
  const keys = Object.keys(BANK_LABELS);
  return {
    embeds: [card({
      domain: 'finance',
      headline: 'Pick a bank to deposit or withdraw',
      rows: keys.map((k) => [BANK_LABELS[k], formatEGP(banks[k] || 0), true]),
    })],
    components: [
      row(keys.map((k) => ({ id: `finance:bank:${k}`, label: BANK_LABELS[k] }))),
      row([{ id: 'finance:home', label: 'Back' }]),
    ],
  };
}

export async function buildBankView(bankKey) {
  const banks = await readBanks();
  return {
    embeds: [card({
      domain: 'finance',
      headline: BANK_LABELS[bankKey],
      big: formatEGP(banks[bankKey] || 0),
    })],
    components: [row([
      { id: `finance:deposit:${bankKey}`, label: 'Deposit', style: ButtonStyle.Success },
      { id: `finance:withdraw:${bankKey}`, label: 'Withdraw', style: ButtonStyle.Danger },
      { id: 'finance:banks', label: 'Back' },
    ])],
  };
}

export async function buildBucketsView() {
  const { buckets, future } = await readBucketsDetail();
  const keys = Object.keys(bucketNames);
  return {
    embeds: [card({
      domain: 'finance',
      headline: "How the banks total is split — pick a bank first to move money in or out",
      rows: [
        ...keys.map((k) => [bucketLabel(k), formatEGP(buckets[k] || 0), true]),
        ['Future fund', `${formatEGP(Math.round(future.total))} · cash + gold + Thndr`, false],
      ],
    })],
    components: [row([{ id: 'finance:home', label: 'Back' }])],
  };
}

// A deposit/withdraw always moves real money in a bank — a bucket is just an
// optional tag on that same movement (same amount, both change together),
// never money by itself. Matches Finance.tsx's handleAddDeposit/handleWithdraw
// exactly, down to the Tawarru' special case below.
/** `noFee`: the withdrawal was cash or a card payment, so InstaPay's charge isn't taken with it. */
export async function buildBucketChoiceView(action, bankKey, noFee = false) {
  const keys = Object.keys(await readBucketNames());
  // Discord holds five buttons a row and five rows a message: four rows of buckets, then the row below.
  const rows = [];
  for (let i = 0; i < Math.min(keys.length, 20); i += 5) rows.push(keys.slice(i, i + 5));
  const verb = action === 'deposit' ? 'Deposit to' : 'Withdraw from';
  const flag = noFee ? ':nofee' : '';
  const out = action === 'withdraw';
  const feeNote = out ? ` · ${noFee ? 'no fee' : 'InstaPay fee included'}` : '';
  return {
    embeds: [card({
      domain: 'finance',
      headline: `${verb} ${BANK_LABELS[bankKey]} — tag it to a bucket? (optional)${feeNote}`,
    })],
    components: [
      ...rows.map((part) => row(part.map((k) => ({ id: `finance:amount:${action}:${bankKey}:${k}${flag}`, label: bucketLabel(k).slice(0, 80) })))),
      row([
        { id: `finance:amount:${action}:${bankKey}:none${flag}`, label: 'No Bucket', style: ButtonStyle.Secondary },
        ...(out ? [{ id: `finance:withdraw:${bankKey}${noFee ? '' : ':nofee'}`, label: noFee ? 'Add InstaPay Fee' : 'Cash / Card (no fee)' }] : []),
        { id: `finance:bank:${bankKey}`, label: 'Back' },
      ]),
    ],
  };
}

/**
 * @param {'deposit'|'withdraw'} type
 * @param {string|null} bucketKey
 * @returns {{ ok: true } | { ok: false, message: string }}
 */
export async function applyBankChange(bankKey, type, amount, bucketKey = null, { noFee = false } = {}) {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: 'Enter a positive number.' };
  }

  const fee = type === 'withdraw' && !noFee ? instapayFee(amount) : 0;
  const total = cents(amount + fee);
  const withFee = fee ? ` with the ${fee.toFixed(2)} fee` : '';

  const banks = await getDashboardValue('finance_banks', DEFAULT_BANKS);
  const currentBank = banks[bankKey] || 0;
  const nextBank = cents(type === 'deposit' ? currentBank + total : currentBank - total);
  if (nextBank < 0) {
    return { ok: false, message: `That would take ${BANK_LABELS[bankKey]} below zero${withFee} (balance: ${formatEGP(currentBank)}).` };
  }

  let buckets = null;
  let nextBucket = null;
  if (bucketKey) {
    await readBucketNames();
    buckets = await getDashboardValue('finance_buckets', DEFAULT_BUCKETS);
    const currentBucket = buckets[bucketKey] || 0;
    nextBucket = cents(type === 'deposit' ? currentBucket + total : currentBucket - total);
    if (nextBucket < 0) {
      return { ok: false, message: `That would take ${bucketLabel(bucketKey)} below zero${withFee} (balance: ${formatEGP(currentBucket)}).` };
    }
  }

  await setDashboardValue('finance_banks', { ...banks, [bankKey]: nextBank });
  if (bucketKey) await setDashboardValue('finance_buckets', { ...buckets, [bucketKey]: nextBucket });

  const logs = await getDashboardValue('finance_logs', []);
  await setDashboardValue('finance_logs', [
    {
      id: randomUUID(), type, amount: total, bank: BANK_LABELS[bankKey],
      ...(fee ? { fee } : {}),
      ...(bucketKey ? { bucket: bucketLabel(bucketKey) } : {}),
      mode: 'manual', timestamp: new Date().toISOString(),
    },
    ...(logs || []),
  ]);

  // Withdrawing from Tawarru' ("Urgent") always logs it as a debt you owe
  // yourself back — same rule Finance.tsx applies, so the two stay consistent.
  if (type === 'withdraw' && bucketKey === 'tawarr2') {
    const debts = await getDashboardValue('finance_debts', []);
    await setDashboardValue('finance_debts', [
      ...(debts || []),
      { id: randomUUID(), personName: 'Urgent', amount: total, type: 'owed_by_me' },
    ]);
  }

  return { ok: true };
}

export function isKnownBank(key) {
  return Object.prototype.hasOwnProperty.call(BANK_LABELS, key);
}

export function isKnownBucket(key) {
  return Object.prototype.hasOwnProperty.call(bucketNames, key);
}

export { BANK_LABELS, bucketLabel };
