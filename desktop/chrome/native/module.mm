// What the Mac gives an app that Electron doesn't: the trackpad's finger phases, a window drag from the page, Touch ID
// with the password, a ⌘Q that must be held, whether this start was a login's, and a banner that says why it failed.
// Built by scripts/build-native.sh into build/haus.node (Node-API, so it needs no rebuild for another Electron).
#import "haus.h"

void HausExport(napi_env env, napi_value exports, const char *name, napi_callback call) {
  napi_value function;
  napi_create_function(env, name, NAPI_AUTO_LENGTH, call, NULL, &function);
  napi_set_named_property(env, exports, name, function);
}

static napi_value Init(napi_env env, napi_value exports) {
  HausExportScroll(env, exports);
  HausExportDrag(env, exports);
  HausExportTouchId(env, exports);
  HausExportQuit(env, exports);
  HausExportLogin(env, exports);
  HausExportNotify(env, exports);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)
