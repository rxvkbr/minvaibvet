import AppKit
#if canImport(SuflerCore)
import SuflerCore
#endif

final class PrompterModel: ObservableObject {
    private let defaults = UserDefaults.standard

    @Published var playing = false
    @Published var wpm: Double { didSet { defaults.set(wpm, forKey: "wpm") } }
    @Published var fontSize: Double { didSet { defaults.set(fontSize, forKey: "fontSize"); layoutChanged() } }
    @Published var width: Double { didSet { defaults.set(width, forKey: "width"); layoutChanged() } }
    @Published var lines: Int { didSet { defaults.set(lines, forKey: "lines"); layoutChanged() } }
    @Published var opacity: Double { didSet { defaults.set(opacity, forKey: "opacity") } }
    @Published var dopamine: Bool { didSet { defaults.set(dopamine, forKey: "dopamine") } }
    @Published var themeID: String { didSet { defaults.set(themeID, forKey: "theme") } }
    var theme: Theme { Theme.named(themeID) }
    @Published var fileName = ""
    @Published var sectionTitle = ""
    @Published var hovering = false { didSet { if hovering != oldValue { layoutChanged() } } }
    @Published var errorText: String?

    var onLayoutChange: () -> Void = {}
    var openFileRequest: () -> Void = {}
    var hideRequest: () -> Void = {}
    lazy var scriptView = ScriptView(model: self)

    init() {
        defaults.register(defaults: ["wpm": 120, "fontSize": 26, "width": 600, "lines": 3, "opacity": 0.92, "theme": "island", "dopamine": true])
        wpm = defaults.double(forKey: "wpm")
        fontSize = defaults.double(forKey: "fontSize")
        width = defaults.double(forKey: "width")
        lines = defaults.integer(forKey: "lines")
        opacity = defaults.double(forKey: "opacity")
        dopamine = defaults.bool(forKey: "dopamine")
        themeID = defaults.string(forKey: "theme") ?? "island"
    }

    var textHeight: CGFloat { scriptView.lineHeight * CGFloat(lines) }

    private func layoutChanged() {
        // після того, як @Published уже прийняв нове значення
        DispatchQueue.main.async { [weak self] in self?.onLayoutChange() }
    }

    func open(_ url: URL) {
        // у пісочниці доступ до файлу з закладки треба «відкрити» і «закрити»
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        guard let data = try? Data(contentsOf: url),
              let source = String(data: data, encoding: .utf8)
                ?? String(data: data, encoding: .windowsCP1251) else {
            errorText = L("Не вдалося прочитати файл")
            return
        }
        let script = ScriptParser.parse(source)
        guard !script.blocks.isEmpty else {
            errorText = L("У файлі немає тексту")
            return
        }
        errorText = nil
        playing = false
        fileName = url.lastPathComponent
        if let bookmark = try? url.bookmarkData(options: [.withSecurityScope, .securityScopeAllowOnlyReadAccess]) {
            defaults.set(bookmark, forKey: "lastBookmark")
        }
        scriptView.load(script)
    }

    func restoreLastFile() {
        var stale = false
        if let bookmark = defaults.data(forKey: "lastBookmark"),
           let url = try? URL(resolvingBookmarkData: bookmark, options: .withSecurityScope, bookmarkDataIsStale: &stale) {
            open(url)
            if !fileName.isEmpty { return }
            errorText = nil
        }
        scriptView.load(ScriptParser.parse(L("welcome")))
    }

    func togglePlay() { playing.toggle(); scriptView.playingChanged() }
    static let speedRange: ClosedRange<Double> = 40...400
    func setSpeed(_ value: Double) {
        let rounded = (min(Self.speedRange.upperBound, max(Self.speedRange.lowerBound, value)) / 5).rounded() * 5
        guard rounded != wpm else { return }
        wpm = rounded
        scriptView.showSpeed()
    }
    func changeSpeed(_ direction: Double) { setSpeed(wpm + direction * 10) }
    func changeFont(_ delta: Double) { fontSize = min(56, max(16, fontSize + delta)) }
    func changeWidth(_ delta: Double) { width = min(900, max(560, width + delta)) }
}
