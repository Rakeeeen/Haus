//! "Open at login", kept by macOS itself (`SMAppService`, the Login Items list in System Settings): the item is the app,
//! wherever it is, not a file pointing at one path. Turned on, macOS says so in a notification; if it wants the person's
//! approval first, System Settings opens at Login Items.
//!
//! Haus once kept it as a launch agent file (`~/Library/LaunchAgents/Haus.plist`, written with the path of the copy that
//! turned it on, so another copy, a test build, stayed the one that started). That file is taken away on start, and its
//! "on" carried over.

#[cfg(target_os = "macos")]
mod mac {
    use objc2::msg_send;
    use objc2::runtime::{AnyClass, AnyObject, Bool};

    #[link(name = "ServiceManagement", kind = "framework")]
    extern "C" {}

    const ENABLED: isize = 1;
    const REQUIRES_APPROVAL: isize = 2;

    fn service() -> Option<&'static AnyObject> {
        let class = AnyClass::get(c"SMAppService")?;
        unsafe {
            let service: *mut AnyObject = msg_send![class, mainAppService];
            service.as_ref()
        }
    }

    pub fn status() -> isize {
        service().map(|service| unsafe { msg_send![service, status] }).unwrap_or(0)
    }

    pub fn is_on() -> bool {
        matches!(status(), ENABLED | REQUIRES_APPROVAL)
    }

    pub fn set(on: bool) -> Result<(), String> {
        let service = service().ok_or("Login items need macOS 13")?;
        let mut error: *mut AnyObject = std::ptr::null_mut();
        let done: Bool = unsafe {
            if on {
                msg_send![service, registerAndReturnError: &mut error]
            } else {
                msg_send![service, unregisterAndReturnError: &mut error]
            }
        };
        if on && status() == REQUIRES_APPROVAL {
            open_login_items();
        }
        if done.as_bool() || (on && is_on()) || (!on && !is_on()) {
            return Ok(());
        }
        let message = unsafe { error.as_ref() }
            .map(|error| {
                let text: *mut objc2_foundation::NSString = unsafe { msg_send![error, localizedDescription] };
                unsafe { text.as_ref() }.map(|text| text.to_string()).unwrap_or_default()
            })
            .unwrap_or_else(|| "macOS refused the login item".into());
        Err(message)
    }

    pub fn open_login_items() {
        if let Some(class) = AnyClass::get(c"SMAppService") {
            let _: () = unsafe { msg_send![class, openSystemSettingsLoginItems] };
        }
    }

    /// Whether macOS started Haus as a login item: the "open application" Apple event it was started with says so.
    /// Asked while Haus starts (Tauri's setup), when that event is still the current one.
    pub fn launched_at_login() -> bool {
        const OPEN_APPLICATION: u32 = u32::from_be_bytes(*b"oapp");
        const PROPERTY_DATA: u32 = u32::from_be_bytes(*b"prdt");
        const LAUNCHED_AS_LOGIN_ITEM: u32 = u32::from_be_bytes(*b"lgit");
        let Some(class) = AnyClass::get(c"NSAppleEventManager") else { return false };
        unsafe {
            let manager: *mut AnyObject = msg_send![class, sharedAppleEventManager];
            let Some(manager) = manager.as_ref() else { return false };
            let event: *mut AnyObject = msg_send![manager, currentAppleEvent];
            let Some(event) = event.as_ref() else { return false };
            let id: u32 = msg_send![event, eventID];
            if id != OPEN_APPLICATION {
                return false;
            }
            let property: *mut AnyObject = msg_send![event, paramDescriptorForKeyword: PROPERTY_DATA];
            let Some(property) = property.as_ref() else { return false };
            let code: u32 = msg_send![property, enumCodeValue];
            code == LAUNCHED_AS_LOGIN_ITEM
        }
    }
}

/// Whether Haus opens at login (or will, once the person approves it in System Settings).
pub fn is_on() -> bool {
    #[cfg(target_os = "macos")]
    return mac::is_on();
    #[cfg(not(target_os = "macos"))]
    false
}

/// Turns "open at login" on or off.
pub fn set(on: bool) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    return mac::set(on);
    #[cfg(not(target_os = "macos"))]
    {
        let _ = on;
        Err("Only on the Mac".into())
    }
}

/// The argument the old launch agent started Haus with.
const OLD_LOGIN_ARG: &str = "--login";

/// Whether this start was a login item's.
pub fn launched_at_login() -> bool {
    if std::env::args().any(|arg| arg == OLD_LOGIN_ARG) {
        return true;
    }
    #[cfg(target_os = "macos")]
    return mac::launched_at_login();
    #[cfg(not(target_os = "macos"))]
    false
}

/// Takes away the old launch agent file, and keeps "open at login" on if it was.
pub fn move_from_old_agent() {
    let Some(home) = std::env::var_os("HOME") else { return };
    let file = std::path::Path::new(&home).join("Library/LaunchAgents/Haus.plist");
    let Ok(text) = std::fs::read_to_string(&file) else { return };
    if !text.contains("Haus.app/Contents/MacOS/haus") {
        return;
    }
    if std::fs::remove_file(&file).is_ok() && !is_on() {
        let _ = set(true);
    }
}
