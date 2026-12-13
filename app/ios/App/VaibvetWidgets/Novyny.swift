import SwiftUI
import WidgetKit

// «Газета» (the paper's fresh news, «Терміново» first), «Лонгріди» (Новинарня's long texts and the columns),
// «Читалка» (the newest scenes of «Божествєнна комедія», unread ones marked) and «Календар» (the Ministry's
// proclaimed days and today's regular entries; the dates are worked out here from each entry's rule).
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
    let k: [CalItem]?
}

/// One entry of the paper's calendar (#kalendar in index.html), its title already in the reader's language.
struct CalItem: Codable, Hashable {
    let k: String   // rule: "y1212" a proclaimed day (every year, 12 Dec), "d" daily, "w1"…"w7" weekly (Monday = 1),
                    // "m1" monthly on that day, "n11-4-6" the 4th Saturday of November
    let h: String   // title
    let u: String   // index.html#kal=<k>
    let t: String?  // time in Kyiv, "0900"; none = the whole day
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

// MARK: - «Календар Мінвайбвету»

extension Feed {
    static let calHead = ["uk": "КАЛЕНДАР МІНВАЙБВЕТУ", "en": "MINVIBECAT CALENDAR", "nl": "KALENDER VAN MINVIBECAT",
                          "de": "KALENDER DES MINVIBECAT", "pl": "KALENDARZ MINVIBECAT", "ru": "КАЛЕНДАРЬ МИНВАЙБКЕТА",
                          "ar": "تقويم وزارة الفايب", "zh": "MINVIBECAT 日历"]
    static let today = ["uk": "Сьогодні", "en": "Today", "nl": "Vandaag", "de": "Heute", "pl": "Dziś",
                        "ru": "Сегодня", "ar": "اليوم", "zh": "今天"]
    static let tomorrow = ["uk": "Завтра", "en": "Tomorrow", "nl": "Morgen", "de": "Morgen", "pl": "Jutro",
                           "ru": "Завтра", "ar": "غدًا", "zh": "明天"]
    static let emptyCal = ["uk": "Відкрийте Вайбкет FM, і тут з'явиться календар Мінвайбвету.",
                           "en": "Open VibeCat FM and the MinVibeCat calendar will show up here.",
                           "nl": "Open VibeCat FM en de kalender van MinVibeCat verschijnt hier.",
                           "de": "Öffnen Sie VibeCat FM, dann erscheint hier der Kalender des MinVibeCat.",
                           "pl": "Otwórz VibeCat FM, a tutaj pojawi się kalendarz MinVibeCat.",
                           "ru": "Откройте Вайбкет FM, и здесь появится календарь Минвайбкета.",
                           "ar": "افتح فايبكات FM وسيظهر هنا تقويم وزارة الفايب.",
                           "zh": "打开 VibeCat FM，MinVibeCat 日历就会出现在这里。"]
    static let calName = ["uk": "Календар", "en": "Calendar", "nl": "Kalender", "de": "Kalender", "pl": "Kalendarz",
                          "ru": "Календарь", "ar": "التقويم", "zh": "日历"]
    static let calDesc = ["uk": "Проголошені дні Мінвайбвету: сьогоднішні й найближчі", "en": "MinVibeCat's proclaimed days: today's and the next ones",
                          "nl": "De uitgeroepen dagen van MinVibeCat: vandaag en de volgende", "de": "Die ausgerufenen Tage des MinVibeCat: heute und die nächsten",
                          "pl": "Ogłoszone dni MinVibeCat: dzisiejsze i najbliższe", "ru": "Провозглашённые дни Минвайбкета: сегодняшние и ближайшие",
                          "ar": "الأيام المعلنة لوزارة الفايب: اليوم وما يليه", "zh": "MinVibeCat 宣布的纪念日：今天和接下来的"]
}

/// One date of a calendar entry, on the phone's own calendar (times are set in Kyiv and shown in the phone's time zone).
struct CalOcc: Hashable {
    let item: CalItem
    let day: Date     // the phone's local start of that day
    let at: Date?     // the moment, for an entry with a time
    var proclaimed: Bool { item.k.hasPrefix("y") }
}

enum Kal {
    static let kyiv = TimeZone(identifier: "Europe/Kyiv") ?? TimeZone(identifier: "Europe/Kiev") ?? .current

    /// Monday = 1 … Sunday = 7
    static func iso(_ weekday: Int) -> Int { (weekday + 5) % 7 + 1 }

