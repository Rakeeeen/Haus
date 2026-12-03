//! Touch ID for the Mac app. On the website the fingerprint gate uses the browser's passkeys (WebAuthn), which an app's own
//! web view only gets with an Apple-signed entitlement; the app asks macOS directly instead (LocalAuthentication). macOS
//! offers the account password when Touch ID can't be used (a closed lid, say), as it does for its own prompts.

/// Asks for the owner's fingerprint (or the Mac's password); true when it was given.
#[tauri::command]
pub async fn touch_id(reason: String) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || ask(&reason)).await.map_err(|e| e.to_string())?
}

#[cfg(target_os = "macos")]
fn ask(reason: &str) -> Result<bool, String> {
    use block2::RcBlock;
    use objc2::runtime::Bool;
    use objc2_foundation::{NSError, NSString};
    use objc2_local_authentication::{LAContext, LAPolicy};
    use std::sync::mpsc;

    let (send, receive) = mpsc::channel::<bool>();
    // The context lives until the answer is in: letting it go earlier would cancel the prompt.
    let context = unsafe { LAContext::new() };
    let reply = RcBlock::new(move |success: Bool, _error: *mut NSError| {
        let _ = send.send(success.as_bool());
    });
    unsafe {
        context.evaluatePolicy_localizedReason_reply(LAPolicy::DeviceOwnerAuthentication, &NSString::from_str(reason), &reply);
    }
    let answer = receive.recv().map_err(|e| e.to_string());
    drop(context);
    answer
}

#[cfg(not(target_os = "macos"))]
fn ask(_reason: &str) -> Result<bool, String> {
    Err("Touch ID is only on a Mac".into())
}
