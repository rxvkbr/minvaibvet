import AppKit
import SwiftUI

/// The island under the notch. Closed, it is the notch itself with two small wings (frequency on the
/// left, a red dot for fresh news on the right) and one line of news under it. Hovering opens it wider,
/// in the chosen theme: the rubrics, the radio with its stations, the column, and the doors to
/// Рація, Задачі and Вертеп. While the radio plays, its edge glows in the station's light.
@MainActor
final class IslandController {
    let model: IslandModel
    private let panel: IslandPanel
    private let hosting: HoverHostingView
    private var notch: Notch?
    private var collapseTask: Task<Void, Never>?
    private var monitors: [Any] = []
    /// Whether the pointer is over the visible card right now.
    private var inside = false
    private let effects: EffectsController
    private let vibe: Vibe

    init(radio: Radio, news: NewsFeed, vibe: Vibe, racia: Racia, effects: EffectsController,
         themes: ThemeStore, kolonka: Kolonka, tasks: Tasks, vertep: Vertep) {
        model = IslandModel(radio: radio, news: news, themes: themes)
        model.racia = racia
        model.tasks = tasks
        model.vertep = vertep
        self.vibe = vibe
        self.effects = effects
        panel = IslandPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                            backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.isMovable = false
        panel.hidesOnDeactivate = false
        // The window never moves or resizes on hover: it stays at the open size, and only the card inside
        // it grows and shrinks. While the pointer is away, the empty part lets every click through.
        panel.acceptsMouseMovedEvents = true
        panel.ignoresMouseEvents = true

        hosting = HoverHostingView(rootView: IslandView(model: model, radio: radio, news: news, vibe: vibe,
                                                        themes: themes, kolonka: kolonka, tasks: tasks))
        // The island alone decides its window's frame; the hosting view must not push the content's
        // size onto the window.
        hosting.sizingOptions = []
        panel.contentView = hosting

        model.onTuck = { [weak self] in self?.layout() }
        // The open card is as tall as what it shows (a long Колонка line takes more rows).
        model.onOpenHeight = { [weak self] in self?.track(); self?.placeEffects() }
        // A menu from the island holds it open; when the menu closes, it folds if the pointer has left.
        model.onMenuClosed = { [weak self] in
            guard let self else { return }
            self.track()
            if !self.inside { self.hover(false) }
        }

        // Hover is followed by the pointer's position, not by the window's edges, so the window can stay
        // still. Watching where the pointer moves needs no permission; key presses are never watched.
        if let m = NSEvent.addGlobalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: { [weak self] _ in
            MainActor.assumeIsolated { self?.track() }
        }) { monitors.append(m) }
        if let m = NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: { [weak self] event in
            MainActor.assumeIsolated { self?.track() }
            return event
        }) { monitors.append(m) }
    }

    func place(at notch: Notch) {
        self.notch = notch
        model.notchWidth = notch.rect.width
        model.notchHeight = notch.rect.height
        layout()
        panel.orderFrontRegardless()
    }

    func close() {
        panel.orderOut(nil)
        monitors.forEach(NSEvent.removeMonitor)
        monitors = []
    }

    /// Checks whether the pointer is over the card as it is drawn now, and opens or folds the island.
    private func track() {
        guard let notch else { return }
        let p = NSEvent.mouseLocation
        let card = cardRect(open: model.expanded, notch: notch)
        // The top row of pixels counts too: the pointer pushed against the screen's edge is on the island.
        let now = p.x >= card.minX && p.x <= card.maxX && p.y >= card.minY && p.y <= card.maxY + 1
        guard now != inside else { return }
        inside = now
        panel.ignoresMouseEvents = !now
        hover(now)
    }

    private func hover(_ inside: Bool) {
        collapseTask?.cancel()
        if inside {
            guard !model.expanded else { return }
            model.expanded = true
            model.news.markRead()
            placeEffects()
            watchWhileOpen()
        } else {
            guard !model.holding else { return }
            collapseTask = Task { [weak self] in
                try? await Task.sleep(nanoseconds: 350_000_000)
                guard !Task.isCancelled, let self, self.model.expanded, !self.model.holding else { return }
                self.model.expanded = false
                self.placeEffects()
            }
        }
    }

    /// Mouse-moved events over a panel that never takes focus are not always delivered, so while the
    /// island is open it also looks where the pointer is a few times a second.
    private var watchTask: Task<Void, Never>?
    private func watchWhileOpen() {
        watchTask?.cancel()
        watchTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(nanoseconds: 250_000_000)
                guard let self, self.model.expanded else { return }
                self.track()
            }
        }
    }

    private static let wing: CGFloat = 80

    /// The window's size: wide as the open card and tall enough for the longest Колонка line.
    private func windowSize(_ notch: Notch) -> CGSize {
        CGSize(width: max(480, notch.rect.width + 2 * Self.wing), height: notch.rect.height + 206 + 160)
    }

    /// The open card: as wide as the window and as tall as its content measures, never taller than the window.
    private func openSize(_ notch: Notch) -> CGSize {
        let window = windowSize(notch)
        let measured = model.openHeight > 0 ? model.openHeight : notch.rect.height + 206
        return CGSize(width: window.width, height: min(measured, window.height))
    }

    private func closedSize(_ notch: Notch) -> CGSize {
        CGSize(width: notch.rect.width + 2 * Self.wing, height: notch.rect.height + (model.tucked ? 0 : 24))
    }

    /// Where the visible card is on screen, open or closed; it always hangs from the top of the screen.
    private func cardRect(open: Bool, notch: Notch) -> NSRect {
        rect(open ? openSize(notch) : closedSize(notch), notch: notch)
    }

    private func rect(_ size: CGSize, notch: Notch) -> NSRect {
        let top = notch.screen.frame.maxY
        return NSRect(x: (notch.rect.midX - size.width / 2).rounded(), y: top - size.height,
                      width: size.width, height: size.height)
    }

    private func placeEffects() {
        guard let notch else { return }
        effects.place(topCenter: CGPoint(x: notch.rect.midX, y: cardRect(open: model.expanded, notch: notch).minY))
    }

    /// Sets the window once, at its full size. Opening and folding only change the card inside it.
    private func layout() {
        guard let notch else { return }
        model.maxOpenHeight = windowSize(notch).height
        model.openWidth = windowSize(notch).width
        model.closedSize = closedSize(notch)
        // The cat's eyes sit in the left wing.
        vibe.eyesAt = CGPoint(x: notch.rect.minX - Self.wing + 12 + 11, y: notch.rect.midY)
        let frame = rect(windowSize(notch), notch: notch)
        if panel.frame != frame { panel.setFrame(frame, display: true) }
        placeEffects()
    }
}

