// A banner from macOS for something Haus wants said, silent (the page plays Haus's own sound), as the old app's
// notify.rs. `notify(title, body)` answers through a promise: "shown", or why macOS would not show it. The first call
// asks the Mac's permission and waits for the answer, so the first banner is not lost.
#import "haus.h"
#import <UserNotifications/UserNotifications.h>

struct Notice {
  napi_deferred deferred;
  napi_threadsafe_function reply;
};

static void Answer(napi_env env, napi_value callback, void *context, void *data) {
  Notice *notice = (Notice *)context;
  NSString *words = CFBridgingRelease(data);
  if (env == NULL) return;
  napi_value said;
  napi_create_string_utf8(env, words.UTF8String, NAPI_AUTO_LENGTH, &said);
  napi_resolve_deferred(env, notice->deferred, said);
  delete notice;
}

static void Say(napi_threadsafe_function reply, NSString *words) {
  napi_call_threadsafe_function(reply, (void *)CFBridgingRetain(words), napi_tsfn_blocking);
  napi_release_threadsafe_function(reply, napi_tsfn_release);
}

static NSString *Text(napi_env env, napi_value value) {
  size_t length = 0;
  napi_get_value_string_utf8(env, value, NULL, 0, &length);
  NSMutableData *buffer = [NSMutableData dataWithLength:length + 1];
  napi_get_value_string_utf8(env, value, (char *)buffer.mutableBytes, length + 1, &length);
  return [NSString stringWithUTF8String:(const char *)buffer.bytes] ?: @"";
}

static napi_value Notify(napi_env env, napi_callback_info info) {
  size_t count = 2;
  napi_value arguments[2], promise, name;
  napi_get_cb_info(env, info, &count, arguments, NULL, NULL);
  NSString *title = Text(env, arguments[0]), *body = Text(env, arguments[1]);

  Notice *notice = new Notice();
  napi_create_promise(env, &notice->deferred, &promise);
  napi_create_string_utf8(env, "haus-notify", NAPI_AUTO_LENGTH, &name);
  napi_create_threadsafe_function(env, NULL, NULL, name, 0, 1, NULL, NULL, notice, Answer, &notice->reply);
  napi_threadsafe_function reply = notice->reply;

  // An unbundled program has no name to show a banner under, and asking would crash it.
  if (!NSBundle.mainBundle.bundleIdentifier) {
    Say(reply, @"no bundle");
    return promise;
  }
  UNUserNotificationCenter *center = UNUserNotificationCenter.currentNotificationCenter;
  [center requestAuthorizationWithOptions:UNAuthorizationOptionAlert
                        completionHandler:^(BOOL granted, NSError *error) {
                          if (!granted) return Say(reply, error.localizedDescription ?: @"not allowed");
                          UNMutableNotificationContent *content = [[UNMutableNotificationContent alloc] init];
                          content.title = title;
                          content.body = body;
                          NSString *identifier = [NSString stringWithFormat:@"haus-%@", NSUUID.UUID.UUIDString];
                          [center addNotificationRequest:[UNNotificationRequest requestWithIdentifier:identifier content:content trigger:nil]
                                   withCompletionHandler:^(NSError *failed) { Say(reply, failed.localizedDescription ?: @"shown"); }];
                        }];
  return promise;
}

void HausExportNotify(napi_env env, napi_value exports) {
  HausExport(env, exports, "notify", Notify);
}
