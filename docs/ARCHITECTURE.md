# Haus — Architecture

Personal life-dashboard PWA (water, focus/Pomodoro, finance — the day's rhythm taken from the
real prayer times) for a single user. React + TypeScript + Vite, Firebase (Firestore + Auth),
deployed to GitHub Pages at `https://haus.rakeeeen.com/` (the router is a HashRouter, so Pages needs no rewrite rules). A Cloudflare Worker (`worker/`) sends the Slack messages and reads the calendar.

This document explains **how the code is organized and why**, so it stays this way
as it grows — whether the next change is made by Hamed, by Claude, or by any other
agent. Read this before adding a file, and see `CLAUDE.md` for the short version.

## The layers

```
src/
  app/        the shell — routing, providers, ErrorBoundary, top-level layout (Water, Focus and Finance
              are lazy routes: they load on first visit, which keeps them out of the first screen)
  data/       Firestore + sign-in + device-auth. The ONLY place that talks to Firebase (`data/auth.ts` is how
              the rest of the app signs in and out — never import `firebase/auth` elsewhere).
  shared/     React pieces more than one feature uses and that need data/ or domain/ (so they can't live in ui/)
  domain/     business rules as pure functions + types. No React, no Firestore, no DOM.
  features/   one folder per screen/capability — the React layer
  ui/         design-system primitives (Card, Button, Modal, …) — no business logic
  lib/        framework-agnostic helpers with no Haus rules baked in
  constants/  static data (the Focus week's seed, the salary in finance.json, …)
  styles/     global.css — design tokens live here (see "Design system" below)
  assets/     files the app imports and Vite fingerprints (the task-done sound; `scripts/` renders it)
```

**The dependency direction only ever points one way:**

```
app  →  features  →  ui
              ↓
           domain  ←  data
              ↑
             lib
```

- `domain/` never imports from `features/`, `ui/`, or `data/`. It's the one layer
  that's safe to read in isolation and safe to unit test without touching React.
- `data/` never imports from `features/`. Components ask `data/` for state; `data/`
  doesn't know which screen is asking.
- `features/<name>/` may import `domain/`, `data/`, `ui/`, and `lib/` — but never
  reaches into *another* feature's folder. If two features need the same thing,
  that thing belongs in `domain/`, `ui/`, or `lib/`, not borrowed from a sibling.
- `ui/` never imports `domain/` or `data/` — it only knows about props.

## Why this shape (in plain terms)

Before this refactor, everything lived in `components/` + `hooks/` grouped by *kind*
(all components together, all hooks together), and business logic — reset rollovers,
prayer-time math, deposit splitting — was written inline inside 1000+ line React
components, indistinguishable from rendering code and impossible to unit test.

Grouping by **feature** instead of by kind means opening `features/finance/` shows
everything about finance in one place. Pulling business rules into `domain/` as pure
functions means:
- they can be unit tested without rendering anything or touching Firestore
- they can't accidentally depend on render timing, refs, or effect order
- reading `domain/finance/subscriptions.ts` tells you the actual business rule
  without wading through JSX

## Rules

### 1. No business logic in components
If a computation doesn't need `useState`, a ref, or a DOM/Firestore call, it doesn't
belong inside a component or hook body. Extract it to `domain/<area>/`, write it as
a plain function, and give it a test. The component calls the function; it doesn't
recompute the rule inline. (See `domain/finance/subscriptions.ts` or
`domain/devotion/prayer.ts` for the pattern.)

### 2. Time-dependent logic takes `now` as a parameter
Never call `new Date()` inside a pure function. Take `now: Date = new Date()` as
the last parameter instead — the default preserves real behavior, and tests pass a
fixed date. Every function in `domain/` follows this.

### 3. Nothing outside `data/` imports `firebase/*`
If a feature needs Firestore-backed state, it uses `useFirebaseSync` (or a future
`data/` primitive) — never `doc()`/`onSnapshot()`/`getFirestore()` directly.

### 4. Imports use the `@/` alias, never `../../..`
`@/features/finance/useFinance`, not `../../hooks/useFinance`. This is what makes
moving a file safe: a file's own imports never break when *it* moves, only when
something *it imports* moves — and that's a greppable, mechanical fix.

### 5. One feature never reaches into another feature's folder
Cross-feature needs go through `domain/`, `ui/`, or `lib/`. If `features/water/`
needs something from `features/finance/`, that's a sign the thing should live in
`domain/` instead.

### 6. Split a file before it crosses ~300–400 lines
Pull out anything presentational and closure-free (icons, small display
components, constant tables) into `features/<name>/components/`. Pull out anything
computational into `domain/`. What's left should be mostly state wiring and JSX
composition. (`Home.tsx` and `Finance.tsx` are still catching up on this — see the
open items below.)

### 7. Name things by what they mean, not how they're stored
`focusMinutesThisWeek`, not `fmw`. `subMatchesFilter`, not `check2`. A reader
should understand a name without opening the function body.

### 8. Every pure function in `domain/` gets tests
Not exhaustive property-testing — a handful of cases that pin the real behavior
(the normal case, the boundary, the one weird edge the comments warn about). See
`domain/day.test.ts` for the shape: one `describe` per function, cases named after
what they prove.

## Where new things go

| Adding… | Goes in |
|---|---|
| A new screen/feature | `features/<name>/` — its own folder, own hook if it needs state wiring |
| A business rule (splitting, scheduling, eligibility, formatting specific to Haus) | `domain/<area>/<thing>.ts` + a test file next to it |
| A generic helper with no Haus-specific rule (date math, a fetch wrapper) | `lib/` |
| A reusable visual primitive used by 2+ features | `ui/` |
| Firestore-backed state | `data/useFirebaseSync` from inside a feature hook |
| A constant data table | `constants/` |

## Design system

Tokens (color, the aluminum textures, card and button shapes, motion, dark mode) live in
`src/styles/global.css` as CSS custom properties. `ui/` components consume those
tokens — they don't hardcode colors. When the visual design changes, it changes in `global.css` + `ui/`, and every
feature inherits it automatically instead of being edited screen by screen.

**Colour classes.** The runtime palette in `global.css` (`--ink`, `--paper`, `--paper-dark`,
`--bg`, `--sepia`, `--rust`, `--forest`, `--ink-faded`) is exposed to Tailwind through an
`@theme inline` block, so `text-ink/40`, `border-ink/10`, `bg-paper-dark`, `text-forest`…
all work and follow dark mode on their own. Add a new palette colour in both places
(the `:root` / `.dark-theme` variables, then the `@theme inline` line).

**Switchers.** `ui/Segmented.tsx` is a choice inside a form (a pill that slides, and pushes like a button row; a dialog
whose height it changes passes `tallest` to `AppModal` so the switch stays put). `ui/SearchField.tsx` is a list's search box. A list with nothing in it says so with `ui/EmptyLine`, a work screen's
buttons end at a `ui/SectionRule`, and a dialog's buttons sit in `ui/ModalActions`.
`ui/Tabs.tsx` is page-level navigation (plain labels, a sliding line
under the current one); `ui/FilterSelect.tsx` narrows a list or chart (a button
that opens a short list that scrolls inside itself; `FilterMulti` in the same file keeps several
choices at once). `ui/SelectMenu.tsx` is the same dropdown for a form field (never a native
`<select>`), and `ui/Avatar.tsx` is a person's round photo. Don't hand-roll a boxed segmented control again.

**Tooltips.** A hover hint is `data-tip="…"` on any element — never the native `title` attribute. One
`ui/TooltipLayer.tsx`, mounted once in `App`, draws it as a dark mono chip; it tracks the pointer's position
(not hover events), so it also works on disabled buttons.

