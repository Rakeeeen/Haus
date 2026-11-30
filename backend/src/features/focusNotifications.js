import { watchDashboardValue } from '../lib/firestore.js';
import { formatDurationText } from '../lib/format.js';
import { postToWebhook } from '../lib/alerts.js';
import { ticketImage } from '../lib/ticket.js';

// The focus timer's messages to Discord. The web app doesn't post them itself (that would put a
// webhook — a secret — inside the website): it writes each event to Firestore, and this turns it
// into a message through the webhook the bot keeps in its own .env.

const KEY = 'focus_notification';
/** An event older than this is not announced — e.g. one written while the bot was off. */
const FRESH_FOR_MS = 2 * 60 * 1000;
/**
 * The message for an event: `text` is sent as words (so the notification shows them), `title` and `details` are
 * drawn on the ticket. Null for a kind of event that has no message.
 */
export function noticeFor(event) {
  const goal = formatDurationText(event.focusMinutes);
  switch (event.type) {
    case 'focus_timer_up':
      return { text: `${goal} done. Take the break before you get ideas.`, title: 'Time Up', details: [['Focus', goal]] };
    case 'focus_complete': {
      const overtime = event.overtimeSeconds || 0;
      // What was really focused. An event from an older copy of the web app has no such number: goal plus overtime then.
      const minutes = event.focusedMinutes ?? event.focusMinutes + Math.floor(overtime / 60);
      const total = formatDurationText(minutes);
      const isEarly = minutes < event.focusMinutes;
      return {
        text: isEarly ? `${total} logged. Stopped early. Noted.` : `${total} of deep work, logged. Suspiciously productive.`,
        title: 'Logged',
        details: [['Goal', goal], isEarly ? ['Focused', total] : ['Overtime', `${Math.floor(overtime / 60)}m ${overtime % 60}s`]],
      };
    }
    case 'break_complete':
      return { text: 'Break is over. The work noticed you left.', title: 'Back to Work', details: [] };
    default:
      return null;
  }
}

/** The words and the ticket as a webhook takes them. A drawing failure still sends the words. */
async function post(webhookUrl, notice) {
  let file;
  try {
    file = { data: ticketImage(notice), name: 'ticket.png' };
  } catch (error) {
    console.error('❌ Could not draw the focus ticket:', error.message);
  }
  await postToWebhook(webhookUrl, { content: notice.text, allowed_mentions: { parse: [] } }, file);
}

/** Whether `event` is one to announce now: a new, recent one that we haven't already posted. */
export function isToAnnounce(event, lastPostedId, now = Date.now()) {
  if (!event?.id || event.id === lastPostedId) return false;
  return now - Date.parse(event.at) <= FRESH_FOR_MS;
}

/** Starts posting the focus timer's events to `webhookUrl`; does nothing without one. */
export function watchFocusNotifications(webhookUrl) {
  if (!webhookUrl) {
    console.log('⚠️ DISCORD_POMODORO_WEBHOOK_URL is not set — focus timer messages are off');
    return;
  }
  let lastPostedId = null;
  let connected = false;

  watchDashboardValue(KEY, async (event) => {
    // The first snapshot is whatever was already there when the bot started — never announce that.
    if (!connected) {
      connected = true;
      lastPostedId = event?.id ?? null;
      return;
    }
    if (!isToAnnounce(event, lastPostedId)) return;
    lastPostedId = event.id;
    const notice = noticeFor(event);
    if (!notice) return;
    try {
      await post(webhookUrl, notice);
      console.log(`[${new Date().toLocaleTimeString()}] 🎯 Posted a focus message (${event.type})`);
    } catch (error) {
      console.error('❌ Failed to post the focus message:', error.message);
    }
  });
  console.log('🎯 Watching the focus timer for Discord messages');
}
