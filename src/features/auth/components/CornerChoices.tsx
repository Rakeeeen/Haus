import React from 'react';
import { IconButton } from '@/ui/Button';
import { ThemeButton } from '@/ui/ThemeButton';
import { currentLang, setLang } from '@/lib/lang';

/** The other language, said in itself: it is for whoever can't read the one on screen. */
const OTHER = { en: { lang: 'ar', mark: 'ع', name: 'العربية' }, ar: { lang: 'en', mark: 'En', name: 'English' } } as const;

/** What can be chosen before signing in: the language and the look. */
export const CornerChoices: React.FC = () => {
  const { lang, mark, name } = OTHER[currentLang()];
  return (
    <div className="flex items-center gap-1">
      <IconButton tone="ghost" onClick={() => setLang(lang)} data-tip={name} aria-label={name}>
        <span aria-hidden lang={lang} className={`font-sans-main font-bold leading-none normal-case tracking-normal ${lang === 'ar' ? 'text-[22px]' : 'text-[16px]'}`}>{mark}</span>
      </IconButton>
      <ThemeButton tone="ghost" />
    </div>
  );
};