**Language.** English or Egyptian Arabic, per device (`lib/lang.ts`, kept in `localStorage.haus_lang`); the header menu's language
button changes it and reloads the page, so a module-level constant may call `tr()`. A screen writes its English through
`tr('English line', { name })` (`lib/i18n.ts`); the Arabic is in `constants/ar/`, one file per area, and `tr` takes only keys that
have it, so a missing line fails the typecheck. A word with two meanings carries which after a bar (`'Open|verb'`); pools and
tables written whole in both languages use `byLang`. What is **stored** stays English (bank and bucket names, statuses, the
log's sentences, "Urgent") and is worded on screen (`trStored`, `domain/activityShown`). Arabic turns the page around: use
logical classes (`ms-`, `pe-`, `start-`), `rtl:-scale-x-100` on arrows, and `isRtl()`/`dirSign()` for movement made in
JavaScript (`--dir` for the CSS button push; `startMargin()`/`endMargin()` for an animated margin, since framer-motion gives
logical ones no unit). `lib/rtl.test.ts` and `lib/untranslated.test.ts` hold these rules.
The Arabic voice (polished Egyptian, one word per idea: docs/DESIGN-SPEC.md §5) is held by `constants/ar/voice.test.ts`,
which the Worker's Slack messages (`worker/src/messages.js`) follow too.

The Arabic page is built for Arabic, not turned round. **Numbers** stay 0-9 in the text and are *drawn* ٠-٩ by
`assets/fonts/thmanyah-digits-*` (copies of Thmanyah with its own ٠-٩ in the 0-9 slots, Hamed holds the license; made by
`scripts/fonts/arabic_digits.py`; `data-latin` opts a key or an
address out), so type that may arrive as ٠-٩ goes through `domain/digits.ts`. Faded ink is mixed with the paper, never see-through
(joined letters overlap and would show pale patches): the list is in `global.css`, and `var(--fade, transparent)` in our own rules.
`percent()` and `shownName()` (`lib/i18n.ts`) put the % on its side and write Hamed's name in Arabic. Where numbers are drawn and not set (the clocks, the glass count, the date tile) Arabic sets
Thmanyah's own ٠-٩ at their own widths where Latin lights squares, with eight-pointed stars for the clock's colon and the
count's climb (`ui/arabicNumerals.ts`, `ui/ArabicNumeral.tsx`). A counted thing is said in full with its own form (`domain/arabicCount.ts`: ساعة، ساعتين، ٣
ساعات), never "5س". Small type is a step larger and the faintest inks a step darker (the Arabic block in `global.css`).

**Theme.** `lib/theme.ts` owns it: the choice is light, dark or system (nothing saved means system, which follows the
Mac or phone live). `main.tsx` applies it before the first render (so every route starts in it), and `setThemeChoice()`
switches and saves; `ui/ThemeButton` is the one button that goes round the three.

**Water reminders** (`domain/waterReminder.ts`, sent by `app/WaterNotices`) go by the day's pace, not the hour: the glasses
are spread over the hours water can be drunk and he is asked only when behind; two glasses in an hour buy the next one, a
glass just drunk and a focus session are waited out, and after three unanswered they come half as often.

**Egypt's Hijri date** is the one Dar al-Ifta announces: `data/useHijriShift` asks the Worker's `GET /hijri` and keeps how
many days it stands from the calculated calendar; the date on Home and Ramadan's rules both move by it.

**Full or light.** `lib/performanceMode.ts` owns how hard Haus works on a device; the choice is Automatic, Full or Light
(Settings → Look), kept on that device only. The rule is pure (`domain/performance.ts`): Automatic runs light where there is
no graphics card to draw with, on an old Intel chip, on little memory and few cores, or where two timed looks
(`lib/frameSample.ts`) found frames late; Apple devices are never judged. A slow verdict holds for a month and only while the
hardware it was given on is the same. Light is `html[data-light]` for the styles and `useLight()` / `isLight()` /
`stillMotion()` for the code: no snow, no springs (`MotionConfig`, `ui/useStill.ts`), the line boil at half its
rate, clock hands that beat eight times a second (`ui/handEasing.ts`) and still water. **Full must stay exactly as Haus was**,
so anything added for light goes behind that switch. `scripts/audit/perf.mjs` measures what each costs.

**Icons** are all drawn in one hand (`scripts/illustrations`): the big ones into `src/ui/sketchIcons.data.ts` (two paper
tones and a line boil, `ui/Sketch.tsx`), the plain controls into `src/ui/plainIcons.data.ts` (ink only; `src/ui/icons.tsx`
turns them into components). `icons.tsx` also holds the three stroke constants for the drawings that are still SVG strokes.

A hand-drawn SVG that isn't generated by `scripts/illustrations/` still imports these same three constants
instead of hardcoding its own numbers. Genuine exceptions, with their own hand-tuned stroke unrelated to this
system: the Pomodoro focus ring (scales with its own size), the growth chart's lines (`ui/GrowthChart`), the
`MonthFingerprint` ray weight (encodes a data value, not a fixed style).

## Work: projects, tasks and comments

The work side (`features/work/`, routes `/work`, `/work/tasks`, `/work/projects`, `/work/sprints`, `/work/projects/:id`) is the Notion setup
Hamed ran his work from, now shared with guests project by project: **projects** (each for a client, with a status, priority, lead and date),
**tasks** (a title, status To do / Doing / Done / Dropped, priority, a date, a project, who it is for, tags, a description
and comments), **sprints** and notes. Notion's git field is left out.

- **Sprints** (`work_sprints`) belong to one project: a number, a name, a goal, seven days, a status (planned / running / done)
  and, once closed, what got done and what was learned. A task carries its `sprintId`; its backlog is the project's open tasks in
  no live sprint. One sprint of a project runs at a time. Closing moves the open tasks to the next sprint (made if needed) or
  back to the backlog. Focus time comes from `focus_task_time`, whose entries keep minutes per day so a sprint counts only its
  own days. The owner and a project's admin plan them; members read them (`viewerUids`, kept with the project's sharing). The
  rules are `domain/work/sprints.ts`, the writes `data/work/useSprintWrites.ts`, tests `rules-tests/sprints.rules.test.ts`.

- **Data.** Each project and task is its own Firestore document (`work_projects`, `work_tasks`, and a task's `comments`
  subcollection), listened to once by `WorkProvider` in `data/useWork.tsx` and read through `useWork()`. A project's
  **client** is in its own document (`work_projects_private`), so it can stay the owner's when projects are shared.
- **Rules of the work, as pure functions in `domain/work/`** (with tests): today's tasks and the other day filters, ordering,
  grouping by status, what moving a task to another column does (stamps `doneAt`), the month grid (the week starts on
  Saturday), a project's progress (finished over all, not counting dropped), grouping by client or status, and a project's
  span on the timeline. "Today" is the device's calendar day, as in Notion.
