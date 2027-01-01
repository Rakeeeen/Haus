import type { Ink, View } from '@/ui/rain/rainPaint';
import type { Ledge, Point } from '@/ui/rain/rainScene';
import type { DayParts } from '@/ui/rain/rainWeather';

/** What the page tells the rain's worker. It never answers. */
export type ToRain =
  | { kind: 'canvas'; canvas: OffscreenCanvas }
  | { kind: 'view'; view: View }
  | { kind: 'raining'; raining: boolean }
  | { kind: 'day'; day: DayParts }
  | { kind: 'ink'; ink: Ink }
  | { kind: 'ledges'; ledges: Ledge[] }
  | { kind: 'pointer'; pointer: Point | null }
  | { kind: 'seen'; seen: boolean };
