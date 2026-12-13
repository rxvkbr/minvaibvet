import SwiftUI

// Shared by the watch app and its complications (VaibvetWatchWidgets compiles this file too).
// The numbers match the phone widgets (VaibvetWidgets.swift) and Android's WidgetUtil.java:
// the same day gives the same vibe and the same chance of leave on every device.

/// java.util.Random, so a seed gives the same sequence as on Android.
struct JavaRandom {
    private var seed: Int64
    init(_ s: Int64) { seed = (s ^ 0x5DEECE66D) & ((1 << 48) - 1) }
    mutating func next(_ bits: Int) -> Int32 {
        seed = (seed &* 0x5DEECE66D &+ 0xB) & ((1 << 48) - 1)
        return Int32(truncatingIfNeeded: seed >> (48 - Int64(bits)))
    }
    mutating func nextInt(_ bound: Int) -> Int {
        let b = Int32(bound)
        if b & -b == b { return Int((Int64(b) &* Int64(next(31))) >> 31) }
        var bits: Int32, val: Int32
        repeat { bits = next(31); val = bits % b } while bits &- val &+ (b &- 1) < 0
        return Int(val)
    }
}

enum VV {
    static let store = UserDefaults.standard
    static var cal: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }

    static func dayKey(_ d: Date) -> Int { cal.component(.year, from: d) * 1000 + cal.ordinality(of: .day, in: .year, for: d)! }
    static func seeded(_ day: Int, _ salt: Int) -> JavaRandom { JavaRandom(Int64(day) &* 7919 &+ Int64(salt) &* 104729) }

    /// Chance of leave in percent. Fridays are always zero.
    static func chance(_ d: Date) -> Int {
        let dow = cal.component(.weekday, from: d)   // 1 = Sunday … 7 = Saturday, as in java.util.Calendar
        if dow == 6 { return 0 }
        var r = seeded(dayKey(d), 1)
        var v = r.nextInt(17)
        if dow == 7 { v += 22 + r.nextInt(15) } else if dow == 1 { v += 4 }
        return v
    }

    /// «Відчувається як» — the same rounding as the phone widget.
    static func feels(_ pct: Int) -> Int { Int((Double(pct) / 6).rounded()) }

    /// The day's vibe. `vibe_off` counts taps on «наступний вайб» and resets at midnight.
    static func vibe(_ d: Date) -> String {
        let day = dayKey(d)
        if store.integer(forKey: "vibe_day") != day { store.set(day, forKey: "vibe_day"); store.set(0, forKey: "vibe_off") }
        var r = seeded(day, 3)
        let start = r.nextInt(WS.vibes.count)
        return WS.vibes[(start + store.integer(forKey: "vibe_off")) % WS.vibes.count]
    }

    static func nextVibe() { store.set(store.integer(forKey: "vibe_off") + 1, forKey: "vibe_off") }

    static func note(_ d: Date) -> String {
        var r = seeded(dayKey(d), 2)
        return WS.forecastNotes[r.nextInt(WS.forecastNotes.count)]
    }

    /// Monday of the week that holds `d`, and the index of `d` in it (0 = Monday).
    static func week(of d: Date) -> (monday: Date, today: Int) {
        let shift = (cal.component(.weekday, from: d) + 5) % 7
        return (cal.date(byAdding: .day, value: -shift, to: d)!, shift)
    }

    /// Complications open the watch app on their own page: vaibvetwatch://radio, …/vibe, …/forecast, …/buttons.
    static func open(_ page: String) -> URL { URL(string: "vaibvetwatch://\(page)")! }

    static let bg = Color(red: 0.039, green: 0.102, blue: 0.200)        // #0a1a33
    static let ivory = Color(red: 0.992, green: 0.965, blue: 0.890)     // #fdf6e3
    static let dim = Color(red: 0.663, green: 0.741, blue: 0.859)       // #a9bddb
    static let amber = Color(red: 1.000, green: 0.824, blue: 0.341)     // #ffd257
    static let neon = Color(red: 1.000, green: 0.541, blue: 0.239)        // #ff8a3d
    static let mint = Color(red: 0.486, green: 0.769, blue: 1.000)      // #7cc4ff
    static let mono = Font.system(size: 11, weight: .bold, design: .monospaced)

    /// "#rrggbb" → Color (a station's lamp); neon if the string is not a colour.
    static func hex(_ s: String) -> Color {
        let h = s.hasPrefix("#") ? String(s.dropFirst()) : s
        guard h.count == 6, let v = UInt32(h, radix: 16) else { return neon }
        return Color(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }
}

