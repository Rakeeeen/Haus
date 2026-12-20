/**
 * The single source for every plain UI icon in the app (play, pause, plus, log out…) — one
 * library (Hugeicons), given a light touch of the hand-drawn style: round, blunt ends and joins. The
 * touch is kept light on purpose: these are controls, read at a glance. They carry no SVG filter: a
 * filter has to be computed whenever the icon is drawn again, and in some browsers that shows as a
 * dark flash. The bigger, characterful icons (the sections, the dock's
 * arrow, sign-in, banks and buckets) are fully hand-drawn instead, in ui/Sketch.tsx.
 * Features import icons from here, never from '@hugeicons/*' directly — that's what makes the
 * library, the stroke width and the line ends each a one-line edit (ICON_STROKE_WIDTH /
 * ICON_STROKE_LINECAP / ICON_STROKE_LINEJOIN below) instead of a find-and-replace across every
 * screen.
 *
 * Exceptions (not built through createIcon, but still import these same constants rather than
 * hardcoding their own): the Pomodoro focus ring (scales with its own
 * size), the growth chart's lines, and the wordmark.
 */
import React from 'react';
import {
  Refresh01Icon, Undo02Icon, PlusSignIcon, ArrowLeft01Icon, ArrowRight01Icon, Sun01Icon, Moon01Icon, Camera01Icon, MoreVerticalIcon, Logout04Icon, Money01Icon, Delete02Icon, PencilEdit01Icon, PlayIcon, PauseIcon, Login03Icon, ArrowDown01Icon, UserGroupIcon, Search01Icon, Cancel01Icon, ComputerArrowDownIcon, ComputerIcon, TextIcon, TextBoldIcon, TextItalicIcon, TextStrikethroughIcon, Heading01Icon, Heading02Icon, Heading03Icon, LeftToRightListBulletIcon, LeftToRightListNumberIcon, RightToLeftListBulletIcon, RightToLeftListNumberIcon, CheckListIcon, QuoteDownIcon, SourceCodeIcon, MinusSignIcon, Table01Icon, File01Icon, MoreHorizontalIcon, SmileIcon, InformationCircleIcon, HighlighterIcon, ColorsIcon, Comment01Icon, ArrowUp02Icon, Link01Icon, DragDropVerticalIcon, Exchange01Icon,
} from '@hugeicons/core-free-icons';

/** Every plain icon is built from these three constants. Change one here and it changes
 *  everywhere, including the exceptions listed above, which import these same constants
 *  instead of hardcoding their own numbers/keywords. */
export const ICON_STROKE_WIDTH = 2;
export const ICON_STROKE_LINECAP = 'round' as const;
export const ICON_STROKE_LINEJOIN = 'round' as const;

type HugeIconData = [string, Record<string, unknown>][];

interface IconProps {
  size?: number;
  className?: string;
}

/** Renders a Hugeicons path set with the system's line ends. */
function createIcon(data: HugeIconData, displayName: string) {
  const Icon: React.FC<IconProps> = ({ size = 24, className }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {data.map(([tag, attrs], i) =>
        React.createElement(tag, {
          ...attrs,
          key: i,
          stroke: attrs.stroke ? 'currentColor' : undefined,
          strokeWidth: ICON_STROKE_WIDTH,
          strokeLinecap: ICON_STROKE_LINECAP,
          strokeLinejoin: ICON_STROKE_LINEJOIN,
        })
      )}
    </svg>
  );
  Icon.displayName = `Icon(${displayName})`;
  return Icon;
}

