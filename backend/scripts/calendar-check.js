// `npm run calendar:check` — reads the calendar the way the bot does and prints today's and tomorrow's blocks. Writes nothing.
import 'dotenv/config';
import { calendarReader } from '../src/features/calendarSync.js';

const calendarId = process.env.CALENDAR_ID;
if (!calendarId) {
  console.error('CALENDAR_ID is not set in backend/.env (it is the calendar\'s address, found in its settings under "Integrate calendar").');
  process.exit(1);
}

const { read, explain } = calendarReader(calendarId);
try {
  const blocks = await read(new Date());
  const day = (date) => date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const wanted = [0, 1].map((n) => day(new Date(Date.now() + n * 86_400_000)));
  console.log(`✅ The calendar was read: ${blocks.length} blocks from yesterday to two weeks on.`);
  for (const name of wanted) {
    console.log(`\n${name}`);
    for (const block of blocks.filter((b) => day(new Date(b.start)) === name)) console.log(`  ${time(block.start)} – ${time(block.end)}  ${block.title}`);
  }
} catch (error) {
  console.error(`❌ Could not read the calendar: ${explain(error)}`);
  process.exit(1);
}
