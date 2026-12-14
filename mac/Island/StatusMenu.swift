import AppKit
import ServiceManagement

/// The menu bar item. On a Mac without a notch it is the whole app; with a notch it sits next to the island.
@MainActor
final class StatusMenu: NSObject, NSMenuDelegate {
    private unowned let app: AppDelegate
    private let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    private var timer: Timer?

    init(app: AppDelegate) {
        self.app = app
        super.init()
        let menu = NSMenu()
        menu.delegate = self
        item.menu = menu
        refreshTitle()
        timer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in Task { @MainActor in self?.refreshTitle() } }
    }

    private func refreshTitle() {
        let radio = app.radio
        let title = radio.playing && !radio.frequency.isEmpty ? "📻 \(radio.frequency)" : "📻"
        if item.button?.title != title { item.button?.title = title }
        item.button?.toolTip = "Вайбкет FM"
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        let app = self.app
        if let h = app.news.current {
            let head = NSMenuItem(title: app.news.rubric.title + ": " + Self.short(h.title), action: #selector(openNews), keyEquivalent: "")
            head.target = self
            menu.addItem(head)
        }
        let rubric = NSMenuItem(title: "Рубрика", action: nil, keyEquivalent: "")
        let rubrics = NSMenu()
        for r in NewsFeed.Rubric.allCases {
            rubrics.addItem(ClosureItem(r.title, checked: r == app.news.rubric) { app.news.rubric = r })
        }
        rubric.submenu = rubrics
        menu.addItem(rubric)
        if app.kolonka.ready {
            let col = NSMenuItem(title: "Колонка: " + Self.short(app.kolonka.line), action: nil, keyEquivalent: "")
            col.isEnabled = false
            menu.addItem(col)
            menu.addItem(ClosureItem("Наступне питання ↵") { app.kolonka.next() })
        }
        menu.addItem(.separator())
        let play = NSMenuItem(title: app.radio.playing ? "Пауза" : "Слухати радіо", action: #selector(toggle), keyEquivalent: "")
        play.target = self
        play.isEnabled = app.radio.ready
        menu.addItem(play)
        let next = NSMenuItem(title: "Наступна станція", action: #selector(nextStation), keyEquivalent: "")
        next.target = self
        next.isEnabled = app.radio.ready
        menu.addItem(next)
        let st = NSMenuItem(title: app.radio.station.isEmpty ? "Станція" : "Станція: " + app.radio.station, action: nil, keyEquivalent: "")
        st.submenu = Menus.stations(app.radio)
        menu.addItem(st)
        let theme = NSMenuItem(title: "Тема: " + app.themes.current.name, action: nil, keyEquivalent: "")
        theme.submenu = Menus.themes(app.themes)
        menu.addItem(theme)
        menu.addItem(.separator())

        let pet = NSMenuItem(title: "Погладити кота (♥ \(app.vibe.pets) · \(app.vibe.levelName))",
                             action: #selector(petCat), keyEquivalent: "")
        pet.target = self
        menu.addItem(pet)
        let prompter = NSMenuItem(title: app.prompter.shown ? "Сховати суфлер" : "Суфлер (текст з буфера)",
                                  action: #selector(togglePrompter), keyEquivalent: "")
        prompter.target = self
        menu.addItem(prompter)
        let racia = NSMenuItem(title: "Рація", action: #selector(toggleRacia), keyEquivalent: "")
        racia.target = self
        menu.addItem(racia)
        let n = app.tasks.open.count
        menu.addItem(ClosureItem(n > 0 ? "Задачі (\(n))" : "Задачі") { app.tasks.toggle() })
        menu.addItem(ClosureItem("Вертеп") { app.vertep.toggle() })
        menu.addItem(.separator())

        let island = NSMenuItem(title: "Острівець біля вирізу", action: #selector(toggleIsland), keyEquivalent: "")
        island.target = self
        island.state = app.islandWanted ? .on : .off
        island.isEnabled = app.hasNotch
        menu.addItem(island)
        let login = NSMenuItem(title: "Запускати при вході", action: #selector(toggleLogin), keyEquivalent: "")
        login.target = self
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(login)
        menu.addItem(.separator())

        let site = NSMenuItem(title: "Відкрити сайт", action: #selector(openSite), keyEquivalent: "")
        site.target = self
        menu.addItem(site)
        menu.addItem(NSMenuItem(title: "Вийти", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
    }

    private static func short(_ s: String) -> String { s.count > 60 ? String(s.prefix(59)) + "…" : s }

    @objc private func openNews() {
        guard let h = app.news.current else { return }
        app.news.markRead()
        app.open(app.news.link(for: h))
    }
    @objc private func toggle() { app.radio.toggle() }
    @objc private func nextStation() { app.radio.next() }
    @objc private func toggleIsland() { app.islandWanted.toggle() }
    @objc private func openSite() { app.open(Radio.site) }
    @objc private func petCat() { app.vibe.pet() }
    @objc private func togglePrompter() { app.prompter.toggle() }
    @objc private func toggleRacia() { app.racia.toggle() }
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            NSSound.beep()
        }
    }
}