/// A panel that is allowed to sit in the menu bar area over the notch and never takes focus from the app
/// you are working in.
final class IslandPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

/// Hosts the SwiftUI island and takes the first click without needing the app to be active.
final class HoverHostingView: NSHostingView<IslandView> {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    /// The island sits over the camera on purpose. Without this, macOS reports the notch as an unsafe
    /// area for any window that touches it, and SwiftUI pushes the content down by it; while the frame
    /// grows on hover the inset is worked out again, so the top strip dropped and came back.
    override var safeAreaInsets: NSEdgeInsets { NSEdgeInsets() }
}

@MainActor
final class IslandModel: ObservableObject {
    let radio: Radio
    let news: NewsFeed
    let themes: ThemeStore
    var racia: Racia?
    var tasks: Tasks?
    var vertep: Vertep?
    var onTuck: (() -> Void)?
    var onMenuClosed: (() -> Void)?
    @Published var expanded = false
    /// True while a menu from the island is open, so the island doesn't fold under it.
    private(set) var holding = false
    @Published var tucked = UserDefaults.standard.bool(forKey: "vv-tucked") {
        didSet { UserDefaults.standard.set(tucked, forKey: "vv-tucked"); onTuck?() }
    }
    @Published var notchWidth: CGFloat = 180
    @Published var notchHeight: CGFloat = 32
    /// The open card's height as measured from its content (0 until first measured), and the most it may take.
    @Published var openHeight: CGFloat = 0 {
        didSet { if openHeight != oldValue { onOpenHeight?() } }
    }
    var onOpenHeight: (() -> Void)?
    @Published var maxOpenHeight: CGFloat = 400
    @Published var openWidth: CGFloat = 480
    /// The closed card's size.
    @Published var closedSize = CGSize(width: 340, height: 56)

