//! ⌘Q quits only when it is held, as Chrome's "Warn before quitting" does: a press shows "Hold ⌘Q to quit" in the page
//! (`app/QuitHold.tsx`), and Haus ends once the keys have proved they are still down after `HOLD`. Let go earlier and
//! nothing happens, so a ⌘Q meant for another app (or a slip from ⌘W) never closes the focus timer. "Quit Haus" clicked in
//! a menu quits at once.
//!
//! The proof is the key's own repeat: macOS sends ⌘Q again and again while it is down, each one stamped with when it
//! happened. So a tap can never quit, however late its key-up is read (a plain timer could, when the app was slow for a moment).
//! A press counts only if it began here: one held over from another app reaches Haus as repeats alone, and is ignored.
//!
//! The keys are watched in Haus's own stream of events (an `NSEvent` local monitor), which sees ⌘Q before the menu does
//! and needs no permission. Asking the keyboard itself (CoreGraphics' key state) needs "Input Monitoring", which an app
//! isn't given unless the person grants it.

use std::sync::Mutex;
use std::time::Duration;

use tauri::AppHandle;

/// How long ⌘Q must be held.
pub const HOLD: Duration = Duration::from_millis(1000);
/// A first repeat that would come later than this (in seconds) means key repeat is switched off: a timer must do.
const NO_REPEAT: f64 = 3.0;

/// When the press being held began, on the events' own clock (seconds). Nothing when ⌘Q isn't held.
static SINCE: Mutex<Option<f64>> = Mutex::new(None);

/// Whether a press that began at `since` has been held long enough at `now`.
fn held_long_enough(since: Option<f64>, now: f64) -> bool {
    since.is_some_and(|since| now - since >= HOLD.as_secs_f64())
}

fn since() -> std::sync::MutexGuard<'static, Option<f64>> {
    SINCE.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// A fresh press, at `at`. Without key repeat nothing else will arrive while it is held, so `timed` waits it out.
fn start(app: &AppHandle, at: f64, timed: bool) {
    *since() = Some(at);
    crate::tell_page(app, "quit", "hold");
    if !timed {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(HOLD);
        if *since() == Some(at) {
            app.exit(0);
        }
    });
}

/// The keys were let go, or Haus stopped being in front: whatever was held no longer counts.
pub fn cancel(app: &AppHandle) {
    if since().take().is_some() {
        crate::tell_page(app, "quit", "cancel");
    }
}

/// Starts watching for ⌘Q. Called once, on the main thread, as Haus starts.
#[cfg(target_os = "macos")]
pub fn watch(app: &AppHandle) {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject, Bool};

    const KEY_DOWN: usize = 10;
    const KEY_UP: usize = 11;
    const FLAGS_CHANGED: usize = 12;
    const KEY_Q: u16 = 12;
    const SHIFT: usize = 1 << 17;
    const CONTROL: usize = 1 << 18;
    const OPTION: usize = 1 << 19;
    const COMMAND: usize = 1 << 20;

    let Some(ns_event) = AnyClass::get(c"NSEvent") else { return };
    let app = app.clone();
    let block = RcBlock::new(move |event: *mut AnyObject| -> *mut AnyObject {
        let Some(seen) = (unsafe { event.as_ref() }) else { return event };
        let (kind, flags): (usize, usize) = unsafe { (msg_send![seen, type], msg_send![seen, modifierFlags]) };
        match kind {
            KEY_DOWN => {
                let key: u16 = unsafe { msg_send![seen, keyCode] };
                if key == KEY_Q && flags & (SHIFT | CONTROL | OPTION | COMMAND) == COMMAND {
                    let (at, repeat): (f64, Bool) = unsafe { (msg_send![seen, timestamp], msg_send![seen, isARepeat]) };
                    if !repeat.as_bool() {
                        let first_repeat: f64 = unsafe { msg_send![ns_event, keyRepeatDelay] };
                        start(&app, at, first_repeat > NO_REPEAT);
                    } else if held_long_enough(*since(), at) {
                        app.exit(0);
                    }
                    // Kept from the menu, which would quit at once.
                    return std::ptr::null_mut();
                }
            }
            KEY_UP => {
                let key: u16 = unsafe { msg_send![seen, keyCode] };
                if key == KEY_Q {
                    cancel(&app);
                }
            }
            FLAGS_CHANGED if flags & COMMAND == 0 => cancel(&app),
            _ => {}
        }
        event
    });
    let mask: u64 = (1 << KEY_DOWN) | (1 << KEY_UP) | (1 << FLAGS_CHANGED);
    // The monitor lives as long as Haus does: AppKit keeps it (and a copy of the block) until it is removed, which it never is.
    let _monitor: *mut AnyObject = unsafe { msg_send![ns_event, addLocalMonitorForEventsMatchingMask: mask, handler: &*block] };
}

#[cfg(not(target_os = "macos"))]
pub fn watch(_app: &AppHandle) {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_tap_never_counts_and_a_full_hold_does() {
        assert!(!held_long_enough(Some(10.0), 10.5));
        assert!(held_long_enough(Some(10.0), 11.0));
    }

    #[test]
    fn a_repeat_of_a_press_that_began_elsewhere_is_nothing() {
        assert!(!held_long_enough(None, 99.0));
    }
}
