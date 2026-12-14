import Foundation

/// «Колонка · Вайб і велике село»: the same questions as on the front page, one click at a time.
/// The deck is dealt like on the site: blocks of the newest edition you haven't clicked past come first,
/// then the other unread ones, then the rest, each group shuffled.
@MainActor
final class Kolonka: ObservableObject {
    @Published private(set) var line = ""
    private var blocks: [KolonkaText.Block] = []
    private var deck: [KolonkaText.Block] = []
    private var bi = 0, li = 0
    private var seen = Set(UserDefaults.standard.stringArray(forKey: "vv-col-seen") ?? [])

    var ready: Bool { !deck.isEmpty }

    func load(_ list: [KolonkaText.Block]) {
        guard !list.isEmpty, list != blocks else { return }
        blocks = list
        deck = deal(not: nil)
        bi = 0; li = 0
        line = deck.first?.lines.first ?? ""
    }

    /// «наступне питання ↵»
    func next() {
        guard !deck.isEmpty else { return }
        if li + 1 < deck[bi].lines.count {
            li += 1
        } else {
            let was = deck[bi]
            seen.insert(was.id)
            UserDefaults.standard.set(Array(seen), forKey: "vv-col-seen")
            li = 0
            bi += 1
            if bi >= deck.count { deck = deal(not: was); bi = 0 }
        }
        line = deck[bi].lines[li]
    }

    private func deal(not: KolonkaText.Block?) -> [KolonkaText.Block] {
        let newest = blocks.map(\.edition).max() ?? 1
        var groups: [[KolonkaText.Block]] = [[], [], []]
        for b in blocks { groups[seen.contains(b.id) ? 2 : (b.edition == newest ? 0 : 1)].append(b) }
        var d = groups[0].shuffled() + groups[1].shuffled() + groups[2].shuffled()
        if let not, d.count > 1, d[0] == not { d.append(d.removeFirst()) }
        return d
    }
}
