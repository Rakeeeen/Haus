#!/bin/sh
# Builds native/*.mm into build/haus.node. With --test: build/haus-test.node, which also has what the self-test needs.
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"
node_include="$(node -p 'require("path").resolve(process.execPath, "../../include/node")')"
out="$here/build/haus.node"
flags=""
if [ "${1:-}" = "--test" ]; then out="$here/build/haus-test.node"; flags="-DHAUS_TEST"; fi
mkdir -p "$here/build"
# The addon's Node-API symbols are the app's own, found when it loads.
clang++ -std=c++17 -fobjc-arc -O2 -arch arm64 -mmacosx-version-min=13.0 -bundle -undefined dynamic_lookup \
  -DNAPI_VERSION=8 -DNODE_GYP_MODULE_NAME=haus $flags -I "$node_include" \
  -framework Cocoa -framework LocalAuthentication -framework UserNotifications -framework Carbon \
  "$here"/native/*.mm -o "$out"
