import SwiftUI
import WidgetKit

// «Газета» (the paper's fresh news, «Терміново» first), «Лонгріди» (Новинарня's long texts and the columns) and
// «Читалка» (the newest scenes of «Божествєнна комедія», unread ones marked).
// The app writes one snapshot when the paper or the book opens (vendor/vidzhet.js → Purr.widgetFeed → App Group "feed"),
// in the language the reader picked in the app, so these widgets need no network and show what the app shows.
// The book itself is written in Ukrainian only, so its scene titles stay Ukrainian; the widget's own words follow the language.
// A tap opens "vaibvet://read?u=<page>" (App/SceneDelegate.swift) and the app goes to that article.

struct FeedItem: Codable, Hashable {
    let k: String          // key: the article's id, or its place counted from the oldest
    let g: String?         // tag line
    let h: String          // headline
    let u: String          // page inside the app: index.html#w=…, novynarnia.html#…, kolonka-….html, komediia.html#…/…
    let b: Int?            // 1 = «Терміново»
    let d: String?         // a scene's date (ISO 8601)
    let r: Int?            // 1 = the reader has finished this scene
}

struct FeedSnap: Codable {
    let v: Int?
    let ln: String?
    let tema: String?
    let n: [FeedItem]?
    let l: [FeedItem]?
    let c: [FeedItem]?
}

enum Feed {
    static let group = "group.ua.pp.minvaibvet.watch"

    static func load() -> FeedSnap? {
        guard let data = UserDefaults(suiteName: group)?.data(forKey: "feed") else { return nil }
        return try? JSONDecoder().decode(FeedSnap.self, from: data)
    }

    static let langs = ["uk", "en", "nl", "pl", "de", "ru", "ar", "zh"]

    /// The phone's language, among the app's eight; English otherwise. Used before the app has written a snapshot.
    static var deviceLang: String {
        for p in Locale.preferredLanguages {
            let code = String(p.prefix(2)).lowercased()
            if langs.contains(code) { return code }
        }
        return "en"
    }

    static func lang(_ s: FeedSnap?) -> String {
        if let l = s?.ln, langs.contains(l) { return l }
        return deviceLang
    }

    static func link(_ u: String) -> URL {
        var c = URLComponents()
        c.scheme = "vaibvet"; c.host = "read"
        c.queryItems = [URLQueryItem(name: "u", value: u)]
        return c.url ?? URL(string: "vaibvet://section/gazeta")!
    }

    static func t(_ table: [String: String], _ l: String) -> String { table[l] ?? table["en"] ?? "" }

    static let newsHead = ["uk": "ГАЗЕТА · ВАЙБКЕТ FM", "en": "GAZETTE · VIBECAT FM", "nl": "KRANT · VIBECAT FM",
                           "de": "ZEITUNG · VIBECAT FM", "pl": "GAZETA · VIBECAT FM", "ru": "ГАЗЕТА · ВАЙБКЕТ FM",
                           "ar": "الجريدة · فايبكات FM", "zh": "报纸 · VIBECAT FM"]
    static let longHead = ["uk": "НОВИНАРНЯ · ЛОНГРІДИ", "en": "NEWSROOM · LONGREADS", "nl": "NIEUWSREDACTIE · LONGREADS",
                           "de": "NEWSROOM · LONGREADS", "pl": "NEWSROOM · LONGREADY", "ru": "НЬЮСРУМ · ЛОНГРИДЫ",
                           "ar": "غرفة الأخبار · مقالات مطوّلة", "zh": "新闻编辑部 · 长文"]
    static let breaking = ["uk": "Терміново", "en": "Breaking", "nl": "Breaking", "de": "Eilmeldung", "pl": "Pilne",
                           "ru": "Срочно", "ar": "عاجل", "zh": "突发"]
    static let empty = ["uk": "Відкрийте Вайбкет FM, і тут з'явиться свіже з Газети.",
                        "en": "Open VibeCat FM and the latest from the Gazette will show up here.",
                        "nl": "Open VibeCat FM en het laatste nieuws uit de Krant verschijnt hier.",
                        "de": "Öffnen Sie VibeCat FM, dann erscheint hier das Neueste aus der Zeitung.",
                        "pl": "Otwórz VibeCat FM, a tutaj pojawią się świeże wiadomości z Gazety.",
                        "ru": "Откройте Вайбкет FM, и здесь появятся свежие новости Газеты.",
                        "ar": "افتح فايبكات FM وستظهر هنا آخر أخبار الجريدة.",
                        "zh": "打开 VibeCat FM，报纸的最新消息就会出现在这里。"]
    static let emptyLong = ["uk": "Відкрийте Вайбкет FM, і тут з'являться тексти з Новинарні.",
                            "en": "Open VibeCat FM and the Newsroom's long reads will show up here.",
                            "nl": "Open VibeCat FM en de longreads van de Nieuwsredactie verschijnen hier.",
                            "de": "Öffnen Sie VibeCat FM, dann erscheinen hier die Longreads aus dem Newsroom.",
                            "pl": "Otwórz VibeCat FM, a tutaj pojawią się teksty z Newsroomu.",
                            "ru": "Откройте Вайбкет FM, и здесь появятся тексты Ньюсрума.",
                            "ar": "افتح فايبكات FM وستظهر هنا مقالات غرفة الأخبار.",
                            "zh": "打开 VibeCat FM，新闻编辑部的长文就会出现在这里。"]

