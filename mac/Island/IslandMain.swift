import AppKit

/// Вайбкет FM for the Mac: no window and no Dock icon. The app lives in a small island under the camera
/// notch (on Macs that have one) and in the menu bar (on every Mac).
@main
enum IslandMain {
    @MainActor static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) { app.run() }
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    let radio = Radio()
    let news = NewsFeed()
    private var island: IslandController?
    private var menu: StatusMenu?

    /// The island can be switched off from the menu; on Macs without a notch it never shows.
    var islandWanted: Bool {
        get { UserDefaults.standard.object(forKey: "vv-island") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "vv-island"); applyIsland() }
    }
    var hasNotch: Bool { Notch.find() != nil }
    var islandShown: Bool { island != nil }

    func applicationDidFinishLaunching(_ notification: Notification) {
        radio.start()
        news.start()
        menu = StatusMenu(app: self)
        applyIsland()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    @objc private func screensChanged() { applyIsland() }

    func applyIsland() {
        if islandWanted, let notch = Notch.find() {
            if island == nil { island = IslandController(radio: radio, news: news) }
            island?.place(at: notch)
        } else {
            island?.close()
            island = nil
        }
    }

    func open(_ url: URL) { NSWorkspace.shared.open(url) }
}
