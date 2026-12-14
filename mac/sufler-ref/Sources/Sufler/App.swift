import AppKit
import Carbon.HIToolbox
import SwiftUI
import UniformTypeIdentifiers

/// Лише в налагоджувальній збірці: --capture-visible вимикає захист від запису (тест і скриншоти).
#if DEBUG
let captureSharing: NSWindow.SharingType =
    CommandLine.arguments.contains("--capture-visible") ? .readOnly : .none
#else
let captureSharing: NSWindow.SharingType = .none
#endif

final class PrompterPanel: NSPanel {
    var onKey: (NSEvent) -> Bool = { _ in false }
    override var canBecomeKey: Bool { true }
    // інакше AppKit відсуває вікно нижче рядка меню
    override func constrainFrameRect(_ rect: NSRect, to screen: NSScreen?) -> NSRect { rect }
    override func sendEvent(_ event: NSEvent) {
        if event.type == .keyDown, onKey(event) { return }
        super.sendEvent(event)
    }
}

final class HoverHostingView: NSHostingView<ContentView> {
    var onHover: (Bool) -> Void = { _ in }
    var onDrop: (URL) -> Void = { _ in }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        trackingAreas.filter { $0.userInfo?["sufler"] != nil }.forEach(removeTrackingArea)
        addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
                                       owner: self, userInfo: ["sufler": true]))
    }
    override func mouseEntered(with event: NSEvent) { super.mouseEntered(with: event); onHover(true) }
    override func mouseExited(with event: NSEvent) { super.mouseExited(with: event); onHover(false) }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation { .copy }
    override func draggingUpdated(_ sender: NSDraggingInfo) -> NSDragOperation { .copy }
    override func prepareForDragOperation(_ sender: NSDraggingInfo) -> Bool { true }
    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        guard let url = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self])?.first as? URL else { return false }
        onDrop(url)
        return true
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    private let model = PrompterModel()
    private var panel: PrompterPanel!
    private var host: HoverHostingView!
    private var island: IslandView!
    private var statusItem: NSStatusItem!
    private var peek: Peek!
    private var isHidden = false
    private var pendingURL: URL?
    private var busyKeys: [String] = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        panel = PrompterPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                              backing: .buffered, defer: false)
        panel.sharingType = captureSharing
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.animationBehavior = .none
        panel.onKey = { [weak self] in self?.handleKey($0) ?? false }

        host = HoverHostingView(rootView: ContentView(model: model))
        host.sizingOptions = []
        host.registerForDraggedTypes([.fileURL])
        host.onHover = { [weak self] inside in
            guard let self, !isHidden else { return }
            model.hovering = inside
        }
        host.onDrop = { [weak self] in self?.model.open($0) }
        island = IslandView(content: host)
        panel.contentView = island
        peek = Peek(model: model)
        peek.onClick = { [weak self] in self?.toggleVisible() }

        model.onLayoutChange = { [weak self] in self?.place() }
        model.openFileRequest = { [weak self] in self?.chooseFile() }
        model.hideRequest = { [weak self] in self?.toggleVisible() }
        if let url = pendingURL { model.open(url) } else { model.restoreLastFile() }

        registerHotKeys()
        buildMenu()
        place()
        panel.orderFrontRegardless()
        peek.arm(peeking: false)
        #if DEBUG
        if CommandLine.arguments.contains("--show-controls") { model.hovering = true }
        // перевірка «язичка»: сховати, розгорнути, а потім клікнути по ньому
        if CommandLine.arguments.contains("--slow") { IslandView.slowdown = 12 }
        if CommandLine.arguments.contains("--test-peek") { testPeek() }
        // повільне ховання й розгортання для покадрового огляду
        if CommandLine.arguments.contains("--test-anim") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { NSLog("SUFLER-TEST вікно %d", self.panel.windowNumber); self.toggleVisible() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 7) { self.toggleVisible() }
        }
        if CommandLine.arguments.contains("--test-dopamine") {
            model.hovering = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.model.scriptView.celebrate(big: false) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.model.scriptView.celebrate(big: true) }
        }
        #endif
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification,
                                               object: nil, queue: .main) { [weak self] _ in
            guard let self else { return }
            place()
            peek.arm(peeking: isHidden)
        }
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        guard let url = urls.first else { return }
        if panel == nil { pendingURL = url } else { model.open(url); show() }
    }

    private var notchScreen: NSScreen? {
        NSScreen.screens.first(where: { $0.safeAreaInsets.top > 0 }) ?? NSScreen.main
    }

    /// Розмір вирізу камери; без вирізу — тонка смужка біля верхнього краю.
    private var notchSize: NSSize {
        guard let screen = notchScreen else { return NSSize(width: 200, height: 4) }
        var width: CGFloat = 200
        if let left = screen.auxiliaryTopLeftArea, let right = screen.auxiliaryTopRightArea {
            width = screen.frame.width - left.width - right.width
        }
        return NSSize(width: width, height: max(screen.safeAreaInsets.top, 4))
    }

    /// Притискає суфлер під виріз камери, а без вирізу — до верхнього краю по центру.
    private func place() {
        guard let screen = notchScreen else { return }
        let size = NSSize(width: model.width, height: model.textHeight + ContentView.bottomPadding
                          + (model.hovering ? ContentView.controlsHeight : 0))
        let margin = IslandView.margin
        let bottom = screen.frame.maxY - screen.safeAreaInsets.top - size.height - margin
        island.topInset = screen.safeAreaInsets.top
        panel.setFrame(NSRect(x: (screen.frame.midX - size.width / 2).rounded() - margin, y: bottom,
                              width: size.width + margin * 2, height: screen.frame.maxY - bottom), display: true)
    }

    private func toggleVisible() {
        if isHidden { show() } else { hide() }
    }

    private var themeColor: NSColor { model.theme.background.withAlphaComponent(model.opacity) }

    /// Суфлер стягується у виріз.
    private func hide() {
        isHidden = true
        if model.playing { model.togglePlay() }
        peek.arm(peeking: false)
        island.close(to: notchSize, color: themeColor) { [weak self] in
            guard let self, isHidden else { return }
            panel.orderOut(nil)
            island.reset()
            model.hovering = false
            peek.arm(peeking: true)
        }
    }

    /// Суфлер витікає з вирізу (або з «язичка», якщо клацнули по ньому).
    private func show() {
        let wasHidden = isHidden
        let start = peek.tongueSize ?? notchSize
        isHidden = false
        peek.arm(peeking: false)
        guard wasHidden else { panel.orderFrontRegardless(); return }
        model.hovering = false
        place()
        island.open(from: start, color: themeColor) { [weak self] in self?.island.reset() }
        panel.orderFrontRegardless()
    }

    #if DEBUG
    private func testPeek() {
        func at(_ t: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + t, execute: f) }
        func log(_ what: String) {
            NSLog("SUFLER-TEST %@: видимий %d, форма %.0fx%.0f, рух %d, зона зверху %d, меню вільне %d, вікно %d",
                  what, panel.isVisible ? 1 : 0, island.shapeSize.width, island.shapeSize.height, island.animating ? 1 : 0,
                  peek.isTopmost ? 1 : 0, menuFree ? 1 : 0, panel.windowNumber)
        }
        // прозора частина вікна поруч із вирізом не повинна перехоплювати кліки по меню
        var menuFree: Bool {
            let point = NSPoint(x: panel.frame.minX + 60, y: panel.frame.maxY - 8)
            return NSWindow.windowNumber(at: point, belowWindowWithWindowNumber: 0) != panel.windowNumber
        }
        for t in [1.24, 1.3, 1.38, 4.14, 4.2, 5.24, 5.3, 5.4] { at(t) { log("у русі \(t)") } }
        at(1) { log("відкритий") }
        at(1.2) { self.peek.testClick() }
        at(2) { log("після кліку 1") }
        at(2.2) { self.peek.setExpanded(true) }
        at(3) { log("язичок"); self.peek.testClick() }
        at(3.9) { log("після кліку 2") }
        at(4.1) { self.peek.testClick() }
        at(5) { log("після кліку 3") }
        at(5.2) { self.peek.testClick() }
        at(6) { log("після кліку 4") }
    }
    #endif

    private func chooseFile() {
        let open = NSOpenPanel()
        open.sharingType = captureSharing
        open.message = L("Виберіть скрипт (.md або .txt)")
        open.prompt = L("Відкрити")
        open.allowedContentTypes = [.plainText, UTType(filenameExtension: "md") ?? .plainText]
        NSApp.activate()
        if open.runModal() == .OK, let url = open.url {
            model.open(url)
            show()
        }
    }

    private func handleKey(_ event: NSEvent) -> Bool {
        if event.modifierFlags.contains(.command) {
            switch Int(event.keyCode) {
            case kVK_ANSI_O: chooseFile()
            case kVK_ANSI_Q: NSApp.terminate(nil)
            default: return false
            }
            return true
        }
        switch Int(event.keyCode) {
        case kVK_Space: model.togglePlay()
        case kVK_UpArrow: model.scriptView.stepLine(-1)
        case kVK_DownArrow: model.scriptView.stepLine(1)
        case kVK_LeftArrow: model.scriptView.stepSection(-1)
        case kVK_RightArrow: model.scriptView.stepSection(1)
        case kVK_ANSI_Equal: model.changeSpeed(1)
        case kVK_ANSI_Minus: model.changeSpeed(-1)
        case kVK_Escape: if model.playing { model.togglePlay() }
        default: return false
        }
        return true
    }

    private func registerHotKeys() {
        let keys: [(String, Int, () -> Void)] = [
            ("⌃⌥P", kVK_ANSI_P, { [unowned self] in model.togglePlay() }),
            ("⌃⌥↑", kVK_UpArrow, { [unowned self] in model.scriptView.stepLine(-1) }),
            ("⌃⌥↓", kVK_DownArrow, { [unowned self] in model.scriptView.stepLine(1) }),
            ("⌃⌥←", kVK_LeftArrow, { [unowned self] in model.scriptView.stepSection(-1) }),
            ("⌃⌥→", kVK_RightArrow, { [unowned self] in model.scriptView.stepSection(1) }),
            ("⌃⌥=", kVK_ANSI_Equal, { [unowned self] in model.changeSpeed(1) }),
            ("⌃⌥−", kVK_ANSI_Minus, { [unowned self] in model.changeSpeed(-1) }),
            ("⌃⌥H", kVK_ANSI_H, { [unowned self] in toggleVisible() }),
        ]
        busyKeys = keys.filter { !HotKeys.register($0.1, action: $0.2) }.map(\.0)
        if !busyKeys.isEmpty { NSLog("Суфлер: зайняті клавіші %@", busyKeys.joined(separator: " ")) }
    }

    private func buildMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem.button?.image = NSImage(systemSymbolName: "text.viewfinder", accessibilityDescription: L("Суфлер"))
        let menu = NSMenu()
        for (title, action) in [(L("Відкрити файл…"), #selector(menuOpen)),
                                (L("Пуск / пауза  (⌃⌥P)"), #selector(menuPlay)),
                                (L("Показати / сховати  (⌃⌥H)"), #selector(menuToggle)),
                                (L("Вийти"), #selector(menuQuit))] {
            menu.addItem(withTitle: title, action: action, keyEquivalent: "").target = self
        }
        if !busyKeys.isEmpty {
            menu.addItem(.separator())
            menu.addItem(withTitle: L("Зайняті клавіші: ") + busyKeys.joined(separator: " "), action: nil, keyEquivalent: "")
        }
        statusItem.menu = menu
    }

    @objc private func menuOpen() { chooseFile() }
    @objc private func menuPlay() { model.togglePlay() }
    @objc private func menuToggle() { toggleVisible() }
    @objc private func menuQuit() { NSApp.terminate(nil) }
}

@main
enum Main {
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        app.run()
        _ = delegate
    }
}
