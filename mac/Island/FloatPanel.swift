import AppKit
import SwiftUI

/// A small floating window under the notch: «Рація», «Задачі», «Вертеп». It can be resized, Esc hides it,
/// and it remembers where you put it and how big you made it.
final class FloatPanel: NSPanel {
    var onEscape: (() -> Void)?
    override var canBecomeKey: Bool { true }
    override func cancelOperation(_ sender: Any?) { onEscape?() }

    static func make(size: NSSize, min: NSSize, autosave: String, content: NSView) -> FloatPanel {
        let p = FloatPanel(contentRect: NSRect(origin: .zero, size: size),
                           styleMask: [.titled, .closable, .resizable, .fullSizeContentView],
                           backing: .buffered, defer: false)
        p.titleVisibility = .hidden
        p.titlebarAppearsTransparent = true
        p.isMovableByWindowBackground = true
        p.level = .floating
        p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        p.hidesOnDeactivate = false
        p.isReleasedWhenClosed = false
        p.contentMinSize = min
        p.contentView = content
        p.onEscape = { [weak p] in p?.orderOut(nil) }
        // A saved frame wins; the first time, the panel hangs under the notch (or the menu bar's right end).
        if !p.setFrameUsingName(autosave) {
            if let n = Notch.find() {
                p.setFrame(NSRect(x: (n.rect.midX - size.width / 2).rounded(), y: n.rect.minY - size.height - 30,
                                  width: size.width, height: size.height), display: false)
            } else if let sc = NSScreen.main {
                p.setFrame(NSRect(x: sc.visibleFrame.maxX - size.width - 12, y: sc.visibleFrame.maxY - size.height - 8,
                                  width: size.width, height: size.height), display: false)
            }
        }
        p.setFrameAutosaveName(autosave)
        return p
    }

    func show() {
        NSApp.activate(ignoringOtherApps: true)
        makeKeyAndOrderFront(nil)
    }
}
