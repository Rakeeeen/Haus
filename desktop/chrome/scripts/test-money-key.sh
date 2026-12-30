#!/bin/sh
# Checks native/money-key.swift on this Mac's Secure Enclave, with a build that asks for no finger: it makes a key, signs
# with it, and has the signatures verified the way the Worker does.
set -eu
here="$(cd "$(dirname "$0")/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
swiftc -D SELFTEST -target arm64-apple-macos13.0 "$here/native/money-key.swift" -o "$work/Haus"
made="$("$work/Haus" new "test" first)"
blob="$(printf '%s' "$made" | node -p 'JSON.parse(require("fs").readFileSync(0)).blob')"
signed="$("$work/Haus" sign "test" second "$blob")"
MADE="$made" SIGNED="$signed" node --input-type=module -e '
const made = JSON.parse(process.env.MADE), signed = JSON.parse(process.env.SIGNED);
const key = await crypto.subtle.importKey("spki", Buffer.from(made.publicKey, "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
for (const [signature, text] of [[made.signature, "first"], [signed.signature, "second"]]) {
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, Buffer.from(signature, "base64url"), Buffer.from(text));
  if (!ok) throw new Error(`the signature over "${text}" does not verify`);
}
console.log("money key: made, signed and verified");'
