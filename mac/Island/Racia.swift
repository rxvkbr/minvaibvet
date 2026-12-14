import AppKit
import WebKit

/// «Рація» from the site, in a small panel under the notch: ready-made Ministry phrases for friends.
/// It keeps its own call sign and friends on this Mac between launches. The panel can be resized
/// (not smaller than 320×380) and keeps its size and place.
@MainActor
final class Racia: NSObject, WKNavigationDelegate {
    private var panel: FloatPanel?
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
            w.autoresizingMask = [.width, .height]
            w.load(URLRequest(url: Self.url))
            web = w
            panel = FloatPanel.make(size: Self.size, min: NSSize(width: 320, height: 380), autosave: "vv-racia", content: w)
        }
        panel?.show()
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