    init(radio: Radio, news: NewsFeed, themes: ThemeStore) {
        self.radio = radio
        self.news = news
        self.themes = themes
    }

    func openCurrent() {
        guard let h = news.current else { NSWorkspace.shared.open(Radio.site); return }
        NSWorkspace.shared.open(news.link(for: h))
    }

    /// The stations of the site, grouped by its banks, with a tick on the one playing.
    func stationMenu() {
        popUp(Menus.stations(radio))
    }

    /// The themes of the site, each with its colours.
    func themeMenu() {
        popUp(Menus.themes(themes))
    }

    private func popUp(_ menu: NSMenu) {
        holding = true
        _ = menu.popUp(positioning: nil, at: NSEvent.mouseLocation, in: nil)
        holding = false
        onMenuClosed?()
    }
}

/// The menus the island and the menu bar share.
@MainActor
enum Menus {
    static func stations(_ radio: Radio) -> NSMenu {
        let menu = NSMenu()
        if radio.stations.isEmpty {
            let wait = NSMenuItem(title: radio.ready ? "Станцій не знайдено" : "Радіо ще вмикається…", action: nil, keyEquivalent: "")
            wait.isEnabled = false
            menu.addItem(wait)
            return menu
        }
        var bank: String?
        for s in radio.stations {
            if s.bank != bank {
                if bank != nil { menu.addItem(.separator()) }
                bank = s.bank
                if !s.bank.isEmpty { menu.addItem(.sectionHeader(title: s.bank)) }
            }
            menu.addItem(ClosureItem(s.title, checked: s.id == radio.stationID) { radio.select(s.id) })
        }
        return menu
    }

    static func themes(_ store: ThemeStore) -> NSMenu {
        let menu = NSMenu()
        for t in Theme.all {
            let item = ClosureItem(t.name, checked: t.id == store.current.id) { store.pick(t.id) }
            item.image = swatch(t)
            menu.addItem(item)
        }
        return menu
    }

    /// A small card in the theme's paper with its three accents.
    private static func swatch(_ t: Theme) -> NSImage {
        NSImage(size: NSSize(width: 30, height: 14), flipped: false) { r in
            NSColor(t.paper).setFill()
            NSBezierPath(roundedRect: r.insetBy(dx: 0.5, dy: 0.5), xRadius: 4, yRadius: 4).fill()
            NSColor.gray.withAlphaComponent(0.5).setStroke()
            NSBezierPath(roundedRect: r.insetBy(dx: 0.5, dy: 0.5), xRadius: 4, yRadius: 4).stroke()
            for (i, c) in t.accents.enumerated() {
                NSColor(c).setFill()
                NSBezierPath(ovalIn: NSRect(x: 4 + CGFloat(i) * 8, y: 4, width: 6, height: 6)).fill()
            }
            return true
        }
    }
}

/// A menu item that runs a closure.
final class ClosureItem: NSMenuItem {
    private let handler: () -> Void

