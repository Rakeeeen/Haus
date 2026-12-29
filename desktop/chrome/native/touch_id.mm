// Touch ID, with the Mac's password when it can't be used (a closed lid): LocalAuthentication offers that, and Electron's
// own prompt has no password. `touchId(reason)` answers through a promise.
#import "haus.h"
#import <LocalAuthentication/LocalAuthentication.h>

struct Asked {
  napi_deferred deferred;
  napi_threadsafe_function reply;
};

static void Answer(napi_env env, napi_value callback, void *context, void *data) {
  Asked *asked = (Asked *)context;
  if (env == NULL) return;
  napi_value given;
  napi_get_boolean(env, data != NULL, &given);
  napi_resolve_deferred(env, asked->deferred, given);
  delete asked;
}

static napi_value TouchId(napi_env env, napi_callback_info info) {
  size_t count = 1, length = 0;
  napi_value argument, promise, name;
  char reason[256] = "open Haus";
  napi_get_cb_info(env, info, &count, &argument, NULL, NULL);
  if (count > 0) napi_get_value_string_utf8(env, argument, reason, sizeof(reason), &length);

  Asked *asked = new Asked();
  napi_create_promise(env, &asked->deferred, &promise);
  napi_create_string_utf8(env, "haus-touch-id", NAPI_AUTO_LENGTH, &name);
  napi_create_threadsafe_function(env, NULL, NULL, name, 0, 1, NULL, NULL, asked, Answer, &asked->reply);
  napi_threadsafe_function reply = asked->reply;

  // The context is kept by the reply: letting it go earlier would cancel the prompt.
  LAContext *context = [[LAContext alloc] init];
  [context evaluatePolicy:LAPolicyDeviceOwnerAuthentication
          localizedReason:[NSString stringWithUTF8String:reason]
                    reply:^(BOOL success, NSError *error) {
                      (void)context;
                      napi_call_threadsafe_function(reply, success ? (void *)1 : NULL, napi_tsfn_blocking);
                      napi_release_threadsafe_function(reply, napi_tsfn_release);
                    }];
  return promise;
}

void HausExportTouchId(napi_env env, napi_value exports) {
  HausExport(env, exports, "touchId", TouchId);
}
