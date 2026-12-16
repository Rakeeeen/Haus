# Haus design spec — draft 1 (Phase 0a)

Status: **D1–D9 approved by Hamed on 2026-12-15 (D1 changed to two faces).** Phase 1 (the foundation) is in the app:
D1, D2 (measured: 98/42, not the first guess of 85/40), D3's small roles (meta, control, reading), D5, D7. D6's mapping, D8,
D9 and the rest of D3 come with the shared components (Phase 2).
**Where it stands (2026-12-16):** phases 1–6 are in the app — foundation, shared components, the screens (Home's redesign
excepted), the copy (§5 applied to every string and to the emails, held by `constants/ar/voice.test.ts`), the emails in the same
voice, and these notes. The Discord bot and the PDF report stay in English on purpose: they are Hamed's own tools, and the PDF's
fonts can't shape Arabic.
The references are Thmanyah, Apple and Anthropic. From each we take the whole philosophy and design (how they think, their restraint,
hierarchy and voice), not only their Arabic. We take principles and measured numbers and never copy a layout. Arabic is the
design Haus is made in; English is derived from it.

## 1. What was measured (2026-12-15, in a browser, computed styles)

| | Thmanyah (thmanyah.com, an article) | Apple (apple.com/macbook-air) | Anthropic (anthropic.com, an article) |
|---|---|---|---|
| Families | One sans for the whole site (IBM Plex Sans Arabic); the Thmanyah faces only in the brand mark | One family (SF Pro) | Serif for reading and headings, sans for UI and data, mono for footnotes |
| Paper / ink | `#F6F4EE` / `#000`, body `#29292D` | `#FFF` / `#1D1D1F` | `#FAF9F5` / `#141413` |
| Greys | `#4D4D4D`, one more as alpha | `#6E6E73`, `#86868B` | `#5E5D59`, `#87867F` |
| Reading text | 18 / 32 (1.78), measure 700 px, paragraph gap 24 | 19–21 / 27–29 (1.4) | 16.4 / 25 (1.53), measure 613 px |
| Headings | h1 32/38 700; card titles 20/32 600; sections 24 600 | 600 at every size (64/68 … 19/23) | **Regular weight**: h2 32/40 400; h3 21/26 500 |
| Smallest text | 14 / 20 | 12 / 14 | 11–13 / 16–20 |
| Letter-spacing | `normal` everywhere | Depends on size: −0.009em at 64 px, +0.01em at 19–24 px | Sans +0.01em; serif normal |
| Hierarchy inside a line | Name bold black, connecting words ("في", "من") regular grey | Grey sentence with its key phrase in ink | Colour (ink / two greys), not weight |
| Accent | One orange, `#FA541C`, only on names and links | Blue only on links | None in the reading text |
| Controls | Header 72; nav items 8×12 padding, 43 tall; primary button 40 tall, padding 0 16, radius 8 | — | — |

## 2. The principles (what the three share, applied to Haus)

1. **Content first, chrome recedes** (Apple: deference). The numbers and words are the interface; borders, backgrounds and labels are quiet.
2. **Few type decisions, used strictly.** Apple: one headline weight. Anthropic: two families with clear jobs. Thmanyah: one family, 14 px floor.
3. **Hierarchy by size and colour before weight.** Anthropic's headings are regular weight. Thmanyah and Apple rank words inside one line by colour.
4. **Three inks, no more.** Every reference uses ink plus two greys. Haus uses five today (`ink`, `-soft`, `-mute`, `-faint`, `-faded`).
5. **One accent, for one job.** Thmanyah's orange marks only people and links. Haus's purple marks only action.
6. **Letter-spacing belongs to the script and the size**, never to a global rule. Arabic is a joined script: its tracking is always 0.
7. **Craft in the invisible details** (Apple): optical centring, a size-aware line height, a measure that suits reading.
8. **Calm, plain voice** (Anthropic), in polished Egyptian (see the memory note on the Arabic voice).