    static func matches(_ k: String, month m: Int, day d: Int, weekday wd: Int) -> Bool {
        let rest = String(k.dropFirst())
        switch k.first {
        case "y": return rest == String(format: "%02d%02d", m, d)
        case "d": return rest.isEmpty
        case "w": return Int(rest) == wd
        case "m": return Int(rest) == d
        case "n":
            let p = rest.split(separator: "-").compactMap { Int($0) }
            return p.count == 3 && p[0] == m && p[2] == wd && (d - 1) / 7 + 1 == p[1]
        default: return false
        }
    }

    /// Every date of every entry from today's start for `days` days, sorted: by day, the proclaimed first, then by time.
    static func occurrences(_ items: [CalItem], from now: Date, days: Int) -> [CalOcc] {
        let local = Calendar.current
        var kc = Calendar(identifier: .gregorian); kc.timeZone = kyiv
        let start = local.startOfDay(for: now)
        guard let end = local.date(byAdding: .day, value: days, to: start) else { return [] }
        var out: [CalOcc] = []
        let allDay = items.filter { $0.t == nil }, timed = items.filter { $0.t != nil }
        for off in 0..<days {
            guard let day = local.date(byAdding: .day, value: off, to: start) else { continue }
            let c = local.dateComponents([.month, .day, .weekday], from: day)
            for it in allDay where matches(it.k, month: c.month ?? 0, day: c.day ?? 0, weekday: iso(c.weekday ?? 1)) {
                out.append(CalOcc(item: it, day: day, at: nil))
            }
        }
        // a time set in Kyiv can fall on another day here, so walk Kyiv's days and keep what lands inside the range
        let kStart = kc.startOfDay(for: start)
        for off in -1...days {
            guard let kday = kc.date(byAdding: .day, value: off, to: kStart) else { continue }
            let c = kc.dateComponents([.month, .day, .weekday], from: kday)
            for it in timed where matches(it.k, month: c.month ?? 0, day: c.day ?? 0, weekday: iso(c.weekday ?? 1)) {
                guard let t = it.t, t.count == 4, let hh = Int(t.prefix(2)), let mm = Int(t.suffix(2)),
                      let at = kc.date(bySettingHour: hh, minute: mm, second: 0, of: kday), at >= start, at < end else { continue }
                out.append(CalOcc(item: it, day: local.startOfDay(for: at), at: at))
            }
        }
        return out.sorted {
            if $0.day != $1.day { return $0.day < $1.day }
            if $0.proclaimed != $1.proclaimed { return $0.proclaimed }
            return ($0.at ?? $0.day) < ($1.at ?? $1.day)
        }
    }

    /// What the widget lists: today's entries, then the next proclaimed days (one row is always kept for them),
    /// then, on the large size, the week's other entries. Daily ones show only for today.
    static func rows(_ items: [CalItem], now: Date, count: Int) -> [CalOcc] {
        let all = occurrences(items, from: now, days: 367)
        let start = Calendar.current.startOfDay(for: now)
        let weekEnd = Calendar.current.date(byAdding: .day, value: 7, to: start) ?? start
        let today = all.filter { $0.day == start }
        var seen = Set<String>()
        let nextDays = all.filter { $0.day > start && $0.proclaimed && seen.insert($0.item.k).inserted }
        let week = all.filter { $0.day > start && $0.day < weekEnd && !$0.proclaimed && $0.item.k != "d" }
        let reserve = min(count >= 6 ? 3 : 1, nextDays.count)
        var rows = Array(today.prefix(count - reserve))
        var tail = Array(nextDays.prefix(reserve))
        for o in nextDays.dropFirst(reserve) + week where rows.count + tail.count < count { tail.append(o) }
        rows += tail.sorted { ($0.at ?? $0.day) < ($1.at ?? $1.day) }
        return rows
    }

