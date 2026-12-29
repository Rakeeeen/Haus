import { ListHeading } from '@/features/work/components/ListHeading';
import React, { useEffect, useState } from 'react';
import { usePresence } from '@/data/presence';
import { focusLine, isOnline, waterPercent, type Presence, pageShown } from '@/domain/presence';
import { DEFAULT_WATER_GOAL } from '@/domain/water';
import { clock12 } from '@/domain/clock';
import { Avatar } from '@/ui/Avatar';
import { tr } from '@/lib/i18n';

interface Person { uid: string; name: string; photoUrl: string | null }
const REFRESH_MS = 30_000;

const PersonNow: React.FC<{ person: Person; presence: Presence | undefined; now: Date }> = ({ person, presence, now }) => {
  const online = !!presence && isOnline(presence.at, now);
  return (
    <li className="flex items-center gap-3 px-5 py-3 border-b border-ink/6 last:border-b-0">
      <Avatar name={person.name} photoUrl={person.photoUrl} size={28} />
      <div className="min-w-0 flex-1">
        <p dir="auto" className="font-sans-main text-[16px] font-bold text-start truncate">{person.name}</p>
        {presence && (
          <p className="font-mono-main text-[12px] text-ink-mute">
            {focusLine(presence)} {tr('· Water')} {presence.glasses}/{presence.goal ?? DEFAULT_WATER_GOAL} ({waterPercent(presence.glasses, presence.goal)}%)
          </p>
        )}
      </div>
      <span className={`font-mono-main text-[12px] tracking-wider shrink-0 text-end ${online ? 'text-forest' : 'text-ink-mute'}`}>
        {online ? tr('On {page}', { page: pageShown(presence!.page) }) : presence ? tr('Seen {when}', { when: clock12(new Date(presence.at)) }) : tr('Not seen yet')}
      </span>
    </li>
  );
};

/** What each guest is doing right now. */
export const PeopleNow: React.FC<{ people: Person[] }> = ({ people }) => {
  const presence = usePresence();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  if (people.length === 0) return null;
  return (
    <section className="card !p-0 overflow-hidden">
      <ListHeading>{tr('Now')}</ListHeading>
      <ul>
        {people.map((person) => <PersonNow key={person.uid} person={person} presence={presence[person.uid]} now={now} />)}
      </ul>
    </section>
  );
};
