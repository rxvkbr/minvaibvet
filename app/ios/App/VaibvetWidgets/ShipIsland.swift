import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

// «Верф»: the ship being built, in the Dynamic Island and on the Lock Screen.
// The game (korabel.html) starts and updates it through Purr.island; nothing is sent anywhere.

/// The same type lives in App/PurrPlugin.swift: the system matches the two by name.
struct ShipAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var stage: String
        var pct: Int
        var icon: String
        var until: Date?
    }
    var ship: String
}

private let sea = Color(red: 0.31, green: 0.76, blue: 0.91)
private let sun = Color(red: 1.0, green: 0.77, blue: 0.24)

private struct Countdown: View {
    let until: Date?
    var body: some View {
        if let u = until, u > Date() {
            Text(timerInterval: Date()...u, countsDown: true).monospacedDigit()
        }
    }
}

private struct ShipLine: View {
    let state: ShipAttributes.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(state.stage).font(.subheadline.weight(.semibold)).lineLimit(1)
                Spacer()
                Countdown(until: state.until).font(.subheadline).foregroundColor(sun)
            }
            ProgressView(value: Double(min(max(state.pct, 0), 100)), total: 100).tint(sun)
        }
    }
}

struct ShipIsland: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: ShipAttributes.self) { ctx in
            HStack(spacing: 12) {
                Text(ctx.state.icon).font(.system(size: 34))
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(ctx.attributes.ship).font(.headline).lineLimit(1)
                        Spacer()
                        Text("\(ctx.state.pct)%").font(.headline.monospacedDigit()).foregroundColor(sun)
                    }
                    ShipLine(state: ctx.state)
                }
            }
            .padding(14)
            .foregroundColor(.white)
            .activityBackgroundTint(Color(red: 0.08, green: 0.2, blue: 0.29))
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(ctx.state.icon).font(.title2) }
                DynamicIslandExpandedRegion(.trailing) {
                    Text("\(ctx.state.pct)%").font(.title3.monospacedDigit()).foregroundColor(sun)
                }
                DynamicIslandExpandedRegion(.center) { Text(ctx.attributes.ship).font(.headline).lineLimit(1) }
                DynamicIslandExpandedRegion(.bottom) { ShipLine(state: ctx.state) }
            } compactLeading: {
                Text(ctx.state.icon)
            } compactTrailing: {
                if let u = ctx.state.until, u > Date() {
                    Text(timerInterval: Date()...u, countsDown: true).monospacedDigit().frame(maxWidth: 44).foregroundColor(sun)
                } else {
                    Text("\(ctx.state.pct)%").monospacedDigit().foregroundColor(sea)
                }
            } minimal: {
                Text(ctx.state.icon)
            }
            .keylineTint(sun)
        }
    }
}


// «Рація»: two ICQ-style statuses in the Dynamic Island, yours on the left and a friend's on the right.
// racia.html starts and updates it through Purr.racia; only the two statuses live here.

/// The same type lives in App/PurrPlugin.swift: the system matches the two by name.
struct RaciaAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var me: String        // flower/emoji for my status
        var meLine: String    // "Вільний для чату"
        var friend: String    // flower/emoji for the pinned friend
        var friendName: String
        var friendLine: String
    }
    var title: String
}

private let uaBlue = Color(red: 0.0, green: 0.36, blue: 0.73)
private let uaYellow = Color(red: 1.0, green: 0.84, blue: 0.0)

private struct UaFlag: View {
    var body: some View {
        VStack(spacing: 0) { uaBlue; uaYellow }
            .frame(width: 18, height: 12).clipShape(RoundedRectangle(cornerRadius: 2))
    }
}

