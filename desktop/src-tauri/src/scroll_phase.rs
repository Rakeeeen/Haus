//! Tells the page when two fingers touch the trackpad to scroll and when they lift (`haus:scroll`: "began", "ended").
//!
//! A page's wheel events carry no "fingers lifted": the Mac keeps sending momentum afterwards, and the page can only guess
//! where the fingers were by how the steps die away. That guess is what made back / forward (`ui/useHistorySwipe`) go while
//! the fingers were still down, and sometimes not go at all. The trackpad's own phases (AppKit's `NSEvent.phase`) say it
//! exactly. Events are only looked at, never taken: the page's wheel events arrive as before.

#[cfg(target_os = "macos")]
use tauri::AppHandle;

/// Starts watching. Called once, on the main thread, as Haus starts.
#[cfg(target_os = "macos")]
pub fn watch(app: &AppHandle) {
    use block2::RcBlock;
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};

    // NSEventTypeScrollWheel, and the bits of NSEventPhase: fingers down on the trackpad, and fingers lifted (or the system
    // took the gesture away).
    const SCROLL_WHEEL: u64 = 22;
    const BEGAN: usize = 1 << 0;
    const ENDED: usize = 1 << 3;
    const CANCELLED: usize = 1 << 4;

    let app = app.clone();
    let block = RcBlock::new(move |event: *mut AnyObject| -> *mut AnyObject {
        if let Some(seen) = unsafe { event.as_ref() } {
            let phase: usize = unsafe { msg_send![seen, phase] };
            if phase & BEGAN != 0 {
                crate::tell_page(&app, "scroll", "began");
            } else if phase & (ENDED | CANCELLED) != 0 {
                crate::tell_page(&app, "scroll", "ended");
            }
        }
        event
    });
    let Some(ns_event) = AnyClass::get(c"NSEvent") else { return };
    // Kept by AppKit (and a copy of the block) for as long as Haus runs.
    let _monitor: *mut AnyObject = unsafe { msg_send![ns_event, addLocalMonitorForEventsMatchingMask: 1u64 << SCROLL_WHEEL, handler: &*block] };
}

#[cfg(not(target_os = "macos"))]
pub fn watch(_app: &tauri::AppHandle) {}
