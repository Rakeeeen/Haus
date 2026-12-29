// Each part of the addon adds its own functions to the module's exports (module.mm).
#import <Cocoa/Cocoa.h>
#include <node_api.h>

void HausExport(napi_env env, napi_value exports, const char *name, napi_callback call);
void HausExportScroll(napi_env env, napi_value exports);
void HausExportDrag(napi_env env, napi_value exports);
void HausExportTouchId(napi_env env, napi_value exports);
void HausExportQuit(napi_env env, napi_value exports);
void HausExportLogin(napi_env env, napi_value exports);
void HausExportNotify(napi_env env, napi_value exports);
