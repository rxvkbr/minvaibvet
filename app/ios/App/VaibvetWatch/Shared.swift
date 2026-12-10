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

    static let bg = Color(red: 0.102, green: 0.063, blue: 0.043)        // #1a100b
    static let ivory = Color(red: 0.949, green: 0.890, blue: 0.741)     // #f2e3bd
    static let dim = Color(red: 0.725, green: 0.643, blue: 0.498)       // #b9a47f
    static let amber = Color(red: 0.941, green: 0.663, blue: 0.227)     // #f0a93a
    static let neon = Color(red: 1.0, green: 0.365, blue: 0.278)        // #ff5d47
    static let mint = Color(red: 0.345, green: 0.788, blue: 0.725)      // #58c9b9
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
}
