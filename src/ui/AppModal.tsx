import { useStill } from '@/ui/useStill';
import React, { useEffect, useId, useRef } from 'react';
import { Button } from '@/ui/Button';
import { motion, AnimatePresence } from 'framer-motion';
import { useMediaQuery } from '@/ui/useElementHeight';
import { SPRING } from '@/ui/springPose';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { AutoHeight } from '@/ui/AutoHeight';
import { attachSheetPull } from '@/ui/sheetPull';
import { DIALOG_VARIANTS, originOf, pickTrigger, SHEET_VARIANTS, type DialogMotion, type Press } from '@/ui/modalMotion';
import { tr } from '@/lib/i18n';

interface AppModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children?: React.ReactNode;
  maxWidth?: string;
  /**
   * For a dialog whose content changes height while it is open (a switch between kinds of a form): the height of its tallest
   * content (a CSS length). Its top then stays where that one would sit centred, and only its bottom moves.
   */
  tallest?: string;
  /** Skip the content wrapper padding — use when children manage their own layout */
  raw?: boolean;
  /** No header of the dialog's own: the content draws its title and its way out. */
  bare?: boolean;
  /** Confirm-dialog mode: its title and message with two action buttons, and no header of its own. */
  confirm?: {
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    variant?: 'warning' | 'info';
  };
}

/**
 * The system's one dialog: a card over a dimmed page. It closes on Escape (its "ESC" button says so), on a click
 * outside the card, or on its button; the page behind it doesn't scroll; focus moves into it when it opens and goes back to
 * where it was when it closes. Popovers inside it (dropdowns, the calendar) take Escape first and close alone.
 */
export const AppModal: React.FC<AppModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
  raw = false,
  bare = false,
  confirm,
  tallest,
}) => {
  const titleId = useId();
  const phone = useMediaQuery('(max-width: 639px)');
  const dialogRef = useRef<HTMLDivElement>(null);
  const still = useStill();
  // What the dialog comes out of and goes back into (null: from the middle, as before). Picked once per opening.
  const trigger = useRef<Press | null>(null);
  const wasOpen = useRef(false);
  if (isOpen && !wasOpen.current) trigger.current = pickTrigger();
  wasOpen.current = isOpen;

  // Read afresh on every render, so a trigger that has moved is found where it is now — including on the render that closes the
  // dialog, which is the one the exit animation uses (through `custom`, below).
  const motionOf: DialogMotion = { from: originOf(trigger.current, !!still), still: !!still };
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useBodyScrollLock(isOpen);

  // On a phone it is a sheet: pulled down from anywhere on it, it closes.
  useEffect(() => {
    if (!isOpen || !phone || !dialogRef.current) return;
    return attachSheetPull(dialogRef.current, () => onCloseRef.current());
  }, [isOpen, phone]);

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    // Unless something inside has already taken focus (an autofocused field), the dialog itself gets it.
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [isOpen]);

  return (
    <AnimatePresence custom={motionOf}>
      {isOpen && (
        <motion.div
          key="app-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className={`fixed inset-0 z-[9999] flex justify-center ${phone ? 'sheet-overlay items-end pt-10 px-2 pb-2' : `p-5 ${tallest ? 'items-start' : 'items-center'}`}`}
          // A dim and no blur: blurring the whole page cost frames on every move of it, and in WebKit it kept the dim from
          // fading, so the dialog closed with a cut.
          style={{ background: 'rgba(0,0,0,0.82)' }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            // Comes out of what opened it, small, and settles in the middle; goes back the same way.
            custom={motionOf}
            variants={phone ? SHEET_VARIANTS : DIALOG_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ ...SPRING, opacity: { duration: 0.2 } }}
            onClick={e => e.stopPropagation()}
            className={`relative w-full outline-none ${phone ? 'phone-dialog max-h-full overflow-y-auto overscroll-contain' : `rounded-modal ${maxWidth}`}`}
            style={{
              marginTop: tallest && !phone ? `max(0px, calc((100dvh - 2.5rem - ${tallest}) / 2))` : undefined,
              background: 'var(--paper-dark)',
              border: '1px solid color-mix(in srgb, var(--ink) 12%, transparent)',
            }}
          >
            {phone && (
              // The head: it can be pulled even when the form under it has been scrolled.
              <div data-pull-head className="sticky top-0 z-20 flex justify-center pt-3 pb-2 bg-paper-dark rounded-t-[28px] touch-none">
                <span className="h-1.5 w-10 rounded-full bg-ink/20" />
              </div>
            )}

            {/* Header */}
            {!bare && !confirm && (
              <div
                className="flex items-center justify-between gap-3 px-5 pt-2 pb-4 sm:px-8 sm:pt-8 sm:pb-7"
                style={{ borderBottom: '1px solid color-mix(in srgb, var(--ink) 8%, transparent)' }}
              >
                {title && (
                  <span
                    id={titleId}
                    className="font-sans-main font-black uppercase tracking-wide"
                    style={{ fontSize: 13, color: 'var(--ink)' }}
                  >
                    {title}
                  </span>
                )}
                <Button tone="outline" size="sm" onClick={onClose} className="ms-auto">
                  {phone ? tr('Close') : 'ESC'}
                </Button>
              </div>
            )}

            {/* Confirm mode */}
            {confirm ? (
              <div className="px-5 py-5 sm:px-8 sm:py-8">
                {title && (
                  <p
                    id={titleId}
                    className="font-sans-main font-black uppercase tracking-wide mb-3"
                    style={{ fontSize: 14, color: 'var(--ink)' }}
                  >
                    {title}
                  </p>
                )}
                <p
                  className="font-mono-main leading-relaxed mb-8"
                  style={{ fontSize: 12, color: 'color-mix(in srgb, var(--ink) 55%, var(--fade, transparent))' }}
                >
                  {confirm.message}
                </p>
                <div className="spring-group flex gap-3 justify-end">
                  <Button tone="outline" size="sm" onClick={onClose}>
                    {confirm.cancelText ?? tr('Cancel')}
                  </Button>
                  <Button
                    tone={confirm.variant === 'info' ? 'primary' : 'danger'}
                    size="sm"
                    onClick={() => { confirm.onConfirm(); onClose(); }}
                  >
                    {confirm.confirmText ?? tr('Confirm')}
                  </Button>
                </div>
              </div>
            ) : raw ? (
              <AutoHeight>{children}</AutoHeight>
            ) : (
              /* Content mode */
              <AutoHeight><div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-6">{children}</div></AutoHeight>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
