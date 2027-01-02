import React, { useSyncExternalStore } from 'react';
import { ChoiceCard } from '@/ui/ChoiceCard';
import { SettingGroup } from '@/ui/SettingRow';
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
    <div className="flex flex-col gap-6">
      <SettingGroup title={tr('Theme')}>
        <div className="flex gap-3 p-4">
          {THEMES.map((t) => (
            <ChoiceCard key={t.value} label={t.label} chosen={theme === t.value} onChoose={() => setThemeChoice(t.value)}><ThemePreview theme={t.value} /></ChoiceCard>
          ))}
        </div>
      </SettingGroup>
      <SettingGroup title={tr('Language')}>
        <div className="flex gap-3 p-4">
          {LANGS.map((l) => (
            <ChoiceCard key={l.value} label={l.label} chosen={currentLang() === l.value} onChoose={() => { if (l.value !== currentLang()) setLang(l.value); }}>
              <span className="flex h-full items-center justify-center bg-ink/[0.04] text-[24px] font-black text-ink">{SAMPLE[l.value]}</span>
            </ChoiceCard>
          ))}
        </div>
      </SettingGroup>
      <PerformanceSection />
    </div>
  );
};
