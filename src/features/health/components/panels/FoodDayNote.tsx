import React from 'react';
import { tr } from '@/lib/i18n';

/** Which day an ordinary day's food goes to, said where it is written. A fast needs no telling: he said it himself. */
export const FoodDayNote: React.FC<{ beforeFajr: boolean }> = ({ beforeFajr }) =>
  <>{beforeFajr ? tr('Before Fajr: what you eat now is still yesterday’s.') : tr('Your eating hours are 10 in the morning to 6.')}</>;
