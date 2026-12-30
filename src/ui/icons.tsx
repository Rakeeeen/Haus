/**
 * The single source for every plain UI icon in the app (play, plus, bold…): drawn in the same hand as the big ones
 * (scripts/illustrations/plain.py → plainIcons.data.ts), one ink line with no paper and no boil, because these are controls,
 * read at a glance. They take the text colour. The bigger, characterful icons (the sections, the dock's arrow, sign-in,
 * banks and buckets) are in ui/Sketch.tsx. Features import icons from here; a new one is drawn in plain.py first.
 *
 * The three stroke constants below are for the drawings that are still strokes (the focus ring, the growth chart's lines,
 * the month's fingerprint, the cursor): they take them from here rather than hardcoding their own.
 */
import React from 'react';
import * as drawn from '@/ui/plainIcons.data';
import { inkHint } from '@/ui/inkHint';

/** The plain icons' ink, in canvas units (scripts/illustrations/build.py). */
const INK = 84;

export const ICON_STROKE_WIDTH = 2;
export const ICON_STROKE_LINECAP = 'round' as const;
export const ICON_STROKE_LINEJOIN = 'round' as const;

interface IconProps {
  size?: number;
  className?: string;
}

function createIcon(paths: readonly string[], displayName: string) {
  const Icon: React.FC<IconProps> = ({ size = 24, className }) => (
    <svg width={size} height={size} viewBox="0 0 1000 1000" fill="currentColor" xmlns="http://www.w3.org/2000/svg" className={`sketch-ink ${className ?? ''}`} style={{ '--ink-hint': `${inkHint(size, INK)}px` } as React.CSSProperties}>
      {paths.map((d, i) => <path key={i} d={d} />) /* audit-disable-line index-key -- a drawing's strokes never move */}
    </svg>
  );
  Icon.displayName = `Icon(${displayName})`;
  return Icon;
}

export const IconRotateCcw = createIcon(drawn.RotateCcw, 'RotateCcw');
export const IconUndo2 = createIcon(drawn.Undo2, 'Undo2');
export const IconPlus = createIcon(drawn.Plus, 'Plus');
export const IconMinus = createIcon(drawn.Minus, 'Minus');
export const IconArrowLeft = createIcon(drawn.ArrowLeft, 'ArrowLeft');
export const IconChevronRight = createIcon(drawn.ChevronRight, 'ChevronRight');
export const IconBranch = createIcon(drawn.Branch, 'Branch');
export const IconSun = createIcon(drawn.Sun, 'Sun');
export const IconMoon = createIcon(drawn.Moon, 'Moon');
export const IconSystem = createIcon(drawn.System, 'System');
export const IconBell = createIcon(drawn.Bell, 'Bell');
export const IconBellFilled = createIcon(drawn.BellFilled, 'BellFilled');
export const IconWaterDrop = createIcon(drawn.WaterDrop, 'WaterDrop');
export const IconLock = createIcon(drawn.Lock, 'Lock');
export const IconPin = createIcon(drawn.Pin, 'Pin');
export const IconPinOff = createIcon(drawn.PinOff, 'PinOff');
export const IconCloseSquare = createIcon(drawn.CloseSquare, 'CloseSquare');
export const IconPerson = createIcon(drawn.Person, 'Person');
export const IconPeople = createIcon(drawn.People, 'People');
export const IconKeyboard = createIcon(drawn.Keyboard, 'Keyboard');
export const IconSnow = createIcon(drawn.Snow, 'Snow');
export const IconBanknote = createIcon(drawn.Banknote, 'Banknote');
export const IconTrash2 = createIcon(drawn.Trash2, 'Trash2');
export const IconPencil = createIcon(drawn.Pencil, 'Pencil');
export const IconPlay = createIcon(drawn.Play, 'Play');
export const IconLogin = createIcon(drawn.Login, 'Login');
export const IconChevronDown = createIcon(drawn.ChevronDown, 'ChevronDown');
export const IconSearch = createIcon(drawn.Search, 'Search');
export const IconClose = createIcon(drawn.Close, 'Close');

// A note's page: what the toolbar and the "/" menu offer. The lists come in both directions; the page picks the one it reads in.
export const IconText = createIcon(drawn.Text, 'Text');
export const IconBold = createIcon(drawn.Bold, 'Bold');
export const IconItalic = createIcon(drawn.Italic, 'Italic');
export const IconStrike = createIcon(drawn.Strike, 'Strike');
export const IconHeading1 = createIcon(drawn.Heading1, 'Heading1');
export const IconHeading2 = createIcon(drawn.Heading2, 'Heading2');
export const IconHeading3 = createIcon(drawn.Heading3, 'Heading3');
export const IconListBullet = createIcon(drawn.ListBullet, 'ListBullet');
export const IconListNumber = createIcon(drawn.ListNumber, 'ListNumber');
export const IconListBulletRtl = createIcon(drawn.ListBulletRtl, 'ListBulletRtl');
export const IconListNumberRtl = createIcon(drawn.ListNumberRtl, 'ListNumberRtl');
export const IconChecklist = createIcon(drawn.Checklist, 'Checklist');
export const IconQuote = createIcon(drawn.Quote, 'Quote');
export const IconCode = createIcon(drawn.Code, 'Code');
export const IconDivider = createIcon(drawn.Divider, 'Divider');
export const IconComment = createIcon(drawn.Comment, 'Comment');
export const IconArrowUp = createIcon(drawn.ArrowUp, 'ArrowUp');
export const IconLink = createIcon(drawn.Link, 'Link');
export const IconDrag = createIcon(drawn.Drag, 'Drag');
export const IconTurnInto = createIcon(drawn.TurnInto, 'TurnInto');
export const IconToggle = createIcon(drawn.Toggle, 'Toggle');
export const IconToggleRtl = createIcon(drawn.ToggleRtl, 'ToggleRtl');
export const IconCallout = createIcon(drawn.Callout, 'Callout');
export const IconHighlight = createIcon(drawn.Highlight, 'Highlight');
export const IconColors = createIcon(drawn.Colors, 'Colors');
export const IconTable = createIcon(drawn.Table, 'Table');
export const IconPage = createIcon(drawn.Page, 'Page');
export const IconMoreHorizontal = createIcon(drawn.MoreHorizontal, 'MoreHorizontal');
export const IconSmile = createIcon(drawn.Smile, 'Smile');
