// Moving the window by the page's tab strip. The page says a press landed on an empty part of it (preload.js) and the app
// hands AppKit the press it saw, so the window moves as any Mac window does. A CSS drag region would swallow the mouse,
// and Haus's own drawn pointer would stop over its title bar.
#import "haus.h"

static NSEvent *press = nil;
static id monitor = nil;

static napi_value WatchPresses(napi_env env, napi_callback_info info) {
  if (monitor) return NULL;
  monitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDown
                                                  handler:^NSEvent *(NSEvent *event) {
                                                    press = event;
                                                    return event;
                                                  }];
  return NULL;
}

static napi_value StartDrag(napi_env env, napi_callback_info info) {
  // Already let go: a drag begun now would stick to the pointer.
  if (press.window && ([NSEvent pressedMouseButtons] & 1)) [press.window performWindowDragWithEvent:press];
  return NULL;
}

void HausExportDrag(napi_env env, napi_value exports) {
  HausExport(env, exports, "watchPresses", WatchPresses);
  HausExport(env, exports, "startDrag", StartDrag);
}
