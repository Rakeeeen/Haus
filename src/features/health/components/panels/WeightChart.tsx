import React from 'react';
import type { Weight } from '@/domain/health/watch';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';
import { isRtl } from '@/lib/lang';
import { tr } from '@/lib/i18n';

const W = 1000;
const H = 280;
const SIDE = 56;
const STEP = 5;

/** Lines every five kilos between the lowest and highest drawn. */
const gridOf = (low: number, high: number): number[] => {
  const first = Math.ceil(low / STEP) * STEP;
  return Array.from({ length: Math.floor((high - first) / STEP) + 1 }, (_, i) => first + i * STEP);
};

/** His weight over the years: kilos down the side, years along the foot, the goal dashed. Newest last, as the page is read. */
export const WeightChart: React.FC<{ weights: Weight[]; goal?: number }> = ({ weights, goal }) => {
  const times = weights.map((w) => Date.parse(`${w.date}T12:00:00`));
  const values = [...weights.map((w) => w.kg), ...(goal ? [goal] : [])];
  const [low, high] = [Math.min(...values) - 3, Math.max(...values) + 3];
  const [first, span] = [times[0], times[times.length - 1] - times[0] || 1];
  const mirror = (x: number) => (isRtl() ? W - x : x);
  const x = (time: number) => mirror(SIDE + ((time - first) / span) * (W - SIDE - 24));
  const y = (kg: number) => H - ((kg - low) / (high - low)) * H;
  const years = [...new Set(weights.map((w) => w.date.slice(0, 4)))];
  const latest = weights[weights.length - 1];
  return (
    <svg viewBox={`0 -32 ${W} ${H + 64}`} className="w-full h-auto" role="img" aria-label={tr('Your weight, now {kg} kg', { kg: latest.kg })}>
      {gridOf(low, high).map((kg) => (
        <g key={kg}>
          <line x1={mirror(SIDE - 8)} x2={mirror(W)} y1={y(kg)} y2={y(kg)} stroke="var(--ink)" strokeOpacity="0.1" strokeWidth="1" />
          <text x={mirror(16)} y={y(kg) + 6} textAnchor="middle" fill="var(--ink-mute)" fontSize="18">{kg}</text>
        </g>
      ))}
      {goal && <line x1={mirror(SIDE - 8)} x2={mirror(W)} y1={y(goal)} y2={y(goal)} stroke="var(--sepia-mark)" strokeWidth="3" strokeDasharray="10 8" />}
      {goal && <text x={W / 2} y={y(goal) - 10} textAnchor="middle" fill="var(--sepia-mark)" fontSize="20" fontWeight="700">{tr('goal {kg}', { kg: goal })}</text>}
      <polyline points={weights.map((w, i) => `${x(times[i])},${y(w.kg)}`).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="4" strokeLinecap={ICON_STROKE_LINECAP} strokeLinejoin={ICON_STROKE_LINEJOIN} />
      {weights.map((w, i) => <circle key={w.date} cx={x(times[i])} cy={y(w.kg)} r={w === latest ? 9 : 6} fill={w === latest ? 'var(--sepia-mark)' : 'var(--ink)'} />)}
      <text x={x(times[times.length - 1])} y={y(latest.kg) - 18} textAnchor="middle" fill="var(--ink)" fontSize="26" fontWeight="900">{latest.kg}</text>
      {years.map((year) => {
        const at = Math.max(first, Date.parse(`${year}-01-01T12:00:00`));
        return <text key={year} x={x(at)} y={H + 28} textAnchor="middle" fill="var(--ink-mute)" fontSize="18">{year}</text>;
      })}
    </svg>
  );
};
