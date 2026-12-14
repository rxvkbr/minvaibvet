import AppKit
import SwiftUI

/// The paper vertep: a cardboard box-stage with a star on the roof, one tier for each book of
/// «Божествєнна комедія», and a paper ticket for every scene. A click opens that scene on the site.
/// The list comes from the site's own feed (komediia.xml), so a new scene shows up here by itself.
@MainActor
final class Vertep: ObservableObject {
    struct Scene: Identifiable, Equatable {
        let id: String          // the scene's link
        let title: String       // «Дія перша. «Не земля, а черговість»»
        let url: URL
    }
    struct Book: Identifiable, Equatable {
        let id: String          // «Книга друга · Лицар»
        let number: String      // «Книга друга»
        let name: String        // «Лицар»
        let scenes: [Scene]     // oldest first, as they are played
    }

    @Published private(set) var books: [Book] = []
    private var panel: FloatPanel?
    private var timer: Timer?

    static let feed = URL(string: "https://minvaibvet.pp.ua/komediia.xml")!
    static let whole = URL(string: "https://minvaibvet.pp.ua/komediia")!

    var shown: Bool { panel?.isVisible ?? false }

    func start() {
        fetch()
        timer = Timer.scheduledTimer(withTimeInterval: 3600, repeats: true) { [weak self] _ in Task { @MainActor in self?.fetch() } }
    }

    func toggle() { shown ? panel?.orderOut(nil) : open() }

    func open() {
        if panel == nil {
            let host = NSHostingView(rootView: VertepView(vertep: self))
            panel = FloatPanel.make(size: NSSize(width: 420, height: 560), min: NSSize(width: 340, height: 360),
                                    autosave: "vv-vertep", content: host)
        }
        if books.isEmpty { fetch() }
        panel?.show()
    }

    func fetch() {
        var req = URLRequest(url: Self.feed, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
        req.setValue("VaibvetIsland", forHTTPHeaderField: "User-Agent")
        Task { [weak self] in
            guard let (data, _) = try? await URLSession.shared.data(for: req),
                  let xml = String(data: data, encoding: .utf8) else { return }
            let list = Self.parse(xml)
            if !list.isEmpty, list != self?.books { self?.books = list }
        }
    }

    /// The feed is newest first; the vertep plays from the first book and the first scene.
    static func parse(_ xml: String) -> [Book] {
        var order: [String] = []
        var byBook: [String: [Scene]] = [:]
        for m in Terminovo.matches("<item>(.*?)</item>", in: xml) {
            let item = m[1]
            let title = Terminovo.text(Terminovo.first("<title>(.*?)</title>", in: item))
            let link = Terminovo.text(Terminovo.first("<link>(.*?)</link>", in: item))
            let cat = Terminovo.text(Terminovo.first("<category>(.*?)</category>", in: item))
            guard !title.isEmpty, let url = URL(string: link), url.host == "minvaibvet.pp.ua" else { continue }
            let scene = title.range(of: " · ").map { String(title[$0.upperBound...]) } ?? title
            let book = cat.isEmpty ? "Комедія" : cat
            if byBook[book] == nil { order.append(book) }
            byBook[book, default: []].append(Scene(id: link, title: scene, url: url))
        }
        return order.reversed().map { b in
            let parts = b.components(separatedBy: " · ")
            return Book(id: b, number: parts.count > 1 ? parts[0] : "",
                        name: parts.count > 1 ? parts.dropFirst().joined(separator: " · ") : b,
                        scenes: (byBook[b] ?? []).reversed())
        }
    }
}

struct VertepView: View {
    @ObservedObject var vertep: Vertep

    private let paper = Color.hex(0xf3e6c8)
    private let card = Color.hex(0xfffaf0)
    private let ink = Color.hex(0x3b2414)
    private let red = Color.hex(0xb3262e)
    private let gold = Color.hex(0xf2b632)
    private let wood = Color.hex(0x7a4a24)

    var body: some View {
        VStack(spacing: 0) {
            roof
            ScrollView {
                VStack(spacing: 14) {
                    if vertep.books.isEmpty {
                        Text("Вертеп ще розкладається…").font(.system(size: 13, design: .serif)).foregroundColor(ink.opacity(0.7))
                            .padding(.top, 30)
                    }
                    ForEach(vertep.books) { tier($0) }
                    Button(action: { NSWorkspace.shared.open(Vertep.whole) }) {
                        Text("Уся «Комедія» на сайті ↗").font(.system(size: 12, weight: .semibold, design: .serif))
                            .foregroundColor(red)
                    }.buttonStyle(.plain).padding(.bottom, 12)
                }
                .padding(.horizontal, 14)
                .padding(.top, 10)
            }
        }
        .background(paper)
        .overlay(Rectangle().strokeBorder(wood, lineWidth: 6))
    }

    /// The gable with the Christmas star, as every vertep has.
    private var roof: some View {
        ZStack {
            Triangle().fill(wood).frame(height: 64)
            Triangle().fill(red).frame(height: 64).padding(.horizontal, 10).padding(.top, 8)
            VStack(spacing: 2) {
                Text("✶").font(.system(size: 22)).foregroundColor(gold)
                Text("Божествєнна комедія").font(.system(size: 12, weight: .bold, design: .serif)).foregroundColor(card)
            }.padding(.top, 14)
        }
        .padding(.top, 22)       // room for the window's buttons
    }

    private func tier(_ b: Vertep.Book) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                if !b.number.isEmpty {
                    Text(b.number.uppercased()).font(.system(size: 9, weight: .heavy)).foregroundColor(red)
                }
                Text(b.name).font(.system(size: 14, weight: .bold, design: .serif)).foregroundColor(ink)
                    .lineLimit(2)
            }
            // a curtain rail
            Rectangle().fill(LinearGradient(colors: [red, red.opacity(0.7), red], startPoint: .leading, endPoint: .trailing))
                .frame(height: 4)
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150), spacing: 8)], alignment: .leading, spacing: 8) {
                ForEach(b.scenes) { s in
                    Button(action: { NSWorkspace.shared.open(s.url) }) {
                        Text(s.title)
                            .font(.system(size: 11, design: .serif))
                            .foregroundColor(ink)
                            .multilineTextAlignment(.leading)
                            .lineLimit(3)
                            .frame(maxWidth: .infinity, minHeight: 44, alignment: .topLeading)
                            .padding(8)
                            .background(card)
                            .overlay(Rectangle().stroke(ink.opacity(0.25), style: StrokeStyle(lineWidth: 1, dash: [3, 2])))
                            .shadow(color: ink.opacity(0.18), radius: 1, x: 1, y: 2)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .help("Відкрити сцену на сайті")
                }
            }
        }
        .padding(10)
        .background(paper.opacity(0.6))
        .overlay(Rectangle().stroke(wood.opacity(0.5), lineWidth: 2))
    }
}

struct Triangle: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.midX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX, y: r.maxY))
        p.closeSubpath()
        return p
    }
}
