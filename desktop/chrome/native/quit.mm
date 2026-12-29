// ⌘Q quits only when it is held, as in Chrome and as the old app did (quit.rs). The proof that it is still held is the
// key's own repeat, stamped with when it happened, so a tap read late can never quit; a timer only where key repeat is
// switched off. A press that began in another app arrives as repeats alone, and is ignored. `watchQuit(listener)` calls
// it with "hold", "cancel" and "quit". `cancelQuit()` for when Haus stops being in front.
#import "haus.h"

static const NSTimeInterval HOLD = 1.0;
// A first repeat later than this (seconds) means key repeat is switched off.
static const NSTimeInterval NO_REPEAT = 3.0;
static const unsigned short KEY_Q = 12;

static napi_threadsafe_function listener = NULL;
static id monitor = nil;
// When the press being held began, on the events' own clock. Negative: ⌘Q isn't held.
static NSTimeInterval since = -1;

static void Deliver(napi_env env, napi_value callback, void *context, void *data) {
  if (env == NULL) return;
  napi_value undefined, state;
  napi_get_undefined(env, &undefined);
  napi_create_string_utf8(env, (const char *)data, NAPI_AUTO_LENGTH, &state);
  napi_call_function(env, undefined, callback, 1, &state, NULL);
}

static void Tell(const char *state) {
  if (listener) napi_call_threadsafe_function(listener, (void *)state, napi_tsfn_nonblocking);
}

static void Cancel(void) {
  if (since < 0) return;
  since = -1;
  Tell("cancel");
}

static void Start(NSTimeInterval at) {
  since = at;
  Tell("hold");
  if ([NSEvent keyRepeatDelay] <= NO_REPEAT) return;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(HOLD * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
    if (since == at) Tell("quit");
  });
}

static NSEvent *Watch(NSEvent *event) {
  NSEventModifierFlags held = event.modifierFlags & (NSEventModifierFlagShift | NSEventModifierFlagControl |
                                                     NSEventModifierFlagOption | NSEventModifierFlagCommand);
  if (event.type == NSEventTypeKeyDown && event.keyCode == KEY_Q && held == NSEventModifierFlagCommand) {
    if (!event.isARepeat) Start(event.timestamp);
    else if (since >= 0 && event.timestamp - since >= HOLD) Tell("quit");
    // Kept from the menu, which would quit at once.
    return nil;
  }
  if (event.type == NSEventTypeKeyUp && event.keyCode == KEY_Q) Cancel();
  if (event.type == NSEventTypeFlagsChanged && !(event.modifierFlags & NSEventModifierFlagCommand)) Cancel();
  return event;
}

static napi_value WatchQuit(napi_env env, napi_callback_info info) {
  size_t count = 1;
  napi_value callback, name;
  napi_get_cb_info(env, info, &count, &callback, NULL, NULL);
  if (count < 1 || listener) return NULL;
  napi_create_string_utf8(env, "haus-quit", NAPI_AUTO_LENGTH, &name);
  napi_create_threadsafe_function(env, callback, NULL, name, 0, 1, NULL, NULL, NULL, Deliver, &listener);
  napi_unref_threadsafe_function(env, listener);
  monitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskKeyDown | NSEventMaskKeyUp | NSEventMaskFlagsChanged
                                                  handler:^NSEvent *(NSEvent *event) { return Watch(event); }];
  return NULL;
}

static napi_value CancelQuit(napi_env env, napi_callback_info info) {
  Cancel();
  return NULL;
}

#ifdef HAUS_TEST
// Only in the self-test's build: ⌘Q going down (or repeating) and up, as the keyboard's would.
static napi_value PostQuitKey(napi_env env, napi_callback_info info) {
  size_t count = 2;
  napi_value arguments[2];
  bool down = false, repeat = false;
  napi_get_cb_info(env, info, &count, arguments, NULL, NULL);
  napi_get_value_bool(env, arguments[0], &down);
  if (count > 1) napi_get_value_bool(env, arguments[1], &repeat);
  NSEvent *event = [NSEvent keyEventWithType:down ? NSEventTypeKeyDown : NSEventTypeKeyUp
                                    location:NSZeroPoint
                               modifierFlags:NSEventModifierFlagCommand
                                   timestamp:NSProcessInfo.processInfo.systemUptime
                                windowNumber:NSApp.keyWindow.windowNumber
                                     context:nil
                                  characters:@"q"
                 charactersIgnoringModifiers:@"q"
                                   isARepeat:repeat
                                     keyCode:KEY_Q];
  [NSApp postEvent:event atStart:NO];
  return NULL;
}
#endif

void HausExportQuit(napi_env env, napi_value exports) {
  HausExport(env, exports, "watchQuit", WatchQuit);
  HausExport(env, exports, "cancelQuit", CancelQuit);
#ifdef HAUS_TEST
  HausExport(env, exports, "postQuitKey", PostQuitKey);
#endif
}