struct RaciaIsland: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RaciaAttributes.self) { ctx in
            VStack(alignment: .leading, spacing: 8) {
                HStack { UaFlag(); Text(ctx.attributes.title).font(.headline); Spacer() }
                HStack(alignment: .top) {
                    VStack(alignment: .leading) {
                        Text(ctx.state.me).font(.title2)
                        Text(ctx.state.meLine).font(.caption).lineLimit(1)
                    }
                    Spacer()
                    VStack(alignment: .trailing) {
                        Text(ctx.state.friend).font(.title2)
                        Text(ctx.state.friendName).font(.caption.weight(.semibold)).lineLimit(1)
                        Text(ctx.state.friendLine).font(.caption2).lineLimit(1).opacity(0.8)
                    }
                }
            }
            .padding(14)
            .foregroundColor(.white)
            .activityBackgroundTint(Color(red: 0.06, green: 0.08, blue: 0.05))
            .activitySystemActionForegroundColor(uaYellow)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    VStack(alignment: .leading) { Text(ctx.state.me).font(.title2); Text(ctx.state.meLine).font(.caption2).lineLimit(1) }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    VStack(alignment: .trailing) { Text(ctx.state.friend).font(.title2); Text(ctx.state.friendLine).font(.caption2).lineLimit(1) }
                }
                DynamicIslandExpandedRegion(.center) {
                    HStack(spacing: 6) { UaFlag(); Text(ctx.state.friendName).font(.subheadline.weight(.semibold)).lineLimit(1) }
                }
            } compactLeading: {
                Text(ctx.state.me)
            } compactTrailing: {
                Text(ctx.state.friend)
            } minimal: {
                Text(ctx.state.friend)
            }
            .keylineTint(uaYellow)
        }
    }
}


// MARK: - Радіо: the station in the Dynamic Island, framed in its own colour

/// The same type lives in App/PurrPlugin.swift: the system matches the two by name.
struct RadioAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var freq: String      // "88.1"
        var name: String      // "суміші"
        var show: String      // "Суміші: Рахманінов з мозком Баха"
        var detail: String    // what the engine plays now: "Розробка, ре-мажор", or ""
        var color: String     // the station's main colour, "#ffc400"
        var color2: String    // its second colour, for gradients: the cover art's other end
        var playing: Bool
    }
    var brand: String
}

/// "#rrggbb" → Color; anything else is the radio's neon.
func vvColor(_ hex: String) -> Color {
    var s = hex.trimmingCharacters(in: .whitespaces)
    if s.hasPrefix("#") { s.removeFirst() }
    guard s.count == 6, let v = UInt32(s, radix: 16) else { return Color(red: 1.0, green: 0.365, blue: 0.278) }
    return Color(red: Double((v >> 16) & 0xff) / 255, green: Double((v >> 8) & 0xff) / 255, blue: Double(v & 0xff) / 255)
}

/// The station's lamp mixed into the night: the background of the Lock Screen card.
private func vvDark(_ hex: String) -> Color {
    var s = hex
    if s.hasPrefix("#") { s.removeFirst() }
    let v = UInt32(s, radix: 16) ?? 0xff5d47
    let k = 0.16
    return Color(red: 0.04 + Double((v >> 16) & 0xff) / 255 * k,
                 green: 0.03 + Double((v >> 8) & 0xff) / 255 * k,
                 blue: 0.03 + Double(v & 0xff) / 255 * k)
}

/// Five bars like a level meter. Live Activities don't animate on their own, so the heights follow the music's
/// section and key: every time the engine moves on, the bars move too. Paused, they lie down.
private struct Bars: View {
    let seed: String
    let playing: Bool
    let tint: Color
    var height: CGFloat = 14
    var body: some View {
        let h = seed.unicodeScalars.reduce(7) { ($0 &* 31 &+ Int($1.value)) & 0xffffff }
        HStack(alignment: .bottom, spacing: 2) {
            ForEach(0..<5, id: \.self) { i in
                let f = playing ? CGFloat(3 + (h >> (i * 3)) % 8) / 10 : 0.18
                Capsule().fill(tint).frame(width: 3, height: max(3, height * f))
            }
        }
        .frame(height: height, alignment: .bottom)
    }
}

/// The round dial lamp with the frequency: the island's left side and the Lock Screen card's cover.
private struct Lamp: View {
    let freq: String
    let tint: Color
    var tint2: Color? = nil
    var size: CGFloat = 52
    var body: some View {
        ZStack {
            Circle().fill(LinearGradient(colors: [tint, tint2 ?? tint.opacity(0.4)], startPoint: .topLeading, endPoint: .bottomTrailing))
                .shadow(color: tint.opacity(0.8), radius: size * 0.15)
            Circle().strokeBorder(Color.white.opacity(0.35), lineWidth: 1)
            Text(freq).font(.system(size: size * 0.27, weight: .heavy, design: .rounded)).monospacedDigit()
                .foregroundColor(.black.opacity(0.82)).minimumScaleFactor(0.6).lineLimit(1).padding(4)
        }
        .frame(width: size, height: size)
    }
}

