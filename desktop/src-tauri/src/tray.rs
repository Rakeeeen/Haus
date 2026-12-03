//! The menu bar mark. Haus's page tells it what to show (`set_tray`, from `app/DesktopTray.tsx`): the menu's items, and the
//! focus timer while a session runs. It shows the Haus logo when no session runs, and a clock with the time left beside
//! it while one does. The clock is moved here, from the timer's numbers, once a second, so it keeps time even while the
//! window is hidden and the page inside it is slowed down by macOS.
//!
//! A click on one of the page's items is handed back to the page (`haus:tray`), which does it as its own buttons would.

use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::Deserialize;
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager, State};

use crate::clock_icon;
use crate::settings::SettingsStore;

const TRAY_ID: &str = "haus";
const LOGO: &[u8] = include_bytes!("../icons/tray-logo.png");

/// The focus timer as the page last saw it.
#[derive(Clone, Debug, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TrayTimer {
    pub running: bool,
    /// "focus" or "break".
    pub mode: String,
    /// Seconds left at `at` (below zero: the overtime of a focus session).
    pub remaining: f64,
    /// The whole session, in seconds.
    pub total: f64,
    /// When those numbers were true (ms since 1970).
    pub at: f64,
}

/// One of the page's menu items.
#[derive(Clone, Debug, Deserialize, PartialEq)]
pub struct TrayItem {
    pub id: String,
    pub label: String,
    pub enabled: bool,
}

#[derive(Clone, Debug, Default, Deserialize, PartialEq)]
pub struct TrayState {
    pub timer: Option<TrayTimer>,
    pub items: Vec<TrayItem>,
}

/// What the page asked for, and what the menu bar shows now (so an unchanged picture isn't set again).
#[derive(Default)]
pub struct TrayStore {
    state: Mutex<TrayState>,
    shown: Mutex<String>,
}

fn now_ms() -> f64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as f64).unwrap_or(0.0)
}

fn two(n: u64) -> String {
    format!("{n:02}")
}

/// The clock's hand (seconds into the session) and its text, now.
fn clock_face(timer: &TrayTimer, now: f64) -> (f64, String) {
    let passed = if timer.running { ((now - timer.at) / 1000.0).max(0.0) } else { 0.0 };
    let remaining = timer.remaining - passed;
    let text = if remaining < 0.0 && timer.mode == "focus" {
        let over = (-remaining).floor() as u64;
        format!("+{}:{}", two(over / 60), two(over % 60))
    } else {
        let left = remaining.max(0.0).ceil() as u64;
        format!("{}:{}", two(left / 60), two(left % 60))
    };
    (timer.total - remaining, text)
}

/// Puts the logo or the clock in the menu bar, if it isn't already showing.
fn refresh(app: &AppHandle) {
    let store = app.state::<TrayStore>();
    let timer = store.state.lock().unwrap().timer.clone();
    let show_time = app.state::<SettingsStore>().0.lock().unwrap().show_time;
    let Some(tray) = app.tray_by_id(TRAY_ID) else { return };
    let face = timer.as_ref().map(|timer| clock_face(timer, now_ms())).map(|(elapsed, text)| (elapsed, if show_time { text } else { String::new() }));
    // The hand moves a sixtieth of a turn each second, so the picture changes once a second: its key is the second shown.
    let key = face.as_ref().map(|(elapsed, text)| format!("{}|{text}", elapsed.floor())).unwrap_or_else(|| "logo".into());
    let mut shown = store.shown.lock().unwrap();
    if *shown == key {
        return;
    }
    let (rgba, width, height) = match &face {
        Some((elapsed, _)) => clock_icon::render(*elapsed),
        None => match Image::from_bytes(LOGO) {
            Ok(logo) => (logo.rgba().to_vec(), logo.width(), logo.height()),
            Err(_) => return,
        },
    };
    let title = face.map(|(_, text)| text).filter(|text| !text.is_empty());
    // Handed over at its Retina scale: Tauri's own `set_icon` says 1 pixel = 1 point, which draws a 36 px picture at the
    // menu bar's full 22 pt, stretched over 44 screen pixels — too big, and blurred.
    let Ok(icon) = tray_icon::Icon::from_rgba_with_scale(rgba, width, height, clock_icon::SCALE) else { return };
    let drawn = tray.with_inner_tray_icon(move |inner| {
        inner.set_icon_templated(Some(icon)).is_ok() && {
            // The time is the status item's own text, in the menu bar's font as the Mac's clock is, with digits of one
            // width so it doesn't shift as it counts.
            inner.set_title(title.as_deref());
            #[cfg(target_os = "macos")]
            if let Some(item) = inner.ns_status_item() {
                unsafe { use_menu_bar_digits(objc2::rc::Retained::as_ptr(&item).cast()) };
            }
            true
        }
    });
    if drawn.unwrap_or(false) {
        *shown = key;
    }
}

