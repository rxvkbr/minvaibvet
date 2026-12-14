import AppKit
import WebKit

/// «Рація» from the site, in a small panel under the notch: ready-made Ministry phrases for friends.
/// It keeps its own call sign and friends on this Mac between launches.
@MainActor
final class Racia: NSObject, WKNavigationDelegate {
    private var panel: RaciaPanel?
    private var web: WKWebView?
    static let url = URL(string: "https://minvaibvet.pp.ua/racia.html")!
    static let size = NSSize(width: 390, height: 600)

    var shown: Bool { panel?.isVisible ?? false }

    func toggle() { shown ? close() : open() }

    func open() {
        if panel == nil {
            let config = WKWebViewConfiguration()
            config.websiteDataStore = .default()
            let w = WKWebView(frame: NSRect(origin: .zero, size: Self.size), configuration: config)
            w.navigationDelegate = self
            w.setValue(false, forKey: "drawsBackground")
            w.load(URLRequest(url: Self.url))
            web = w

            let p = RaciaPanel(contentRect: NSRect(origin: .zero, size: Self.size),
                               styleMask: [.titled, .closable, .fullSizeContentView], backing: .buffered, defer: false)
            p.titleVisibility = .hidden
            p.titlebarAppearsTransparent = true
            p.isMovableByWindowBackground = true
            p.level = .floating
            p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            p.hidesOnDeactivate = false
            p.isReleasedWhenClosed = false
            p.contentView = w
            p.onEscape = { [weak self] in self?.close() }
            panel = p
        }
        guard let panel else { return }
        let s = Self.size
        if let n = Notch.find() {
            panel.setFrame(NSRect(x: (n.rect.midX - s.width / 2).rounded(), y: n.rect.minY - s.height - 30,
                                  width: s.width, height: s.height), display: true)
        } else if let sc = NSScreen.main {
            panel.setFrame(NSRect(x: sc.visibleFrame.maxX - s.width - 12, y: sc.visibleFrame.maxY - s.height - 8,
                                  width: s.width, height: s.height), display: true)
        }
        NSApp.activate(ignoringOtherApps: true)
        panel.makeKeyAndOrderFront(nil)
    }

    func close() { panel?.orderOut(nil) }

    /// Links that leave the walkie-talkie open in the browser, not in the little panel.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        if navigationAction.navigationType == .linkActivated, let url = navigationAction.request.url,
           url.lastPathComponent != "racia.html" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }
}

final class RaciaPanel: NSPanel {
    var onEscape: (() -> Void)?
    override var canBecomeKey: Bool { true }
    override func cancelOperation(_ sender: Any?) { onEscape?() }
}