/// Lines that only the watch needs; the rest come from VaibvetWidgets/Strings.swift (WS), shared with the phone widgets.
enum WW {
    static let isUk = WS.isUk
    static let radioTitle = isUk ? "РАДІО · ПУЛЬТ" : "RADIO · REMOTE"
    static let radioQuiet = isUk ? "Радіо мовчить" : "The radio is quiet"
    static let radioHint = isUk ? "Увімкни Вайбкет FM на телефоні, і пульт оживе." : "Turn on Vibecat FM on your phone and the remote comes alive."
    static let radioAway = isUk ? "Телефон не на зв'язку" : "Phone out of reach"
    static let radioAsleep = isUk ? "Відкрий Вайбкет FM на телефоні" : "Open Vibecat FM on your phone"
    static let paused = isUk ? "пауза" : "paused"
    static let petted = isUk ? "Мррр… Кіт задоволений." : "Purrr… The cat is pleased."
    static let complRadio = isUk ? "Радіо" : "Radio"
    static let complRadioDesc = isUk ? "Пульт радіо одним дотиком" : "The radio remote in one tap"
    static let leaveShort = isUk ? "Відпустка" : "Leave"
    static let raciaTitle = isUk ? "РАЦІЯ" : "WALKIE-TALKIE"
    static let raciaWake = isUk ? "Відкрий Вайбкет FM на телефоні, і рація оживе." : "Open Vibecat FM on your phone and the walkie-talkie comes alive."
    static let raciaNobody = isUk ? "Друзів поки нема. Додай їх у Рації на телефоні за кодом." : "No friends yet. Add them in the walkie-talkie on your phone by code."
    static let raciaCode = isUk ? "Твій код" : "Your code"
    static let raciaReqs = isUk ? "Нові запити: %d. Прийми їх на телефоні." : "New requests: %d. Accept them on your phone."
    static let raciaOffline = isUk ? "Без зв'язку: фрази підуть, щойно він буде" : "Offline: phrases go out once it's back"
    static let raciaSay = isUk ? "Сказати" : "Say"
    static let raciaClear = isUk ? "Ефір чистий. Скажи першим." : "The air is clear. Speak first."
    static let complChores = isUk ? "Справи" : "Chores"
    static let complChoresDesc = isUk ? "Скільки справ лишилося на сьогодні" : "How many chores are left today"
    static let complBank = isUk ? "Котобанк" : "Kotobank"
    static let complBankDesc = isUk ? "Котобакси на рахунку і щоденний бонус" : "Cat-bucks on the account and the daily bonus"
}

// MARK: - The day from the phone (vendor/hodynnyk.js → App/WatchLink.swift → Remote.swift)

/// What the phone knows of the day: Справи's chores, Котобанк, the stations «Мій пульт» suggests, the Вайбометр and Рація's
/// unread count. Every label in `L` is already in the phone's language. The chores carry their own repeat rule and
/// the day they were last done, so the watch (and its complications) can tell what is due today even after midnight.
struct DaySnap: Codable {
    struct Chore: Codable, Identifiable, Hashable {
        let id: Int
        let e: String
        let n: String
        let rep: Int          // 0 daily, 1 weekdays, 2 weekly, 3 once (as in spravy.html)
        var last: String?     // "2026-12-11", the way Справи writes a day
        var lastT: Double?    // milliseconds
        let rw: Int           // котобакси for the full chore
        let mini: Bool?       // Справи's own chores have a two-minute version
    }
    struct Spravy: Codable { var streak: Int?; var lastDay: String?; var list: [Chore] }
    struct Op: Codable, Hashable { let a: Int; let r: String; let t: Double }
    struct Bank: Codable { var bal: Int; var day: String?; var ops: [Op]? }
    struct Station: Codable, Hashable { let s: String; let n: String }