    // The widget gallery speaks the phone's language.
    static let newsName = ["uk": "Стрічка новин", "en": "News feed", "nl": "Nieuwsfeed", "de": "Nachrichten",
                           "pl": "Wiadomości", "ru": "Лента новостей", "ar": "شريط الأخبار", "zh": "新闻"]
    static let newsDesc = ["uk": "Свіжі новини Газети Мінвайбвету", "en": "Fresh news from the MinVibeCat Gazette",
                           "nl": "Vers nieuws uit de Krant van MinVibeCat", "de": "Neues aus der Zeitung von MinVibeCat",
                           "pl": "Świeże wiadomości z Gazety MinVibeCat", "ru": "Свежие новости Газеты Минвайбкета",
                           "ar": "آخر أخبار جريدة وزارة الفايب", "zh": "MinVibeCat 报纸的最新消息"]
    static let longName = ["uk": "Лонгріди", "en": "Longreads", "nl": "Longreads", "de": "Longreads",
                           "pl": "Longready", "ru": "Лонгриды", "ar": "مقالات مطوّلة", "zh": "长文"]
    static let longDesc = ["uk": "Колонки й довгі тексти з «Новинарні»", "en": "Columns and long reads from the Newsroom",
                           "nl": "Columns en longreads van de Nieuwsredactie", "de": "Kolumnen und Longreads aus dem Newsroom",
                           "pl": "Felietony i długie teksty z Newsroomu", "ru": "Колонки и длинные тексты из «Ньюсрума»",
                           "ar": "أعمدة ومقالات مطوّلة من غرفة الأخبار", "zh": "新闻编辑部的专栏与长文"]

    static let bookHead = ["uk": "БОЖЕСТВЄННА КОМЕДІЯ · ЧИТАЛКА", "en": "DIVINE COMEDY · READER", "nl": "GODDELIJKE KOMEDIE · LEZER",
                           "de": "GÖTTLICHE KOMÖDIE · LESER", "pl": "BOSKA KOMEDIA · CZYTNIK", "ru": "БОЖЕСТВЕННАЯ КОМЕДИЯ · ЧИТАЛКА",
                           "ar": "الكوميديا الإلهية · القارئ", "zh": "神曲 · 阅读器"]
    static let unread = ["uk": "нова", "en": "new", "nl": "nieuw", "de": "neu", "pl": "nowa", "ru": "новая", "ar": "جديد", "zh": "新"]
    static let emptyBook = ["uk": "Відкрийте Вайбкет FM, і тут з'являться нові сцени «Божествєнної комедії».",
                            "en": "Open VibeCat FM and the new scenes of the Divine Comedy will show up here.",
                            "nl": "Open VibeCat FM en de nieuwe scènes van de Goddelijke Komedie verschijnen hier.",
                            "de": "Öffnen Sie VibeCat FM, dann erscheinen hier die neuen Szenen der Göttlichen Komödie.",
                            "pl": "Otwórz VibeCat FM, a tutaj pojawią się nowe sceny Boskiej Komedii.",
                            "ru": "Откройте Вайбкет FM, и здесь появятся новые сцены «Божественной комедии».",
                            "ar": "افتح فايبكات FM وستظهر هنا المشاهد الجديدة من الكوميديا الإلهية.",
                            "zh": "打开 VibeCat FM，《神曲》的新场景就会出现在这里。"]
    static let bookName = ["uk": "Читалка «Комедії»", "en": "Comedy reader", "nl": "Komedie-lezer", "de": "Komödie-Leser",
                           "pl": "Czytnik Komedii", "ru": "Читалка «Комедии»", "ar": "قارئ الكوميديا", "zh": "《神曲》阅读器"]
    static let bookDesc = ["uk": "Нові сцени «Божествєнної комедії», щоб не пропустити", "en": "New scenes of the Divine Comedy, so you don't miss one",
                           "nl": "Nieuwe scènes van de Goddelijke Komedie, zodat je er geen mist", "de": "Neue Szenen der Göttlichen Komödie, damit Sie keine verpassen",
                           "pl": "Nowe sceny Boskiej Komedii, żeby żadnej nie przegapić", "ru": "Новые сцены «Божественной комедии», чтобы не пропустить",
                           "ar": "مشاهد جديدة من الكوميديا الإلهية حتى لا يفوتك شيء", "zh": "《神曲》的新场景，一集不落"]

