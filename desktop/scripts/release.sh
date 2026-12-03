#!/usr/bin/env bash
# Builds Haus for Mac and publishes it as the newest GitHub release, which "Check for Updates…" in the app finds.
#
#   1. Raise the version in desktop/src-tauri/tauri.conf.json (and Cargo.toml, package.json) — an update must be newer.
#   2. desktop/scripts/release.sh "What changed, in a line or two"
#
# The release holds Haus.dmg (the site's "Install Haus for Mac" downloads it), Haus.app.tar.gz with its signature (what
# the app's updater downloads) and latest.json (what it asks). The update key's private half stays on this Mac
# (~/.tauri/haus-updater.key, or HAUS_UPDATER_KEY): without it the app's updater would refuse the download.
set -euo pipefail

notes="${1:?Say what changed: release.sh \"notes\"}"
here="$(cd "$(dirname "$0")/.." && pwd)"
key="${HAUS_UPDATER_KEY:-$HOME/.tauri/haus-updater.key}"
[ -f "$key" ] || { echo "No update key at $key" >&2; exit 1; }

version="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$here/src-tauri/tauri.conf.json")"
tag="mac-v$version"
repo="Rakeeeen/Haus"
if gh release view "$tag" --repo "$repo" >/dev/null 2>&1; then
  echo "$tag is already released: raise the version first." >&2
  exit 1
fi

cd "$here"
TAURI_SIGNING_PRIVATE_KEY="$(cat "$key")" TAURI_SIGNING_PRIVATE_KEY_PASSWORD="" npm run build

bundle="$here/src-tauri/target/release/bundle"
out="$(mktemp -d)"
cp "$bundle/dmg/Haus_${version}_aarch64.dmg" "$out/Haus.dmg"
cp "$bundle/macos/Haus.app.tar.gz" "$out/Haus.app.tar.gz"
python3 - "$out" "$version" "$notes" "$repo" "$tag" "$bundle/macos/Haus.app.tar.gz.sig" <<'EOF'
import json, sys, datetime
out, version, notes, repo, tag, sig = sys.argv[1:]
manifest = {
    "version": version,
    "notes": notes,
    "pub_date": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    "platforms": {
        "darwin-aarch64": {
            "signature": open(sig).read().strip(),
            "url": f"https://github.com/{repo}/releases/download/{tag}/Haus.app.tar.gz",
        }
    },
}
json.dump(manifest, open(f"{out}/latest.json", "w"), indent=2)
EOF

gh release create "$tag" --repo "$repo" --title "Haus for Mac $version" --notes "$notes

First install: open Haus.dmg and drag Haus into Applications. macOS asks once (System Settings → Privacy & Security → Open Anyway). After that, Haus → Check for Updates… updates it." \
  "$out/Haus.dmg" "$out/Haus.app.tar.gz" "$out/latest.json"
echo "Released $tag"