## 3. Haus today: the diagnosis

- **Arabic uses Thmanyah Serif Text for everything**, down to 10–12 px labels, chips and buttons. Those sizes are patched up to 12.5 / 14.5 px by an `!important` block at the end of `global.css`. A serif text face is made for reading, not for 12 px controls; Thmanyah itself sets its UI in a sans.
- **The font's box is wrong for Arabic.** Measured inside Thmanyah Serif Text and Thmanyah Sans:

  | Value | Measured |
  |---|---|
  | Font box: ascent | 1.00 em |
  | Font box: descent | 0.25 em |
  | Tall letters (ا ل ك ط) reach | 0.74 em |
  | Letter bodies (س م ن ه) reach | ≈ 0.43 em |
  | Descenders (ي ج ع ن ر) fall to | **−0.40 em** |

  As a result:
  - Descenders fall 0.15 em below the box, so they are clipped wherever `leading-none` or `overflow: hidden` is used.
  - Within its box the ink sits low, which breaks spacing and centring in fixed-height boxes (the big card, buttons, chips).
- **The full Thmanyah family is on Hamed's Mac** (`~/Library/Fonts`): Sans, Serif Text and Serif Display, five weights each. The app ships only Serif Text (as `.woff`, ≈78 KB a weight). Haus will use two of them: Sans and Serif Text (D1).

## 4. Proposed decisions (each needs a yes)

- **D1 as changed by Hamed on 2026-12-15 (after seeing Phase 1): Thmanyah Sans is used for almost everything, the notes
  included; Thmanyah Serif Text only for the big titles (`.text-silver`, `--font-display`), so it stays rare.** The text below
  is the first version, kept for the record.
