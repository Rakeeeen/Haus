// Whether macOS started Haus as a login item: the "open application" Apple event it was started with says so, as the old
// app asked (login_item.rs). Only while Haus is starting is that event still the current one.
#import "haus.h"

static napi_value LaunchedAtLogin(napi_env env, napi_callback_info info) {
  NSAppleEventDescriptor *event = [[NSAppleEventManager sharedAppleEventManager] currentAppleEvent];
  BOOL atLogin = event.eventID == kAEOpenApplication &&
                 [[event paramDescriptorForKeyword:keyAEPropData] enumCodeValue] == keyAELaunchedAsLogInItem;
  napi_value answer;
  napi_get_boolean(env, atLogin, &answer);
  return answer;
}

void HausExportLogin(napi_env env, napi_value exports) {
  HausExport(env, exports, "launchedAtLogin", LaunchedAtLogin);
}