    static func date(_ iso: String?) -> Date? {
        guard let iso else { return nil }
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let d = f.date(from: iso) { return d }
        f.formatOptions = [.withInternetDateTime]
        return f.date(from: iso)
    }

    /// "12 груд." in the widget's language
    static func day(_ iso: String?, _ l: String) -> String {
        guard let d = date(iso) else { return "" }
        let f = DateFormatter()
        f.locale = Locale(identifier: l)
        f.setLocalizedDateFormatFromTemplate("dMMM")
        return f.string(from: d)
    }
}

struct FeedEntry: TimelineEntry {
    let date: Date
    let snap: FeedSnap?
}

/// The snapshot changes when the app writes it (and then asks for a redraw); otherwise look again in a few hours.
struct FeedProvider: TimelineProvider {
    func placeholder(in context: Context) -> FeedEntry { FeedEntry(date: .now, snap: nil) }
    func getSnapshot(in context: Context, completion: @escaping (FeedEntry) -> Void) {
        completion(FeedEntry(date: .now, snap: Feed.load()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<FeedEntry>) -> Void) {
        completion(Timeline(entries: [FeedEntry(date: .now, snap: Feed.load())], policy: .after(.now.addingTimeInterval(6 * 3600))))
    }
}

/// Colours of one widget: the paper's navy, or one of Новинарня's two themes.
struct FeedPalette {
    let bg: Color, ivory: Color, dim: Color, accent: Color, mark: Color

    static let gazeta = FeedPalette(bg: VV.bg, ivory: VV.ivory, dim: VV.dim, accent: VV.amber, mark: VV.neon)
    /// «Рожевий окоп» (Новинарня's default)
    static let okop = FeedPalette(bg: Color(red: 0.114, green: 0.039, blue: 0.090),      // #1d0a17
                                  ivory: Color(red: 1.000, green: 0.910, blue: 0.957),   // #ffe8f4
                                  dim: Color(red: 0.914, green: 0.678, blue: 0.816),     // #e9add0
                                  accent: Color(red: 1.000, green: 0.431, blue: 0.780),  // #ff6ec7
                                  mark: Color(red: 0.784, green: 1.000, blue: 0.243))    // #c8ff3e
    /// «Жовто-блакитний янгол з неба»
    static let yanhol = FeedPalette(bg: Color(red: 0.902, green: 0.945, blue: 1.000),    // #e6f1ff
                                    ivory: Color(red: 0.043, green: 0.165, blue: 0.333), // #0b2a55
                                    dim: Color(red: 0.212, green: 0.341, blue: 0.498),   // #36577f
                                    accent: Color(red: 0.000, green: 0.341, blue: 0.718),// #0057b7
                                    mark: Color(red: 0.961, green: 0.769, blue: 0.000))  // #f5c400
    /// komediia.html: night violet, old ivory, gold
    static let komediia = FeedPalette(bg: Color(red: 0.059, green: 0.051, blue: 0.078),  // #0f0d14
                                      ivory: Color(red: 0.937, green: 0.902, blue: 0.824), // #efe6d2
                                      dim: Color(red: 0.663, green: 0.612, blue: 0.529),   // #a99c87
                                      accent: Color(red: 0.910, green: 0.769, blue: 0.416),// #e8c46a
                                      mark: Color(red: 1.000, green: 0.478, blue: 0.361))  // #ff7a5c
}

enum FeedKind { case news, long, book }

extension View {
    @ViewBuilder func feedBackground(_ c: Color) -> some View {
        if #available(iOS 17.0, *) { containerBackground(c, for: .widget) } else { background(c) }
    }
}

/// One list for the three widgets: a header, then as many headlines as the size holds.
struct FeedView: View {
    let entry: FeedEntry
    let kind: FeedKind
    @Environment(\.widgetFamily) var family

