import AppKit
import SwiftUI

/// The app's themes, the same list the site offers in «Тема» (SKINS in index.html). The island keeps
/// the notch itself black, so it still reads as the camera's cut-out; the theme colours what hangs below
/// it: the card, the text and the accents. The hidden radio page wears the same theme, so the station
/// light of «ефір» follows it too.
struct Theme: Identifiable, Equatable {
    let id: String          // data-skin on the site; "" is the default, worn as "nebo"
    let name: String
    let paper: Color        // the background of the card
    let ink: Color          // the text on it
    let accents: [Color]    // the site's amber, neon and mint

    var skin: String { id.isEmpty ? "nebo" : id }
    var accent: Color { accents[0] }
    var lamp: Color { accents[1] }
    var light: Bool { id == "nekro-s" }

    static let all: [Theme] = [
        Theme(id: "", name: "Небо", paper: .hex(0x0a1a33), ink: .hex(0xfdf6e3), accents: [.hex(0xffd257), .hex(0xff8a3d), .hex(0x7cc4ff)]),
        Theme(id: "efir", name: "Ефір", paper: .hex(0x1a100b), ink: .hex(0xf2e3bd), accents: [.hex(0xf0a93a), .hex(0xff5d47), .hex(0x58c9b9)]),
        Theme(id: "zona", name: "Зона", paper: .hex(0x10130c), ink: .hex(0xe4e0c4), accents: [.hex(0xd9a441), .hex(0x9fd66a), .hex(0x6fc3b2)]),
        Theme(id: "nich", name: "Нічна зміна", paper: .hex(0x070b12), ink: .hex(0xdfeaf7), accents: [.hex(0x6fc3ff), .hex(0xff6f91), .hex(0x7af0d0)]),
        Theme(id: "burshtyn", name: "Бурштин", paper: .hex(0x0e0900), ink: .hex(0xffcf73), accents: [.hex(0xffb000), .hex(0xff7a2f), .hex(0xffd590)]),
        Theme(id: "okop", name: "Рожевий окоп", paper: .hex(0x120812), ink: .hex(0xffd9f0), accents: [.hex(0xff6fb5), .hex(0xff5d73), .hex(0xc7a2ff)]),
        Theme(id: "pudra", name: "Рожева пудра", paper: .hex(0x1b1417), ink: .hex(0xf3e4e8), accents: [.hex(0xe0a3b8), .hex(0xd9908f), .hex(0xb8c4d9)]),
        Theme(id: "pisok", name: "Пісочниця", paper: .hex(0x1a160d), ink: .hex(0xf1e6c8), accents: [.hex(0xe8b04a), .hex(0xe0603f), .hex(0x9fd0c0)]),
        Theme(id: "fag", name: "Бактеріофаг", paper: .hex(0x070d1a), ink: .hex(0xdff1ff), accents: [.hex(0x9ad0ff), .hex(0x7a6cff), .hex(0x5fe0c8)]),
        Theme(id: "nekro", name: "Некро-ніч", paper: .hex(0x0b0812), ink: .hex(0xe8e2d0), accents: [.hex(0x9be564), .hex(0xc77dff), .hex(0x7fd4ff)]),
        Theme(id: "nekro-s", name: "Некро-день", paper: .hex(0xe7e0cf), ink: .hex(0x1b1326), accents: [.hex(0x2e6b22), .hex(0x8a2fc9), .hex(0x17697a)]),
        Theme(id: "nekro-m", name: "Некро-мікс", paper: .hex(0x0b0812), ink: .hex(0xe8e2d0), accents: [.hex(0x9be564), .hex(0xc77dff), .hex(0x7fd4ff)]),
        Theme(id: "nsh", name: "not-so-хейтспіч💅", paper: .hex(0x170a24), ink: .hex(0xffe6f7), accents: [.hex(0xff5fc8), .hex(0xb56cff), .hex(0x6ff0b0)]),
        Theme(id: "sh", name: "so-хейтспіч💀", paper: .hex(0x03100f), ink: .hex(0xd8fff0), accents: [.hex(0x3dff8f), .hex(0x2f9bff), .hex(0x5ce1ff)]),
    ]
}

/// The chosen theme, kept on this Mac between launches.
@MainActor
final class ThemeStore: ObservableObject {
    @Published private(set) var current: Theme
    var onChange: ((Theme) -> Void)?

    init() {
        let saved = UserDefaults.standard.string(forKey: "vv-theme") ?? ""
        current = Theme.all.first { $0.id == saved } ?? Theme.all[0]
    }

    func pick(_ id: String) {
        guard let t = Theme.all.first(where: { $0.id == id }), t != current else { return }
        current = t
        UserDefaults.standard.set(t.id, forKey: "vv-theme")
        onChange?(t)
    }
}

extension Color {
    static func hex(_ v: UInt32) -> Color {
        Color(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
    }

    /// A CSS colour as the page reports it: "#ff8a3d", "#f80", "rgb(255, 138, 61)" or "rgba(…)".
    static func css(_ s: String) -> Color? {
        let t = s.trimmingCharacters(in: .whitespaces).lowercased()
        if t.hasPrefix("#") {
            var h = String(t.dropFirst())
            if h.count == 3 { h = h.map { "\($0)\($0)" }.joined() }
            guard h.count >= 6, let v = UInt32(h.prefix(6), radix: 16) else { return nil }
            return .hex(v)
        }
        if t.hasPrefix("rgb") {
            let nums = t.split(whereSeparator: { !"0123456789.".contains($0) }).compactMap { Double($0) }
            guard nums.count >= 3 else { return nil }
            return Color(red: nums[0] / 255, green: nums[1] / 255, blue: nums[2] / 255)
        }
        return nil
    }
}
