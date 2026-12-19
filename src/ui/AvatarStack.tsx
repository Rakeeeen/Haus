import React from 'react';
import { Avatar } from '@/ui/Avatar';

/** A few people as overlapping rounds, ringed in the card's colour so each stands out from the one under it. */
export const AvatarStack: React.FC<{ people: ReadonlyArray<{ name: string; photoUrl: string | null }>; size?: number; className?: string; label?: string }> = ({
  people, size = 24, className = '', label,
}) => (
  <span role={label ? 'img' : undefined} aria-label={label} data-tip={label} className={`flex shrink-0 items-center -space-x-1.5 rtl:space-x-reverse ${className}`}>
    {people.slice(0, 3).map((person, i) => (
      // audit-disable-line index-key -- two people may share a name, and the row never reorders while shown
      <Avatar key={i} name={person.name} photoUrl={person.photoUrl} size={size} className="ring-2 ring-[var(--paper-dark)]" />
    ))}
  </span>
);
