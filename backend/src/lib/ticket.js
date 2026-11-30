import path from 'path';
import { fileURLToPath } from 'url';
import { GlobalFonts, createCanvas } from '@napi-rs/canvas';

// The ticket picture under a Discord sentence: title on the left, a stub of details on the right.
// The same card the Bommy bot draws (discord-bot/src/ui/cards/ticket.js, dark with the quiet stub);
// a change to the look belongs in both.

const FONTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'fonts');
const FILES = [
  ['General Sans', 'GeneralSans-500.ttf'], ['General Sans', 'GeneralSans-700.ttf'],
  ['Thmanyah', 'Thmanyah-700.woff2'], ['Geist Mono', 'geist-mono-700.woff2'],
];
const COLORS = {
  card: '#000000', ink: '#EDEDED', purpleMark: '#9461F0', silverHigh: '#F6F6F6', silverLow: '#8E8E8E',
  border: 'rgba(237,237,237,0.14)', dash: 'rgba(237,237,237,0.30)', label: 'rgba(237,237,237,0.45)',
};
const WIDTH = 440;
const STUB = 144;
const PAD = 24;
const SCALE = 2;
const MIN_HEIGHT = 152;
const RADIUS = 16;
const TITLE = { size: 28, lineHeight: 32 };
const DETAIL_HEIGHT = 48;

const font = (size) => `700 ${size}px 'General Sans','Thmanyah'`;

let ready = false;
function registerFonts() {
  if (ready) return;
  for (const [family, file] of FILES) GlobalFonts.registerFromPath(path.join(FONTS, file), family);
  ready = true;
}

/** A single word wider than the box, cut into pieces that fit. */
function pieces(ctx, word, width) {
  const out = [''];
  for (const ch of word) {
    if (out.at(-1) && ctx.measureText(out.at(-1) + ch).width > width) out.push(ch);
    else out[out.length - 1] += ch;
  }
  return out;
}

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/).filter(Boolean).flatMap((w) => pieces(ctx, w, width))) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}

/** Digits in Geist Mono, words in General Sans. */
function fillMixed(ctx, text, x, y) {
  let cursor = x;
  for (const run of String(text).split(/([0-9%]+)/).filter(Boolean)) {
    ctx.font = `700 15px '${/^[0-9%]+$/.test(run) ? 'Geist Mono' : 'General Sans'}','Thmanyah'`;
    ctx.fillText(run, cursor, y);
    cursor += ctx.measureText(run).width;
  }
}

function drawTitle(ctx, lines, height) {
  const blockHeight = lines.length * TITLE.lineHeight;
  let y = (height - blockHeight) / 2;
  const silver = ctx.createLinearGradient(PAD, y, WIDTH - STUB, y + blockHeight);
  silver.addColorStop(0, COLORS.silverLow);
  silver.addColorStop(0.35, COLORS.silverHigh);
  silver.addColorStop(1, COLORS.silverLow);
  ctx.font = font(TITLE.size);
  ctx.fillStyle = silver;
  for (const line of lines) { ctx.fillText(line, PAD, y + TITLE.lineHeight / 2); y += TITLE.lineHeight; }
}

/** Each detail with its value broken into lines that fit the stub. */
function stubRows(ctx, details) {
  ctx.font = font(15);
  return details.map(([label, value]) => {
    const lines = wrap(ctx, value, STUB - 40);
    return { label, lines, height: DETAIL_HEIGHT + (lines.length - 1) * 20 };
  });
}

const stubHeight = (rows) => rows.reduce((sum, row) => sum + row.height, -8);

function drawStub(ctx, rows, height) {
  const x = WIDTH - STUB;
  ctx.strokeStyle = COLORS.dash;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x, 8);
  ctx.lineTo(x, height - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  let y = (height - stubHeight(rows)) / 2;
  rows.forEach(({ label, lines, height: rowHeight }, i) => {
    ctx.fillStyle = COLORS.label;
    ctx.font = font(10);
    ctx.letterSpacing = '2px';
    ctx.fillText(label.toUpperCase(), x + 16, y + 8);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = i === 0 ? COLORS.purpleMark : COLORS.ink;
    lines.forEach((line, n) => fillMixed(ctx, line, x + 16, y + 28 + n * 20));
    y += rowHeight;
  });
}

/** PNG (2x) of a ticket. `details` is a short list of [label, value]; with none there is no stub. */
export function ticketImage({ title, details = [] }) {
  registerFonts();
  const probe = createCanvas(1, 1).getContext('2d');
  probe.font = font(TITLE.size);
  const lines = wrap(probe, title.toUpperCase(), WIDTH - (details.length ? STUB : 0) - PAD * 2);
  const rows = stubRows(probe, details);
  const height = Math.max(MIN_HEIGHT, lines.length * TITLE.lineHeight + PAD * 2, stubHeight(rows) + PAD * 2);

  const canvas = createCanvas(WIDTH * SCALE, height * SCALE);
  const ctx = canvas.getContext('2d');
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'middle';
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, WIDTH - 1, height - 1, RADIUS);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  drawTitle(ctx, lines, height);
  if (rows.length) drawStub(ctx, rows, height);
  ctx.beginPath();
  ctx.roundRect(0.5, 0.5, WIDTH - 1, height - 1, RADIUS);
  ctx.strokeStyle = COLORS.border;
  ctx.stroke();
  return canvas.toBuffer('image/png');
}
