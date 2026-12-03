// Every picture of Haus's mark, drawn from the one source: public/favicon.svg (the daily report reads it too).
// Change the mark there, then run from the repo root:
//
//   swift scripts/icons/build.swift && (cd desktop && npx tauri icon src-tauri/icons/app-icon.png)
//
// It writes:
//   public/favicon-light.png, favicon-dark.png, favicon.png   128 px, the mark filling the tab icon (dark ink / light grey)
//   public/apple-touch-icon.png, icon-192.png, icon-512.png   the iPhone and installed-app tiles: white mark on black
//   desktop/src-tauri/icons/app-icon.png                      1024 px, the Mac app's Dock icon, inside Apple's icon grid
//   desktop/src-tauri/icons/tray-logo.png                     36 px, the menu bar mark, black on transparent (a template
//                                                             image: macOS tints it for a light or dark menu bar)
import AppKit

let root = FileManager.default.currentDirectoryPath
let svgText = try! String(contentsOfFile: "\(root)/public/favicon.svg", encoding: .utf8)
// The mark's own paths and box, without its light/dark <style>, so each picture picks its own colour.
let paths = svgText.components(separatedBy: "\n").filter { $0.contains("<path") }.joined(separator: "\n")
let viewBox = svgText.components(separatedBy: "viewBox=\"")[1].components(separatedBy: "\"")[0]

let INK = "#0A0A0A", SILVER = "#D6D6D6", WHITE = "#FFFFFF"
let black = NSColor(srgbRed: 0x0A / 255, green: 0x0A / 255, blue: 0x0A / 255, alpha: 1)

func mark(_ fill: String) -> NSImage {
  let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"\(viewBox)\"><g fill=\"\(fill)\">\(paths)</g></svg>"
  return NSImage(data: svg.data(using: .utf8)!)!
}

func png(_ pixels: Int, _ path: String, _ draw: (CGRect) -> Void) {
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels, bitsPerSample: 8, samplesPerPixel: 4,
                             hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSGraphicsContext.current!.imageInterpolation = .high
  draw(CGRect(x: 0, y: 0, width: pixels, height: pixels))
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(root)/\(path)"))
  print("wrote \(path)")
}

/// A tile: the mark, white, on an opaque black square, with room around it (iOS rounds the corners itself).
func tile(_ pixels: Int, _ path: String) {
  png(pixels, path) { rect in
    black.setFill()
    rect.fill()
    mark(WHITE).draw(in: rect.insetBy(dx: rect.width * 0.2, dy: rect.width * 0.2))
  }
}

png(128, "public/favicon-light.png") { mark(INK).draw(in: $0.insetBy(dx: 2, dy: 2)) }
png(128, "public/favicon-dark.png") { mark(SILVER).draw(in: $0.insetBy(dx: 2, dy: 2)) }
png(128, "public/favicon.png") { mark(INK).draw(in: $0.insetBy(dx: 2, dy: 2)) }
tile(180, "public/apple-touch-icon.png")
tile(192, "public/icon-192.png")
tile(512, "public/icon-512.png")

try! FileManager.default.createDirectory(atPath: "\(root)/desktop/src-tauri/icons", withIntermediateDirectories: true)
// Apple's grid puts an 824 px rounded square in the 1024 canvas (corner radius ≈ 185).
png(1024, "desktop/src-tauri/icons/app-icon.png") { _ in
  let body = CGRect(x: 100, y: 100, width: 824, height: 824)
  black.setFill()
  NSBezierPath(roundedRect: body, xRadius: 185, yRadius: 185).fill()
  mark(WHITE).draw(in: body.insetBy(dx: 170, dy: 170))
}
// The menu bar is 18 pt tall (36 px at 2×), but its marks are about 14 pt: the mark sits 28 px tall, centred, like the
// menu bar's own symbols (the app hands it over at 2×, so these 36 px are 18 pt, not 36).
png(36, "desktop/src-tauri/icons/tray-logo.png") { mark("#000000").draw(in: $0.insetBy(dx: 4, dy: 4)) }