    var L: [String: String]?
    var sp: Spravy?
    var kb: Bank?
    var st: [String: Station]?
    var vibes: Int?
    var rac: Int?
}

enum Day {
    /// Shared with the complications (VaibvetWatchWidgets): both targets carry this App Group.
    static let groupID = "group.ua.pp.minvaibvet.watch"
    static var store: UserDefaults { UserDefaults(suiteName: groupID) ?? .standard }

    static func load() -> DaySnap? {
        guard let data = store.data(forKey: "day") else { return nil }
        return try? JSONDecoder().decode(DaySnap.self, from: data)
    }
    static func save(_ snap: DaySnap) {
        if let data = try? JSONEncoder().encode(snap) { store.set(data, forKey: "day") }
    }

    /// A label from the phone, or the watch's own Ukrainian/English line if the phone has not spoken yet.
    static func label(_ snap: DaySnap?, _ key: String, _ uk: String, _ en: String) -> String {
        if let s = snap?.L?[key], !s.isEmpty { return s }
        return WS.isUk ? uk : en
    }
    /// "{1} of {2}" → filled in.
    static func fill(_ s: String, _ args: Any...) -> String {
        var r = s
        for (i, a) in args.enumerated() { r = r.replacingOccurrences(of: "{\(i + 1)}", with: "\(a)") }
        return r
    }

    /// "2026-12-11" with no leading zeros, in local time: the way spravy.html writes a day.
    static func sday(_ d: Date) -> String {
        let c = VV.cal.dateComponents([.year, .month, .day], from: d)
        return "\(c.year!)-\(c.month!)-\(c.day!)"
    }
    /// The same rule as spravy.html's due(): weekdays-only, weekly and one-off chores.
    static func due(_ c: DaySnap.Chore, _ now: Date) -> Bool {
        let wd = VV.cal.component(.weekday, from: now)          // 1 Sunday … 7 Saturday
        let td = sday(now)
        if c.rep == 1 && (wd == 1 || wd == 7) { return false }
        if c.rep == 2, let last = c.last, let t = c.lastT, now.timeIntervalSince1970 * 1000 - t < 6 * 86_400_000 { return last == td }
        if c.rep == 3, let last = c.last, last != td { return false }
        return true
    }
    static func isDone(_ c: DaySnap.Chore, _ now: Date) -> Bool { c.last == sday(now) }

    /// Today's chores, open ones first. nil when the phone has never started the list.
    static func today(_ snap: DaySnap?, _ now: Date = .now) -> [DaySnap.Chore]? {
        guard let list = snap?.sp?.list else { return nil }
        let ds = list.filter { due($0, now) }
        return ds.filter { !isDone($0, now) } + ds.filter { isDone($0, now) }
    }
    static func counts(_ snap: DaySnap?, _ now: Date = .now) -> (open: Int, total: Int)? {
        guard let t = today(snap, now) else { return nil }
        return (t.filter { !isDone($0, now) }.count, t.count)
    }
    /// The streak as Справи counts it: it lasts while the last day with a done chore is today or yesterday.
    static func streak(_ snap: DaySnap?, _ now: Date = .now) -> Int {
        guard let s = snap?.sp, let n = s.streak, let last = s.lastDay else { return 0 }
        let y = sday(now.addingTimeInterval(-86_400))
        return last == sday(now) || last == y ? n : 0
    }

    /// Котобанк counts its daily bonus by the UTC date (kotobank.js).
    static func bonusWaiting(_ snap: DaySnap?, _ now: Date = .now) -> Bool {
        guard let kb = snap?.kb else { return false }
        return kb.day != utcDay(now)
    }
    static func utcDay(_ d: Date) -> String {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian); f.locale = Locale(identifier: "en_US_POSIX")
        f.timeZone = TimeZone(identifier: "UTC"); f.dateFormat = "yyyy-MM-dd"
        return f.string(from: d)
    }

    /// «Мій пульт»'s parts of the day.
    static func part(_ now: Date = .now) -> String {
        let h = VV.cal.component(.hour, from: now)
        return h >= 5 && h < 11 ? "morning" : h >= 11 && h < 18 ? "day" : h >= 18 && h < 22 ? "evening" : "night"
    }
}
