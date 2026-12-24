fn main() {
    // The app's own commands, so the capability (capabilities/default.json) can let Haus's site call exactly these.
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&["start_google_sign_in", "touch_id", "get_settings", "set_settings", "notify", "set_own_pointer"]),
    ))
    .expect("failed to run tauri-build");
}