- **Screens.** Tasks as a board (cards are dragged between columns with `@dnd-kit`; touch works by pressing and holding),
  a table or a calendar; filters by day (Today follows the date by itself, or pick one), status, project and a search.
  Projects as cards (a column per client), a table grouped by status, or a timeline. The Home dock has a Tasks card
  (today's open tasks, with a tick to finish each).
- **Who sees and changes a note.** A note with a project is read by that project's members; one with no project, by its author alone
  (Hamed reads all). The readers are `viewerUids`, written onto the note from the project (`viewersOfNote`), kept right by Hamed's app
  when the members change (`staleNoteViewers`, in `setSharing` and by a heal pass on his notes screen) — notes from before sharing
  have none, so no guest reads them until then. A guest adds notes (`authorUid`, `authorName`), changes and deletes the ones they
  wrote, and changes someone else's only once its author (or Hamed) put them in `editorUids`; who may is `canEditNote` /
  `canDeleteNote` in `domain/work/notes.ts`, and `firestore.rules` enforces the same. A guest who can only read a note asks
  (`note_edit_requests/<noteId>_<uid>`, `authorKey` = the author's uid or `owner`); allowing adds them to `editorUids` and deletes
  the request (`NoteRequests` on the notes page). A guest reads the notes by `viewerUids array-contains` their uid (whole list,
  once a notes screen asks); Hamed's are read by their changes only. Tests: `rules-tests/notes.rules.test.ts`.
- **Notes** (`/work/notes`) are pages of Markdown in `work_notes`, each optionally about a project, listed by
  recency or by project and shown on a project's page. The page (`NoteEditor`, TipTap, loaded only when a note is opened) is
  Notion-like: "/" for blocks, the usual Markdown shortcuts, a small menu over selected text (no toolbar), and every line
  reads in the direction of its first letter (`lineDirection.ts`; an empty line takes the page's) so Arabic and English can
  follow each other. Markdown is what is stored (the imported notes too); a
  change is saved 800ms after typing stops, and when the page or tab is left. `domain/work/notes.ts` has the list rules.
- **Pages** (`/work/pages`, Hamed's only, a section of its own on Home: the page opened last, `data/useLastPage`) are Notion's pages: a title, Markdown
  text (the same `NoteEditor`) and pages inside pages, as deep as wanted, with the way back walking up through them. A page
  inside a page is a block of the text ("/" → Page; `pageLinkNode.tsx`), written `[Title](haus-page:<id>)` on a line of its
  own and shown with the page's current title; one whose block was taken out is listed under the text, never lost.
  Pages and notes share one frame (`DocFrame` + `DocHead`): every screen's margins and way back, a silver title typed straight
  into, and a "…" menu (project, full width or a column in the middle — `wide` on the document — and delete). A page's icon
  is one of Phosphor's filled set, stored as `ph:<name>` (`domain/work/pageIcons.ts`, with the Arabic search words in
  `constants/ar/iconWords.ts`); an older page's emoji is still shown. The set is `shared/work/pageIcons.data.json`,
  written by `node scripts/icons/page-icons.mjs` and fetched only when an icon is drawn (`pageIconSet.ts`).
  The blocks and marks Markdown has none of its own for are written as the HTML that means them
  (`features/work/components/editor/`, round trips tested in `markdown.test.ts`): a toggle or a heading that opens and closes
  `<details data-level="1-3"><summary>…`, a callout `<aside data-icon="ph:…">`, a highlight `<mark data-color="…">` (drawn as a
  highlighter pen, `colors.ts`) and coloured words `<span data-text-color="…">`. Whether a toggle stands open is kept on the
  device, not in the page. `> ` makes a toggle and `" ` a quote, as in Notion.
  The editor saves only a real change of the text: loading a page writes nothing. They are documents of
  `work_notes` with `kind: 'page'` and `parentId` (null at the top), so the notes' one changes-only listener reads them and the
  notes' rules already let Hamed write them — no new collection, no rules change; `useWorkLists` splits them off, so they never
  show among the notes. `domain/work/pages.ts` has the tree (children, the line above a page, everything inside one);
  `data/work/usePageWrites.ts` writes them (deleting a page deletes what is inside it, each with its marker). The save after
  typing stops is `features/work/useSaveWhenIdle.ts`, shared with the notes. The Haus MCP's `haus_notes` lists them with `kind`.
- **The page's editor** is split: `components/NoteEditor.tsx` makes it; `components/editor/` holds the blocks, marks and keys
  Haus adds to TipTap; `components/comments/` the comments' pieces; its look is `styles/noteEditor.css`, loaded with it.
  Markdown pasted as text becomes blocks (`editor/markdownPaste`); what Notion, Obsidian and GitHub write differently is
  turned into Haus's forms first (`domain/work/markdownDialects`). A toggle eases open and shut (`editor/toggleMotion`).
  A written block becomes another kind (`editor/turnInto`) from the grip beside it (`components/blocks/BlockHandle`) or the menu over a
  selection, which also links words (`domain/work/webLink`). Code reads the direction of its first letter and keeps 0-9.
  Anything placed by words on screen asks the browser's own range (`editor/textBox`), not `coordsAtPos`: WebKit answers that
  with an empty box at a right-to-left line's end.
  Blocks are also handled whole, a finder's way (`components/blocks`): a rectangle dragged from empty space picks them
  (`editor/blockPick`), and the picked ones — or one, by its grip — are dragged to another place (`domain/work/blockDrag`).
- **Sharing a page.** Hamed invites an e-mail to one page as reader, commenter or editor (`guests` / `guestEmails` on the
  page, written onto it and everything inside it: `data/work/usePageShare.ts`, `domain/work/pageShare.ts`). That person signs
  in with that Google e-mail, needs no code, and gets that page (its link is `/s/<code>`) and nothing else of Haus (`app/SharedArea.tsx`,
  `features/work/SharedPageView.tsx`); firestore.rules enforces it (`rules-tests/pageShare.rules.test.ts`). Nothing is
  e-mailed: Hamed copies the link and sends it. Arriving by that link, they start in Arabic (`lib/lang.ts`), and the page's "…" menu picks Arabic or English; the page's words don't change.
- **Comments** are on stretches of a page's words: each keeps the words and what stands before them (`domain/work/commentAnchor.ts`)
  in `work_notes/{page}/comments`, never a mark in the text, so a commenter needs no right to change the page. The editor washes
  those words and puts a bubble after them (`editor/commentLayer.ts`); comments whose words have changed are listed under the page.
- **Sharing with guests.** A project has `memberUids` (the guests on it) and `guestsSeeAll` (a member sees every task of it,
  or only their own). Each task carries `viewerUids` — the guests who may see it, from `viewersOf` in `domain/work/sharing.ts`
  — and `firestore.rules` lets a guest read a project they are a member of and a task that lists them, nothing else. A guest's
  queries ask for exactly that (`array-contains` their uid). A guest can add a task for themself (in a project they are on,
  or none) and change the tasks that are theirs, never a task's project, who it is for, or who may see it; they never see a
  project's client (it is in its own owner-only document). Changing a project's sharing rewrites its tasks' viewers
  (`setSharing`). A guest writes their own uid, name and photo to `guest_profiles/{uid}` when they sign in; Hamed's app joins
  these to the invitations by email, so he can pick them by name.

## Calendar blocks: when a task is done

Hamed's day is laid out in his calendar as named blocks. Haus shows each of a day's tasks with its block and puts them in
that order — for him only; the calendar itself is never shown.

- **Reading.** The Worker reads the calendar (`CALENDAR_ID`, a Worker secret) with a service account the calendar is shared
  with read-only ("See all event details"); the Google Calendar API is enabled on the Firebase project. Every minute it writes
  `dashboard/calendar_blocks` (`{ blocks, fetchedAt }`, yesterday to two weeks on), only when the blocks changed, plus once
  an hour (`worker/src/jobs.js`, `calendarBlocks.js`).
- **Linking.** `dashboard/block_links` holds `{ tasks: { id: { id, day, title } } }`, set in the task editor: a task is put in
  **one block of one day** (that calendar entry, since blocks with the same name are separate entries). The editor offers
  today's blocks, or those of the task's start day when it is ahead, each with its hours. An entry deleted and made again is
  still found when exactly one block that day has the name. Links older than 30 days are dropped. Nothing about blocks is
  stored on a task, because guests can read those.
- **Showing.** Rules in `domain/work/blocks.ts` (a block's day starts at 04:00). `shared/work/useDayBlocks` orders and marks a
  list of **one day** (`shared/work/BlockMark`: a small twelve-hour clock at the end of each row with the block marked on its
  face; while it runs the hand points at the time now; its words are the tooltip) (Home's Tasks card, the Tasks home and All tasks filtered to a day); lists of many days are left as they
  were. `data/useBlocks` is the only reader. The Tasks home says so when the calendar hasn't been read for three hours.

## Water's bowl and squared drawings

The day's water stands in an old drinking bowl (`shared/water/WaterBowl`): it fills with each glass up to the brim at the goal,
a pour sends a wave across it and the cursor stirs it. After Maghrib it looks the same, with a line saying water is closed
until Fajr. The bowl, its zigzag band and its small icon are hand-drawn (`bowlart`, `bowl` in `scripts/illustrations/shapes.py`, which
also gives where the water may stand and how wide the bowl is at each height). The physics is pure and tested
(`domain/waterSurface.ts`: a row of columns on springs, and the level by volume, so the narrow foot rises faster than the
belly); `useWaterWave` runs it and writes the outlines straight into the SVG. The icon (`BowlIcon`) is the same bowl small; the
Water page's week is seven of them.

**Fasting** (two switches under Water in the notification settings) turns the water day around: shut from Fajr to Maghrib, open
from Maghrib to Fajr, reminders following. "Fasting today" is a day's own answer; Ramadan applies by itself (the browser's Umm
al-Qura calendar) until switched off. `domain/waterDay.ts` is the one place that says whether water is open and which day a
glass counts for, and `data/useWaterTally.ts` is how every screen reads it. Nothing saved changes shape and the close-outs
are the same: a night's glasses go onto the fasted day in `hydration_history`, as a late glass does. The night before a fast
is open too.

Every square-grid drawing (clocks, digits, the date tile, `ui/PixelCount` for "n of 12") shares one look,
`ui/pixelStyle.ts`: sharp squares a tenth of a side apart. In Arabic the count is drawn in Thmanyah's digits instead
(`ui/ArabicNumeral`), and a change turns over as one soft wipe from the top (`TurningNumber`). `PixelCount`'s `align` is the
point that stays still while the number's width changes, so nothing jumps.

Home is composed from small files: `useHomeData` (with `useHomeWater`, `useHomeFocus`, …), `useHomeGreeting`, `HomeSections`,
`StripStack` and `HomeCardBody`.

**Home is strips on every screen** (`StripStack`): every section a strip, one open into its big card where it stands, sized
from the window (`stripSizes.ts`). A wide screen has each card's drawing at the side (`SideRail`, fixed in the window's
middle; the open card is scrolled level with it, the first to the page's top and the last to its foot; ↑ ↓ step through them,
Enter opens the open one's page) and opens with the Time card grown down to the window's foot; a narrow one gives every card
one height. A press answers at once; a second one soon after does the card's own thing (water logs a glass). A change of
cards is one curve for both strips and the scroll, with no spring past the mark (`stripMotion.SWAP`, `followScroll`); where the page rests is `useRestingScroll`, the grown card `useGrownCard`, the double
press `useDoublePress`; leaving a grown card by
scrolling is `grownWheel.ts`, which tells the rest of a flick from a new push (`flick.ts`). A strip's face is exactly as tall
as its strip at every frame (that is what keeps its words centred while it swells), and the open card's body is laid out at
its final height and uncovered.
Pages sit in `ui/PageFrame`.

## Health

Hamed's alone (`/health`, one of Home's sections, never a guest's). `domain/health/` holds the rules (tested): a day is the logical
one (04:00, as water), and its food is saved **a month to a value** (`dashboard/health_month_YYYY_MM`) beside
`health_foods`, `health_settings` and `health_done` (the days closed with "done logging": only those will count when
anything is worked out from the log). No rules change was needed, and Claude reads it all with `haus_records`.
His Lose It history (2024–2026) was brought in once, and there is no importer in the app.
The repository is public: no number of his belongs in the code.

The page is one picture and, under it, the part of it pressed. `features/health/components/stage/` draws the heart
(`scripts/illustrations/heart.py`, two drawings with the day's fill poured between them), its four vessels to food, sleep,
movement and water, and the figures under it; positions live in `stage/geometry.ts`. The beat is his rhythm
(`domain/health/pulse.ts`: the last minute of samples while they are under half an hour old, then what is usual for him at
that hour; `domain/health/ecg.ts` draws each beat as a monitor would, which is an illustration: the band gives no ECG): the heart scales as one box, the drops in the vessels change opacity and the trace slides, so
nothing is redrawn; all of it stops on a light device and with reduced motion. The day's fill is the plain mean of the four shares (`domain/health/body.ts`).
The watch's readings are `dashboard/health_watch`, written by the Worker from Google Health (`worker/src/health.js`):
what moves through the day every minute, what changes once a day (sleep, resting rate, HRV, skin temperature, workouts)
every quarter hour, and only when a figure changed.

Each organ is a drawn icon on its vessel's end, ringed with its share; a pulse band under the picture runs his rhythm (a
drawing of his rate, not an ECG signal). Every part below opens with how he stands as a sentence (`PanelHead`), then one
picture: sleep as the night picked over columns of the nights before, weeks as columns against a goal, weight with its axis. The
words for what is unusual come from `domain/health/reading.ts`; how he stands, the sentence under the heart's pointer,
from plain rules in `domain/health/advice.ts` (the hour, the day's figures, the calendar's sleep block and exams).

- **The food day** turns at Fajr (`domain/health/foodDay.ts`), fasted or not; sleep and steps keep the 04:00 day.
- **Goals** (calories, steps, sleep, weight) are written in Haus and changed where they are shown: Google's health API hands
  out none. His night for the sleep chart is from nine to the day's Fajr.
- **InBody** (and a pharmacy machine's body report) is read from a photo on the device (`tesseract.js`, loaded when asked):
  the photo is enlarged and read twice (and its header once in Persian, which reads Arabic digits, for the date), then `domain/health/inbody.ts` takes each figure by its name, or, where the names
  can't be read, by the figures agreeing with each other and his height. He checks them before saving. The picture leaves
  the device for nobody. The "grams of fat" figure is the watch's burn less the food written, over 7.7: an estimate.
- **Saved foods** can be put right or removed; what was already written keeps its calories. A **recipe** is a food with
  its ingredients (`domain/health/recipe.ts`); **the usual** of a meal is read off the last two months, nothing saved
  (`meals.ts`). Weighings and the waist (`health_waist`) are written in the Body part.
- **The advisor** part (`domain/health/coach`, tested rules, no model): the last seven days scored against his goals
  (`report.ts`), at most three measurable things to do today and whether yesterday's were done (`plan.ts`, worked out from
  the days before, nothing stored), and what short nights cost him (`patterns.ts`). With them: recovery (`recovery.ts`), the
  burn from closed days and weighings (`energy.ts`) and a step goal that moves only when he presses it (`stepGoal.ts`).
- **The motion is one frame loop** (`ui/useBeatClock`), not CSS animations: in the Mac app a CSS animation dropped to about
  30 frames a second (holes of 100 ms) whenever the page also drew for a scroll or a hover; the same movement made by script
  held 100–150 with none. It runs only while on screen. Nothing inside an SVG is moved, and the drops in the vessels are six
  drawings, not one element each.

## Claude can read Haus (MCP)

`mcp/` (its own package) is a Model Context Protocol server over standard input/output: Claude on this Mac starts
`node mcp/src/server.js`, which reads Firestore with the service account in `mcp/serviceAccountKey.json` (not in git). **It only reads** (no write function is
imported), opens no port, keeps each list for a minute, and has no tool that opens the sign-in collections. The protocol is
written by hand (`protocol.js`) — there is no SDK dependency. Its day, block and task rules (`view.js`) mirror
`src/domain/work/` — change both together. Add it to Claude Desktop's `claude_desktop_config.json`:

```json
{ "mcpServers": { "haus": { "command": "/opt/homebrew/bin/node", "args": ["<this folder>/mcp/src/server.js"] } } }
```

**Online, for claude.ai and the phone:** `http.js` answers the same tools over HTTPS at `https://haus-mcp.vercel.app/mcp`
(Vercel project `haus-mcp`; Claude's "Add custom connector", sign-in `API key`). Every request needs the access key
(`MCP_ACCESS_KEY`), checked before anything is read, and its Firebase key has the role **Cloud Datastore Viewer** only:
never give it the admin key. Stored keys (`sms_key`) are never shown by any tool. It is not deployed by a push:
`node mcp/scripts/online.js` builds `mcp/.deploy/` and uploads it — run it after changing anything it
lists in `FILES`. Its clock is set to Cairo (`cairo.js`), since the server's is UTC.

**InstaPay fee.** A withdrawal takes InstaPay's charge (0.1%, min 0.50, max 20 EGP; receiving is free) from the same
bank and bucket, unless "No fee" (cash or card) is picked. The tariff is in `constants/finance.json`; the rule is
`domain/finance/fees.ts`. A log's `amount` is everything that left the bank, `fee` the part of it InstaPay took.
`mcp/src/report.js` mirrors rules of `src/domain/`: change both (`mcp/src/parity.test.js`).

## Access: the owner and invited guests

Signing in with Google is not enough to get in. There are two kinds of people:

- **The owner** (Hamed): one fixed Firebase uid (`constants/owner.ts`; `firestore.rules` names the same one).
- **A guest**: a Google account the owner invited — a document in `members/{lower-case email}` with `active: true`.
  The owner manages them in the settings ("Guests", `features/settings/components/GuestsSection.tsx`; data side in
  `data/useMembers.ts`). Anyone else who signs in sees "Not invited" (`features/auth/NoAccess.tsx`) and nothing is loaded.

`domain/access.ts` decides the role (`roleOf`) and the name a guest is greeted by (`firstNameOf`, the first word of their
Google name). `AuthProvider` resolves it, then sets the **data scope** (`data/dataScope.ts`) before any screen that reads
values is shown, and shows a fresh tree whenever the person changes. The scope decides where `useFirebaseSync` keeps a
value: the owner's stay in `dashboard/{key}` (exactly as before, so the bots still read them); a guest's go in
`users/{uid}/data/{key}`, with their localStorage keys prefixed. A guest sees Water, Focus and Time — no Finance (the route
isn't even registered for them). Screens receive who is looking as a `viewer` prop (a feature never imports another).

**Fingerprint for the owner, a code for a guest.** Touch ID is Hamed's alone. It holds while Haus is used and lapses after an hour of leaving it alone
(`features/auth/useIdleLock`): judged at the next touch, not on a timer, so reminders keep coming until then. An invited guest signs in with Google and
sees `GuestCodeGate`: it asks (`guest_requests/{uid}`), Hamed's screen (`GuestCodeBanner`, owner only) answers with a
one-time 8-digit code in `guest_codes/{uid}` — a document only he can read — shown for five minutes, and he tells it to the
guest. The guest types it; `firestore.rules` itself compares it to the stored code (a rule can read a document the
requester can't) and only then lets the guest create `guest_approvals/{uid}`. From then on every guest rule requires that
approval (`isApprovedGuest`), valid 90 days (`GUEST_APPROVAL_DAYS` in `domain/access.ts` and the rules — change both).
Switching a guest off in the Guests list cuts them off at once. `AuthProvider` exposes this as `approved`.

**`firestore.rules` is the real lock; the screens only follow it.** Everything is denied unless a rule allows it: the owner
reads and writes `dashboard/*`, the work collections, his fingerprint record and device code; an approved guest only their own
`users/{uid}/data/*`; only the owner reads or writes `members`. Publish with `node mcp/scripts/deploy-rules.js` (the service account in `mcp/`; the ruleset it
replaces is remembered, `--rollback` puts it back). The rules are tested in `rules-tests/` against the Firestore emulator (needs Java: `brew install openjdk`, then
`npm run test:rules`; it is not part of `test:run`). Add a case there with each new collection or rule. The guest's code is compared by
the rules to `guest_codes/{uid}`, so that document must stay until it expires: Hamed's banner only *hides* a card, never deletes the code.

## Project admins

A project can have **admins**: members Hamed picks (`Project.adminUids`, a subset of `memberUids`, the guests he picks as the project's Lead in its form — several can lead, and a guest who leads is put on the project and made an admin). An admin
runs the project with him: they see every task of it (`viewersOf` lists them), add and change its tasks, give them to the other members
or to Hamed, delete them, and change the project's name, status, priority and dates — never who is on it, who the admins are, or its
client. `firestore.rules` enforces it (`adminMayAddTask`, `adminMayEditTask`, and `viewersFor`, which must agree with `viewersOf`), and
only for a task that is in that project alone. A guest cannot read the guest list, so Hamed's app writes each member's name and photo
onto the project (`memberProfiles`) when he shares it; that is also how a guest names who a task is for. A change by an admin is stamped
`updatedByUid`; Hamed's own writes reset it to null.

Who is told about a task, and when it is late, is the Worker's business ("The Worker", below).

**Everyone's picture** is the one from their Google account; nothing is uploaded.

## The website holds no secrets

Everything compiled into the site is public, so nothing secret is a `VITE_` variable. What needs a secret (the Slack token,
the service account) lives in the Worker: the app asks it, with the signed-in person's token, and it acts. The one key the
site does still carry is the gold API's (`VITE_GOLD_API_KEY`), because the app is what fetches gold prices — see below.

## Gold prices

The web app is the only thing that calls the gold API. `app/GoldPriceRefresher.tsx` (mounted once, next to
`DailyResetManager`) checks whether a Fajr or Maghrib has passed since the last fetch
(`domain/finance/goldRefresh.ts`) and, if so, fetches once and stores the prices in Firestore (`gold_prices`).
Everything else only reads that document — the Finance screens through `useGoldPrices` — so the prices stay put between refreshes and the API sees two calls a day. A refresh
missed because the app was closed happens the next time it is open.

## Testing & commands

```
npm run dev        # local dev server
npm run build       # production build — esbuild, so it catches resolution errors
                     # but not type errors
npm run typecheck    # tsc --noEmit (strict + no unused locals/params) — keep it at 0
npm test             # vitest, watch mode
npm run test:run     # vitest, single run — use this one in CI / before committing
```

There is no React-rendering test setup yet (no Testing Library). `domain/` tests run
in plain Node (`environment: 'node'` in `vite.config.ts`) because none of that code
touches the DOM. Add `@testing-library/react` + a `jsdom` environment only when a
`features/` hook or component genuinely needs a rendered test — don't add it
speculatively.

## Open items (known, deliberately deferred)

- `Home.tsx` (~970 lines) still mixes state wiring, modals and JSX composition in one file. Its
  presentational, closure-free pieces are split out (`features/home/components/`); splitting the stateful
  parts further is higher-risk and is best done alongside a visual change rather than as a separate pass.
  (Finance is already split into one component per tab.)

## Tasks in several projects, dates and drafts

- A task has `projectIds` (every project it is in) and `projectId` (always the first — what older code reads).
  `normalizeTask` fills one from the other. Who may see it (`viewerUids`) is the **union** of what each of its projects
  allows (`viewersOf` in `domain/work/sharing.ts`), recomputed when its projects, its assignee or a project's sharing
  change. A guest only ever learns the names of projects they are a member of (they can read no other), so a task shared
  into a second project does not reveal that project's name to them.
- **Guests cannot put a task in several projects**: `firestore.rules` lets a guest write `projectId` but not `projectIds`,
  so `useWork.addTask` leaves `projectIds` off a guest's write. Likewise `endDate` is only sent when set.
- A task or project has a start (`date`) and an end (`endDate`). A task covers every day from start to end, so it shows
  under "Today" while today is inside it and is overdue only after its last day (`coversDay`, `lastDayOf`, `isOverdue`).
- `lib/draftMemory.ts` keeps an unsaved **new** task or project in localStorage for ten minutes, and the form offers it
  again ("Picked up where you left off" / "Start over").
- Dropdowns (`SelectMenu`, `SelectMulti` in `ui/SelectMenu.tsx`, which open below their field, as tall as the room there: `ui/listPlace.ts`) are found by typing in the field itself; a long
  `FilterSelect`/`FilterMulti` gets a search box.

## One sound, no scrollbars, cards that ease

- **The sound.** The only one in the system is the chime a finished task makes: `lib/sound.ts` plays
  `assets/sounds/task-done.wav`, called from `useWork.updateTask` when a task's status becomes `done` (so the tick, a drag
  to Done, the editor and the Home card all make it). The file is rendered by `scripts/sound/build_task_done.py` (pure
  Python; its header explains each choice and every number can be tuned). `localStorage.haus_sound = 'off'` silences it.
  (The focus timer has no sounds; they were tried and removed.) A notification has its own (see Notifications).
- **The audio sleeps between sounds** (`lib/sound.ts`): the `AudioContext` is suspended 10 s after a sound and resumed for
  the next. Left running it held the Mac and the headset awake, and when WebKit froze the Mac app's hidden page under it,
  it came back with a dead link to the speakers: silence until a restart.
- **No scrollbars.** `global.css` hides every scrollbar (`*`); everything still scrolls. Don't add a custom one.
- **Cards ease to their height.** Content that grows or shrinks (a filtered list, a column gaining a card) is wrapped in
  `ui/AutoHeight`, which animates the height on the system's spring instead of jumping. It clips, so popovers go outside it.

## A task for several people, and whose tasks to show

- A task has `assigneeUids`: everyone it is for, Hamed as `OWNER_KEY` ('owner') and guests by uid. `assigneeUid`/`assignee`
  stay as the first of them (older code reads those). `normalizeTask` fills the list for older tasks (their guest,
  or Hamed). A guest the task is for sees it (`viewersOf`) and may change it (`isMineAsGuest`; `firestore.rules` checks
  `assigneeUids` too). Only Hamed writes `assigneeUids`; a guest's own task is just for them.
- **Remembered choices go with the account** (`data/usePreference.ts`, `domain/preferences.ts`): a list's filters and
  view (Tasks, Projects, the Tasks hub, Notes, Activity), the report period of Water, Focus and Finance's logs, whose tasks
  to show. All of them are one synced value, `preferences` (the person's own `dashboard/` or guest area): one listener,
  one write per change. What a browser had kept by itself (localStorage, same names) is carried over once and dropped.
  Device-only on purpose: the theme, the sound, a carousel's page, `useProjectUse` (written on every project opened).
- **Whose tasks to show** — "Mine" or "Everyone" (what the viewer can see) — is a remembered choice, `data/useWhoseTasks`,
  applied through `filterTasks({ forMe })`. The Tasks home and the Tasks card on Home (and its "due today" count) share one
  (`work_whose`); the All tasks page keeps its own (`work_tasks_whose`), so a choice made on one is not heard on the other.
  The Tasks home's Status filter (`data/useHubTaskStatuses`) is followed by the Tasks card on Home too, so it lists the
  statuses chosen there (`homeStatuses`: To do and Doing while none is chosen, On hold and the finished ones only when asked). Its dots
  and its "old task" follow the same statuses (`taskProgress` / `oldestCarried` take them).

## Speed, and what was removed

- **Loading.** The big libraries (Firebase, framer-motion, React) are separate files (`vite.config.ts` `manualChunks`), so they
  are cached between deploys and parsed side by side; The notes editor (TipTap) and the page icons load only when something
  needs them. The two fonts the system uses (General Sans, Geist Mono) are `<link>`ed in `index.html` — not `@import`ed from the
  CSS, which made the page wait for the CSS before it even asked for them. Fonts nothing used (Inter, DM Sans, Playfair,
  Scheherazade) and Firebase Analytics are gone.
- **Rendering.** Home's clock state (`now`) changes only when the minute turns or five seconds pass, not every second:
  Home is large, and a render a second was felt. A popover that closes on an outside click or Escape uses `ui/useDismiss`.
- **Shared, not copied.** Finishing or moving a task goes through `useWork().setTaskStatus` / `toggleTaskDone` (permission
  check and stamps in one place); a row of choice buttons is `ui/Form`'s `ChooseRow`.

## Share links

A page's link is `haus.rakeeeen.com/s/<code>` (`shareCode` in `domain/work/pageShare.ts`: six characters worked out from the
page id, nothing stored). GitHub Pages has no such file, so `public/404.html` turns it into `/#/s/<code>`; the app finds the
page by its code (`app/SharedLinks.tsx` for Hamed, `SharedPageView` for someone invited). The older `#/shared/<id>` still works.

## The Worker (`worker/`, not deployed yet)

A Cloudflare Worker (free plan) does what needs no computer of Hamed's: Slack messages for a new or changed task (the app
calls `POST /task` with the person's ID token — `data/slackRelay.ts`, off until `VITE_WORKER_URL` is set), a line in the
updates channel, late tasks at 9, and the calendar blocks every minute. Its rules are plain modules tested from the root
(`jobs.js`, `messages.js`, `taskRules.js`, `calendarBlocks.js`). Setting it up is in `worker/README.md`. Until it is
deployed, nothing messages anyone and the calendar blocks are not refreshed (the Mac bot that did it is gone).

## Notifications

While Haus is open (the Mac app counts, even with its window closed), `app/Notifier.tsx` watches the live data and the rules in
`domain/notices.ts` (tested) decide what is news: a task given to you or changed by someone else, the focus timer, the hourly
water (from two hours after Fajr to Maghrib, or through the night when fasting, until the goal), and for Hamed a bank message from the phone's Shortcut and a
subscription due today. Each thing is told once per device (`lib/noticeStore.ts`): the list forgets what is older than 30 days.
What has been dealt with is read by itself: its page was visited, the bank message was confirmed or dismissed, a glass was
added, a session or break started, the task was changed by you (`app/Notifier.tsx`). The bell in Home's header opens where it
stands, pushing what is beside it, and closes again (held open while the pointer is on it: `shared/notices/useArrival.ts`);
where no bell is on screen one comes to the top of the window (`NoticeFloat`). The bell is full while something is unread.
With it: two quiet notes of a real classical guitar (`assets/sounds/notice.m4a`, mixed by `scripts/sound/build_guitar.py`
from CC0 recordings in `scripts/sound/samples/`) and, when Haus isn't
in front, the computer's banner (`lib/systemNotify.ts`; the Mac app's is `desktop/src-tauri/src/notify.rs`, which needs a
release). What is told, and the sound, are chosen in the settings. Nothing reaches a closed Haus (Hamed: what the open app
says is enough).

## The header's line

`features/home/useGreeting`: a countdown before a prayer; else what the day has to say (`domain/dayLine.ts`, tested — the
list cleared, tasks left from earlier days or due today, a good stretch of focus, the water, the calendar block running);
else a plain greeting for the part of the day (`constants/greetings.ts`). Every line is a whole sentence with the name.

## When a screen falls over

`app/ErrorBoundary` reloads once by itself and shows `app/CrashScreen` (what happened in plain words, reload or go home, the
details on request).

## The pointer

Haus draws its own arrow (`ui/CustomCursor`, moved by `ui/useCustomCursor`), mounted once in `app/main` beside the error
boundary, so every screen wears it. It is rakeeeen.com's arrow: it tilts over anything clickable (`ui/cursorTilt`) and squeezes when
pressed, both on the spring. One attribute, `html[data-own-pointer]`, says which arrow is on screen (`global.css`, "The
pointer"): set while a mouse moves over the page (ours shows, the system's wears a blank picture), taken off when the pointer
leaves the page or the window loses focus (the system's arrow comes back, ours goes). So there is never none and never two.
The system's is blanked with a picture, not `cursor: none`: WebKit hides it for `none` only until the mouse moves, so a busy
page showed the Mac's arrow again. In the Mac app the page also tells the app (`set_own_pointer`, `lib/desktopShell`), and
`desktop/src-tauri/src/pointer.rs` holds the Mac's arrow hidden natively: the title bar, where the tabs are, would otherwise
bring it back over ours. It is told at every change of the switch, so it lets go whenever ours goes. The blank picture stays on
as well: where one of the two misses, the other covers.

## Hidden amounts

`ui/MaskedValue` puts a shut mashrabiya (`ui/Mashrabiya`) over an amount; it swings open under the pointer. A finger's first
press only opens it (the bank's row or card under it is not pressed), except on the dock, where the press also picks the card.
Nothing moves while it is shut.

## Settings

One window over wherever you are (`features/settings/SettingsDialog.tsx`, opened through `lib/settingsDialog.ts`): account
(the name Haus calls you by — `updateProfile`, so a name that differs from the Google account's replaces the greeting's — and
moving to another Gmail), look and language, notifications, guests (Hamed, a page at a time), this app, and shortcuts.
Opened by your picture, ⌘, (`app/useSettingsShortcut.ts`; the Mac app's "Settings…" too), or a link to `settings/<section>`
(`app/useNav.ts`).

**Another Gmail** (`changeGoogleAccount` in `data/auth.ts`): the Haus account keeps its uid, data and first e-mail; only the
Google account linked to it changes. So the rules (owner by uid, guests by the account's e-mail) need nothing. The old Gmail
can still sign in, which is also the way back if linking the new one fails half way. The Mac app signs in through the
browser, so this is done from the website.

## Tabs

**The Mac app only** (the website has the browser's own tabs): a strip across the top holds tabs, each with its own back and
forward (`domain/tabs.ts`, pure and tested; kept on the device by `lib/tabsStore.ts`), and your picture at its end. A tab shows its screen's own
drawing and name (`app/screens.ts`, `ui/sectionMark`); right-click pins it (first, mark only) or closes the others, and
dragging moves it (`ui/useTabDrag`).
`app/useTabs.ts` ties them to the router: the address is the front tab's place, and each screen names its tab through
`document.title`. ⌘-click opens a place in a new tab; ⌘T, ⌘W and ⌘1–9 work there. The strip is the window's title bar
(`with_overlay_title_bar` in `desktop/src-tauri/src/lib.rs`: the window's buttons lie over its left end, its empty parts drag
the window; Haus's own pointer shows over it, as everywhere). The page is told by `window.__hausOverlay`, so an
older app lays itself out under a title bar as before; all of it needs a new release. Opened at `/`, Haus returns to where the
front tab was left.

## Home is a wiring file

`features/home/Home.tsx` only connects the pieces; each has its own file beside it. **Logic**: `useGreeting` (the header
line), `useDailySnapshot` (the daily history), `useCardSelection` (which card the big card shows, and the 30 s manual hold),
`useZenMode` (a Home left grown is found grown), `useDockTouch` (hover/press shared by the dock and the big card). The profile picture is the Google account's
photo (`domain/googlePhoto.ts` asks for a sharp size). The screen's clock is `ui/useNow`, shared with Focus.
**The header line** has two states (`domain/greeting.ts`, tested): a short greeting for the part of the day, which follows the
prayer times (`constants/greetings.ts`, pairs of English and Egyptian, none a question, the Arabic fitting any gender), drawn
from a shuffle kept on the device (`domain/shuffleBag.ts`) and unchanged until the part of the day changes; and in the quarter
hour before a prayer a countdown in three steps (15, 10, 5), where only the number rolls (`ui/RollingText.tsx`). **Parts**: `HomeHeader`,
`StripStack` (+ `sectionCards.ts`, what each section's strip shows), `FingerprintModal`; the card bodies stay in `components/`.
- **Sideways rows with a mouse.** Scrollbars are hidden everywhere, so a row that scrolls sideways (the client cards, the
  timeline) uses `ui/useWheelToSide`: a plain wheel over it scrolls it sideways (`horizontalWheel.ts` decides, and lets the page
  scroll again once the row is at its end); a trackpad and Shift + wheel work as they always did.

A newer version of the site is never loaded in front of anyone. `app/useNewVersion` notices it (the site's page names a
built file the running one lacks) and `app/UpdateNotice` offers it, in a browser and in the Mac app; a phone takes it
silently once the app is put away, since an installed app is resumed from memory for days.

An installed Chrome app on a Mac has no two-finger back / forward of its own, so `ui/useHistorySwipe` gives it one (only
there and in the Mac app: a browser tab and a Safari web app already have it). The Mac app turns WebKit's own swipe off —
it slides a snapshot of the page, which for a single-page app is blank or stale until the page redraws — and says so
(`window.__hausPageSwipe`, set after each page load), so the page's swipe goes back with Haus's own page transition; an
older app that still swipes by itself doesn't set it, and the page leaves the swipe alone.
While the fingers pull, `ui/HistorySwipeArrow` (fed by `ui/historySwipeView`) draws Chrome's arrow: a bubble that comes in from
the side with the fingers, turns solid once the swipe counts, and leaves when they lift; where the Navigation API says
there is no page that way, nothing is drawn and nothing happens. It stands aside only where something really uses the swipe
(`ui/swipeTaken`): the focus carousel, a sideways scroller or a field that can still move that way, or a dialog. Words being
written don't, and no row is swiped to delete (deleting is the task's right-click menu or its window's button).
In the Mac app the swipe is driven by the trackpad's own phases: `desktop/src-tauri/src/scroll_phase.rs` watches scroll events
(only looks, never takes them) and tells the page `haus:scroll` "began" / "ended". The page then locks the gesture's direction
once (`lockAxis`): while a sideways gesture lasts, and the coasting after it, the page's up-and-down overflow is shut so it
does not scroll; an up-and-down one never swipes. The page changes only when the fingers lift, if they
travelled `HISTORY_SWIPE_PX`. The page also sets `overscroll-behavior-x: none` (`html[data-page-swipe]`). Without phases
(Chrome app, an older Mac app) the lift is guessed from the wheel steps dying away (`ui/wheelPager`).

Under a finger, sideways follows the page's reading direction too: in Arabic a swipe to the right brings the next card or timer
face (`dirSign`), and a finger drawn in from the right edge goes back from an inner page (`ui/EdgeBack`). The phone
browser's own back gesture stays on the left edge; a page can't move it. No listener on the window may refuse a wheel or a
touch: every scroll would wait for the page's code (the swipe holds the page still by its overflow instead).

## Tests

`npm run test:run` runs everything: **domain** (pure rules, in plain node), the MCP server's and the Worker's pure modules (`mcp/src/**`, `worker/src/**`), and
**components and hooks** in jsdom (a file opts in with `// @vitest-environment jsdom` at its top; `src/setupTests.ts` unmounts after
each test and stands in for the `ResizeObserver` and `matchMedia` jsdom lacks). Firestore is never touched: a test replaces
`useFirebaseSync` with an in-memory store (see `usePomodoro.test.tsx`) or mocks `@/data/useWork`. Time is controlled with
`vi.useFakeTimers()` — and advanced a second at a time with a render between, as a browser would (one long jump runs every timer
before React can re-render, so effects that restart on a state change never get a turn).

`src/architecture.test.ts` checks the rules above on every run, reading each file as TypeScript: the layer directions, only `data/`
imports Firebase, no `../` imports, no feature reaching into another, no native `title` on a
DOM element, no hardcoded `strokeLinecap`/`strokeLinejoin`, no dev sign-in bypass, no file past 400 lines, every top-level `src/`
folder named in the layer list. What already broke a rule when it arrived is in its `KNOWN_EXCEPTIONS` (five `ui/` files that read a
`domain/` helper); that list only shrinks — fix one and the test asks you to take it off.

## One copy of what many screens need

- **Prayer times** (`data/usePrayer.ts`) are one shared copy fetched once (and again when the date changes), read with
  `useSyncExternalStore`. The countdown to the next prayer is not a timer in that hook: the one screen that wants it (Home)
  computes it from its own `now`.
- **The top of a page** is `ui/PageHeader` (breadcrumb, silver title, tabs or action beside it); Water, Focus, Finance and every work
  page use it.
- **A dialog** is `ui/AppModal`: it closes on Escape, locks the page behind it, takes and returns focus, and is a labelled dialog.
- **The Pomodoro timer** (`data/usePomodoro.tsx`) keeps its rules in `domain/focus/session.ts` (`idleTimer`, `breakTimer`,
  `minutesSoFar`, `closeOutFocusDay` …); the provider only wires them to state and Firestore.
- **Focus packages and tasks.** `domain/focus/packages.ts` lists them (the free session with overtime, and 25/5, 45/15,
  90/20, which log themselves and start their break when the focus runs out; `useEndPackage` saves that in one transaction, so
  only one open device counts it). The checkpoint carries `packageId` and `taskId`, so another device finishes it the
  same way. The time spent on each task is its owner's `focus_task_time` value (`domain/focus/taskTime.ts`), never on the task.
- **Bank messages.** The owner's iPhone sends them itself: a Shortcuts automation posts each one to the Firestore REST API
  into `sms_inbox`, which the rules let it do with the key in `dashboard/sms_key` and only for the words banks use for money
  moving (no one-time codes). Finance's SMS tab shows each as a card (`domain/finance/bankSms.ts` reads it,
  `smsInbox.ts` works out before and after; a refusal, an advert or a new wording reads as nothing). Nothing is booked until
  Confirm, and the log keeps `smsKey` so a message booked twice is pointed out. A card's amount can go to
  one bucket or be split over several (`domain/finance/shares.ts`), logged as a line each. `data/useSmsInbox.ts` is the only reader. Test
  messages are made up: real ones carry names and account numbers. The page no longer shows the Shortcut's address and key
  (it was set up once; to set up another phone, read the key from `dashboard/sms_key` and post to `.../documents/sms_inbox`).
- **The Focus page** (`features/focus/Pomodoro.tsx`) holds the tabs. The timer tab is `FocusStage`, one card: the state and
  the controls (`FocusControls`, solid icons from `ui/controlIcons`) across its top, the clock (`FocusFaces`, drawing
  `ui/TimerFaces`: the pixel clock or the hourglass, shared with Home's card), and at its foot the task and the length
  (`FocusSetup`; the picker is the Tasks page's own list, `shared/work/useHubTasks`; finishing the task on the timer ends its
  session into the break, once across devices: `data/useEndForTask`, watched by `app/FocusTaskWatcher`). Five minutes into a
  running stretch the card reaches the window's foot and keeps only the clock, the rest showing under the pointer
  (`domain/focus/stage.takesPage` takes the page, `keepsPage` keeps it until the timer is at rest).
  The figures tab is today's sessions (`FocusToday`, from `domain/focus/today.ts`) over `FocusAnalysis`. The pixel faces live
  in `ui/`: `PixelDigits`, `PixelClock` (the timer's clock), `PixelWallClock` (the Home clock, its emblems in
  `clockEmblems.ts`), sharing the geometry in `pixelClockFace.tsx`.
- **Finance's screens** are tested through `features/finance/Finance.test.tsx`, with `useFinance` replaced by plain state.
## Reads, and Firestore's free plan

The free plan allows 50,000 reads a day, and every document a listener delivers is one. So: the data layer keeps a **persistent cache**
(`data/firebase.ts`, IndexedDB, shared by tabs; wiped on sign-out by `signOutUser`), so a reload reads only what changed (within ~30 min of the
last listen); **notes** are read only once a notes screen asks (`useWork().loadNotes`); a guest's approvals are read only while the Guests list
is open. Before adding a listener on a whole collection, ask how many documents it will deliver on every page load.

**Measured, not guessed.** These were measured on the local Firestore emulator (no real reads), with data shaped like Haus's (300
tasks, 15 projects, 40 notes, 300 activity lines, 6 guests), counting on the network every document the server sent:

| Hamed, on a device that has been here before | before | after |
|---|---|---|
| Opening Home in a new session | 360 | 47 |
| Then Work, Notes, Activity, Finance, back Home | 392 | 10 |

How (all in `data/`):
- **Read by changes only** (`deltaSync.ts`, rules in `domain/sync.ts`): Hamed's tasks, projects, their clients and his notes. A new session
  shows the copy kept on the device at once and asks only for documents whose `updatedAt` is newer than the newest one held (two hours
  earlier, for clocks that are off). A deletion leaves a marker in `<collection>_deleted/{id}`, which is how a device reading by changes
  learns about it (firestore.rules: a task's marker only once the task is gone). The whole list is read again the first time, once a week,
  when the device's copy has fewer documents than the list had, and whenever the markers can't be read — never a list that might be
  wrong. **Every write to these must stamp `updatedAt`.** A guest's tasks are still read whole: reading them by changes would need an
  index, and a guest taken off a project would go on seeing its tasks in their copy until the weekly full read.
- **One listener, kept open** (`sharedDoc.ts`): a document or list asked for by several screens is one listener, kept 10 minutes after the
  last screen leaves, so going back to a page reads nothing again. The Activity page asks only for lines newer than those it holds.
- **To see it live**: `hausReads()` in the browser console (with `localStorage.hausMeter = '1'` and a reload, it also counts every document
  the server sends, by collection).

## Pausing Haus for guests

Hamed's header menu has a pause button (`HomeHeader`, with `PauseModal` asking for an optional line). It writes `system/status`
(`{ paused, message, updatedAt }`, only he can; any invited guest can read it). Every guest's `AppRoutes` watches it (`data/useSystemStatus.ts`)
and, while it says paused, shows `features/auth/PausedScreen` instead of whatever they were about to see — the code screen included — and puts the
system back by itself when he resumes. It stops the screens, not the data: the rules deliberately do not look the switch up, since each lookup in a
rule is a billed read. A pause that cannot be read counts as "not paused", so a broken connection never locks anyone out.

## Several devices, one value

`data/useFirebaseSync.ts` is a view onto one shared value per document (`data/syncedValue.ts`). The device's copy paints
the screen; only the server's answer (`ready`) allows a write. Changes made before it are held and replayed on the server's
value; a sleep of three minutes or more makes every value ask again. Day close-outs and the save at Isha run as
transactions so two open devices can't both do them. A change made offline before the first answer is held in memory only:
closing the page then loses it, on purpose (writing it blind is what used to erase other devices' data).

## What guests are doing

`app/GuestReporter.tsx` (guests only) keeps `presence/{uid}` (page, water, focus) and each press and change as lines in
`activity_days/{uid}_{date}` — separate from `activity_log` (the Activity page reads that one). Typed text is never recorded.
Hamed reads both on the Logs page (`features/work/Activity.tsx`). `firestore.rules` must be deployed for either to be accepted.

**The budget** (`domain/stepLog.ts`, `domain/presence.ts`), so logging can't use up the free day: steps are sent together
every 3 minutes, at most 400 a day per guest, into one document; presence is rewritten at most every 2 minutes; the Logs
page reads 7 days (one document per guest per day). A guest busy for 8 hours costs at most about 400 writes of the 20,000.

## Phones

Everything phone-specific is behind `max-width: 639px` or `pointer: coarse`, so a computer sees none of it (end of
`styles/global.css`). Dialogs (`AppModal`) are bottom sheets; a dropdown or picker is a sheet too (both float off the edges with the phone's corners, and
pulling down anywhere on one closes it, `ui/sheetPull`):
give its panel `phone-sheet` and render `ui/PhoneBackdrop` with it. Anything smaller than a finger takes `tap-wide`. Hover
styles go inside `@media (hover: hover)`. Home's dock is a two-column grid; the calendar shows dots and a day list.


## The Mac app (`desktop/`)

Haus is also a Mac app, downloaded as a DMG (not from the App Store, not signed by Apple: it is Hamed's own, built on
his Mac, so macOS never quarantines it). It is a Tauri shell (`desktop/src-tauri/`, Rust) around **the live site**:
the window loads `https://haus.rakeeeen.com`, so every deploy reaches the app without a new download. The site is the
same for everyone; inside the app, Tauri puts `window.__TAURI__` on the page and `lib/desktopShell.ts` is the only file
that talks to it (`isDesktopApp`, `desktopCall`, `onDesktopEvent`). Only Haus's own site may call the app
(`capabilities/default.json`), and only its own commands.

- **Sign-in through the browser** (`sign_in.rs`, `domain/desktopSignIn.ts`, `features/auth/DesktopSignIn.tsx`). Google
  refuses to sign in inside an app's web view. The app listens on a free port of 127.0.0.1 and opens the browser at
  `/?desktop-sign-in=<port>&state=<random>`; there Google's usual popup runs (on a second, in-memory Firebase app, so the
  browser itself is not signed in or out), and the browser is sent to `http://127.0.0.1:<port>/callback` with Google's
  tokens. Only a callback with the same `state` is taken; the app signs in with `signInWithCredential`.
  The site's "Install Haus for Mac" (the ⋮
  menu on Home, `domain/macInstall.ts`: a browser on a Mac, not the app) opens `MacInstallModal`: the first-time steps
  (drag into Applications, Open Anyway) and the newest GitHub release's `Haus.dmg`.
- **Touch ID** (`touch_id.rs`). An app's web view has no passkeys without an Apple entitlement, so `TouchIDGate` asks
  macOS directly (LocalAuthentication; the Mac password works when Touch ID can't).
- **The app's own settings** (`settings.rs`, `ui/MacSettingsFields.tsx`, in the settings' "App" section): open at login
  (`login_item.rs`: macOS's own login item, `SMAppService.mainApp`, which follows the app wherever it is and opens System
  Settings when it needs approval; a start at login is told by the Apple event Haus was opened with, and can stay in the
  Dock with no window; an older launch agent file, `~/Library/LaunchAgents/Haus.plist`, is removed on start). They belong
  to this Mac, so they are a file in the app's folder, not Firestore.
- **A browser's window, not a bare web view** (`tune_webview` in `lib.rs`): the page draws at the screen's full rate (WebKit holds an app's web view to 60 fps unless the
  `PreferPageRenderingUpdatesNear60FPSEnabled` feature is switched off; it has no public setter, so it is found by
  name and skipped if WebKit renames it). There is no zoom: WebKit's magnifying zoom was heavy.
- **⌘Q must be held** (`quit.rs`, `app/QuitHold.tsx`), as Chrome's "Warn before quitting": a press shows "Hold ⌘Q to
  quit" (a toast at the bottom that fills), and Haus ends after 1 s held; "Quit Haus" clicked in a menu quits at once. The proof that it is still held is the key's own
  repeat (a timer only where key repeat is switched off), so a tap read late, or a press begun in another app, can't quit. ⌘Q is taken by an `NSEvent` local
  monitor before the menu sees it (so the menu item is reached only by a click), and letting go of ⌘ or Q cancels. Not
  CoreGraphics' key state: that needs Input Monitoring, and without it the installed app quit at once.
- **The page fills the whole window** (`with_overlay_title_bar`): the tab strip is the title bar (see Tabs).
- **Updates of the app itself** (`updater.rs`): Haus → "Check for Updates…" asks the newest GitHub release's
  `latest.json`; if it names a newer version, a dialog offers "Update", which downloads `Haus.app.tar.gz`, puts it in
  place of the running app and opens it again (Tauri's updater, `plugins.updater` in `tauri.conf.json`). The site needs
  none of this: every deploy reaches the app at once. A download is taken only if it is signed with Haus's update key
  (Tauri's own, free, not Apple's): the public half is in `tauri.conf.json`, the private half only on the Mac that
  releases (`~/.tauri/haus-updater.key`, outside the repo). Lose it and installed apps can't be updated any more:
  everyone would install a new DMG once, with a new key.
- **The page is never frozen** (`background_throttling(Disabled)` in `lib.rs`, macOS 14+). By default WebKit suspends an
  app's page four minutes after its window goes out of sight, which held every notification back until it was opened again.
- **Closing the window hides it**; the Dock icon brings it back, Quit (the app menu, or ⌘Q held) ends it. Links
  to other sites open in the browser.

Release: raise the version (`tauri.conf.json`, `Cargo.toml`, `desktop/package.json`), then
`desktop/scripts/release.sh "what changed"`: it builds, signs the update, and publishes the release `mac-v<version>` with
`Haus.dmg` (the site's install button), `Haus.app.tar.gz` and `latest.json` (the app's updater). It must be the
repository's newest release, since both links ask for "latest". A plain build: `cd desktop && npm install && npm run
build` (needs Rust: `brew install rust`; without the key it still builds, but its update file is unsigned). A build pointed at a local site (below) is for testing only: never install it.
The app is signed ad-hoc (`bundle.macOS.signingIdentity: "-"`): without it only the binary carries the linker's
signature, the bundle isn't sealed, and a downloaded copy is "damaged" to macOS. Not notarized, so the first open needs
System Settings → Privacy & Security → Open Anyway. To try the app against a local site, add
`--config '{"build":{"frontendDist":"http://localhost:5190/"}}'` to `npx tauri build --bundles app`.
The DMG opens on Haus's card paper with the dock's hand-drawn arrow (`icons/dmg-background.tiff`, drawn by
`scripts/icons/build.swift`; the icons' places are `bundle.macOS.dmg` in `tauri.conf.json`). Finder shows a still
picture there: a DMG window can't animate.

**The mark.** `public/favicon.svg` is the one source of Haus's logo (the daily report reads it too).
`swift scripts/icons/build.swift` draws every picture of it (favicons, home-screen tiles, the Mac icon,
the DMG's window); then `cd desktop && npx tauri icon src-tauri/icons/app-icon.png` makes the Mac icon set.