    /// "Сьогодні · 08:00", "Завтра", "пн, 14 груд.", "24 лист. 2027"
    static func label(_ o: CalOcc, now: Date, _ l: String) -> String {
        let cal = Calendar.current
        let start = cal.startOfDay(for: now)
        let days = cal.dateComponents([.day], from: start, to: o.day).day ?? 0
        let f = DateFormatter(); f.locale = Locale(identifier: l)
        var parts: [String] = []
        if days == 0 { parts.append(Feed.t(Feed.today, l)) }
        else if days == 1 { parts.append(Feed.t(Feed.tomorrow, l)) }
        else {
            let sameYear = cal.component(.year, from: o.day) == cal.component(.year, from: now)
            f.setLocalizedDateFormatFromTemplate(days < 7 ? "EdMMM" : sameYear ? "dMMM" : "dMMMy")
            parts.append(f.string(from: o.day))
        }
        if let at = o.at {
            let tf = DateFormatter(); tf.locale = Locale(identifier: l); tf.dateStyle = .none; tf.timeStyle = .short
            parts.append(tf.string(from: at))
        }
        return parts.joined(separator: " · ")
    }
}

/// Redraw at every midnight of the next three days, so «Сьогодні» moves on by itself.
struct KalProvider: TimelineProvider {
    func placeholder(in context: Context) -> FeedEntry { FeedEntry(date: .now, snap: nil) }
    func getSnapshot(in context: Context, completion: @escaping (FeedEntry) -> Void) {
        completion(FeedEntry(date: .now, snap: Feed.load()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<FeedEntry>) -> Void) {
        let snap = Feed.load(), cal = Calendar.current
        var entries = [FeedEntry(date: .now, snap: snap)]
        for i in 1...3 {
            if let d = cal.date(byAdding: .day, value: i, to: cal.startOfDay(for: .now)) { entries.append(FeedEntry(date: d, snap: snap)) }
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct KalView: View {
    let entry: FeedEntry
    @Environment(\.widgetFamily) var family

    var body: some View {
        let l = Feed.lang(entry.snap)
        let p = FeedPalette.gazeta
        let big = family == .systemLarge || family == .systemExtraLarge
        let items = entry.snap?.k ?? []
        // the small size shows one proclaimed day: today's, or the next one
        let rows: [CalOcc] = family == .systemSmall
            ? Array(Kal.occurrences(items, from: entry.date, days: 367).filter { $0.proclaimed }.prefix(1))
            : Kal.rows(items, now: entry.date, count: big ? 6 : 3)
        let fallback = Feed.link("index.html#kalendar")

        VStack(alignment: .leading, spacing: family == .systemSmall ? 6 : 8) {
            Text(Feed.t(Feed.calHead, l))
                .font(VV.mono).foregroundColor(p.accent).lineLimit(1).minimumScaleFactor(0.6)
            if rows.isEmpty {
                Spacer(minLength: 0)
                Text(Feed.t(Feed.emptyCal, l))
                    .font(.system(size: 13, weight: .semibold, design: .serif)).foregroundColor(p.ivory).minimumScaleFactor(0.7)
                Spacer(minLength: 0)
            } else if family == .systemSmall, let o = rows.first {
                row(o, p, l, big: true)
                Spacer(minLength: 0)
            } else {
                ForEach(Array(rows.enumerated()), id: \.offset) { i, o in
                    if i > 0 { Rectangle().fill(p.dim.opacity(0.25)).frame(height: 0.5) }
                    Link(destination: Feed.link(o.item.u)) { row(o, p, l, big: false) }
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .environment(\.layoutDirection, l == "ar" ? .rightToLeft : .leftToRight)
        .widgetURL(family == .systemSmall ? (rows.first.map { Feed.link($0.item.u) } ?? fallback) : fallback)
        .feedBackground(p.bg)
    }

    @ViewBuilder func row(_ o: CalOcc, _ p: FeedPalette, _ l: String, big: Bool) -> some View {
        let isToday = o.day == Calendar.current.startOfDay(for: entry.date)
        VStack(alignment: .leading, spacing: 2) {
            HStack(spacing: 4) {
                if o.proclaimed { Circle().fill(p.mark).frame(width: 6, height: 6) }
                Text(Kal.label(o, now: entry.date, l))
                    .font(.system(size: 9, weight: isToday ? .heavy : .semibold))
                    .foregroundColor(isToday ? p.mark : p.dim).lineLimit(1)
            }
            Text(o.item.h)
                .font(.system(size: big ? 15 : 13, weight: o.proclaimed ? .bold : .semibold, design: .serif))
                .foregroundColor(p.ivory)
                .lineLimit(big ? 5 : 2)
                .multilineTextAlignment(.leading)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct KalendarWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KalendarWidget", provider: KalProvider()) { KalView(entry: $0) }
            .configurationDisplayName(Feed.t(Feed.calName, Feed.deviceLang))
            .description(Feed.t(Feed.calDesc, Feed.deviceLang))
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}
