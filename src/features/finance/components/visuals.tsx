import React, { useState, useEffect, useRef } from 'react';
import type { FinanceBanks } from '@/domain/finance/types';
import type { BucketIcon } from '@/domain/finance/buckets';
import { formatEGP } from '@/domain/finance/money';
import { Boil, SketchSvg } from '@/ui/Sketch';
import {
  AHLY_MAIN_ICON, AHLY_MEEZA_ICON, BANQUE_MISR_ICON, BASMALA_ICON, BUCKET_BOOK_ICON, BUCKET_CAR_ICON, BUCKET_GIFT_ICON,
  BUCKET_HEALTH_ICON, BUCKET_HEART_ICON, BUCKET_HOME_ICON, BUCKET_JAR_ICON, BUCKET_LAPTOP_ICON, BUCKET_PLANE_ICON,
  BUCKET_RING_ICON, BUCKET_STAR_ICON, CIB_ICON, MUSTAQBAL_ICON, SADAQA_ICON, TAWARR2_ICON, type SketchIcon, type Layers,
} from '@/ui/sketchIcons.data';
import { tr } from '@/lib/i18n';

/**
 * Purely presentational pieces for the Finance screen: the hand-drawn bank/bucket
 * icons, and the flash-on-change animated
 * number. No app state — just props in, SVG/markup out.
 */

// Balance → animation duration: slow at 0 EGP (12s), fast at 100k+ EGP (2s)
function balanceToDuration(balance: number): number {
  const norm = Math.min(1, (balance || 0) / 100_000);
  return Math.max(2, 12 - norm * 10);
}

// Banks: hand-drawn marks (scripts/illustrations). Their line boils faster the more money the
// account holds, the way the old dots ran faster.
const sketchVector = (frames: readonly Layers[]): React.FC<{ balance: number }> => {
  const Vector: React.FC<{ balance: number }> = ({ balance }) => (
    <SketchSvg size={32} className="text-ink">
      <Boil frames={frames} cycle={balanceToDuration(balance) / 4} />
    </SketchSvg>
  );
  return Vector;
};
const CIBVector = sketchVector(CIB_ICON.frames);                 // diamond, like CIB's mark
const AhlyMainVector = sketchVector(AHLY_MAIN_ICON.frames);      // ankh
const AhlyMeezaVector = sketchVector(AHLY_MEEZA_ICON.frames);    // the card
const BanqueMisrVector = sketchVector(BANQUE_MISR_ICON.frames);  // pyramid

// Animated price number — flashes green/red on change
export const AnimatedValue: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => {
  const prevRef = useRef(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (value !== prevRef.current) {
      setFlash(value > prevRef.current ? 'up' : 'down');
      prevRef.current = value;
      const t = setTimeout(() => setFlash(null), 900);
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span
      className={`transition-colors duration-500 ${className}`}
      style={{
        color: flash === 'up' ? 'var(--forest)' : flash === 'down' ? 'var(--rust)' : 'var(--ink)',
      }}
    >
      {formatEGP(Math.round(value))}
    </span>
  );
};

export const BANK_LABELS: Record<keyof FinanceBanks, string> = {
  cib: tr('CIB'),
  ahly_main: tr('Ahly Main'),
  ahly_meeza: tr('Ahly Meeza'),
  bm: tr('Banque Misr'),
};

export const BANK_KEYS = Object.keys(BANK_LABELS) as Array<keyof FinanceBanks>;

export const BANK_VECTORS: Record<keyof FinanceBanks, React.ComponentType<{ balance: number }>> = {
  cib: CIBVector,
  ahly_main: AhlyMainVector,
  ahly_meeza: AhlyMeezaVector,
  bm: BanqueMisrVector,
};

// Buckets, the same way: each wears one of these drawings, picked from its name when it is made (domain/finance/buckets.ts).
const BUCKET_DRAWINGS: Record<BucketIcon, SketchIcon> = {
  shield: MUSTAQBAL_ICON,   // kept safe
  bolt: TAWARR2_ICON,       // urgent
  crescent: BASMALA_ICON,
  sprout: SADAQA_ICON,      // giving grows
  home: BUCKET_HOME_ICON, car: BUCKET_CAR_ICON, plane: BUCKET_PLANE_ICON, gift: BUCKET_GIFT_ICON, book: BUCKET_BOOK_ICON,
  laptop: BUCKET_LAPTOP_ICON, ring: BUCKET_RING_ICON, health: BUCKET_HEALTH_ICON, jar: BUCKET_JAR_ICON,
  star: BUCKET_STAR_ICON, heart: BUCKET_HEART_ICON,
};

export const BUCKET_VECTORS = Object.fromEntries(
  Object.entries(BUCKET_DRAWINGS).map(([icon, drawing]) => [icon, sketchVector(drawing.frames)]),
) as Record<BucketIcon, React.FC<{ balance: number }>>;
