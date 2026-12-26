//! Haus on the Mac: the live site (https://haus.rakeeeen.com) in a window of its own, so every deploy reaches the app
//! without a new download, plus what only an app can do — signing in through the
//! browser (`sign_in`), Touch ID (`touch_id`), the app's own settings (`settings`, ⌘,), updates of
//! the app itself (`updater`), a ⌘Q that must be held (`quit`) and the trackpad's finger phases for the page's swipes
//! (`scroll_phase`).
//!
//! Closing the window hides it: the page keeps running (the focus timer, the notifications), and the Dock icon brings it
//! back. "Quit Haus", or ⌘Q held, ends it.

mod login_item;
mod notify;
mod pointer;
mod quit;
mod scroll_phase;
mod settings;
mod sign_in;
mod touch_id;
mod updater;

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::webview::{NewWindowResponse, PageLoadEvent};
use tauri::{AppHandle, Manager, RunEvent, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

/// Shows the window and brings Haus to the front.
pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// Tells the page something, as a window event `haus:<name>` (`lib/desktopShell.ts` listens with `onDesktopEvent`).
pub fn tell_page(app: &AppHandle, name: &str, detail: &str) {
    if let Some(window) = app.get_webview_window("main") {
        let detail = serde_json::to_string(detail).unwrap_or_default();
        let _ = window.eval(format!("window.dispatchEvent(new CustomEvent('haus:{name}', {{ detail: {detail} }}))"));
    }
}

/// Brings the window up with the settings open in it.
pub fn open_settings(app: &AppHandle) {
    show_main_window(app);
    tell_page(app, "settings", "open");
}

/// Opens a link in the Mac's browser.
fn open_in_browser(url: &Url) {
    let _ = std::process::Command::new("open").arg(url.as_str()).spawn();
}

/// What WebKit doesn't do in an app's own web view unless asked, though Safari and Chrome do it: draw at the screen's
/// full rate (120 Hz on ProMotion and fast monitors, not 60). That is a WebKit feature switch with no public setter, so it is
/// found by its name and skipped quietly if a future WebKit renames it.
#[cfg(target_os = "macos")]
fn tune_webview(window: &WebviewWindow) {
    let _ = window.with_webview(|webview| unsafe {
        use objc2::msg_send;
        use objc2::runtime::{AnyClass, AnyObject, Bool, Sel};
        use objc2_foundation::NSString;

        let view = &*(webview.inner() as *mut AnyObject);
        // Back / forward with two fingers is the page's (`ui/useHistorySwipe`): WebKit's own slides a snapshot of the page,
        // which for a single-page app is blank or stale until it redraws.
        let _: () = msg_send![view, setAllowsBackForwardNavigationGestures: Bool::NO];

        let Some(preferences_class) = AnyClass::get(c"WKPreferences") else { return };
        let features_selector = Sel::register(c"_features");
        let set_selector = Sel::register(c"_setEnabled:forFeature:");
        let can_list: Bool = msg_send![preferences_class, respondsToSelector: features_selector];
        if !can_list.as_bool() {
            return;
        }
        let configuration: *mut AnyObject = msg_send![view, configuration];
        let preferences: *mut AnyObject = msg_send![configuration, preferences];
        let Some(preferences) = preferences.as_ref() else { return };
        let can_set: Bool = msg_send![preferences, respondsToSelector: set_selector];
        if !can_set.as_bool() {
            return;
        }
        let features: *mut AnyObject = msg_send![preferences_class, _features];
        let Some(features) = features.as_ref() else { return };
        let count: usize = msg_send![features, count];
        for index in 0..count {
            let feature: *mut AnyObject = msg_send![features, objectAtIndex: index];
            let key: *mut NSString = msg_send![feature, key];
            if key.as_ref().is_some_and(|key| key.to_string() == "PreferPageRenderingUpdatesNear60FPSEnabled") {
                let _: () = msg_send![preferences, _setEnabled: Bool::NO, forFeature: feature];
            }
        }
    });
}

#[cfg(not(target_os = "macos"))]
fn tune_webview(_window: &WebviewWindow) {}

/// No title bar of its own: the page's tab strip is the title bar, the window's buttons lying over its left end. The page is
/// told, so an older app's page (with a title bar) lays itself out as before.
#[cfg(target_os = "macos")]
fn with_overlay_title_bar<'a, R: tauri::Runtime, M: Manager<R>>(builder: WebviewWindowBuilder<'a, R, M>) -> WebviewWindowBuilder<'a, R, M> {
    builder
        .title_bar_style(tauri::TitleBarStyle::Overlay)
        .hidden_title(true)
        .traffic_light_position(tauri::LogicalPosition::new(14.0, 28.0))
        .initialization_script("window.__hausOverlay = true;")
}

#[cfg(not(target_os = "macos"))]
fn with_overlay_title_bar<'a, R: tauri::Runtime, M: Manager<R>>(builder: WebviewWindowBuilder<'a, R, M>) -> WebviewWindowBuilder<'a, R, M> {
    builder
}