export const IconRotateCcw = createIcon(Refresh01Icon as HugeIconData, 'RotateCcw');
export const IconUndo2 = createIcon(Undo02Icon as HugeIconData, 'Undo2');
export const IconPlus = createIcon(PlusSignIcon as HugeIconData, 'Plus');
export const IconArrowLeft = createIcon(ArrowLeft01Icon as HugeIconData, 'ArrowLeft');
export const IconChevronRight = createIcon(ArrowRight01Icon as HugeIconData, 'ChevronRight');
export const IconSun = createIcon(Sun01Icon as HugeIconData, 'Sun');
export const IconMoon = createIcon(Moon01Icon as HugeIconData, 'Moon');
export const IconSystem = createIcon(ComputerIcon as HugeIconData, 'System');
export const IconCamera = createIcon(Camera01Icon as HugeIconData, 'Camera');
export const IconMoreVertical = createIcon(MoreVerticalIcon as HugeIconData, 'MoreVertical');
export const IconLogOut = createIcon(Logout04Icon as HugeIconData, 'LogOut');
export const IconInstallMac = createIcon(ComputerArrowDownIcon as HugeIconData, 'InstallMac');
export const IconBanknote = createIcon(Money01Icon as HugeIconData, 'Banknote');
export const IconTrash2 = createIcon(Delete02Icon as HugeIconData, 'Trash2');
export const IconPencil = createIcon(PencilEdit01Icon as HugeIconData, 'Pencil');
export const IconPlay = createIcon(PlayIcon as HugeIconData, 'Play');
export const IconPause = createIcon(PauseIcon as HugeIconData, 'Pause');
export const IconLogin = createIcon(Login03Icon as HugeIconData, 'Login');
export const IconUsers = createIcon(UserGroupIcon as HugeIconData, 'Users');
export const IconChevronDown = createIcon(ArrowDown01Icon as HugeIconData, 'ChevronDown');
export const IconSearch = createIcon(Search01Icon as HugeIconData, 'Search');
export const IconClose = createIcon(Cancel01Icon as HugeIconData, 'Close');

// A note's page: what the toolbar and the "/" menu offer. The lists come in both directions; the page picks the one it reads in.
export const IconText = createIcon(TextIcon as HugeIconData, 'Text');
export const IconBold = createIcon(TextBoldIcon as HugeIconData, 'Bold');
export const IconItalic = createIcon(TextItalicIcon as HugeIconData, 'Italic');
export const IconStrike = createIcon(TextStrikethroughIcon as HugeIconData, 'Strike');
export const IconHeading1 = createIcon(Heading01Icon as HugeIconData, 'Heading1');
export const IconHeading2 = createIcon(Heading02Icon as HugeIconData, 'Heading2');
export const IconHeading3 = createIcon(Heading03Icon as HugeIconData, 'Heading3');
export const IconListBullet = createIcon(LeftToRightListBulletIcon as HugeIconData, 'ListBullet');
export const IconListNumber = createIcon(LeftToRightListNumberIcon as HugeIconData, 'ListNumber');
export const IconListBulletRtl = createIcon(RightToLeftListBulletIcon as HugeIconData, 'ListBulletRtl');
export const IconListNumberRtl = createIcon(RightToLeftListNumberIcon as HugeIconData, 'ListNumberRtl');
export const IconChecklist = createIcon(CheckListIcon as HugeIconData, 'Checklist');
export const IconQuote = createIcon(QuoteDownIcon as HugeIconData, 'Quote');
export const IconCode = createIcon(SourceCodeIcon as HugeIconData, 'Code');
export const IconDivider = createIcon(MinusSignIcon as HugeIconData, 'Divider');
export const IconComment = createIcon(Comment01Icon as HugeIconData, 'Comment');
export const IconArrowUp = createIcon(ArrowUp02Icon as HugeIconData, 'ArrowUp');
export const IconLink = createIcon(Link01Icon as HugeIconData, 'Link');
export const IconDrag = createIcon(DragDropVerticalIcon as HugeIconData, 'Drag');
export const IconTurnInto = createIcon(Exchange01Icon as HugeIconData, 'TurnInto');
export const IconToggle = createIcon(ArrowRight01Icon as HugeIconData, 'Toggle');
export const IconToggleRtl = createIcon(ArrowLeft01Icon as HugeIconData, 'ToggleRtl');
export const IconCallout = createIcon(InformationCircleIcon as HugeIconData, 'Callout');
export const IconHighlight = createIcon(HighlighterIcon as HugeIconData, 'Highlight');
export const IconColors = createIcon(ColorsIcon as HugeIconData, 'Colors');
export const IconTable = createIcon(Table01Icon as HugeIconData, 'Table');
export const IconPage = createIcon(File01Icon as HugeIconData, 'Page');
export const IconMoreHorizontal = createIcon(MoreHorizontalIcon as HugeIconData, 'MoreHorizontal');
export const IconSmile = createIcon(SmileIcon as HugeIconData, 'Smile');
