//! One pointer in Haus's window: its own. The page draws it, so the Mac's arrow has to be off while the mouse is over the
//! page. Asking to hide it "until the mouse moves" (what CSS `cursor: none` does) is not enough: in the title bar AppKit
//! brings the arrow back as a press is let go. So the app holds the arrow hidden itself (`[NSCursor hide]`) from the moment
//! the mouse is over the page until it leaves: nothing else can show it in between. Every mouse event of Haus's decides
//! again, and the arrow comes back over the window's buttons and edges, in other windows, and when Haus isn't in front.

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::AppHandle;

/// Whether the page is drawing a pointer of its own now. A page that hasn't said so keeps the Mac's.
static OWN: AtomicBool = AtomicBool::new(false);
/// Whether the arrow is held hidden now, so each hide is matched by one unhide.
static HIDDEN: AtomicBool = AtomicBool::new(false);

/// Hides or shows the Mac's arrow. Main thread only.
#[cfg(target_os = "macos")]
fn hold(hidden: bool) {
    use objc2::msg_send;
    use objc2::runtime::AnyClass;
    let Some(cursor) = AnyClass::get(c"NSCursor") else { return };
    if HIDDEN.swap(hidden, Ordering::SeqCst) == hidden {
        return;
    }
    unsafe {
        if hidden {
            let _: () = msg_send![cursor, hide];
        } else {
            let _: () = msg_send![cursor, unhide];
        }
    }
}

#[cfg(not(target_os = "macos"))]
fn hold(_hidden: bool) {}

/// Gives the arrow back (the window lost focus, a page is loading, the page stopped drawing its own). From any thread.
pub fn give_back(app: &AppHandle) {
    let _ = app.run_on_main_thread(|| hold(false));
}

#[tauri::command]
pub fn set_own_pointer(app: AppHandle, own: bool) {
    OWN.store(own, Ordering::SeqCst);
    if !own {
        give_back(&app);
    }
}

/// A page is loading: until it says otherwise, the pointer is the Mac's.
pub fn reset(app: &AppHandle) {
    OWN.store(false, Ordering::SeqCst);
    give_back(app);
}

/// Room left to the system at the window's edges (its resize arrows) and around its three buttons at the top left.
#[cfg(target_os = "macos")]
const EDGE: f64 = 5.0;
#[cfg(target_os = "macos")]
const BUTTONS: (f64, f64) = (76.0, 44.0);

/// Starts watching the mouse. Called once, on the main thread, after the window exists.
#[cfg(target_os = "macos")]
pub fn watch(app: &AppHandle) {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};
    use objc2_foundation::{NSPoint, NSRect};
    use tauri::Manager;

    // Down and up of both buttons, moved, both drags, and the pointer crossing a tracking area's line.
    const MOUSE: u64 = (1 << 1) | (1 << 2) | (1 << 3) | (1 << 4) | (1 << 5) | (1 << 6) | (1 << 7) | (1 << 8) | (1 << 9);

    let Some(Ok(main)) = app.get_webview_window("main").map(|window| window.ns_window()) else { return };
    let main = main as usize;
    let over_page = move |seen: &AnyObject| -> bool {
        let window: *mut AnyObject = unsafe { msg_send![seen, window] };
        if window as usize != main {
            return false;
        }
        let Some(window) = (unsafe { window.as_ref() }) else { return false };
        let at: NSPoint = unsafe { msg_send![seen, locationInWindow] };
        let content: *mut AnyObject = unsafe { msg_send![window, contentView] };
        let Some(content) = (unsafe { content.as_ref() }) else { return false };
        let size = unsafe { let frame: NSRect = msg_send![content, frame]; frame.size };
        let inside = at.x > EDGE && at.x < size.width - EDGE && at.y > EDGE && at.y < size.height - EDGE;
        let on_buttons = at.x < BUTTONS.0 && at.y > size.height - BUTTONS.1;
        inside && !on_buttons
    };
    let block = RcBlock::new(move |event: *mut AnyObject| -> *mut AnyObject {
        if let Some(seen) = unsafe { event.as_ref() } {
            hold(OWN.load(Ordering::SeqCst) && over_page(seen));
        }
        event
    });
    let Some(ns_event) = AnyClass::get(c"NSEvent") else { return };
    // The monitor lives as long as Haus does: AppKit keeps it (and a copy of the block) until it is removed, which it never is.
    let _monitor: *mut AnyObject = unsafe { msg_send![ns_event, addLocalMonitorForEventsMatchingMask: MOUSE, handler: &*block] };
}

#[cfg(not(target_os = "macos"))]
pub fn watch(_app: &AppHandle) {}