    var body: some View {
        let l = Feed.lang(entry.snap)
        let items: [FeedItem] = (kind == .news ? entry.snap?.n : kind == .long ? entry.snap?.l : entry.snap?.c) ?? []
        let p: FeedPalette = kind == .news ? .gazeta : kind == .book ? .komediia : (entry.snap?.tema == "yanhol" ? .yanhol : .okop)
        let count = family == .systemSmall ? 1 : (family == .systemLarge || family == .systemExtraLarge ? 6 : 3)
        let shown = Array(items.prefix(count))
        let fallback = kind == .news ? VV.open("gazeta") : Feed.link(kind == .long ? "novynarnia.html" : "komediia.html")
        let head = kind == .news ? Feed.newsHead : kind == .long ? Feed.longHead : Feed.bookHead
        let empty = kind == .news ? Feed.empty : kind == .long ? Feed.emptyLong : Feed.emptyBook

        VStack(alignment: .leading, spacing: family == .systemSmall ? 6 : 8) {
            Text(Feed.t(head, l))
                .font(VV.mono).foregroundColor(p.accent).lineLimit(1).minimumScaleFactor(0.6)
            if shown.isEmpty {
                Spacer(minLength: 0)
                Text(Feed.t(empty, l))
                    .font(.system(size: 13, weight: .semibold, design: .serif)).foregroundColor(p.ivory).minimumScaleFactor(0.7)
                Spacer(minLength: 0)
            } else if family == .systemSmall, let it = shown.first {
                row(it, p, l, big: true)
                Spacer(minLength: 0)
            } else {
                ForEach(Array(shown.enumerated()), id: \.offset) { i, it in
                    if i > 0 { Rectangle().fill(p.dim.opacity(0.25)).frame(height: 0.5) }
                    Link(destination: Feed.link(it.u)) { row(it, p, l, big: false) }
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .environment(\.layoutDirection, l == "ar" ? .rightToLeft : .leftToRight)
        .widgetURL(family == .systemSmall ? (shown.first.map { Feed.link($0.u) } ?? fallback) : fallback)
        .feedBackground(p.bg)
    }

    @ViewBuilder func row(_ it: FeedItem, _ p: FeedPalette, _ l: String, big: Bool) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            let day = Feed.day(it.d, l)
            let tag = [(it.g ?? "").trimmingCharacters(in: .whitespaces), day].filter { !$0.isEmpty }.joined(separator: " · ")
            let fresh = kind == .book && it.r != 1
            if it.b == 1 || fresh || !tag.isEmpty {
                HStack(spacing: 4) {
                    if it.b == 1 || fresh {
                        Circle().fill(fresh ? p.mark : Color(red: 1.0, green: 0.27, blue: 0.27)).frame(width: 6, height: 6)
                        Text(Feed.t(fresh ? Feed.unread : Feed.breaking, l)).font(.system(size: 9, weight: .heavy)).foregroundColor(p.mark)
                    }
                    if !tag.isEmpty {
                        Text(tag).font(.system(size: 9, weight: .semibold)).foregroundColor(p.dim).lineLimit(1)
                    }
                }
            }
            Text(it.h)
                .font(.system(size: big ? 15 : 13, weight: .semibold, design: .serif))
                .foregroundColor(p.ivory)
                .lineLimit(big ? 5 : 2)
                .multilineTextAlignment(.leading)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct NovynyWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NovynyWidget", provider: FeedProvider()) { FeedView(entry: $0, kind: .news) }
            .configurationDisplayName(Feed.t(Feed.newsName, Feed.deviceLang))
            .description(Feed.t(Feed.newsDesc, Feed.deviceLang))
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct LonhrydyWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LonhrydyWidget", provider: FeedProvider()) { FeedView(entry: $0, kind: .long) }
            .configurationDisplayName(Feed.t(Feed.longName, Feed.deviceLang))
            .description(Feed.t(Feed.longDesc, Feed.deviceLang))
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct KomediiaWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KomediiaWidget", provider: FeedProvider()) { FeedView(entry: $0, kind: .book) }
            .configurationDisplayName(Feed.t(Feed.bookName, Feed.deviceLang))
            .description(Feed.t(Feed.bookDesc, Feed.deviceLang))
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
