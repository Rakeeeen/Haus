import { EmbedBuilder } from 'discord.js';
import { getDashboardValue, setDashboardValue } from '../lib/firestore.js';
import { getPomoDayKey, getPomoTodayIdx, isFriday } from '../lib/day.js';
import { isFocusLocked } from '../lib/prayerTimes.js';
import { formatDurationText, formatTime } from '../lib/format.js';
import { card, row, ButtonStyle } from '../lib/ui.js';
import { NAME } from '../lib/brand.js';
import { advanceTimer, packageBreakMinutes, packageOf } from '../lib/timer.js';

// A session started from Discord is always the free one; one started in the app says its package on the checkpoint.
const FOCUS_SECONDS = packageOf('free').focusMinutes * 60;
const DEFAULT_WEEK = Array.from({ length: 7 }, () => ({ sessions: 0, minutes: 0 }));

// Fixed "writer" tag this bot puts on every checkpoint it writes — see
// `writtenBy` in usePomodoro.tsx. A real tab's own writes carry a random
// per-tab id instead, so an open tab can tell "my own write echoing back"
// apart from "the bot (or another device) genuinely changed this" and
// adopts the latter immediately, even mid-session. That's what makes
// Pause/Resume/Done from here actually take effect live instead of racing
// an open tab's own ticking and silently losing, or double-saving, history.
const WRITER = 'discord-bot';

function normalizeWeek(week) {
  return Array.isArray(week) && week.length === 7 ? week : DEFAULT_WEEK;
}

// Every real "nothing in progress" exit in usePomodoro.tsx — reset(), skipBreak(),
// the natural break-complete branch — writes the checkpoint as exactly `null`,
// never a sentinel value. A value-based guess here (e.g. "timeLeft is still the
// full 25m") breaks the moment someone pauses one second after starting, since
// that's indistinguishable in value from "never started" — so idle is just
// "no checkpoint at all", matching the real system's own convention exactly.
function isIdle(cp) {
  return cp == null;
}

// Same gates Pomodoro.tsx's Start/Resume button checks (nightLocked +
// fridayLocked) — mirrored here so remote control can't do something the
// real page itself wouldn't let you do standing in front of it.
async function isStartBlocked() {
  const now = new Date();
  const [nightLocked, optIns] = await Promise.all([
    isFocusLocked(now),
    getDashboardValue('friday_opt_in', {}),
  ]);
  const fridayLocked = isFriday(now) && !optIns[now.toDateString()];
  if (nightLocked) return 'Reopens at Fajr.';
  if (fridayLocked) return "It's Jumu'ah — opt in from the Water page first.";
  return null;
}

// The checkpoint is a snapshot the web app refreshes about once a minute, stamped with when it was true (`at`): what is read here
// is carried forward to now, so Discord shows — and a Pause or Done from here keeps — the time as it is, not as it was.
async function readCheckpoint() {
  const checkpoint = await getDashboardValue('pomodoro_checkpoint', null);
  return checkpoint ? advanceTimer(checkpoint, checkpoint.at, Date.now()) : null;
}

function writeCheckpoint(state) {
  return setDashboardValue('pomodoro_checkpoint', state === null ? null : { ...state, writtenBy: WRITER, at: Date.now() });
}

/** What the Focus card shows, independent of how a chat platform draws it. */
export async function readFocusState() {
  const [week, sessions, checkpoint, blockedReason] = await Promise.all([
    getDashboardValue('pomodoro_week', DEFAULT_WEEK),
    getDashboardValue('pomodoro_sessions', 0),
    readCheckpoint(),
    isStartBlocked(),
  ]);

  const todayIdx = getPomoTodayIdx();
  const normWeek = normalizeWeek(week);
  const minutesToday = Math.round(normWeek[todayIdx]?.minutes || 0);
  const idle = isIdle(checkpoint);

  let status = 'Idle';
  let liveBig = null; // what's actually ticking right now — the headline number when active
  if (checkpoint) {
    if (checkpoint.isOvertime) {
      status = checkpoint.running ? 'OVER-FOCUSING — LIVE' : 'Over-focusing — stopped';
      liveBig = `+${formatTime(checkpoint.overtime || 0)}`;
    } else if (checkpoint.mode === 'break') {
      status = 'ON A BREAK — LIVE';
      liveBig = formatTime(checkpoint.timeLeft || 0);
    } else if (checkpoint.running) {
      status = 'FOCUSING — LIVE';
      liveBig = formatTime(checkpoint.timeLeft || 0);
    } else if (checkpoint.timeLeft > 0) {
      status = 'Paused';
      liveBig = formatTime(checkpoint.timeLeft || 0);
    }
  }
  if (idle && blockedReason) status = blockedReason;
  return { status, liveBig, minutesToday, sessions: sessions || 0, idle, checkpoint, blockedReason };
}

