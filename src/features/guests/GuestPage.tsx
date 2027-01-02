import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { NAME } from '@/constants/brand';
import { usePresence } from '@/data/presence';
import { useGuests } from '@/data/useMembers';
import type { Invitation } from '@/domain/access';
import type { Task } from '@/domain/work/types';
import { AccessRow } from '@/features/guests/components/AccessRow';
import { FocusCard } from '@/features/guests/components/FocusCard';
import { GuestShell } from '@/features/guests/components/GuestShell';
import { NowCard } from '@/features/guests/components/NowCard';
import { TodayTasks } from '@/features/guests/components/TodayTasks';
import { WaterCard } from '@/features/guests/components/WaterCard';
import { WorkCards } from '@/features/guests/components/WorkCards';
import { useGuest } from '@/features/guests/useGuest';
import { useGuestWork } from '@/features/guests/useGuestWork';
import { Tabs } from '@/ui/Tabs';
import { tr } from '@/lib/i18n';

type SignedIn = Invitation & { uid: string };
interface Nav { navigate: (to: string) => void; onOpenTask: (task: Task) => void }

/** Read top to bottom by how soon it matters: this second, today's tasks, then the four boxes. Every place is held from the start. */
const Profile: React.FC<Nav & { uid: string; name: string; guest: SignedIn | undefined }> = ({ uid, name, guest, navigate, onOpenTask }) => {
  const figures = useGuest(uid);
  const work = useGuestWork(uid, figures.time);
  const presence = usePresence()[uid];
  const on = work.everything.find((t) => t.id === figures.live?.taskId);
  return (
    <>
      <NowCard name={name} photoUrl={guest?.photoUrl} presence={presence} live={figures.live} loading={figures.loading} unreadable={figures.unreadable}
        now={figures.now} task={on?.title ?? null} onOpenTask={on && (() => onOpenTask(on))} />
      <TodayTasks work={work} time={figures.time} onOpenTask={onOpenTask} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <WaterCard figures={figures} />
        <FocusCard figures={figures} tasks={work.everything} onOpenTask={onOpenTask} />
        <WorkCards work={work} navigate={navigate} />
      </div>
    </>
  );
};

/** One guest's page: who (with a way to the others), then their Haus, all of it live. */
export const GuestPage: React.FC<Nav> = ({ navigate, onOpenTask }) => {
  const { uid = '' } = useParams<{ uid: string }>();
  const { guests, setActive, remove } = useGuests(true);
  const signedIn = guests.filter((g): g is SignedIn => !!g.uid);
  const guest = signedIn.find((g) => g.uid === uid);
  const name = guest ? guest.name || guest.email : '…';
  useEffect(() => { document.title = `${NAME} — ${name}`; }, [name]);

  return (
    <GuestShell navigate={navigate} title={name}
      crumbs={[{ label: tr('Home'), to: 'home' }, { label: tr('Guests'), to: 'settings/guests' }, { label: name }]}>
      {/* The row of names keeps its place while they are read. */}
      {(signedIn.length > 1 || guests.length === 0) && (
        <div className="min-h-8">
          {signedIn.length > 1 && (
            <Tabs options={signedIn.map((g) => ({ value: g.uid, label: g.name || g.email }))} value={uid} layoutId="guest-who" ruled
              onChange={(next) => navigate(`guests/${next}`)} />
          )}
        </div>
      )}
      {(guest || guests.length === 0) && (
        /* Afresh for each person, so nothing of the last one shows while theirs is read. */
        <Profile key={uid} uid={uid} name={name} guest={guest} navigate={navigate} onOpenTask={onOpenTask} />
      )}
      {guest && <AccessRow guest={guest} setActive={setActive} onRemove={() => { void remove(guest.email); navigate('home'); }} />}
    </GuestShell>
  );
};
