// audit-disable-file index-key — a bar is its place along the time axis
import React, { useRef } from 'react';
import { isRtl } from '@/lib/lang';
import { useElementWidth } from '@/ui/useElementHeight';
import { ICON_STROKE_LINECAP, ICON_STROKE_LINEJOIN } from '@/ui/icons';

export interface GrowthChartPoint {
  label: string;
  /** A one-letter name, used where the names don't fit. */
  letter?: string;
  value: number;
  trend: number;
  when: 'past' | 'today' | 'tomorrow' | 'later';
}

const HEIGHT = 260;
const TOP = 44, BOTTOM = 40, SIDE = 16;
const ARROW = 11;
/** At most this many names under the chart (a phone takes fewer); the rest are skipped, never today's or tomorrow's, and
 * none so near those two that they would touch. */
const MOST_LABELS = 11, MOST_LABELS_PHONE = 8;

/** A smooth line through the points (Catmull-Rom, as cubic curves). */
function smooth(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return '';
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * A habit's growth: each day (or month) as a faint bar, the trend over them as one line, and from today a dashed purple line
 * with an arrow to tomorrow's aim. Time runs the way the page reads. `format` writes a value as the page says it; `goal` draws
 * the day's goal as a dashed line.
 */
export const GrowthChart: React.FC<{
  points: readonly GrowthChartPoint[];
  goal: number;
  format: (value: number) => string;
  /** Tooltip words for tomorrow's aim. */
  aimLabel: string;
  compact?: boolean;
}> = ({ points, goal, format, aimLabel, compact = false }) => {
  const box = useRef<HTMLDivElement>(null);
  const width = useElementWidth(box) ?? 0;
  const rtl = isRtl();
  const n = points.length;
  const column = (width - 2 * SIDE) / Math.max(1, n);
  const x = (i: number) => (rtl ? width - SIDE - (i + 0.5) * column : SIDE + (i + 0.5) * column);
  const top = Math.max(goal, ...points.map((p) => Math.max(p.value, p.trend))) * 1.08 || 1;
  const floor = HEIGHT - BOTTOM;
  const y = (v: number) => TOP + (floor - TOP) * (1 - v / top);

  const done = points.filter((p) => p.when === 'past' || p.when === 'today');
  const line = done.map((p, i) => [x(i), y(p.trend)] as const);
  const todayAt = line[line.length - 1];
  const aimIndex = points.findIndex((p) => p.when === 'tomorrow');
  const aim = points[aimIndex];
  const aimAt = [x(aimIndex), y(aim?.trend ?? 0)] as const;
  const angle = todayAt ? Math.atan2(aimAt[1] - todayAt[1], aimAt[0] - todayAt[0]) : 0;
  const tip = (dx: number, dy: number) => `${aimAt[0] + dx * Math.cos(angle) - dy * Math.sin(angle)},${aimAt[1] + dx * Math.sin(angle) + dy * Math.cos(angle)}`;
  const bar = Math.min(16, column * 0.42);
  const every = Math.ceil(n / (compact ? MOST_LABELS_PHONE : MOST_LABELS));

  return (
    <div ref={box} className="w-full" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} className="block overflow-visible" aria-hidden="true">
          <line x1={SIDE} x2={width - SIDE} y1={y(goal)} y2={y(goal)} stroke="var(--ink)" strokeOpacity={0.18} strokeDasharray="4 6" />
          {/* "end" is the left end in Arabic (SVG text follows the page's direction), so it stays inside either way. */}
          <text x={rtl ? SIDE : width - SIDE} y={y(goal) - 8} textAnchor="end" className="growth-axis">{format(goal)}</text>

          {done.map((p, i) => p.value > 0 && (
            <rect key={i} x={x(i) - bar / 2} y={y(p.value)} width={bar} height={floor - y(p.value)} rx={3} fill="var(--ink)" fillOpacity={p.when === 'today' ? 0.22 : 0.1} />
          ))}

          {line.length > 1 && (
            <>
              <path d={`${smooth(line)} L${line[line.length - 1][0]},${floor} L${line[0][0]},${floor} Z`} fill="var(--ink)" fillOpacity={0.05} />
              <path d={smooth(line)} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinecap={ICON_STROKE_LINECAP} strokeLinejoin={ICON_STROKE_LINEJOIN} />
            </>
          )}

          {todayAt && aim && (
            <>
              <line x1={todayAt[0]} y1={todayAt[1]} x2={aimAt[0] - ARROW * 0.8 * Math.cos(angle)} y2={aimAt[1] - ARROW * 0.8 * Math.sin(angle)}
                stroke="var(--sepia-mark)" strokeWidth={2.5} strokeLinecap={ICON_STROKE_LINECAP} strokeDasharray="1 6" />
              <polygon points={`${tip(0, 0)} ${tip(-ARROW, -ARROW * 0.62)} ${tip(-ARROW * 0.72, 0)} ${tip(-ARROW, ARROW * 0.62)}`} fill="var(--sepia-mark)" />
              <circle cx={todayAt[0]} cy={todayAt[1]} r={5} fill="var(--ink)" stroke="var(--paper-dark)" strokeWidth={2.5} />
              <text x={aimAt[0]} y={aimAt[1] - 18} textAnchor="middle" className="growth-aim">{format(aim.trend)}</text>
            </>
          )}

          {points.map((p, i) => {
            const marked = p.when === 'today' || p.when === 'tomorrow';
            const crowds = Math.abs(i - (done.length - 1)) < every / 2 + 0.5 || Math.abs(i - aimIndex) < every / 2 + 0.5;
            const shown = marked || (i % every === 0 && !crowds);
            return shown && (
              <text key={i} x={x(i)} y={HEIGHT - 12} textAnchor="middle" className={p.when === 'tomorrow' ? 'growth-aim' : p.when === 'today' ? 'growth-axis growth-today' : 'growth-axis'}>
                {compact && p.letter ? p.letter : p.label}
              </text>
            );
          })}

          {points.map((p, i) => p.when !== 'later' && (
            <rect key={`tip-${i}`} x={x(i) - column / 2} y={TOP} width={column} height={floor - TOP} fill="transparent"
              data-tip={p.when === 'tomorrow' ? `${aimLabel}: ${format(p.trend)}` : `${p.label}: ${format(p.value)}`} />
          ))}
        </svg>
      )}
    </div>
  );
};