export async function buildFocusView() {
  const { status, liveBig, minutesToday, sessions, idle, checkpoint, blockedReason } = await readFocusState();

  // "Live" means current as of this read — the snapshot an open tab keeps here (refreshed about
  // once a minute, immediately on any action) is carried forward to now. Discord still can't
  // animate a sent message on its own, so hit Refresh to re-pull the number.
  const rows = [['Sessions today', String(sessions), true]];
  if (!liveBig) rows.push(['Focused today', formatDurationText(minutesToday), true]);

  const primary = [];
  if (idle) {
    primary.push({ id: 'focus:start', label: 'Start Focus', style: ButtonStyle.Success, disabled: !!blockedReason });
  } else if (checkpoint.mode === 'break') {
    primary.push({ id: 'focus:skipbreak', label: 'Skip Break' });
  } else {
    primary.push(
      checkpoint.running
        ? { id: 'focus:pause', label: 'Pause' }
        : { id: 'focus:resume', label: 'Resume', style: ButtonStyle.Success, disabled: !!blockedReason }
    );
    primary.push({ id: 'focus:done', label: 'Done', style: ButtonStyle.Success });
    primary.push({ id: 'focus:discard', label: 'Discard', style: ButtonStyle.Danger });
  }

  return {
    embeds: [card({
      domain: 'focus',
      headline: status,
      big: liveBig ?? formatDurationText(minutesToday),
      rows,
    })],
    components: [
      row(primary),
      row([
        { id: 'focus:refresh', label: 'Refresh' },
        { id: 'bommy:home', label: 'Main Menu', style: ButtonStyle.Secondary },
      ]),
    ],
  };
}

/** @returns {{ ok: true } | { ok: false, message: string }} */
export async function startFocusRemote() {
  const [checkpoint, blockedReason] = await Promise.all([readCheckpoint(), isStartBlocked()]);
  if (blockedReason) return { ok: false, message: blockedReason };
  if (!isIdle(checkpoint)) {
    return { ok: false, message: 'A focus session is already in progress.' };
  }
  await writeCheckpoint({ timeLeft: FOCUS_SECONDS, overtime: 0, isOvertime: false, running: true, mode: 'focus' });
  return { ok: true };
}

export async function pauseFocusRemote() {
  const cp = await readCheckpoint();
  if (!cp || !cp.running || cp.mode === 'break') return { ok: false, message: 'Nothing running to pause.' };
  await writeCheckpoint({ ...cp, running: false });
  return { ok: true };
}

export async function resumeFocusRemote() {
  const cp = await readCheckpoint();
  if (!cp || cp.running || cp.mode === 'break' || isIdle(cp)) return { ok: false, message: 'Nothing paused to resume.' };
  const blockedReason = await isStartBlocked();
  if (blockedReason) return { ok: false, message: blockedReason };
  await writeCheckpoint({ ...cp, running: true });
  return { ok: true };
}

/** Adds a finished session to today's count, log and week slot. */
async function addLiveSession(minutes, taskId) {
  const [sessions, week, logs] = await Promise.all([
    getDashboardValue('pomodoro_sessions', 0),
    getDashboardValue('pomodoro_week', DEFAULT_WEEK),
    getDashboardValue('pomodoro_logs', []),
  ]);
  await setDashboardValue('pomodoro_sessions', (sessions || 0) + 1);
  const nowTime = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  await setDashboardValue('pomodoro_logs', [{ time: nowTime, duration: minutes, ...(taskId ? { taskId } : {}) }, ...(logs || [])]);
  const todayIdx = getPomoTodayIdx();
  await setDashboardValue('pomodoro_week', normalizeWeek(week).map((d, i) =>
    i === todayIdx ? { ...d, sessions: (d.sessions || 0) + 1, minutes: (d.minutes || 0) + minutes } : d
  ));
}

