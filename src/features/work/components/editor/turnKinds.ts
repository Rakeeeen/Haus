import type React from 'react';
import { tr } from '@/lib/i18n';
import { isRtl } from '@/lib/lang';
import type { BlockKind } from '@/features/work/components/editor/turnInto';
import {
  IconCallout, IconChecklist, IconCode, IconHeading1, IconHeading2, IconHeading3, IconListBullet, IconListBulletRtl,
  IconListNumber, IconListNumberRtl, IconQuote, IconText, IconToggle, IconToggleRtl,
} from '@/ui/icons';

// A list's marks stand at the start of the line: on the right in Arabic.
const rtl = isRtl();

/** The kinds "Turn into" offers, as the "/" menu names them. */
export const TURN_KINDS: ReadonlyArray<{ value: BlockKind; label: string; Icon: React.FC<{ size?: number }> }> = [
  { value: 'text', label: tr('Text'), Icon: IconText },
  { value: 'h1', label: tr('Heading {n}', { n: 1 }), Icon: IconHeading1 },
  { value: 'h2', label: tr('Heading {n}', { n: 2 }), Icon: IconHeading2 },
  { value: 'h3', label: tr('Heading {n}', { n: 3 }), Icon: IconHeading3 },
  { value: 'bullet', label: tr('Bulleted list'), Icon: rtl ? IconListBulletRtl : IconListBullet },
  { value: 'number', label: tr('Numbered list'), Icon: rtl ? IconListNumberRtl : IconListNumber },
  { value: 'todo', label: tr('To-do list'), Icon: IconChecklist },
  { value: 'toggle', label: tr('Toggle list'), Icon: rtl ? IconToggleRtl : IconToggle },
  { value: 'callout', label: tr('Callout'), Icon: IconCallout },
  { value: 'quote', label: tr('Quote'), Icon: IconQuote },
  { value: 'code', label: tr('Code'), Icon: IconCode },
];