fn create_main_window(app: &AppHandle, visible: bool) -> tauri::Result<()> {
    // The site this build shows: the live one, or a local one while testing (`devUrl`, or `frontendDist` set to a URL).
    let build = &app.config().build;
    let mut homes: Vec<Url> = build.dev_url.iter().cloned().collect();
    if let Some(tauri::utils::config::FrontendDist::Url(url)) = &build.frontend_dist {
        homes.push(url.clone());
    }
    let builder = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title("Haus")
        .inner_size(1280.0, 860.0)
        .min_inner_size(380.0, 560.0)
        .visible(visible)
        // WebKit freezes a page four minutes after its window goes out of sight: no water reminder, no end of a focus session
        // and no bank message until the window came back (macOS 14 and later; Tauri does nothing before that).
        .background_throttling(BackgroundThrottlingPolicy::Disabled)
        // Haus's own pages stay in the window; any other link opens in the browser, as it would from a Mac app.
        .on_navigation(move |url| {
            let ours = url.host_str() == Some("haus.rakeeeen.com") || homes.iter().any(|home| home.origin() == url.origin()) || url.scheme() == "about";
            if !ours {
                open_in_browser(url);
            }
            ours
        })
        .on_new_window(|url, _features| {
            open_in_browser(&url);
            NewWindowResponse::Deny
        });
    let window = with_overlay_title_bar(builder).build()?;
    tune_webview(&window);
    Ok(())
}

/// The Mac's usual app menu, with "Check for Updates…" (`updater.rs`) and "Settings…" (⌘,) where every Mac app has them:
/// under the app's name, after "About"; and
/// its own Quit, whose ⌘Q must be held (`quit.rs`) instead of the system's, which quits at once.
fn app_menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::default(app)?;
    if let Some(first) = menu.items()?.first().and_then(|item| item.as_submenu().cloned()) {
        let settings = MenuItem::with_id(app, "settings", "Settings…", true, Some("CmdOrCtrl+,"))?;
        let check_updates = MenuItem::with_id(app, updater::MENU_ID, "Check for Updates…", true, None::<&str>)?;
        first.insert_items(&[&check_updates, &PredefinedMenuItem::separator(app)?, &settings], 1)?;
        for item in first.items()? {
            if item.as_predefined_menuitem().is_some_and(|quit| quit.text().is_ok_and(|text| text.starts_with("Quit"))) {
                first.remove(&item)?;
            }
        }
        first.append(&MenuItem::with_id(app, "quit-app", "Quit Haus", true, Some("CmdOrCtrl+Q"))?)?;
    }
    // ⌘W closes a tab in the page (`app/useTabs`), and the page closes the window after the last one: so the menu's own
    // "Close Window", which would take the key first, goes.
    for submenu in menu.items()?.iter().filter_map(|item| item.as_submenu()) {
        for item in submenu.items()? {
            if item.as_predefined_menuitem().is_some_and(|close| close.text().is_ok_and(|text| text.starts_with("Close"))) {
                submenu.remove(&item)?;
            }
        }
    }
    Ok(menu)
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(settings::SettingsStore::default())
        .invoke_handler(tauri::generate_handler![
            pointer::set_own_pointer,
            sign_in::start_google_sign_in,
            touch_id::touch_id,
            settings::get_settings,
            settings::set_settings,
            notify::notify
        ])
        .menu(app_menu)
        .on_menu_event(|app, event| {
            match event.id().as_ref() {
                "settings" => open_settings(app),
                updater::MENU_ID => updater::check(app),
                // Reached only by a click: ⌘Q itself is taken before the menu sees it, and must be held (quit.rs).
                "quit-app" => app.exit(0),
                _ => {}
            }
        })
        .on_page_load(|webview, payload| {
            if payload.event() == PageLoadEvent::Started {
                pointer::reset(webview.app_handle());
            }
            // Tells the page the swipe is its to handle (`lib/desktopShell.ts`, `appLeavesSwipeToPage`).
            if payload.event() == PageLoadEvent::Finished {
                let _ = webview.eval("window.__hausPageSwipe = true; document.documentElement.setAttribute('data-page-swipe', '')");
            }
        })
        .setup(|app| {
            let handle = app.handle();
            // Asked first, while the event Haus was started with is still the current one.
            let at_login = login_item::launched_at_login();
            login_item::move_from_old_agent();
            let settings = settings::load(handle);
            *app.state::<settings::SettingsStore>().0.lock().unwrap() = settings.clone();
            // Started at login, Haus can wait in the Dock with no window; opened any other way, its window comes up.
            create_main_window(handle, !at_login || settings.login_shows_window)?;
            quit::watch(handle);
            scroll_phase::watch(handle);
            pointer::watch(handle);
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::Focused(false) = event {
                pointer::give_back(window.app_handle());
                quit::cancel(window.app_handle());
            }
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .build(tauri::generate_context!())
        .expect("Haus could not start")
        .run(|app, event| {
            // A click on the Dock icon while the window is hidden.
            if let RunEvent::Reopen { .. } = event {
                show_main_window(app);
            }
        });
}
