// Малює іконку: swift tools/icon.swift
import AppKit

let folder = "Resources/Assets.xcassets/AppIcon.appiconset"
for size in [16, 32, 64, 128, 256, 512, 1024] {
    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                               bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
    let scale = NSAffineTransform()
    scale.scale(by: CGFloat(size) / 1024)
    scale.concat()
    func rounded(_ rect: NSRect, _ radius: CGFloat, _ color: NSColor) {
        color.setFill()
        NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius).fill()
    }
    let plate = NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 185, yRadius: 185)
    NSGradient(starting: NSColor(srgbRed: 0.12, green: 0.11, blue: 0.07, alpha: 1),
               ending: NSColor(srgbRed: 0.28, green: 0.24, blue: 0.16, alpha: 1))!.draw(in: plate, angle: 90)
    plate.addClip()
    // чорна «панель» під вирізом камери
    rounded(NSRect(x: 190, y: 330, width: 644, height: 660), 90, .black)
    rounded(NSRect(x: 402, y: 850, width: 220, height: 30), 15, NSColor(white: 0.22, alpha: 1))
    rounded(NSRect(x: 290, y: 730, width: 444, height: 56), 28, NSColor(white: 1, alpha: 0.35))
    rounded(NSRect(x: 230, y: 570, width: 564, height: 112), 40, NSColor(srgbRed: 1, green: 0.18, blue: 0.57, alpha: 1))
    rounded(NSRect(x: 310, y: 598, width: 404, height: 56), 28, .white)
    rounded(NSRect(x: 270, y: 450, width: 484, height: 56), 28, NSColor(white: 1, alpha: 0.85))
    NSGraphicsContext.current?.flushGraphics()
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(folder)/icon_\(size).png"))
}
