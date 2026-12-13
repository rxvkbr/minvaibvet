import Foundation

/// The «Терміново» lines from the site's front page, which the newsroom (novynarnia) fills in.
/// Checks every ten minutes and turns the line over every eight seconds.
@MainActor
final class NewsFeed: ObservableObject {
    @Published private(set) var items: [Headline] = []
    @Published private(set) var index = 0
    @Published private(set) var fresh = false      // a headline came that we hadn't seen
    var onFresh: (() -> Void)?

    static let page = URL(string: "https://minvaibvet.pp.ua/index.html")!

    private var seen = Set(UserDefaults.standard.stringArray(forKey: "vv-seen") ?? [])
    private var fetchTimer: Timer?
    private var turnTimer: Timer?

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
        seen.formUnion(items.map(\.id))
        UserDefaults.standard.set(Array(seen.suffix(200)), forKey: "vv-seen")
    }

    func link(for h: Headline) -> URL {
        h.id.isEmpty ? Radio.site : URL(string: "https://minvaibvet.pp.ua/#\(h.id)") ?? Radio.site
    }

    func fetch() {
        var req = URLRequest(url: Self.page, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("VaibvetIsland", forHTTPHeaderField: "User-Agent")
        Task { [weak self] in
            guard let (data, _) = try? await URLSession.shared.data(for: req),
                  let html = String(data: data, encoding: .utf8) else { return }
            self?.take(Terminovo.parse(html))
        }
    }

    private func take(_ list: [Headline]) {
        guard !list.isEmpty else { return }
        let newOnes = list.filter { !$0.id.isEmpty && !seen.contains($0.id) }
        if items.map(\.id) != list.map(\.id) { items = list; index = 0 }
        if !newOnes.isEmpty { fresh = true; onFresh?() }
    }
}
