//! ⌘Q quits only when it is held, as Chrome's "Warn before quitting" does: a press shows "Hold ⌘Q to quit" in the page
//! (`app/QuitHold.tsx`), and Haus ends once ⌘ and Q have stayed down for `HOLD`. Let go earlier and nothing happens, so a
//! ⌘Q meant for another app (or a slip from ⌘W) never closes the focus timer. "Quit Haus" clicked in a menu (the app menu's
//! or the menu bar mark's) quits at once.
//!
//! Whether the keys are still down is asked of the keyboard itself (CoreGraphics), not of Haus's events: macOS doesn't hand
//! an app the key-up of a ⌘ shortcut.

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

use tauri::AppHandle;

/// How long ⌘Q must be held.
pub const HOLD: Duration = Duration::from_millis(600);
const LOOK_EVERY: Duration = Duration::from_millis(20);

static HOLDING: AtomicBool = AtomicBool::new(false);

#[cfg(target_os = "macos")]
#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceKeyState(state: i32, key: u16) -> bool;
    fn CGEventSourceFlagsState(state: i32) -> u64;
    fn CGEventSourceSecondsSinceLastEventType(state: i32, event_type: u32) -> f64;
}

/// Whether ⌘ and Q are down right now (the keyboard as the whole session sees it).
#[cfg(target_os = "macos")]
fn command_q_down() -> bool {
    const COMBINED_SESSION: i32 = 0;
    const KEY_Q: u16 = 12;
    const COMMAND: u64 = 1 << 20;
    unsafe { CGEventSourceKeyState(COMBINED_SESSION, KEY_Q) && CGEventSourceFlagsState(COMBINED_SESSION) & COMMAND != 0 }
}

#[cfg(not(target_os = "macos"))]
fn command_q_down() -> bool {
    false
}

/// Whether the Quit item was reached by the keyboard (⌘Q) rather than clicked: the last key press is newer than the last
/// click. A click in the menu quits at once; only the shortcut must be held.
#[cfg(target_os = "macos")]
fn by_keyboard() -> bool {
    const COMBINED_SESSION: i32 = 0;
    const KEY_DOWN: u32 = 10;
    const LEFT_MOUSE_DOWN: u32 = 1;
    const LEFT_MOUSE_UP: u32 = 2;
    unsafe {
        let key = CGEventSourceSecondsSinceLastEventType(COMBINED_SESSION, KEY_DOWN);
        let mouse = CGEventSourceSecondsSinceLastEventType(COMBINED_SESSION, LEFT_MOUSE_UP)
            .min(CGEventSourceSecondsSinceLastEventType(COMBINED_SESSION, LEFT_MOUSE_DOWN));
        key < mouse
    }
}

#[cfg(not(target_os = "macos"))]
fn by_keyboard() -> bool {
    false
}

/// The app menu's Quit: clicked, Haus quits; by ⌘Q, it must be held. Repeats while it is held are the same press.
pub fn pressed(app: &AppHandle) {
    if !by_keyboard() {
        app.exit(0);
        return;
    }
    if HOLDING.swap(true, Ordering::SeqCst) {
        return;
    }
    crate::tell_page(app, "quit", "hold");
    let app = app.clone();
    std::thread::spawn(move || {
        let started = Instant::now();
        loop {
            std::thread::sleep(LOOK_EVERY);
            if !command_q_down() {
                HOLDING.store(false, Ordering::SeqCst);
                crate::tell_page(&app, "quit", "cancel");
                return;
            }
            if started.elapsed() >= HOLD {
                app.exit(0);
                return;
            }
        }
    });
}
