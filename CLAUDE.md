# Haus

(The system's name is Haus — a house, the one place everything of Hamed's is run from. The site is served by GitHub Pages at `https://haus.rakeeeen.com/` (a custom domain, so it is served from the root — `base` in `vite.config.ts` must stay `'/'` and `public/CNAME` must keep the domain; Pages' Source must be "GitHub Actions", otherwise it serves the raw source and the page is blank); the Firebase project is still `rakeeen-home` — a Firebase project's ID can't be renamed.)

Personal life-dashboard for Hamed — water, focus/Pomodoro and finance, with the day's
rhythm taken from the real prayer times. Everything that can be set is in one window (your picture, or ⌘,). React + TypeScript + Vite + Firebase (Firestore + Auth), deployed
to GitHub Pages via `.github/workflows/deploy.yml` on push to `main`. `worker/` is a
Cloudflare Worker for the Slack messages and the calendar blocks (`worker/README.md`); `mcp/` is Haus for Claude, read only
but for his food and fasting (written through the Worker's `/food`, `worker/src/food.js`),
and publishes `firestore.rules`. Neither is deployed by that workflow. A Mac app lives in `desktop/` (Tauri: the live site in a
window with tabs, sign-in through the browser, native Touch ID —
see "The Mac app" in docs/ARCHITECTURE.md; released by `desktop/scripts/release.sh`, not by the workflow; the installed app updates itself from that release). Only `lib/desktopShell.ts`
talks to it. The logo's one source is `public/favicon.svg`; `swift scripts/icons/build.swift` redraws every icon from it.

**Read `docs/ARCHITECTURE.md` before adding or moving a file.** This file is the
short version; that one explains the layers and the reasoning.

## Commands

```
npm run dev         # local dev server (http://localhost:5173/)
npm run build         # production build — esbuild-based; this is the real smoke test
npm run test:run       # vitest, single run
npm run typecheck       # tsc --noEmit — strict, no unused locals/params; must stay at 0 errors
node scripts/audit/perf.mjs   # what full and light cost (inside `firebase emulators:exec`, as the screen audit)
npm run audit:screens   # every screen, AR/EN × light/dark × desktop/phone, on the local emulators with test data → reports/screen-audit/
```

The screen audit (`scripts/audit/`) needs Java (`JAVA_HOME=/opt/homebrew/opt/openjdk`) and Google Chrome. It never touches the real
project: the app is served with `VITE_HAUS_EMULATOR=1`, which `data/firebase.ts` points at the emulators (`demo-haus`), and signs in
as a seeded test owner. Its measurements (`checks.js`: text cut off, control text off-centre, Arabic under 14 px, off-grid spacing)
are proven by `node scripts/audit/selftest.mjs`. `AUDIT_ONLY=home,tasks` limits a run. The design decisions it checks against
are in `docs/DESIGN-SPEC.md`.

`npm run build` (esbuild) catches resolution errors but not type errors, so run
`typecheck` as well before calling something done. The project has no eslint setup.

## The five rules that matter most

1. **No business logic inside components.** If it doesn't need `useState`/a
   ref/a DOM or Firestore call, it's a pure function — put it in `domain/<area>/`
   with a test, and call it from the component.
2. **Time-dependent functions take `now: Date = new Date()`** as their last
   param — never call `new Date()` inside pure logic. This is what makes them
   testable without mocking the clock.
3. **Only `src/data/` imports `firebase/*`.** Everything else uses
   `useFirebaseSync` (or asks for a `data/` primitive).
4. **Imports use the `@/` alias** (`@/features/finance/useFinance`), never
   `../../..`. Never import across feature folders — shared logic goes in
   `domain/`, `ui/`, or `lib/`.
5. **Before changing behavior or UI, know what "unchanged" looks like.** Most
   refactors in this codebase are meant to be invisible — run the build, run the
   tests, and actually load the page (see "Local verification" below) before
   calling something done.

## Local verification (do this before saying a change is finished)

1. `npm run build` — must be clean.
2. `npm run test:run` — must pass.
3. Load the app locally and look at the page(s) you touched. Auth is behind
   Google sign-in; for local UI checks without a real login, `useAuth.tsx` has
   historically been temporarily patched with a `localStorage`-gated dev bypass
   (`__dev_skip_auth`) — add it, verify, then **remove it before committing**.
   Don't leave it in.

## Things that look like bugs but are load-bearing

- **"The app feels heavy": measure the screen, and reopen the app before blaming the code.** A Mac app left open for hours
  once stopped showing every CSS / WAAPI fade while anything else drew each frame (a one-second fade reached the screen as
  one step, then cut; 90 steps after a restart; the same page in a fresh window of the same engine was fine). What puts it
  in that state is not known (not sleep, reloads, moving between screens or minimising). Judge by frames captured from the
  window, never by `requestAnimationFrame` in the page (it read 120 a second throughout). The health page's motion is script
  (`ui/useBeatClock`) because it held up in that state.
- **No `backdrop-filter` over the page**: a full-screen blur cost frames on every move under it and kept a dialog's dim from
  fading. A dim alone.
- A box that animates its height (`ui/Collapse`) clips with `overflow-clip`, never `hidden` (a hidden box still scrolls when a field inside
  takes focus).

- The Mac app turns WebKit's background throttling off (`lib.rs`) and `lib/sound.ts` suspends its `AudioContext` between
  sounds. Without the first, a hidden window's page froze after four minutes (no notifications); without the second, the
  audio held the Mac awake and could come back silent for good.
- `getLogicalDate()` (`domain/day.ts`) rolls the "day" at 04:00, not midnight —
  water and the daily snapshot use this. Focus sessions use `getPomoLogicalDate()`
  instead, which is the real calendar day (no rollback).
- **The food day turns at Fajr, always** (`domain/health/foodDay.ts`); a fast changes only its meals (no lunch, suhoor), its
  hours and its water, and moves nothing already written. Fasting tomorrow opens tomorrow for its suhoor. Sleep, steps and
  weight stay on `getLogicalDate`. Each entry keeps `at` (when written), never shown.
- **The advisor** (`domain/health/coach`) answers in figures and codes; its words are `features/health/components/coach/words.ts`.
  A day's plan is worked out from the days before it, so yesterday's can be checked without storing anything.
- `useFirebaseSync`'s `setValue` is `useCallback`-memoized on purpose — an
  earlier version recreated it every render, which made a consumer's `useEffect`
  re-run constantly and contributed to a Firestore client crash
  (`INTERNAL ASSERTION FAILED`). Don't remove the memoization.
- `src/data/firebase.ts` forces `experimentalForceLongPolling` — that's the actual
  fix for the crash above. Don't revert it "to try WebSockets".
- `useFirebaseSync` opens **one** Firestore listener per document (`data/sharedDoc.ts`, which also shares lists via `watchQuery`), however
  many components use the value, and keeps it 10 minutes after the last one leaves. Every listener is a billed read when it opens (and, for a guest, the rules' `get()`s
  too); the free plan allows 50,000 reads a day. Don't call `onSnapshot` for a `dashboard/{key}` value yourself.
- Hamed's tasks, projects, project clients and notes are **read by their changes only** (`data/deltaSync.ts`): a new session reads what
  changed since the newest `updatedAt` the device holds, not every document. So **every write to those collections must stamp
  `updatedAt`**, and a deletion leaves a marker (`markDeleted`, `<collection>_deleted/{id}`, allowed by firestore.rules). A
  write that skips either is seen only at the weekly full read.  The Firestore
  cache is never trimmed (`CACHE_SIZE_UNLIMITED`) because this relies on it.
- **Nothing is written before the server answers** (`data/syncedValue.ts`): a device's own copy may be days old (a phone).
  A change made before then is held and applied to the server's value (`domain/mergeChange.ts`), and after the page has slept
  it asks again. `ready` means server-confirmed: every write the app makes by itself must wait for it. Count with `prev => next`.
  A phone asks again after 3 s off the screen (it freezes pages at once). A repeated write (the timer heartbeat) is skipped, not
  held, while unconfirmed (`isServerCurrent`), and something cleared elsewhere stays cleared (`mergeChange`).
- Focus is closed from Isha to Fajr, but a closed Start can be pressed: `shared/focus/NightOpen` asks, and a yes only *opens* focus for
  the rest of that night (`data/useNightPass`, remembered on the device). Then it is the ordinary Start. What is focused in the night
  counts live on the slot of the day that closed (`domain/dayRules` `focusDayIndex` is `todayIdx` then), so it shows in Home and Today all night;
  at Fajr `DailyResetManager` moves it to that day's history and zeroes the slot (`closeFocusNight`, own marker). The session carries `night`
  in its checkpoint so the Isha auto-save leaves it alone. A running focus session takes Home's open card at any hour.
- **WebKit (the Mac app) restyles everything inside a box on every frame in which an element and its direct child both change
  style** (a height on one, a margin or transform on the other): it once made Home's big card shrink in jerks (13 ms a frame,
  40 moves a second on a 120 Hz screen; Chrome doesn't do it). A drawing that never changes square by square is one `<path>`
  (`ui/pixelStyle.squaresPath`), never an element per square. Judge motion by where the thing is on the screen, frame by
  frame: `requestAnimationFrame` read 110 a second while the screen showed 40.
- A day is closed once and only forward, in a transaction (`data/valuesTransaction.ts`, `domain/dayCloseOut.ts`); so is the
  focus session saved at Isha. Never close or auto-save from a device's own copy.
- A write of what a `useFirebaseSync` value already holds is skipped (once Firestore has shown the document): each write is a billed
  read for every other open screen. To see where reads go, type `hausReads()` in the browser console (`data/readMeter.ts`; set
  `localStorage.hausMeter = '1'` and reload to also count every document the server sends).
- To measure reads or try a rules change without spending real reads: the local emulator (`npx firebase emulators:start --only firestore
  --project demo-haus`, Java from Homebrew: `JAVA_HOME=/opt/homebrew/opt/openjdk`). `npm run test:rules` runs the rules tests there.
- The Pomodoro checkpoint is written once a minute, not every few seconds: it carries `at` (when its numbers were true) and every
  reader carries a running timer forward with `advanceTimer`. Writes are
  limited too (20,000 a day); don't shorten the heartbeat.
- The hand-drawn icons' "line boil" has **no CSS animation per icon**: `ui/boilClock.ts` is one timer that sets `data-boil-a/b/c`
  on `<html>`, and the CSS shows the matching redraw of every icon. Without a clock (reduced motion, hidden tab, `paused`) each
  icon shows its first redraw, still. **Anything that keeps moving is moved as an HTML box of
  its own** (a clock hand on `ClockHandLayer`, the stopwatch hand and note in `Layered`), so the
  browser moves it without redrawing; a moving shape *inside* an SVG redraws the page on every frame. A wall clock's second hand
  and the focus dial's hand are handed to the compositor as one endless turn (`ui/useClockHands.ts`, `ui/useDialSweep.ts`): no
  frame loop in the page, and **in full the second hand moves at the screen's frame rate (Hamed wants that; never step it there)** — only a device running light beats it. Hidden amounts sit still behind a
  mashrabiya (`ui/Mashrabiya`) that swings open under the pointer (a finger's first press only opens it). Measure performance without a frame-counting loop in the page: it wakes the browser each frame and charges every animation.
- The page's background is a fine grain with **no light patches** (Hamed wants the grain, not the white blotches); a page you
  write on is plain (`ui/usePlainPaper.ts`). `.text-silver` has its own layer (`will-change: transform`),
  so the icons' redraws don't repaint the titles.
- **Snow** (`ui/snow`, December to February only, on until turned off with the ❄ in Home's header, `lib/snowChoice.ts`):
  **Home only**, one canvas behind everything. Pixel flakes jump a grid cell at a time (never a smooth fall — Hamed wants it
  "like code"). It starts from the top and runs out; it is never switched on or off all at once. Gusts push all of it; the
  pointer pushes only what is around it (`snowScene.stir`). **Nothing piles up**: a flake that reaches the bottom is gone
  (Hamed had the pile removed). The reference is claude.ai's winter theme. None on writing pages (`plain-paper`) or with
  reduced motion. Outside winter its code is not even fetched.
- **Full or light** (`lib/performanceMode.ts`, rule in `domain/performance.ts`): a weak device runs light by itself, or by
  choice in Settings → Look. Full must stay exactly as it was; anything that changes for a weak device goes behind
  `html[data-light]` / `useLight()`. See "Full or light" in docs/ARCHITECTURE.md.
- Every screen is laid out in one column, `max-w-page` (global.css). Don't give a screen a width of its own.

## Icon system

Everything is drawn in one hand (`scripts/illustrations`, `hand.py`): a confident ink line like a felt pen over clean flat
blocks. Edit the drawings, then run `python3 scripts/illustrations/build.py`; never edit the generated `*.data.ts`.

- **Big icons** (the sections, the dock's arrow, sign-in, Finance's banks and buckets; `sections.py`, `money.py`) have two
  paper tones (`--icon-paper`, `--icon-lit`), ink in `currentColor` and a "line boil" (three redraws). Render them with
  `ui/Sketch.tsx` (`Boil`, `SketchSvg`). Water's bowls (`shapes.py`) have insides the app fills with water.
- **Plain icons** (play, plus, bold…; `plain.py`) are one ink line, no paper, no boil. `src/ui/icons.tsx` turns them into
  components; features import `Icon<Name>` from there. New plain icon → draw it in `plain.py` first.

`icons.tsx` also holds `ICON_STROKE_WIDTH` / `ICON_STROKE_LINECAP` / `ICON_STROKE_LINEJOIN` for the drawings that are still
SVG strokes (the focus ring, the growth chart, the month fingerprint): import them, don't hardcode.
The pointer is drawn by the page (`ui/CustomCursor`, mounted once in `app/main`); `html[data-own-pointer]` is the only switch between
it and the system's, which wears a blank picture meanwhile; the Mac app (`desktop/src-tauri/src/pointer.rs`) also holds the Mac's arrow
hidden while the switch is on. Don't swap the drawn arrow or that native part for something else (Hamed's own pointer).

## Don't

- Don't add a new top-level folder under `src/` without updating
  `docs/ARCHITECTURE.md`.
- Don't bring in an icon library: every icon is drawn in `scripts/illustrations`.
- Don't hardcode `strokeLinecap`/`strokeLinejoin`/a stroke-width number on any
  hand-drawn icon-like SVG — import `ICON_STROKE_LINECAP` /
  `ICON_STROKE_LINEJOIN` / `ICON_STROKE_WIDTH` from `@/ui/icons` instead.
- Don't put a Firestore call inside a `features/` component — go through
  `useFirebaseSync`.
- Don't reach into another feature's folder (`features/water/` importing from
  `features/finance/`) — promote the shared thing to `domain/`, `ui/`, or `lib/`.
- Don't hand-roll a boxed tab/segmented control or a day/month/year button group —
  use `ui/Tabs` (navigation) or `ui/FilterSelect` (filtering a list or chart).
- Don't use the browser's native `title="…"` for a hover hint — put `data-tip="…"` on the element
  (`ui/TooltipLayer.tsx` draws it in the app's own style); an icon-only button also needs an `aria-label`.
- Don't put a secret in a `VITE_` variable: it is compiled into the website's public JavaScript, whatever
  GitHub Secrets does for the repo. Anything that must stay secret (a token, a key) lives in the Worker —
  the app asks it with the signed-in person's token and it acts (see `data/slackRelay.ts`).
- Don't commit with a dev-auth bypass still active, or with `.env.local` /
  secrets in the diff.
