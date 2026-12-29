// When two fingers touch the trackpad to scroll and when they lift: `watchScroll(listener)` calls it with "began" or
// "ended" and the number of the window under them, as desktop/src-tauri/src/scroll_phase.rs tells the old app's page. A page's wheel events carry no "fingers
// lifted" (the Mac keeps sending momentum), so only AppKit's own phases say it exactly. Events are looked at, never taken.
#import "haus.h"

static napi_threadsafe_function listener = NULL;
static id monitor = nil;

struct Heard {
  const char *phase;
  NSInteger window;
};

static void Deliver(napi_env env, napi_value callback, void *context, void *data) {
  Heard *heard = (Heard *)data;
  if (env != NULL) {
    napi_value undefined, arguments[2];
    napi_get_undefined(env, &undefined);
    napi_create_string_utf8(env, heard->phase, NAPI_AUTO_LENGTH, &arguments[0]);
    napi_create_int64(env, heard->window, &arguments[1]);
    napi_call_function(env, undefined, callback, 2, arguments, NULL);
  }
  delete heard;
}

static void Tell(const char *phase, NSInteger window) {
  if (listener) napi_call_threadsafe_function(listener, new Heard{phase, window}, napi_tsfn_nonblocking);
}

static napi_value WatchScroll(napi_env env, napi_callback_info info) {
  size_t count = 1;
  napi_value callback, name;
  napi_get_cb_info(env, info, &count, &callback, NULL, NULL);
  if (count < 1 || listener) return NULL;
  napi_create_string_utf8(env, "haus-scroll", NAPI_AUTO_LENGTH, &name);
  napi_create_threadsafe_function(env, callback, NULL, name, 0, 1, NULL, NULL, NULL, Deliver, &listener);
  // The monitor lives as long as the app: it must not be what keeps the process from ending.
  napi_unref_threadsafe_function(env, listener);
  monitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskScrollWheel
                                                  handler:^NSEvent *(NSEvent *event) {
                                                    if (event.phase & NSEventPhaseBegan) Tell("began", event.windowNumber);
                                                    else if (event.phase & (NSEventPhaseEnded | NSEventPhaseCancelled)) Tell("ended", event.windowNumber);
                                                    return event;
                                                  }];
  return NULL;
}

#ifdef HAUS_TEST
// Only in the self-test's build: a scroll event with a given phase, put into the app's own queue, as a trackpad's is.
static napi_value PostScroll(napi_env env, napi_callback_info info) {
  size_t count = 1;
  napi_value argument;
  int32_t phase = 0;
  napi_get_cb_info(env, info, &count, &argument, NULL, NULL);
  napi_get_value_int32(env, argument, &phase);
  CGEventRef raw = CGEventCreateScrollWheelEvent(NULL, kCGScrollEventUnitPixel, 2, 0, 12);
  CGEventSetIntegerValueField(raw, kCGScrollWheelEventScrollPhase, phase);
  CGEventSetIntegerValueField(raw, kCGScrollWheelEventIsContinuous, 1);
  [NSApp postEvent:[NSEvent eventWithCGEvent:raw] atStart:NO];
  CFRelease(raw);
  return NULL;
}
#endif

void HausExportScroll(napi_env env, napi_value exports) {
  HausExport(env, exports, "watchScroll", WatchScroll);
#ifdef HAUS_TEST
  HausExport(env, exports, "postScroll", PostScroll);
#endif
}
