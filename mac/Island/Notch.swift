import AppKit

/// Where the camera notch is. A Mac with a notch reports a top safe-area inset and the two free strips of
/// menu bar to the left and right of it; the notch is what lies between them.
@MainActor
struct Notch {
    let screen: NSScreen
    let rect: NSRect          // in global screen coordinates, top edge = top of the screen

    static func find() -> Notch? {
        let screens = NSScreen.screens
        let ordered = screens.filter { $0 == NSScreen.main } + screens.filter { $0 != NSScreen.main }
        for s in ordered {
            let h = s.safeAreaInsets.top
            guard h > 0, let l = s.auxiliaryTopLeftArea, let r = s.auxiliaryTopRightArea else { continue }
            let f = s.frame
            let minX = f.minX + l.width, maxX = f.maxX - r.width
            guard maxX > minX else { continue }
            return Notch(screen: s, rect: NSRect(x: minX, y: f.maxY - h, width: maxX - minX, height: h))
        }
        return nil
    }
}
