import React from 'react';
import { Boil, SketchSvg } from '@/ui/Sketch';
import { REDO_ICON, UNDO_ICON } from '@/ui/undoIcons.data';

/** The hand-drawn arrow of an undo (back) or a redo (forward). Its own file: only ⌘Z ever shows it. */
export const UndoMark: React.FC<{ redo: boolean }> = ({ redo }) => <SketchSvg size={30}><Boil frames={(redo ? REDO_ICON : UNDO_ICON).frames} /></SketchSvg>;
