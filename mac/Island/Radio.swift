import AppKit
import WebKit

/// The radio of the site, played from a hidden web view. The site makes its stations in the browser
/// (WebAudio), so the Mac app loads the same page and presses its own buttons: #sound and .preset.
/// The view sits in a tiny, almost invisible panel that stays on screen, so WebKit never treats
/// the page as hidden and never throttles the sound.
@MainActor
final class Radio: NSObject, ObservableObject, WKNavigationDelegate {
    @Published private(set) var playing = false
    @Published private(set) var station = ""
    @Published private(set) var ready = false

    static let site = URL(string: "https://minvaibvet.pp.ua/")!

    private var web: WKWebView!
    private var host: NSPanel!
    private var timer: Timer?

    func start() {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 2, height: 2), configuration: config)
        web.navigationDelegate = self

        host = NSPanel(contentRect: NSRect(x: 0, y: 0, width: 2, height: 2),
                       styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        host.isOpaque = false
        host.backgroundColor = .clear
        host.alphaValue = 0.01
        host.ignoresMouseEvents = true
        host.hasShadow = false
        host.level = .normal
        host.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        host.contentView = web
        if let s = NSScreen.main { host.setFrameOrigin(NSPoint(x: s.frame.minX, y: s.frame.minY)) }
        host.orderFrontRegardless()

        web.load(URLRequest(url: Self.site))
        timer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in Task { @MainActor in self?.poll() } }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        ready = true
        poll()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { retryLater() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { retryLater() }

    private func retryLater() {
        ready = false
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: 30_000_000_000)
            guard let self, !self.ready else { return }
            self.web.load(URLRequest(url: Self.site))
        }
    }

    /// Plays or pauses, the same as the site's sound button.
    func toggle() {
        run("var b=document.getElementById('sound'); if(b && !b.disabled){ b.click(); }")
    }

    /// Moves to the next station in the site's own order, and starts the sound if it was off.
    func next() {
        run("""
        var ps=[].slice.call(document.querySelectorAll('.preset'));
        if(ps.length){
          var i=ps.findIndex(function(p){return p.getAttribute('aria-pressed')==='true'});
          ps[(i+1)%ps.length].click();
          var b=document.getElementById('sound');
          if(b && b.getAttribute('aria-pressed')!=='true' && !b.disabled){ b.click(); }
        }
        """)
    }

    private func run(_ js: String) {
        guard ready else { return }
        web.evaluateJavaScript("(function(){\(js)})()") { [weak self] _, _ in
            Task { @MainActor in
                try? await Task.sleep(nanoseconds: 400_000_000)
                self?.poll()
            }
        }
    }

    private func poll() {
        guard ready else { return }
        let js = """
        (function(){
          var b=document.getElementById('sound');
          var p=document.querySelector('.preset[aria-pressed="true"]');
          var st='';
          if(p){ var f=p.querySelector('b'); var fr=f?f.textContent.trim():''; var nm=p.textContent.replace(fr,'').trim(); st=(fr+' '+nm).trim(); }
          return JSON.stringify({on: !!(b && b.getAttribute('aria-pressed')==='true'), st: st});
        })()
        """
        web.evaluateJavaScript(js) { [weak self] result, _ in
            let s = result as? String
            Task { @MainActor in self?.apply(s) }
        }
    }

    private func apply(_ s: String?) {
        guard let s, let data = s.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
        let on = obj["on"] as? Bool ?? false
        let st = obj["st"] as? String ?? ""
        if on != playing { playing = on }
        if st != station { station = st }
    }

    /// The short frequency, like 102.4, for the menu bar and the notch.
    var frequency: String { station.split(separator: " ").first.map(String.init) ?? "" }
}
