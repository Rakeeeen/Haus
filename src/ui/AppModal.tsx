import React, { useEffect, useId, useRef } from 'react';
import { Button } from '@/ui/Button';
import { motion, AnimatePresence, useDragControls, useReducedMotion } from 'framer-motion';
import { useMediaQuery } from '@/ui/useElementHeight';
import { SPRING } from '@/ui/springPose';
import { useBodyScrollLock } from '@/ui/useBodyScrollLock';
import { AutoHeight } from '@/ui/AutoHeight';
import { DIALOG_VARIANTS, FLICK_TO_CLOSE, originOf, pickTrigger, PULL_TO_CLOSE, SHEET_VARIANTS, type DialogMotion, type Press } from '@/ui/modalMotion';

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
  /** Confirm-dialog mode: shows two action buttons instead of ESC */
  confirm?: {
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    variant?: 'warning' | 'info';
  };
}

/**
 * The system's one dialog: a card over a dimmed, blurred page. It closes on Escape (its "ESC" button says so), on a click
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
  confirm,
  tallest,
}) => {
  const titleId = useId();
  const phone = useMediaQuery('(max-width: 639px)');
  const pull = useDragControls();
  const dialogRef = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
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
          className={`fixed inset-0 z-[9999] flex justify-center ${phone ? 'items-end pt-10' : `p-5 ${tallest ? 'items-start' : 'items-center'}`}`}
          style={{ background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(18px)' }}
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
            drag={phone ? 'y' : false}
            dragControls={pull}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, info) => { if (info.offset.y > PULL_TO_CLOSE || info.velocity.y > FLICK_TO_CLOSE) onClose(); }}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ ...SPRING, opacity: { duration: 0.2 } }}
            onClick={e => e.stopPropagation()}
            className={`relative w-full outline-none ${phone ? 'rounded-t-[28px] max-h-full overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom,0px)]' : `rounded-modal ${maxWidth}`}`}
            style={{
              marginTop: tallest && !phone ? `max(0px, calc((100dvh - 2.5rem - ${tallest}) / 2))` : undefined,
              background: 'var(--paper-dark)',
              border: '1px solid color-mix(in srgb, var(--ink) 12%, transparent)',
            }}
          >
            {phone && (
              // The head to pull by. (Only this starts the drag, so the form under it still scrolls.)
              <div className="sticky top-0 z-20 flex justify-center pt-3 pb-2 bg-paper-dark rounded-t-[28px] touch-none" onPointerDown={(e) => pull.start(e)}>
                <span className="h-1.5 w-10 rounded-full bg-ink/20" />
              </div>
            )}

            {/* Header */}
            {(title || !confirm) && (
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
                <Button tone="outline" size="sm" onClick={onClose} className="ml-auto">
                  {phone ? 'Close' : 'ESC'}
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
                  style={{ fontSize: 12, color: 'color-mix(in srgb, var(--ink) 55%, transparent)' }}
                >
                  {confirm.message}
                </p>
                <div className="spring-group flex gap-3 justify-end">
                  <Button tone="outline" size="sm" onClick={onClose}>
                    {confirm.cancelText ?? 'Cancel'}
                  </Button>
                  <Button
                    tone={confirm.variant === 'info' ? 'primary' : 'danger'}
                    size="sm"
                    onClick={() => { confirm.onConfirm(); onClose(); }}
                  >
                    {confirm.confirmText ?? 'Confirm'}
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
