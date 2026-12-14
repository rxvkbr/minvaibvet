import AppKit

struct Theme: Identifiable, Equatable {
    let id: String
    let name: String
    let background: NSColor
    let text: NSColor
    let heading: NSColor
    let accent: NSColor
    var isLight = false

    private static func rgb(_ hex: Int) -> NSColor {
        NSColor(srgbRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255,
                blue: CGFloat(hex & 255) / 255, alpha: 1)
    }

    static let all: [Theme] = [
        Theme(id: "island", name: L("Острів"), background: rgb(0x000000), text: rgb(0xFFFFFF), heading: rgb(0xFFD60A), accent: rgb(0xFFD60A)),
        Theme(id: "paper", name: L("Папір"), background: rgb(0xF6EFE0), text: rgb(0x26211B), heading: rgb(0xA8430F), accent: rgb(0xD9701F), isLight: true),
        Theme(id: "amber", name: L("Бурштин"), background: rgb(0x140D04), text: rgb(0xFFC56B), heading: rgb(0xFFF0CC), accent: rgb(0xFF9F0A)),
        Theme(id: "forest", name: L("Ліс"), background: rgb(0x07170F), text: rgb(0xD5F5DF), heading: rgb(0x5FE08F), accent: rgb(0x30D158)),
        Theme(id: "ocean", name: L("Океан"), background: rgb(0x07132B), text: rgb(0xE3F0FF), heading: rgb(0x64D2FF), accent: rgb(0x40C8E0)),
        Theme(id: "trench", name: L("Рожевий окоп"), background: rgb(0x1F1D12), text: rgb(0xFFE3EF), heading: rgb(0xFF6FB5), accent: rgb(0xFF2D92)),
    ]

    static func named(_ id: String) -> Theme { all.first { $0.id == id } ?? all[0] }
}

func L(_ key: String) -> String { NSLocalizedString(key, comment: "") }