- **D1. Two Thmanyah faces, each with one job — APPROVED 2026-12-15** (the Anthropic model of serif for reading and sans for UI,
  in Thmanyah's own type). Hamed: two faces only; a third is too much.
  - **Thmanyah Sans:** every control and small text (buttons, tabs, chips, labels, meta, tables), at 14–16 px.
  - **Thmanyah Serif Text** (the face Haus already uses): reading text (notes, descriptions, any sentence you read) at
    16–18 px or more, and also titles and the large figures, in its 700 weight.

  No Serif Display. The digits keep "Haus Digits" exactly as they are. The licence is fine for the web; Hamed confirmed it.
- **D2. Fix the metrics inside `@font-face`:** `ascent-override: 98%`, `descent-override: 42%`, `line-gap-override: 0%`, on both
  Thmanyah faces and the Haus Digits. Measured, not guessed: over the label of every control in the app, the ink of an Arabic
  label centres 0.28 em above the baseline (median; 0.24–0.33 between the quarters), in Sans and Serif alike; the hamza
  reaches 0.94 em and the tails 0.41 em below. So the box runs from 0.98 above to 0.42 below (1.40 em), centred at 0.28:
  flexbox centres the words, and a line of 1.4 holds every letter. The first guess, 85/40, centred at 0.225 and cut the
  hamza. What stays off-centre after this is the shape of the word itself (a word of tall letters like «لسه» sits high, one
  with a tail like «ضيف كوباية» low): no box fixes that, and no reference tries to. Chrome rounds the ascent and descent to
  whole pixels, so two close boxes can look the same at one size.
- **D3. Arabic type roles** (line heights on the 8 px grid):

  | Role | Size / line height | Face and weight | Basis |
  |---|---|---|---|
  | display | 40 / 48 | Serif Text 700 | |
  | title | 28 / 40 | Serif Text 700 | |
  | heading | 20 / 32 | Serif Text 700 | Thmanyah's card titles |
  | reading | 18 / 32 | Serif Text 400 | Thmanyah |
  | control | 16 / 24 | Sans 500 | |
  | meta | 14 / 24 | Sans 400; a name in 700 ink | Thmanyah's 14 px floor |

  English keeps its own values for the same roles.
- **D4. Arabic labels:** no caps, no tracking, no mono. A label is Sans 14 / 500 in the secondary ink. Emphasis comes from weight and colour inside the line, the way Thmanyah ranks names against connecting words.
- **D5. Weights:** Sans 400/500/700 and Serif Text 400/700. That makes five files, subset to Arabic plus punctuation and served as `.woff2`. No 300 and no 900.
- **D6. Three text inks:**
  - `ink`, for content;
  - `ink-2`, for supporting text;
  - `ink-3`, for meta and disabled.

  The current five map onto these three. Contrast is AA on both papers.
  **Done (Arabic, 2026-12-15):** soft and mute become one ink-2 — 74% of the ink in light (6.5:1 on the page), 66% in dark
  (7.6:1); faint becomes ink-3 — 62% light (4.5:1), 50% dark (4.7:1). Set on `html[lang='ar'] body` in global.css; the old
  per-class lift of faint (48%, 3.0:1) is gone. English keeps its four steps.
- **D7. Letter-spacing as a token per script and size.** Arabic is always 0. English follows Apple: slightly negative at display sizes, ≈ +0.01em at small sizes. The global `* { letter-spacing: 0 !important }` goes.
- **D8. Measure:** reading text is ≤ 680 px wide (Thmanyah 700, Anthropic 613); paragraphs are 24 px apart.
- **D9. Controls:** 40 px tall on desktop and 44 px on touch (Apple's minimum target). The text is centred optically, within ±1 px. The radius stays Haus's own, not copied.

## 5. Glossary: one word per concept (Phase 0a part 2)

Taken from all 677 strings in `src/constants/ar`. The spelling is already consistent: no ة/ه or hamza variants. Haus's
Egyptian tech words stay (تاسك، سبرنت، نوت), because that is how Hamed talks. What breaks the "one word" rule:

| Concept | Today | Rule |
|---|---|---|
| Note(s) | `النوتس` / `نوت`, but `ملاحظات` for the "Notes" field in Finance | **نوت / نوتس** for the Notes pages; **ملاحظات** only for a free-text field on a form |
| Delete / Clear / Remove | Delete → `امسح`, Clear → `امسح`, Remove → `شيل` | **امسح** destroys something; **فضّي** empties a field or a search; **شيل** takes something out of a list but keeps it (a member, a glass) |
| Done | `خلصت`, `خلّصتها`, `علّمها خلصت` | The button is **خلّصتها**; the state is **خلصت** |
| Due today | `ميعادها النهاردة`, `اللي على النهاردة`, `مطلوبة النهاردة` | **ميعادها النهاردة** everywhere (`{n} ميعادهم النهاردة`) |
| Past-tense toasts | "Removed a glass" → `شيل كوباية` (an imperative) | A toast says what happened, in the past: **اتشالت كوباية** |
| Buttons | Mostly imperatives (`احفظ`، `اقفل`، `ضيف`), but Cancel → `إلغاء` and Confirm → `تأكيد` are nouns **Decided 2026-12-15: every button is an imperative.** Cancel → **ألغي**, Confirm → **أكّد** |
| Add + a noun | "Add project" → `ضيف المشروع` (with "the"), "Add tasks" → `ضيف تاسكات` | No article on a new thing: **ضيف مشروع** |

Words that are already right and stay fixed:

- تركيز (Focus) and جلسة (session)
- راحة (break) and وقّف (pause)
- المية (Water) and كوباية (glass)
- الفلوس (Finance), المحفظة/المحافظ (bucket), الاشتراكات (Payit) and الرصيد (balance)
- الضيوف (guests), اعزم (invite) and العميل (client)
- دوّر (search), عدّل (edit) and احفظ (save)
- النهاردة (today) and بكرة (tomorrow)

## 6. Numbers, punctuation, dates, money

- **Digits:** they are stored as 0–9 and drawn as ٠–٩ by Haus Digits, which stays.
- **Separators: a bug.** Haus Digits covers only `0-9` and `%`. A comma or decimal point therefore falls back to the text face's Latin `,` and `.`, which is why Arabic shows `١ ,٢٠٠`.
  - Fix: add `,` and `.` to Haus Digits, drawn as the Arabic thousands mark `٬` and decimal mark `٫`.
  - The stored text doesn't change, which matches how the digits already work.
- **Punctuation:** in Arabic text use `،` `؛` `؟`. Quotes are `«»`; 3 strings already use them, and every quoted title should.
- **Money:** `‪1,200‬ ج.م`, isolated as today (`formatEGP`).
  - The unit is `ج.م` in tables and fields.
  - In a sentence, write **جنيه**: "فاضلك ٨٠٠ جنيه".
  - In the big figure, the unit is smaller and in `ink-2`, after the number.
- **Dates:** the day name is spoken (السبت، الحد…) and the months are Egyptian (يناير…ديسمبر). This is already the case; keep it.
- **Week:** it already starts on Saturday (`startOfWeek`, `DatePicker`); keep it.

## 7. Icons in RTL

Today each mirror is a class at the place of use (`rtl:-scale-x-100` in 7 places). Instead, it becomes a property of the icon
in `ui/icons.tsx`, so a new screen can't forget it.

- **Mirror:**
  - ArrowLeft (back)
  - ChevronRight (next / breadcrumb)
  - Login and LogOut
  - Undo2
  - the Dock's arrow
  - any "send" or "reply" arrow
- **Never mirror:**
  - Play and Pause, and anything else about media or time
  - clocks, the focus ring and RotateCcw (they turn the way a clock turns)
  - Search, Pencil, Trash, Camera, Plus, Close, Sun/Moon and Banknote
  - charts: time still runs from right to left on the axis, but the shape of each mark stays as drawn
  - the hand-drawn icons (they are pictures, not arrows)

## 8. Arabic and English in one line

- A Latin word or number inside Arabic is isolated (`<bdi>` or `⁦…⁩`), as `formatEGP` already does, so punctuation stays where it belongs.
- Names the app doesn't translate stay in Latin and are marked `data-latin`: email, product and brand names, file names, ⌘ shortcuts. Haus itself is written **هاوس** in Arabic UI text.
- A Latin fragment in an Arabic line takes the Arabic line's size and weight, not its own (no mono, no caps).
- The direction of user content is never assumed: notes, task titles and comments take `dir="auto"` per block, as the editor already does.

## 9. Decided while building (Phases 3–6)

- **Money in Arabic is «جنيه», never «ج.م».** Thmanyah draws the abbreviation's dot as a square, so «ج.م» read as «ج٠م».
  This replaces the `ج.م` in §6; separators stay `,` and `.` (`domain/finance/money.ts`).
- **A week in a chart on a phone is one letter a day** (س ح ن ث ر خ ج), as the iPhone's calendar does; the date picker's
  weekday row uses the same letters. A week always shows all seven days (`lib/charts.ts`, `weekTickInterval`).
- **The count is drawn, not typeset.** Latin counts are squares (`ui/pixelStyle.ts`); Arabic counts are Thmanyah's digits in an
  SVG (`ui/ArabicNumeral`), with stars where Latin has squares between count and goal. A change turns over as one soft wipe
  from the top, the squares' row-by-row turn made continuous; the drawing is anchored (`PixelCount` `align`) so a new width
  slides rather than jumps.
- **Toasts say what happened, verb first, in the past:** «اتضافت كوباية»، «اتمسحت محفظة». Under the undo bar's «اترجعت».
- **The app speaks as «إحنا»** when it reports on itself: «مقدرناش نقرا الرسالة دي», «بنحفظ…». Never «أنا», never «هاوس مش عارف».
- **Menus open on one spring** (`ui/menuStyle.ts` `MENU_SPRING`, ≈0.3 s, a hair of overshoot) and leave faster (`MENU_EXIT`).

