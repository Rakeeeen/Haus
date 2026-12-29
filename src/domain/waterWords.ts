import type { WaterPhase } from '@/domain/waterDay';
import { tr } from '@/lib/i18n';

/** What a shut water day says. */
export const waterClosedText = ({ fasting }: WaterPhase): string =>
  fasting ? tr('Fasting. Water opens at Maghrib') : tr('Water closed until Fajr');
