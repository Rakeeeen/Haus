//! A banner from macOS for something Haus wants said (a task, the water, money). The page decides what and when and plays
//! Haus's own sound (`lib/systemNotify.ts`); this only shows the banner, silently, and asks the Mac's permission the first
//! time. Nothing happens in an unbundled build (`cargo run`), where macOS has no app to show it for.

use block2::RcBlock;
use objc2::runtime::Bool;
use objc2_foundation::{NSBundle, NSError, NSString};
use objc2_user_notifications::{UNAuthorizationOptions, UNMutableNotificationContent, UNNotificationRequest, UNUserNotificationCenter};
use std::time::{SystemTime, UNIX_EPOCH};

#[tauri::command]
pub fn notify(title: String, body: String) {
    if NSBundle::mainBundle().bundleIdentifier().is_none() {
        return;
    }
    let center = UNUserNotificationCenter::currentNotificationCenter();
    // Asked every time: macOS shows its question only once, and remembers the answer.
    let answered = RcBlock::new(|_granted: Bool, _error: *mut NSError| {});
    center.requestAuthorizationWithOptions_completionHandler(UNAuthorizationOptions::Alert, &answered);

    let content = UNMutableNotificationContent::new();
    content.setTitle(&NSString::from_str(&title));
    content.setBody(&NSString::from_str(&body));
    let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or_default();
    let request = UNNotificationRequest::requestWithIdentifier_content_trigger(&NSString::from_str(&format!("haus-{stamp}")), &content, None);
    center.addNotificationRequest_withCompletionHandler(&request, None);
}
