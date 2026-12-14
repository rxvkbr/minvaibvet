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
    let vibe = Vibe()
    let prompter = Prompter()
    let racia = Racia()
    let themes = ThemeStore()
    let kolonka = Kolonka()
    let tasks = Tasks()
    let vertep = Vertep()
    private lazy var effects = EffectsController(vibe: vibe)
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
        radio.skin = themes.current.skin
        themes.onChange = { [weak self] t in self?.radio.skin = t.skin }
        news.onPage = { [weak self] html in self?.kolonka.load(KolonkaText.parse(html)) }
        news.onFresh = { [weak self] in self?.vibe.startle() }
        radio.start()
        news.start()
        vibe.start()
        tasks.start()
        vertep.start()
        menu = StatusMenu(app: self)
        applyIsland()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged),
                                               name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    @objc private func screensChanged() { applyIsland() }

    func applyIsland() {
        if islandWanted, let notch = Notch.find() {
            if island == nil {
                island = IslandController(radio: radio, news: news, vibe: vibe, prompter: prompter,
                                          racia: racia, effects: effects, themes: themes, kolonka: kolonka,
                                          tasks: tasks, vertep: vertep)
            }
            island?.place(at: notch)
        } else {
            island?.close()
            island = nil
            vibe.eyesAt = nil
            // Without the island, bubbles and «грамоти» hang from the menu bar.
            if let s = NSScreen.main { effects.place(topCenter: CGPoint(x: s.frame.midX, y: s.visibleFrame.maxY)) }
        }
    }

    func open(_ url: URL) { NSWorkspace.shared.open(url) }
}
