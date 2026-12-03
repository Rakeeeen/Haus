//! ⌘Q quits only when it is held, as Chrome's "Warn before quitting" does: a press shows "Hold ⌘Q to quit" in the page
//! (`app/QuitHold.tsx`), and Haus ends once ⌘Q has stayed down for `HOLD`. Let go earlier and nothing happens, so a ⌘Q
//! meant for another app (or a slip from ⌘W) never closes the focus timer. "Quit Haus" clicked in a menu (the app menu's
//! or the menu bar mark's) quits at once.
//!
//! The keys are watched in Haus's own stream of events (an `NSEvent` local monitor), which sees ⌘Q before the menu does
//! and needs no permission. Asking the keyboard itself (CoreGraphics' key state) needs "Input Monitoring", which an app
//! isn't given unless the person grants it — without it the installed app read every ⌘Q as a click and quit at once.

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;

use tauri::AppHandle;

/// How long ⌘Q must be held.
pub const HOLD: Duration = Duration::from_millis(600);

/// Whether ⌘Q is being held now, and which press it is (so a timer left from an earlier press does nothing).
static HOLDING: AtomicBool = AtomicBool::new(false);
static PRESS: AtomicU64 = AtomicU64::new(0);

fn start(app: &AppHandle) {
    if HOLDING.swap(true, Ordering::SeqCst) {
        return;
    }
    let press = PRESS.fetch_add(1, Ordering::SeqCst) + 1;
    crate::tell_page(app, "quit", "hold");
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(HOLD);
        if HOLDING.load(Ordering::SeqCst) && PRESS.load(Ordering::SeqCst) == press {
            app.exit(0);
        }
    });
}

fn cancel(app: &AppHandle) {
    if HOLDING.swap(false, Ordering::SeqCst) {
        crate::tell_page(app, "quit", "cancel");
    }
}

/// Starts watching for ⌘Q. Called once, on the main thread, as Haus starts.
#[cfg(target_os = "macos")]
pub fn watch(app: &AppHandle) {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};

    const KEY_DOWN: usize = 10;
    const KEY_UP: usize = 11;
    const FLAGS_CHANGED: usize = 12;
    const KEY_Q: u16 = 12;
    const SHIFT: usize = 1 << 17;
    const CONTROL: usize = 1 << 18;
    const OPTION: usize = 1 << 19;
    const COMMAND: usize = 1 << 20;

    let app = app.clone();
    let block = RcBlock::new(move |event: *mut AnyObject| -> *mut AnyObject {
        let Some(seen) = (unsafe { event.as_ref() }) else { return event };
        let (kind, flags): (usize, usize) = unsafe { (msg_send![seen, type], msg_send![seen, modifierFlags]) };
        match kind {
            KEY_DOWN => {
                let key: u16 = unsafe { msg_send![seen, keyCode] };
                if key == KEY_Q && flags & (SHIFT | CONTROL | OPTION | COMMAND) == COMMAND {
                    // Its repeats, while it is held, are the same press. Kept from the menu, which would quit at once.
                    start(&app);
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
    let Some(ns_event) = AnyClass::get(c"NSEvent") else { return };
    let mask: u64 = (1 << KEY_DOWN) | (1 << KEY_UP) | (1 << FLAGS_CHANGED);
    // The monitor lives as long as Haus does: AppKit keeps it (and a copy of the block) until it is removed, which it never is.
    let _monitor: *mut AnyObject = unsafe { msg_send![ns_event, addLocalMonitorForEventsMatchingMask: mask, handler: &*block] };
}

#[cfg(not(target_os = "macos"))]
pub fn watch(_app: &AppHandle) {}
