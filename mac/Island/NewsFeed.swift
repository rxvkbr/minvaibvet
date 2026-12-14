import Foundation

/// The newspaper from the site's front page, which the newsroom (novynarnia) fills in. Three rubrics:
/// «Терміново», «Вісник» (the ordinary news) and «Лонгріди» (the columns). Checks every ten minutes
/// and turns the line over every eight seconds. Only fresh «Терміново» lights the red dot.
@MainActor
final class NewsFeed: ObservableObject {
    enum Rubric: String, CaseIterable, Identifiable {
        case terminovo, visnyk, lonhridy
        var id: String { rawValue }
        var title: String {
            switch self {
            case .terminovo: return "Терміново"
            case .visnyk: return "Вісник"
            case .lonhridy: return "Лонгріди"
            }
        }
        var markers: (String, String) {
            switch self {
            case .terminovo: return (Terminovo.start, Terminovo.end)
            case .visnyk: return ("<!--ГАЗЕТА:ВІСНИК-->", "<!--/ГАЗЕТА:ВІСНИК-->")
            case .lonhridy: return ("<!--ЛОНГРІДИ-->", "<!--/ЛОНГРІДИ-->")
            }
        }
    }

    @Published private(set) var all: [Rubric: [Headline]] = [:]
    @Published private(set) var index = 0
    @Published private(set) var fresh = false      // a «Терміново» headline came that we hadn't seen
    @Published var rubric = Rubric(rawValue: UserDefaults.standard.string(forKey: "vv-rubric") ?? "") ?? .terminovo {
        didSet { UserDefaults.standard.set(rubric.rawValue, forKey: "vv-rubric"); index = 0 }
    }
    var onFresh: (() -> Void)?
    /// The whole front page, for the parts that live on it too (the column).
    var onPage: ((String) -> Void)?

    static let page = URL(string: "https://minvaibvet.pp.ua/index.html")!

    private var seen = Set(UserDefaults.standard.stringArray(forKey: "vv-seen") ?? [])
    private var fetchTimer: Timer?
    private var turnTimer: Timer?

    var items: [Headline] { all[rubric] ?? [] }
    var current: Headline? { items.isEmpty ? nil : items[index % items.count] }

    func start() {
        fetch()
        fetchTimer = Timer.scheduledTimer(withTimeInterval: 600, repeats: true) { [weak self] _ in Task { @MainActor in self?.fetch() } }
        turnTimer = Timer.scheduledTimer(withTimeInterval: 8, repeats: true) { [weak self] _ in Task { @MainActor in self?.turn() } }
    }

    func turn() {
        guard items.count > 1 else { return }
        index = (index + 1) % items.count
    }

    func markRead() {
        fresh = false
        seen.formUnion((all[.terminovo] ?? []).map(\.id))
        UserDefaults.standard.set(Array(seen.suffix(200)), forKey: "vv-seen")
    }

    func link(for h: Headline) -> URL {
        if !h.href.isEmpty, let u = URL(string: h.href, relativeTo: Radio.site) { return u.absoluteURL }
        if !h.id.isEmpty, let u = URL(string: "https://minvaibvet.pp.ua/#\(h.id)") { return u }
        return URL(string: "https://minvaibvet.pp.ua/#novyny") ?? Radio.site
    }

    func fetch() {
        var req = URLRequest(url: Self.page, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("VaibvetIsland", forHTTPHeaderField: "User-Agent")
        Task { [weak self] in
            guard let (data, _) = try? await URLSession.shared.data(for: req),
                  let html = String(data: data, encoding: .utf8) else { return }
            self?.take(html)
        }
    }

    private func take(_ html: String) {
        onPage?(html)
        var next: [Rubric: [Headline]] = [:]
        for r in Rubric.allCases {
            let (a, b) = r.markers
            let list = Terminovo.parse(html, from: a, to: b, limit: r == .terminovo ? 8 : 12)
            next[r] = list.isEmpty ? (all[r] ?? []) : list
        }
        let before = items.map(\.id) + items.map(\.title)
        all = next
        if items.map(\.id) + items.map(\.title) != before { index = 0 }
        let newOnes = (next[.terminovo] ?? []).filter { !$0.id.isEmpty && !seen.contains($0.id) }
        if !newOnes.isEmpty { fresh = true; onFresh?() }
    }
}
