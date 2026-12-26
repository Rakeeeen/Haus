import React, { useSyncExternalStore } from 'react';
import { ChoiceCard } from '@/ui/ChoiceCard';
import { setThemeChoice, subscribeTheme, themeChoice, type ThemeChoice } from '@/lib/theme';
import { currentLang, LANGS, setLang } from '@/lib/lang';
import { PerformanceSection } from '@/features/settings/components/PerformanceSection';
import { ThemePreview } from '@/features/settings/components/ThemePreview';
import { tr } from '@/lib/i18n';

const THEMES: ReadonlyArray<{ value: ThemeChoice; label: string }> = [
  { value: 'light', label: tr('Light') },
  { value: 'dark', label: tr('Dark') },
  { value: 'system', label: tr('System') },
];
const SAMPLE = { ar: 'أهلًا', en: 'Hello' } as const;

/** How Haus looks: theme and language, each picked from pictures of themselves, and how hard it works on this device. */
export const LookSection: React.FC = () => {
  const theme = useSyncExternalStore(subscribeTheme, themeChoice);
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h3 className="text-[12px] font-bold text-ink-mute">{tr('Theme')}</h3>
        <div className="flex gap-3">
          {THEMES.map((t) => (
            <ChoiceCard key={t.value} label={t.label} chosen={theme === t.value} onChoose={() => setThemeChoice(t.value)}><ThemePreview theme={t.value} /></ChoiceCard>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="text-[12px] font-bold text-ink-mute">{tr('Language')}</h3>
        <div className="flex gap-3">
          {LANGS.map((l) => (
            <ChoiceCard key={l.value} label={l.label} chosen={currentLang() === l.value} onChoose={() => { if (l.value !== currentLang()) setLang(l.value); }}>
              <span className="flex h-full items-center justify-center bg-ink/[0.04] text-[24px] font-black text-ink">{SAMPLE[l.value]}</span>
            </ChoiceCard>
          ))}
        </div>
      </section>
      <PerformanceSection />
    </div>
  );
};