// ── The DMG's window: what opening Haus.dmg shows, Haus's card paper with the dock's hand-drawn arrow from Haus to the
// Applications folder. Finder lays the two icons over it at the points `tauri.conf.json` gives (bundle.macOS.dmg); the
// picture is drawn at 1× and 2× and joined into one TIFF so it is sharp on a Retina screen.
let DMG_W = 640.0, DMG_H = 400.0
let CARD = NSColor(srgbRed: 0xF2 / 255, green: 0xF2 / 255, blue: 0xF2 / 255, alpha: 1)
let INK_COLOR = NSColor(srgbRed: 0x14 / 255, green: 0x14 / 255, blue: 0x13 / 255, alpha: 1)

/// The first redraw of a generated hand-drawn icon (src/ui/sketchIcons.data.ts): its paper shapes and its ink lines.
func sketch(_ name: String) -> (paper: [String], ink: [String]) {
  let data = try! String(contentsOfFile: "\(root)/src/ui/sketchIcons.data.ts", encoding: .utf8)
  let line = data.components(separatedBy: "\n").first { $0.hasPrefix("export const \(name): SketchIcon = ") }!
  let json = line.components(separatedBy: ": SketchIcon = ")[1].trimmingCharacters(in: CharacterSet(charactersIn: ";"))
  let icon = try! JSONSerialization.jsonObject(with: json.data(using: .utf8)!) as! [String: Any]
  let layers = (icon["frames"] as! [Any])[0] as! [[[String]]]
  return (layers.flatMap { $0[0] }, layers.flatMap { $0[1] })
}

func dmgBackground(_ scale: Int, _ path: String) {
  let (w, h) = (Int(DMG_W) * scale, Int(DMG_H) * scale)
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: w, pixelsHigh: h, bitsPerSample: 8, samplesPerPixel: 4,
                             hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: DMG_W, height: DMG_H)
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSGraphicsContext.current!.imageInterpolation = .high
  CARD.setFill()
  NSRect(x: 0, y: 0, width: DMG_W, height: DMG_H).fill()

  // The arrow, between the two icons (their centres are at y 190 from the top; AppKit counts from the bottom).
  let arrow = sketch("ARROW_ICON")
  let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1000 1000\">"
    + arrow.paper.map { "<path fill=\"#D6D6D6\" d=\"\($0)\"/>" }.joined()
    + arrow.ink.map { "<path fill=\"#141413\" d=\"\($0)\"/>" }.joined() + "</svg>"
  NSImage(data: svg.data(using: .utf8)!)!.draw(in: NSRect(x: DMG_W / 2 - 36, y: DMG_H - 190 - 36, width: 72, height: 72))

  // The mark, small, top left; and the one line of instruction, in the app's label style (caps, wide, faded).
  mark("#141413").draw(in: NSRect(x: 28, y: DMG_H - 28 - 18, width: 18, height: 18))
  let label = NSFont(name: "GeneralSans-Semibold", size: 11) ?? NSFont.systemFont(ofSize: 11, weight: .semibold)
  let style = NSMutableParagraphStyle()
  style.alignment = .center
  let line = NSAttributedString(string: "DRAG HAUS INTO APPLICATIONS", attributes: [
    .font: label, .kern: 1.6, .foregroundColor: INK_COLOR.withAlphaComponent(0.4), .paragraphStyle: style,
  ])
  line.draw(in: NSRect(x: 0, y: 52, width: DMG_W, height: 16))
  NSGraphicsContext.restoreGraphicsState()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: path))
}

let scratch = NSTemporaryDirectory()
dmgBackground(1, "\(scratch)dmg-1x.png")
dmgBackground(2, "\(scratch)dmg-2x.png")
let tiff = Process()
tiff.executableURL = URL(fileURLWithPath: "/usr/bin/tiffutil")
tiff.arguments = ["-cathidpicheck", "\(scratch)dmg-1x.png", "\(scratch)dmg-2x.png", "-out", "\(root)/desktop/src-tauri/icons/dmg-background.tiff"]
try! tiff.run()
tiff.waitUntilExit()
print("wrote desktop/src-tauri/icons/dmg-background.tiff")
