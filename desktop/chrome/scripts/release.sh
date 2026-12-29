#!/usr/bin/env bash
# Builds Haus for Mac and publishes it as the newest GitHub release, which "Check for Updates…" in the app finds.
#   1. Raise the version in desktop/chrome/package.json (an update must be newer).
#   2. desktop/chrome/scripts/release.sh "What changed, in a line or two"
# The release holds Haus.tar.gz and haus-chromium.json, which names it with its SHA-512, signed with Haus's update key
# (~/.tauri/haus-updater.key, or HAUS_UPDATER_KEY): without that signature the app refuses the update.
set -euo pipefail

notes="${1:?Say what changed: release.sh \"notes\"}"
here="$(cd "$(dirname "$0")/.." && pwd)"
key="${HAUS_UPDATER_KEY:-$HOME/.tauri/haus-updater.key}"
[ -f "$key" ] || { echo "No update key at $key" >&2; exit 1; }

version="$(node -p "require('$here/package.json').version")"
tag="mac-v$version"
repo="Rakeeeen/Haus"
if gh release view "$tag" --repo "$repo" >/dev/null 2>&1; then
  echo "$tag is already released: raise the version first." >&2
  exit 1
fi

(cd "$here" && npm run build)
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
COPYFILE_DISABLE=1 tar -czf "$out/Haus.tar.gz" -C "$here/dist" Haus.app
node - "$out" "$version" "$notes" "$repo" "$tag" <<'EOF_NODE'
const fs = require('fs'), crypto = require('crypto');
const [out, version, notes, repo, tag] = process.argv.slice(2);
const sha512 = crypto.createHash('sha512').update(fs.readFileSync(`${out}/Haus.tar.gz`)).digest('hex');
const url = `https://github.com/${repo}/releases/download/${tag}/Haus.tar.gz`;
fs.writeFileSync(`${out}/haus-chromium.json`, JSON.stringify({ version, notes, url, sha512 }, null, 2));
EOF_NODE
"$here/../node_modules/.bin/tauri" signer sign -f "$key" -p "" "$out/haus-chromium.json" >/dev/null

gh release create "$tag" --repo "$repo" --title "Haus for Mac $version" --notes "$notes" \
  "$out/Haus.tar.gz" "$out/haus-chromium.json" "$out/haus-chromium.json.sig"
echo "Released $tag"
