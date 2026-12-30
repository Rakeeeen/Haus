// Every picture of Haus's mark, drawn from the one source: public/favicon.svg (the daily report reads it too).
// Change the mark there, then run from the repo root:
//
//   swift scripts/icons/build.swift
//
// It writes:
//   public/favicon-light.png, favicon-dark.png, favicon.png   128 px, the mark filling the tab icon (dark ink / light grey)
//   public/apple-touch-icon.png, icon-192.png, icon-512.png   the iPhone and installed-app tiles: white mark on black
//   desktop/icons/app-icon.png, icon.icns, 128x128@2x.png     the Mac app's Dock icon, inside Apple's icon grid
// audit-disable-file swift-force — a build script: a step that fails must stop it, and the crash names the step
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

try! FileManager.default.createDirectory(atPath: "\(root)/desktop/icons", withIntermediateDirectories: true)
// Apple's grid puts an 824 px rounded square in the 1024 canvas (corner radius ≈ 185).
func dockIcon(_ size: Int, _ path: String) {
  png(size, path) { _ in
    NSGraphicsContext.current!.cgContext.scaleBy(x: CGFloat(size) / 1024, y: CGFloat(size) / 1024)
    let body = CGRect(x: 100, y: 100, width: 824, height: 824)
    black.setFill()
    NSBezierPath(roundedRect: body, xRadius: 185, yRadius: 185).fill()
    mark(WHITE).draw(in: body.insetBy(dx: 170, dy: 170))
  }
}
dockIcon(1024, "desktop/icons/app-icon.png")
dockIcon(256, "desktop/icons/128x128@2x.png")

// The .icns the built app carries: each size drawn from the mark, packed by macOS's own tool.
let iconset = "\(NSTemporaryDirectory())haus.iconset"
try? FileManager.default.removeItem(atPath: iconset)
try! FileManager.default.createDirectory(atPath: iconset, withIntermediateDirectories: true)
for points in [16, 32, 128, 256, 512] {
  for scale in [1, 2] {
    let file = "icon_\(points)x\(points)\(scale == 2 ? "@2x" : "").png"
    dockIcon(points * scale, "desktop/icons/\(file)")
    try! FileManager.default.moveItem(atPath: "\(root)/desktop/icons/\(file)", toPath: "\(iconset)/\(file)")
  }
}
let icns = Process()
icns.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
icns.arguments = ["-c", "icns", iconset, "-o", "\(root)/desktop/icons/icon.icns"]
try! icns.run()
icns.waitUntilExit()
guard icns.terminationStatus == 0 else {
  fputs("iconutil failed (\(icns.terminationStatus))\n", stderr)
  exit(1)
}
print("wrote desktop/icons/icon.icns")