    init(_ title: String, checked: Bool = false, _ handler: @escaping () -> Void) {
        self.handler = handler
        super.init(title: title, action: #selector(fire), keyEquivalent: "")
        target = self
        state = checked ? .on : .off
    }

    required init(coder: NSCoder) { fatalError("not used") }

    @objc private func fire() { handler() }
}

/// The open card's content height, measured inside the island.
struct OpenHeightKey: PreferenceKey {
    static let defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// A black shape that hangs from the top of the screen, square on top and round at the bottom,
/// so it reads as part of the notch.
struct HangingShape: Shape {
    var radius: CGFloat
    func path(in r: CGRect) -> Path {
        var p = Path()
        let rad = min(radius, r.height / 2, r.width / 2)
        p.move(to: CGPoint(x: r.minX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - rad))
        p.addQuadCurve(to: CGPoint(x: r.maxX - rad, y: r.maxY), control: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX + rad, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.minX, y: r.maxY - rad), control: CGPoint(x: r.minX, y: r.maxY))
        p.closeSubpath()
        return p
    }
}

/// The same outline without its top edge: the sides and the round bottom, where the light runs.
struct HangingEdge: Shape {
    var radius: CGFloat
    func path(in r0: CGRect) -> Path {
        let r = r0.insetBy(dx: 1, dy: 0.5)
        var p = Path()
        let rad = min(radius, r.height / 2, r.width / 2)
        p.move(to: CGPoint(x: r.maxX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - rad))
        p.addQuadCurve(to: CGPoint(x: r.maxX - rad, y: r.maxY), control: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX + rad, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.minX, y: r.maxY - rad), control: CGPoint(x: r.minX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX, y: r.minY))
        return p
    }
}

struct IslandView: View {
    @ObservedObject var model: IslandModel
    @ObservedObject var radio: Radio
    @ObservedObject var news: NewsFeed
    @ObservedObject var vibe: Vibe
    @ObservedObject var themes: ThemeStore
    @ObservedObject var kolonka: Kolonka
    @ObservedObject var tasks: Tasks
    @State private var pulse = false

    private let yellow = Color(red: 1.0, green: 0.84, blue: 0.0)   // the yellow of the icon
    private let urgent = Color(red: 1.0, green: 0.27, blue: 0.23)

    private var theme: Theme { themes.current }
    private var glow: Color { radio.lamp ?? theme.lamp }
    private var radius: CGFloat { model.expanded ? 18 : 10 }
    private var cardSize: CGSize {
        guard model.expanded else { return model.closedSize }
        let h = model.openHeight > 0 ? model.openHeight : model.notchHeight + 206
        return CGSize(width: model.openWidth, height: min(h, model.maxOpenHeight))
    }

    var body: some View {
        ZStack(alignment: .top) {
            HangingShape(radius: radius).fill(Color.black)
            if model.expanded {
                // Under the notch the card wears the theme; the notch itself stays black.
                HangingShape(radius: radius)
                    .fill(LinearGradient(stops: [.init(color: .black, location: 0),
                                                 .init(color: theme.paper, location: 0.12)],
                                         startPoint: .top, endPoint: .bottom))
                    .padding(.top, model.notchHeight)
            }
            if radio.playing { edgeLight }
            VStack(spacing: 0) {
                wings.frame(height: model.notchHeight)
                    .contentShape(Rectangle())
                    .onTapGesture { vibe.pet() }
                    .scaleEffect(vibe.squish ? 0.94 : 1, anchor: .top)
                    .animation(.spring(response: 0.18, dampingFraction: 0.45), value: vibe.squish)
                    .help("Погладь кота")
                if model.expanded {
                    expandedBody
                } else if !model.tucked {
                    line
                }
                Spacer(minLength: 0)
            }
        }
        // The card grows and shrinks inside a window that stays still, hanging from the top edge.
        .frame(width: cardSize.width, height: cardSize.height, alignment: .top)
        .clipShape(HangingShape(radius: radius))
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .foregroundColor(.white)
        .ignoresSafeArea()
        .onPreferenceChange(OpenHeightKey.self) { h in
            MainActor.assumeIsolated {
                if h > 0 { model.openHeight = (model.notchHeight + h).rounded(.up) }
            }
        }
        .animation(.easeOut(duration: 0.18), value: model.expanded)
        .animation(.easeOut(duration: 0.18), value: model.openHeight)
    }