/// Play/pause and the next station. Buttons work in the island and on the Lock Screen from iOS 17;
/// the app does the work (RadioToggle and RadioNext live in both targets).
private struct RadioButtons: View {
    let playing: Bool
    let tint: Color
    var body: some View {
        if #available(iOS 17.0, *) {
            HStack(spacing: 10) {
                Button(intent: RadioToggle()) {
                    Image(systemName: playing ? "pause.fill" : "play.fill").font(.title3)
                        .frame(width: 44, height: 44).background(Circle().fill(tint.opacity(0.22)))
                }
                .buttonStyle(.plain)
                Button(intent: RadioNext()) {
                    Image(systemName: "forward.fill").font(.subheadline)
                        .frame(width: 36, height: 36).background(Circle().fill(Color.white.opacity(0.1)))
                }
                .buttonStyle(.plain)
            }
            .foregroundColor(.white)
        }
    }
}

@available(iOS 17.0, *)
struct RadioToggle: LiveActivityIntent {
    static var title: LocalizedStringResource = "Радіо: грати або пауза"
    init() {}
    func perform() async throws -> some IntentResult { .result() }   // the app's copy of this intent does the work
}

@available(iOS 17.0, *)
struct RadioNext: LiveActivityIntent {
    static var title: LocalizedStringResource = "Радіо: наступна станція"
    init() {}
    func perform() async throws -> some IntentResult { .result() }
}

struct RadioIsland: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RadioAttributes.self) { ctx in
            let tint = vvColor(ctx.state.color)
            let tint2 = vvColor(ctx.state.color2)
            return HStack(spacing: 12) {
                Lamp(freq: ctx.state.freq, tint: tint, tint2: tint2, size: 58)
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(ctx.attributes.brand.uppercased()).font(.caption2.weight(.heavy)).foregroundColor(tint)
                        Bars(seed: ctx.state.detail + ctx.state.freq, playing: ctx.state.playing, tint: tint, height: 10)
                    }
                    Text(ctx.state.show).font(.subheadline.weight(.semibold)).lineLimit(2)
                    if !ctx.state.detail.isEmpty {
                        Text(ctx.state.detail).font(.caption).foregroundColor(.white.opacity(0.7)).lineLimit(1)
                    }
                }
                Spacer(minLength: 4)
                RadioButtons(playing: ctx.state.playing, tint: tint)
            }
            .padding(14)
            .foregroundColor(.white)
            .activityBackgroundTint(vvDark(ctx.state.color))
            .activitySystemActionForegroundColor(tint)
        } dynamicIsland: { ctx in
            let tint = vvColor(ctx.state.color)
            let tint2 = vvColor(ctx.state.color2)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Lamp(freq: ctx.state.freq, tint: tint, tint2: tint2, size: 52).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    RadioButtons(playing: ctx.state.playing, tint: tint).padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(ctx.attributes.brand) · \(ctx.state.name)").font(.caption.weight(.heavy)).foregroundColor(tint).lineLimit(1)
                        Text(ctx.state.show).font(.subheadline.weight(.semibold)).lineLimit(2)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                DynamicIslandExpandedRegion(.bottom) {
                  VStack(spacing: 4) {
                    HStack {
                        Text(ctx.state.detail.isEmpty ? ctx.state.freq + " FM" : ctx.state.detail)
                            .font(.caption).foregroundColor(.white.opacity(0.7)).lineLimit(1)
                        Spacer()
                        Bars(seed: ctx.state.detail + ctx.state.freq, playing: ctx.state.playing, tint: tint, height: 14)
                    }
                    .padding(.horizontal, 6)
                    Capsule().fill(LinearGradient(colors: [tint, tint2, tint], startPoint: .leading, endPoint: .trailing))
                        .frame(height: 4).shadow(color: tint.opacity(0.9), radius: 6).padding(.horizontal, 6).padding(.top, 2)
                  }
                }
            } compactLeading: {
                // a glowing dot in the station's colours: the first thing seen in the island
                ZStack {
                    Circle().fill(LinearGradient(colors: [tint, tint2], startPoint: .topLeading, endPoint: .bottomTrailing))
                    Image(systemName: ctx.state.playing ? "waveform" : "pause.fill")
                        .font(.system(size: 11, weight: .heavy)).foregroundColor(.black.opacity(0.75))
                }
                .frame(width: 24, height: 24)
                .shadow(color: tint.opacity(0.9), radius: 6)
            } compactTrailing: {
                Text(ctx.state.freq).font(.system(size: 13, weight: .heavy, design: .rounded)).monospacedDigit()
                    .foregroundColor(.black.opacity(0.8))
                    .padding(.horizontal, 7).padding(.vertical, 3)
                    .background(Capsule().fill(LinearGradient(colors: [tint, tint2], startPoint: .leading, endPoint: .trailing)))
                    .shadow(color: tint2.opacity(0.8), radius: 5)
            } minimal: {
                ZStack {
                    Circle().fill(LinearGradient(colors: [tint, tint2], startPoint: .topLeading, endPoint: .bottomTrailing))
                    Image(systemName: "waveform").font(.system(size: 10, weight: .heavy)).foregroundColor(.black.opacity(0.75))
                }
                .shadow(color: tint.opacity(0.9), radius: 5)
            }
            .keylineTint(tint)
            .widgetURL(URL(string: "vaibvet://section/radio"))
        }
    }
}


