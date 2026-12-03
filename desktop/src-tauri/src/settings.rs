//! The Mac app's own settings (`app/DesktopSettings.tsx` shows them, opened with ⌘, or "Settings…" in the menu bar mark).
//! They belong to this Mac, not to Haus's data, so they live in a small file in the app's folder, not in Firestore.

use std::path::PathBuf;
use std::sync::Mutex;

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_autostart::ManagerExt;

/// The argument the login item starts Haus with, so a start at login can stay in the menu bar.
pub const LOGIN_ARG: &str = "--login";

#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    /// Haus starts when the Mac does (kept by macOS as a login item, read back from there).
    pub open_at_login: bool,
    /// Started at login: the window opens (true), or Haus waits in the menu bar (false).
    pub login_shows_window: bool,
    /// While a focus session runs: the clock and the time left (true), or the clock alone (false).
    pub show_time: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self { open_at_login: false, login_shows_window: false, show_time: true }
    }
}

#[derive(Default)]
pub struct SettingsStore(pub Mutex<Settings>);

fn file(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|dir| dir.join("settings.json"))
}

/// Reads the saved settings (the defaults when there are none), with "open at login" as macOS has it now.
pub fn load(app: &AppHandle) -> Settings {
    let mut settings: Settings = file(app)
        .and_then(|path| std::fs::read_to_string(path).ok())
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default();
    settings.open_at_login = app.autolaunch().is_enabled().unwrap_or(false);
    settings
}

fn save(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = file(app).ok_or("no settings folder")?;
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    std::fs::write(path, serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?).map_err(|e| e.to_string())
}

/// Whether this start was the login item's.
pub fn started_at_login() -> bool {
    std::env::args().any(|arg| arg == LOGIN_ARG)
}

#[tauri::command]
pub fn get_settings(app: AppHandle, store: State<'_, SettingsStore>) -> Settings {
    let settings = load(&app);
    *store.0.lock().unwrap() = settings.clone();
    settings
}

#[tauri::command]
pub fn set_settings(app: AppHandle, store: State<'_, SettingsStore>, settings: Settings) -> Result<Settings, String> {
    let autolaunch = app.autolaunch();
    if settings.open_at_login != autolaunch.is_enabled().unwrap_or(false) {
        let changed = if settings.open_at_login { autolaunch.enable() } else { autolaunch.disable() };
        changed.map_err(|e| e.to_string())?;
    }
    save(&app, &settings)?;
    *store.0.lock().unwrap() = settings.clone();
    crate::tray::settings_changed(&app);
    Ok(load(&app))
}