/// Sets the status item's text in the menu bar's font, with digits all of one width.
#[cfg(target_os = "macos")]
unsafe fn use_menu_bar_digits(item: *const objc2::runtime::AnyObject) {
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject};
    let Some(item) = item.as_ref() else { return };
    let button: *mut AnyObject = msg_send![item, button];
    let Some(button) = button.as_ref() else { return };
    let Some(font_class) = AnyClass::get(c"NSFont") else { return };
    let menu_bar: *mut AnyObject = msg_send![font_class, menuBarFontOfSize: 0.0f64];
    let size: f64 = menu_bar.as_ref().map(|font| msg_send![font, pointSize]).unwrap_or(13.0);
    const REGULAR: f64 = 0.0;
    let font: *mut AnyObject = msg_send![font_class, monospacedDigitSystemFontOfSize: size, weight: REGULAR];
    if !font.is_null() {
        let _: () = msg_send![button, setFont: font];
    }
}

/// The settings changed (the time beside the clock, say): draw the mark again.
pub fn settings_changed(app: &AppHandle) {
    app.state::<TrayStore>().shown.lock().unwrap().clear();
    refresh(app);
}

fn build_menu(app: &AppHandle, items: &[TrayItem]) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    for item in items {
        menu.append(&MenuItem::with_id(app, &item.id, &item.label, item.enabled, None::<&str>)?)?;
    }
    if !items.is_empty() {
        menu.append(&PredefinedMenuItem::separator(app)?)?;
    }
    menu.append(&MenuItem::with_id(app, "open", "Open Haus", true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "settings", "Settings…", true, None::<&str>)?)?;
    menu.append(&MenuItem::with_id(app, "quit", "Quit Haus", true, None::<&str>)?)?;
    Ok(menu)
}

fn on_menu(app: &AppHandle, id: &str) {
    match id {
        "open" => crate::show_main_window(app),
        "settings" => crate::open_settings(app),
        "quit" => app.exit(0),
        page_action => crate::tell_page(app, "tray", page_action),
    }
}

/// Puts the mark in the menu bar and starts the clock that moves its hand.
pub fn create(app: &AppHandle) -> tauri::Result<()> {
    TrayIconBuilder::with_id(TRAY_ID)
        .icon_templated(Image::from_bytes(LOGO)?)
        .tooltip("Haus")
        .menu(&build_menu(app, &[])?)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| on_menu(app, event.id().as_ref()))
        .build(app)?;
    // At once, at the right scale (the builder's picture above is Tauri's 1×).
    refresh(app);

    let handle = app.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(250));
        let handle_inner = handle.clone();
        let _ = handle.run_on_main_thread(move || refresh(&handle_inner));
    });
    Ok(())
}

/// The page's word on what the menu bar shows.
#[tauri::command]
pub fn set_tray(app: AppHandle, store: State<'_, TrayStore>, state: TrayState) -> Result<(), String> {
    let items_changed = {
        let mut current = store.state.lock().unwrap();
        let changed = current.items != state.items;
        *current = state.clone();
        changed
    };
    if items_changed {
        if let Some(tray) = app.tray_by_id(TRAY_ID) {
            let menu = build_menu(&app, &state.items).map_err(|e| e.to_string())?;
            tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
        }
    }
    store.shown.lock().unwrap().clear();
    refresh(&app);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn timer(running: bool, mode: &str, remaining: f64) -> TrayTimer {
        TrayTimer { running, mode: mode.into(), remaining, total: 1500.0, at: 1_000_000.0 }
    }

    #[test]
    fn a_running_timer_counts_down_from_when_it_was_sent() {
        assert_eq!(clock_face(&timer(true, "focus", 600.0), 1_000_000.0 + 61_000.0).1, "08:59");
    }

    #[test]
    fn a_paused_timer_stands_still() {
        assert_eq!(clock_face(&timer(false, "focus", 600.0), 1_000_000.0 + 61_000.0).1, "10:00");
    }

    #[test]
    fn focus_runs_into_overtime() {
        let (elapsed, text) = clock_face(&timer(true, "focus", 5.0), 1_000_000.0 + 25_000.0);
        assert_eq!(text, "+00:20");
        assert_eq!(elapsed, 1520.0);
    }

    #[test]
    fn a_break_stops_at_zero() {
        assert_eq!(clock_face(&timer(true, "break", 5.0), 1_000_000.0 + 25_000.0).1, "00:00");
    }
}
