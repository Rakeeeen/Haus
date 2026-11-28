import { ListHeading } from '@/features/work/components/ListHeading';
import React, { useEffect, useState } from 'react';
import { usePresence } from '@/data/presence';
import { focusLine, isOnline, waterPercent, WATER_GOAL, type Presence } from '@/domain/presence';
import { clock12 } from '@/domain/clock';
import { Avatar } from '@/ui/Avatar';

interface Person { uid: string; name: string; photoUrl: string | null }
const REFRESH_MS = 30_000;

const PersonNow: React.FC<{ person: Person; presence: Presence | undefined; now: Date }> = ({ person, presence, now }) => {
  const online = !!presence && isOnline(presence.at, now);
  return (
    <li className="flex items-center gap-3 px-5 py-3 border-b border-ink/6 last:border-b-0">
      <Avatar name={person.name} photoUrl={person.photoUrl} size={28} />
      <div className="min-w-0 flex-1">
        <p dir="auto" className="font-sans-main text-[15px] font-bold text-left truncate">{person.name}</p>
        {presence && (
          <p className="font-mono-main text-[12px] text-ink/50">
            {focusLine(presence)} · Water {presence.glasses}/{WATER_GOAL} ({waterPercent(presence.glasses)}%)
          </p>
        )}
      </div>
      <span className={`font-mono-main text-[12px] tracking-wider shrink-0 text-right ${online ? 'text-forest' : 'text-ink/40'}`}>
        {online ? `On ${presence.page}` : presence ? `Seen ${clock12(new Date(presence.at))}` : 'Not seen yet'}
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
      <ListHeading>Now</ListHeading>
      <ul>
        {people.map((person) => <PersonNow key={person.uid} person={person} presence={presence[person.uid]} now={now} />)}
      </ul>
    </section>
  );
};
