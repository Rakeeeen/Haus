import React from 'react';
import { isRtlText } from '@/domain/work/text';
import { Breadcrumbs, type Crumb } from '@/ui/Breadcrumbs';

export type { Crumb };

/**
 * The top of every page: the way back (`Home › Page`), the big silver title, and — if the page has them — something beside the
 * breadcrumb (`trailing`) and something beside the title (`aside`: tabs, or the page's main action).
 * An Arabic title takes no capitals or letter-spacing (the letters are joined up) and a taller line, because the silver is painted
 * through the letters and a tight line would cut off their marks.
 */
export const PageHeader: React.FC<{
  crumbs: readonly Crumb[];
  title: string;
  navigate: (to: string) => void;
  trailing?: React.ReactNode;
  aside?: React.ReactNode;
  /** Tailwind classes for the width and the room under the header. */
  className?: string;
}> = ({ crumbs, title, navigate, trailing, aside, className = 'max-w-page mb-6 sm:mb-12' }) => (
  <header className={`w-full mx-auto ${className}`}>
    <div className="flex items-center justify-between gap-4 mb-4 sm:mb-8">
      <Breadcrumbs crumbs={crumbs} navigate={navigate} />
      {trailing}
    </div>

    <div className="flex flex-wrap items-end justify-between gap-4 md:gap-6">
      <h1
        dir="auto"
        className={`text-silver font-sans-main text-3xl sm:text-5xl md:text-6xl font-black max-w-full break-words ${isRtlText(title) ? 'pt-[0.12em] pb-[0.2em] leading-[1.25]' : 'uppercase tracking-tight'}`}
      >{title}</h1>
      {aside}
    </div>
  </header>
);
