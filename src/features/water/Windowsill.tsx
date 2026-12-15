import { arabicCount, GLASS } from '@/domain/arabicCount';
import React from 'react';
import { plantMood, plantWeek, WATER_GOAL, type PlantDay } from '@/domain/waterPlant';
import { PlantVector } from '@/shared/water/PlantVector';
import { tr, byLang } from '@/lib/i18n';
import { locale } from '@/lib/lang';

const Pot: React.FC<{ day: PlantDay; thirst: number }> = ({ day, thirst }) => {
  const count = Math.max(0, day.glasses || 0);
  const mood = plantMood(count, thirst);
  const words = day.ahead ? tr('Not here yet') : byLang(`${count} of ${WATER_GOAL} glasses`, `${count} من ${arabicCount(WATER_GOAL, GLASS)}`) + (mood === 'bloom' ? tr(' · in bloom') : mood === 'thirsty' ? tr(' · thirsty') : '');
  return (
    <li className="flex justify-center min-w-0">
      <span role="img" aria-label={words} data-tip={words}
        className={`flex justify-center w-full text-ink [&_svg]:w-[clamp(36px,7vw,76px)] [&_svg]:h-auto ${day.current ? '' : day.ahead ? 'opacity-25' : 'opacity-60'}`}>
        <PlantVector size={76} fillLevel={day.glasses / WATER_GOAL} />
      </span>
    </li>
  );
};

/** This week (Saturday to Friday) as seven pots on a sill, drawn like the Water card's: what each day's water grew. Today's stands out. */
export const Windowsill: React.FC<{
  history: Readonly<Record<string, number>>;
  /** The day being drunk (or just closed) and its glasses. */
  currentKey: string;
  glasses: number;
  /** How thirsty today's plant is (0 to 1). */
  thirst: number;
}> = ({ history, currentKey, glasses, thirst }) => {
  const week = plantWeek(history, currentKey, glasses);
  const bloomed = week.filter((day) => day.glasses >= WATER_GOAL).length;
  return (
    <div className="card">
      <div className="flex items-start justify-between gap-4 mb-6">
        <h2 className="text-silver font-sans-main text-2xl font-black uppercase tracking-tight">{tr('Windowsill')}</h2>
        <span className="font-mono-main text-[10px] uppercase tracking-widest text-ink-mute font-bold">{tr('{n} of 7 in bloom', { n: bloomed })}</span>
      </div>
      <ul className="grid grid-cols-7 items-end border-b-2 border-ink/20">
        {week.map((day) => <Pot key={day.key} day={day} thirst={day.current ? thirst : 0} />)}
      </ul>
      <div className="grid grid-cols-7 mt-3">
        {week.map((day) => (
          <span key={day.key} className={`text-center font-mono-main text-[10px] uppercase tracking-widest font-bold ${day.current ? 'text-ink' : 'text-ink-mute'}`}>
            {day.current ? tr('Today') : day.date.toLocaleDateString(locale(), { weekday: 'short' })}
          </span>
        ))}
      </div>
    </div>
  );
};