// MARK: - Котобанк: a transfer or a synced ledger, for a moment in the island

/// The same type lives in App/PurrPlugin.swift: the system matches the two by name.
struct KotoAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var icon: String      // "🐾"
        var title: String     // "+50 котокоїнів"
        var line: String      // "від 4F2-K9"
        var amount: String    // "+50"
    }
    var bank: String
}

private let kotoPink = Color(red: 1.0, green: 0.373, blue: 0.427)   // #ff5f6d, the card's gradient in kotobank.html
private let kotoGold = Color(red: 1.0, green: 0.765, blue: 0.443)   // #ffc371
private let kotoViolet = Color(red: 0.482, green: 0.361, blue: 1.0) // #7b5cff

struct KotoIsland: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: KotoAttributes.self) { ctx in
            HStack(spacing: 12) {
                Text(ctx.state.icon).font(.system(size: 30))
                    .frame(width: 52, height: 52)
                    .background(Circle().fill(LinearGradient(colors: [kotoPink, kotoGold, kotoViolet], startPoint: .topLeading, endPoint: .bottomTrailing)))
                VStack(alignment: .leading, spacing: 2) {
                    Text(ctx.attributes.bank).font(.caption2.weight(.heavy)).foregroundColor(kotoGold)
                    Text(ctx.state.title).font(.headline).lineLimit(1)
                    Text(ctx.state.line).font(.caption).opacity(0.75).lineLimit(1)
                }
                Spacer()
                Text(ctx.state.amount).font(.title2.weight(.heavy).monospacedDigit()).foregroundColor(kotoGold)
            }
            .padding(14)
            .foregroundColor(.white)
            .activityBackgroundTint(Color(red: 0.07, green: 0.04, blue: 0.07))
            .activitySystemActionForegroundColor(kotoGold)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(ctx.state.icon).font(.title) }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(ctx.state.amount).font(.title2.weight(.heavy).monospacedDigit()).foregroundColor(kotoGold)
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(spacing: 2) {
                        Text(ctx.state.title).font(.headline).lineLimit(1)
                        Text(ctx.state.line).font(.caption).opacity(0.75).lineLimit(1)
                    }
                }
            } compactLeading: {
                Text(ctx.state.icon)
            } compactTrailing: {
                Text(ctx.state.amount).font(.caption.weight(.bold)).monospacedDigit().foregroundColor(kotoGold)
            } minimal: {
                Text(ctx.state.icon)
            }
            .keylineTint(kotoPink)
            .widgetURL(URL(string: "vaibvet://section/kotobank"))
        }
    }
}
