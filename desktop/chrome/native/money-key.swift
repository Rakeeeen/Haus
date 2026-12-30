// The Mac app's key to Hamed's money (SPEC 3.7): a P-256 key inside the Secure Enclave that signs only after Touch ID
// (or the Mac's password). An app's web view has no passkeys, so the app keeps this one and the Worker checks its
// signatures. The program is called Haus because the fingerprint prompt names it.
//
//   Haus new "<reason>" <challenge>          makes a key and signs the challenge: {"blob":…,"publicKey":…,"signature":…}
//   Haus sign "<reason>" <challenge> <blob>  signs with that key: {"signature":…}
//
// `blob` is the Enclave's own wrapping of the key: useless on any other Mac. {"cancelled":true} when the finger says no.
import CryptoKit
import Foundation
import LocalAuthentication

func say(_ answer: [String: Any]) -> Never {
  guard let data = try? JSONSerialization.data(withJSONObject: answer) else { exit(1) }
  FileHandle.standardOutput.write(data)
  exit(0)
}

func fail(_ why: String) -> Never {
  FileHandle.standardError.write(Data(why.utf8))
  exit(1)
}

func base64url(_ data: Data) -> String {
  data.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
}

let arguments = CommandLine.arguments
guard arguments.count >= 4, ["new", "sign"].contains(arguments[1]) else { fail("usage") }
let (command, reason, challenge) = (arguments[1], arguments[2], arguments[3])
guard SecureEnclave.isAvailable else { fail("no Secure Enclave") }
var problem: Unmanaged<CFError>?
// Built with -D SELFTEST (scripts/test-money-key.sh), a key asks for no finger, so that it can be checked unattended.
// The app's own build never is.
#if SELFTEST
let flags: SecAccessControlCreateFlags = [.privateKeyUsage]
let asksFinger = false
#else
let flags: SecAccessControlCreateFlags = [.privateKeyUsage, .userPresence]
let asksFinger = true
#endif
guard let access = SecAccessControlCreateWithFlags(nil, kSecAttrAccessibleWhenUnlockedThisDeviceOnly, flags, &problem) else { fail("no access rule") }

/// The finger first, so a "no" is told apart from a key that can't be used.
func allowed() -> LAContext {
  let context = LAContext()
  context.localizedReason = reason
  if !asksFinger { return context }
  let done = DispatchSemaphore(value: 0)
  var refused: Error?
  context.evaluateAccessControl(access, operation: .useKeySign, localizedReason: reason) { ok, error in
    if !ok { refused = error ?? LAError(.authenticationFailed) }
    done.signal()
  }
  done.wait()
  if refused != nil { say(["cancelled": true]) }
  return context
}

do {
  let context = allowed()
  if command == "new" {
    let key = try SecureEnclave.P256.Signing.PrivateKey(accessControl: access, authenticationContext: context)
    let signature = try key.signature(for: Data(challenge.utf8))
    say(["blob": key.dataRepresentation.base64EncodedString(), "publicKey": base64url(key.publicKey.derRepresentation), "signature": base64url(signature.rawRepresentation)])
  }
  guard arguments.count == 5, let blob = Data(base64Encoded: arguments[4]) else { fail("no key") }
  let key = try SecureEnclave.P256.Signing.PrivateKey(dataRepresentation: blob, authenticationContext: context)
  say(["signature": base64url(try key.signature(for: Data(challenge.utf8)).rawRepresentation)])
} catch {
  fail("\(error)")
}