/** Adds a finished night session to the history of the closed day `dayKey` (a `toDateString()`). */
async function addNightSession(dayKey, minutes) {
  const history = await getDashboardValue('pomodoro_history', {});
  const day = history[dayKey] || { sessions: 0, minutes: 0 };
  await setDashboardValue('pomodoro_history', { ...history, [dayKey]: { ...day, sessions: (day.sessions || 0) + 1, minutes: (day.minutes || 0) + minutes } });
}

/** Saves the session so far and starts a break — same math as saveProgress()/startBreak() in usePomodoro.tsx. */
export async function doneFocusRemote() {
  const cp = await readCheckpoint();
  if (!cp || cp.mode === 'break' || isIdle(cp)) return { ok: false, message: 'Nothing to save right now.' };

  const timeLeft = cp.timeLeft || 0;
  const overtime = cp.overtime || 0;
  const pkg = packageOf(cp.packageId);
  const focusGained = cp.isOvertime
    ? pkg.focusMinutes + Math.floor(overtime / 60)
    : Math.max(1, Math.floor((pkg.focusMinutes * 60 - timeLeft + overtime) / 60));
  const breakMins = packageBreakMinutes(pkg, focusGained);

  // A session started in the focus night (Isha to Fajr) counts toward the day that closed, in its history — as the web app does.
  const night = typeof cp.night === 'string' ? cp.night : null;
  if (night) await addNightSession(night, focusGained);
  else await addLiveSession(focusGained, cp.taskId);

  if (cp.taskId) {
    const taskTime = await getDashboardValue('focus_task_time', {});
    const spent = taskTime[cp.taskId] || { minutes: 0, sessions: 0 };
    // By day too, so a sprint can count the time spent within it (src/domain/focus/taskTime.ts).
    const day = getPomoDayKey();
    const days = { ...spent.days, [day]: (spent.days?.[day] || 0) + focusGained };
    await setDashboardValue('focus_task_time', { ...taskTime, [cp.taskId]: { minutes: spent.minutes + focusGained, sessions: spent.sessions + 1, days } });
  }

  await writeCheckpoint({
    timeLeft: breakMins * 60, overtime: 0, isOvertime: false, running: true, mode: 'break',
    ...(cp.packageId ? { packageId: cp.packageId } : {}), ...(cp.taskId ? { taskId: cp.taskId } : {}),
  });
  // Caller (router.js) uses these to post the same "session logged" notice the
  // real system sends on every save — same fields (base 25m + raw overtime),
  // so a save from here looks like a save from the System, not a lesser copy.
  return { ok: true, focusGained, overtimeSeconds: overtime, focusMinutes: pkg.focusMinutes };
}

// Mirrors the "focus_complete" notification usePomodoro.tsx sends on every
// real save (startBreak/saveProgress) — same fields, same total, so a save
// made from here is indistinguishable in the channel from one made in the
// System, just without that file's emoji (kept out everywhere in this bot).
export function buildSessionLoggedNotice(focusGained, overtimeSeconds, focusMinutes) {
  return new EmbedBuilder()
    .setColor(0x9A9A9A)
    .setTitle('Focus Session Logged')
    .setDescription(`You've logged **${formatDurationText(focusGained)}** of deep work.`)
    .addFields(
      { name: 'Base Goal', value: formatDurationText(focusMinutes), inline: true },
      { name: 'Overtime', value: `${Math.floor(overtimeSeconds / 60)}m ${overtimeSeconds % 60}s`, inline: true },
    )
    .setFooter({ text: `${NAME} Productivity System` })
    .setTimestamp();
}

/** Stops the session with nothing saved — same as reset() in usePomodoro.tsx. */
export async function discardFocusRemote() {
  const cp = await readCheckpoint();
  if (!cp || isIdle(cp)) return { ok: false, message: 'Nothing to discard.' };
  await writeCheckpoint(null);
  return { ok: true };
}

export async function skipBreakFocusRemote() {
  const cp = await readCheckpoint();
  if (!cp || cp.mode !== 'break') return { ok: false, message: 'Not on a break.' };
  await writeCheckpoint(null);
  return { ok: true };
}