    /// The edge of the island, lit in the station's colour and breathing slowly while the radio plays.
    private var edgeLight: some View {
        ZStack {
            HangingEdge(radius: radius)
                .stroke(glow.opacity(pulse ? 0.55 : 0.25), lineWidth: 7)
                .blur(radius: 4)
            HangingEdge(radius: radius)
                .stroke(glow.opacity(pulse ? 1 : 0.7), lineWidth: 1.5)
        }
        .clipShape(HangingShape(radius: radius))
        .allowsHitTesting(false)
        .onAppear {
            withAnimation(.easeInOut(duration: 1.6).repeatForever(autoreverses: true)) { pulse = true }
        }
        .onDisappear { pulse = false }
        .animation(.easeInOut(duration: 0.6), value: glow)
    }

    /// The two strips left and right of the camera.
    private var wings: some View {
        HStack(spacing: 0) {
            HStack(spacing: 5) {
                CatEyes(vibe: vibe, color: yellow)
                if radio.playing {
                    Text(radio.frequency).font(.system(size: 11, weight: .semibold).monospacedDigit())
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.leading, 12)
            Color.clear.frame(width: model.notchWidth)
            HStack {
                if news.fresh {
                    Circle().fill(urgent).frame(width: 7, height: 7)
                } else if vibe.pets > 0 {
                    Text("♥ \(vibe.pets)").font(.system(size: 10, weight: .semibold).monospacedDigit())
                        .foregroundColor(.white.opacity(0.7))
                }
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
            .padding(.trailing, 14)
        }
    }

    /// One line of news under the notch; a click plays or pauses the radio.
    private var line: some View {
        Button(action: { radio.toggle() }) {
            HStack(spacing: 6) {
                Image(systemName: radio.playing ? "pause.fill" : "play.fill")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(radio.playing ? glow : yellow)
                Text(news.current?.title ?? (radio.ready ? "Вайбкет FM" : "Вайбкет FM · завантаження"))
                    .font(.system(size: 11, weight: .medium))
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
            .padding(.horizontal, 12)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .frame(height: 24)
    }

    private var expandedBody: some View {
        VStack(alignment: .leading, spacing: 8) {
            rubrics
            Button(action: { model.openCurrent() }) {
                Text(news.current?.title ?? empty)
                    .font(.system(size: 13, weight: .semibold))
                    .multilineTextAlignment(.leading)
                    .lineLimit(2)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }.buttonStyle(.plain).help("Читати на сайті")

            radioRow
            if kolonka.ready { column }

            HStack(spacing: 6) {
                chip("📻 Рація") { model.racia?.toggle() }
                chip(tasks.open.isEmpty ? "✅ Задачі" : "✅ Задачі · \(tasks.open.count)") { model.tasks?.toggle() }
                chip("🎭 Вертеп") { model.vertep?.toggle() }
                Spacer(minLength: 4)
                Text("\(vibe.levelName) · ♥ \(vibe.pets)")
                    .font(.system(size: 10, weight: .medium)).foregroundColor(theme.ink.opacity(0.55))
                    .lineLimit(1)
            }
        }
        .foregroundColor(theme.ink)
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .padding(.bottom, 12)
        // Take the full height the content needs and report it, so the card can grow to fit.
        .fixedSize(horizontal: false, vertical: true)
        .background(GeometryReader { g in
            Color.clear.preference(key: OpenHeightKey.self, value: g.size.height)
        })
    }

    private var empty: String {
        news.rubric == .terminovo ? "Поки тихо. Нічого термінового." : "Газета ще друкується…"
    }

    /// «Терміново», «Вісник» or «Лонгріди», and the arrow to the next one.
    private var rubrics: some View {
        HStack(spacing: 6) {
            ForEach(NewsFeed.Rubric.allCases) { r in
                let on = news.rubric == r
                let tint = r == .terminovo ? urgent : theme.accent
                Button(action: { news.rubric = r }) {
                    Text(r.title.uppercased())
                        .font(.system(size: 9.5, weight: .heavy))
                        .foregroundColor(on ? tint : theme.ink.opacity(0.5))
                        .padding(.horizontal, 7).padding(.vertical, 2)
                        .background(Capsule().stroke(on ? tint : Color.clear, lineWidth: 1))
                }.buttonStyle(.plain)
            }
            if let tag = news.current?.tag, !tag.isEmpty {
                Text(tag).font(.system(size: 10, weight: .semibold)).foregroundColor(theme.ink.opacity(0.6)).lineLimit(1)
            }
            Spacer()
            if news.items.count > 1 {
                Button(action: { news.turn() }) {
                    Image(systemName: "chevron.right").font(.system(size: 10, weight: .bold))
                }.buttonStyle(.plain).help("Наступна")
            }
        }
    }

    private var radioRow: some View {
        HStack(spacing: 10) {
            Button(action: { radio.toggle() }) {
                Image(systemName: radio.playing ? "pause.circle.fill" : "play.circle.fill")
                    .font(.system(size: 22)).foregroundColor(radio.playing ? glow : theme.accent)
            }.buttonStyle(.plain).disabled(!radio.ready)
            Button(action: { radio.next() }) {
                Image(systemName: "forward.fill").font(.system(size: 12))
            }.buttonStyle(.plain).disabled(!radio.ready).help("Наступна станція")
            Button(action: { model.stationMenu() }) {
                HStack(spacing: 3) {
                    Text(radio.station.isEmpty ? "Вайбкет FM" : radio.station)
                        .font(.system(size: 11, weight: .medium)).lineLimit(1)
                    Image(systemName: "chevron.down").font(.system(size: 8, weight: .bold))
                }.foregroundColor(theme.ink.opacity(0.8))
            }.buttonStyle(.plain).help("Станції")
            Spacer()
            Button(action: { model.themeMenu() }) {
                HStack(spacing: 3) {
                    Text("🎨").font(.system(size: 11))
                    Text(theme.name).font(.system(size: 10, weight: .medium)).lineLimit(1)
                }.foregroundColor(theme.ink.opacity(0.7))
            }.buttonStyle(.plain).help("Тема")
            Button(model.tucked ? "Показати рядок" : "Сховати рядок") { model.tucked.toggle() }
                .buttonStyle(.plain)
                .font(.system(size: 10)).foregroundColor(theme.ink.opacity(0.5))
        }
    }

    /// «Колонка · Вайб і велике село»: one question at a time, the next one on a click.
    private var column: some View {
        Button(action: { kolonka.next() }) {
            HStack(alignment: .top, spacing: 8) {
                Text("КОЛОНКА").font(.system(size: 9, weight: .heavy)).foregroundColor(theme.accent)
                    .padding(.top, 2)
                // The whole question, never cut: the card grows to fit it.
                Text(kolonka.line)
                    .font(.system(size: 12, design: .serif).italic())
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Text("↵").font(.system(size: 12, weight: .bold)).foregroundColor(theme.accent)
            }
            .padding(.horizontal, 10).padding(.vertical, 6)
            .background(RoundedRectangle(cornerRadius: 8).fill(theme.ink.opacity(0.07)))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help("Наступне питання")
    }

    private func chip(_ title: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title).font(.system(size: 11, weight: .semibold)).lineLimit(1)
                .padding(.horizontal, 9).padding(.vertical, 4)
                .background(Capsule().fill(theme.ink.opacity(0.12)))
        }.buttonStyle(.plain)
    }
}
