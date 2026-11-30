// Posting to the dashboard channel and to webhooks.
import { ticketImage } from './ticket.js';

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || '';

function requestFor(body, file) {
  if (!file) return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  const form = new FormData();
  form.set('payload_json', JSON.stringify(body));
  form.set('files[0]', new Blob([file.data], { type: 'image/png' }), file.name);
  return { method: 'POST', body: form };
}

/** POSTs a message (and optionally one picture, `{ data, name }`) to a Discord webhook; throws if Discord doesn't accept it. */
export async function postToWebhook(url, body, file) {
  if (!url) throw new Error('no webhook URL configured');
  const res = await fetch(url, requestFor(body, file));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/**
 * A sentence with its ticket: through the logged-in client when it can, through the webhook when it can't, and as
 * the sentence alone through the webhook as a last resort.
 *
 * @param {import('discord.js').Client} client
 * @param {string} channelId
 * @param {{ text: string, title: string, details: [string, string][] }} notice
 */
export async function sendTicket(client, channelId, notice) {
  const words = { content: notice.text };
  let file;
  try {
    file = { data: ticketImage(notice), name: 'ticket.png' };
  } catch (error) {
    console.error('❌ Could not draw the ticket:', error.message);
  }
  try {
    const channel = await client.channels.fetch(channelId);
    const files = file ? [{ attachment: file.data, name: file.name }] : [];
    await channel.send({ ...words, files, allowedMentions: { parse: [] } });
    return;
  } catch {
    // The client isn't logged in or can't see the channel — try the webhook next.
  }
  const quiet = { ...words, allowed_mentions: { parse: [] } };
  try {
    await postToWebhook(WEBHOOK_URL, quiet, file);
  } catch (error) {
    console.error('❌ Failed to send the Discord ticket:', error.message);
    await postToWebhook(WEBHOOK_URL, quiet).catch((e) => console.error('❌ Failed to send the text fallback:', e.message));
  }
}
