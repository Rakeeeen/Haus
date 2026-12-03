//! Zoom in the Mac app is the magnifying kind, as a pinch in Safari: the page stays laid out as it is and the view is
//! enlarged around the pointer. A pinch on the trackpad is the web view's own (`allowsMagnification`); the mouse wheel
//! with ⌘ or ⌃, and ⌘+ / ⌘− / ⌘0, come from the page (`app/useDesktopZoom.ts`) as `magnify`.
//!
//! While the page is magnified, Haus's own drawn cursor can't follow it (it is drawn in the page, which doesn't know the
//! view is enlarged), so the page is told (`haus:magnified`) and shows the Mac's cursor until the zoom is back to 1.

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use tauri::{AppHandle, Manager};

/// How often the magnification is looked at (a pinch ends between two looks).
const WATCH_EVERY: Duration = Duration::from_millis(60);
/// How far in the view can be magnified.
const MOST: f64 = 5.0;

/// Magnifies the view by `factor` around the pointer (`0` puts it back to 1).
#[tauri::command]
pub fn magnify(app: AppHandle, factor: f64) {
    #[cfg(target_os = "macos")]
    if let Some(window) = app.get_webview_window("main") {
        let app_for_page = app.clone();
        let _ = window.with_webview(move |webview| unsafe {
            use objc2::msg_send;
            use objc2::runtime::AnyObject;
            use objc2_foundation::NSPoint;

            let view = &*(webview.inner() as *mut AnyObject);
            let now: f64 = msg_send![view, magnification];
            let next = if factor <= 0.0 { 1.0 } else { (now * factor).clamp(1.0, MOST) };
            if (next - now).abs() < 1e-4 {
                return;
            }
            let window: *mut AnyObject = msg_send![view, window];
            let Some(window) = window.as_ref() else { return };
            let in_window: NSPoint = msg_send![window, mouseLocationOutsideOfEventStream];
            let nil: *const AnyObject = std::ptr::null();
            let at: NSPoint = msg_send![view, convertPoint: in_window, fromView: nil];
            // The view runs under the title bar; the page starts `inset` below its top.
            let inset = top_inset(view);
            // WebKit doesn't keep the given point still: it scrolls to (scroll − point − inset) × ratio (WebPage::
            // scalePageInViewCoordinates). For the spot under the pointer, p (in the page), to stay where it is, the new
            // scroll must be (scroll + p) × ratio − p, which it gives for the point −p × (1 − 1 / ratio) − inset.
            let keep = -(1.0 - now / next);
            let anchor = NSPoint::new(at.x * keep, (at.y - inset) * keep - inset);
            let _: () = msg_send![view, setMagnification: next, centeredAtPoint: anchor];
            // The page hears it now, not at the watcher's next look, so its drawn cursor never shows in the wrong place.
            tell_magnified(&app_for_page, next > 1.001);
        });
    }
    #[cfg(not(target_os = "macos"))]
    let _ = (app, factor);
}

/// How far below the view's top the page starts (WebKit's top content inset, the title bar's height), if WebKit says.
#[cfg(target_os = "macos")]
unsafe fn top_inset(view: &objc2::runtime::AnyObject) -> f64 {
    use objc2::msg_send;
    use objc2::runtime::{Bool, Sel};
    let can: Bool = msg_send![view, respondsToSelector: Sel::register(c"_topContentInset")];
    if can.as_bool() { msg_send![view, _topContentInset] } else { 0.0 }
}

static MAGNIFIED: AtomicBool = AtomicBool::new(false);

/// Tells the page whether the view is magnified, when that has changed.
fn tell_magnified(app: &AppHandle, magnified: bool) {
    if MAGNIFIED.swap(magnified, Ordering::Relaxed) != magnified {
        crate::tell_page(app, "magnified", if magnified { "yes" } else { "no" });
    }
}

/// A page that has just loaded knows nothing yet: what is true is told again at the next look.
pub fn page_loaded() {
    MAGNIFIED.store(false, Ordering::Relaxed);
}

/// Watches the view's magnification (a pinch changes it without telling anyone) and tells the page when it leaves or
/// comes back to 1.
pub fn watch(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(WATCH_EVERY);
        let handle = app.clone();
        let Some(window) = app.get_webview_window("main") else { continue };
        let _ = window.with_webview(move |webview| unsafe {
            #[cfg(target_os = "macos")]
            {
                use objc2::msg_send;
                use objc2::runtime::AnyObject;
                let view = &*(webview.inner() as *mut AnyObject);
                let now: f64 = msg_send![view, magnification];
                tell_magnified(&handle, now > 1.001);
            }
            #[cfg(not(target_os = "macos"))]
            let _ = (webview, &handle);
        });
    });
}
