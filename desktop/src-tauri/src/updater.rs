//! "Check for Updates…" in the Haus menu: asks the newest GitHub release (its `latest.json`, written by
//! `desktop/scripts/release.sh`) whether there is a newer app than this one. If there is, it says so and offers "Update",
//! which downloads it, puts it in place of this one and opens it again. If there isn't, it says Haus is up to date.
//!
//! Only the app around the site is updated this way: the site itself (cards, pages, styles) is the live one, and every
//! deploy reaches the app at once. A download is taken only if it is signed with Haus's own update key (Tauri's, free, not
//! Apple's): its public half is in `tauri.conf.json`, its private half stays on the Mac that builds releases.

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_updater::UpdaterExt;

/// The menu item's id.
pub const MENU_ID: &str = "check-updates";

/// A check (or an update) is under way: a second click waits for it.
static BUSY: AtomicBool = AtomicBool::new(false);

fn tell(app: &AppHandle, title: &str, message: &str, kind: MessageDialogKind) {
    app.dialog().message(message).title(title).kind(kind).blocking_show();
}

/// Checks for a newer Haus, and offers it. Runs off the main thread: its dialogs wait for an answer.
pub fn check(app: &AppHandle) {
    if BUSY.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        run(&app);
        BUSY.store(false, Ordering::SeqCst);
    });
}

fn run(app: &AppHandle) {
    let found = app.updater().map_err(|e| e.to_string()).and_then(|updater| {
        tauri::async_runtime::block_on(updater.check()).map_err(|e| e.to_string())
    });
    let update = match found {
        Ok(Some(update)) => update,
        Ok(None) => {
            let version = app.package_info().version.to_string();
            tell(app, "You're up to date", &format!("Haus {version} is the newest version."), MessageDialogKind::Info);
            return;
        }
        Err(error) => {
            tell(app, "Couldn't check for updates", &format!("Check the internet connection and try again.\n\n{error}"), MessageDialogKind::Warning);
            return;
        }
    };

    let mut message = format!("Haus {} is out. You have {}.", update.version, update.current_version);
    if let Some(notes) = update.body.as_deref().map(str::trim).filter(|notes| !notes.is_empty()) {
        message.push_str("\n\n");
        message.push_str(notes);
    }
    let wanted = app
        .dialog()
        .message(message)
        .title("A new version of Haus is available")
        .kind(MessageDialogKind::Info)
        .buttons(MessageDialogButtons::OkCancelCustom("Update".into(), "Later".into()))
        .blocking_show();
    if !wanted {
        return;
    }

    match tauri::async_runtime::block_on(update.download_and_install(|_, _| {}, || {})) {
        // The new Haus is in place: open it.
        Ok(()) => relaunch(app),
        Err(error) => tell(app, "The update didn't install", &format!("Try again in a moment.\n\n{error}"), MessageDialogKind::Warning),
    }
}

/// Opens the new Haus through the system (as a click on its icon would) and quits this one. `app.restart()` starts the program
/// directly instead: the system then still has the old process in the Dock, and a click on it opens a second Haus.
fn relaunch(app: &AppHandle) {
    let bundle = std::env::current_exe().ok().and_then(|exe| exe.ancestors().nth(3).map(|path| path.to_path_buf()));
    match bundle.filter(|path| path.extension().is_some_and(|ext| ext == "app")) {
        Some(bundle) => {
            // Waits for this process to be gone, so `open` starts a fresh one rather than showing this one.
            let _ = std::process::Command::new("/bin/sh")
                .arg("-c")
                .arg("sleep 1; /usr/bin/open \"$0\"")
                .arg(bundle)
                .spawn();
            app.exit(0);
        }
        None => app.restart(),
    }
}
