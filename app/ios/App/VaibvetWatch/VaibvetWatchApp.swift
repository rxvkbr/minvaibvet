import SwiftUI
import WatchKit

// Вайбкет FM on Apple Watch: four pages, scrolled with the Digital Crown.
// 1. Радіо: a remote for the radio on the phone (the music itself is written by the page on the phone).
// 2. Вайб дня. 3. Прогноз відпустки. 4. Кнопки-фігня, with a purring cat.
// Everything but the remote works without the phone.

enum Page: String, CaseIterable { case radio, vibe, forecast, buttons }

@main
struct VaibvetWatchApp: App {
    @State private var page: Page = .radio
    init() { Remote.shared.start() }
    var body: some Scene {
        WindowGroup {
            TabView(selection: $page) {
                RadioPage().tag(Page.radio)
                VibePage().tag(Page.vibe)
                ForecastPage().tag(Page.forecast)
                ButtonsPage().tag(Page.buttons)
            }
            .tabViewStyle(.verticalPage)
            .background(VV.bg.ignoresSafeArea())
            .onOpenURL { url in if let p = Page(rawValue: url.host ?? "") { page = p } }
        }
    }
}

// MARK: - Радіо

struct RadioPage: View {
    @ObservedObject var r = Remote.shared
    var lamp: Color { VV.hex(r.color) }
    var body: some View {
        VStack(spacing: 6) {
            Text(WW.radioTitle).font(VV.mono).foregroundColor(VV.amber).lineLimit(1).minimumScaleFactor(0.7)
            if r.on {
                ZStack {
                    Circle().stroke(lamp.opacity(r.playing ? 1 : 0.35), lineWidth: 4)
                    VStack(spacing: 0) {
                        Text(r.freq).font(.system(size: 26, weight: .heavy, design: .rounded)).foregroundColor(VV.ivory)
                            .lineLimit(1).minimumScaleFactor(0.6)
                        Text(r.playing ? r.name : WW.paused).font(.system(size: 12, weight: .semibold))
                            .foregroundColor(r.playing ? lamp : VV.dim).lineLimit(1).minimumScaleFactor(0.6)
                    }.padding(10)
                }
                .frame(width: 92, height: 92)
                Text(r.show).font(.system(size: 13, design: .serif)).foregroundColor(VV.ivory).lineLimit(2)
                    .multilineTextAlignment(.center).minimumScaleFactor(0.7)
            } else {
                Spacer(minLength: 0)
                Text(r.asleep ? WW.radioAsleep : WW.radioQuiet).font(.system(size: 15, weight: .semibold, design: .serif))
                    .foregroundColor(VV.ivory).multilineTextAlignment(.center)
                Text(r.reachable ? WW.radioHint : WW.radioAway).font(.system(size: 11)).foregroundColor(VV.dim)
                    .multilineTextAlignment(.center)
                Spacer(minLength: 0)
            }
            HStack(spacing: 6) {
                key("backward.fill", "prev")
                key(r.playing ? "pause.fill" : "play.fill", "toggle", big: true)
                key("forward.fill", "next")
            }
            .disabled(!r.reachable)
            .opacity(r.reachable ? 1 : 0.4)
        }
        .padding(.horizontal, 4)
    }
    func key(_ icon: String, _ cmd: String, big: Bool = false) -> some View {
        Button { WKInterfaceDevice.current().play(.click); r.send(cmd) } label: {
            Image(systemName: icon).font(.system(size: big ? 20 : 15, weight: .bold))
                .frame(maxWidth: .infinity, minHeight: big ? 40 : 34)
        }
        .buttonStyle(.plain)
        .foregroundColor(big ? VV.bg : VV.ivory)
        .background(big ? lamp : VV.ivory.opacity(0.12))
        .clipShape(Capsule())
    }
}

// MARK: - Вайб дня

struct VibePage: View {
    @State private var line = VV.vibe(.now)
    var body: some View {
        Button {
            VV.nextVibe()
            WKInterfaceDevice.current().play(.click)
            withAnimation(.easeInOut(duration: 0.25)) { line = VV.vibe(.now) }
        } label: {
            VStack(alignment: .leading, spacing: 8) {
                Text(WS.vibeTitle).font(VV.mono).foregroundColor(VV.amber).lineLimit(1).minimumScaleFactor(0.6)
                Spacer(minLength: 0)
                Text(line).font(.system(size: 18, weight: .semibold, design: .serif)).foregroundColor(VV.ivory)
                    .minimumScaleFactor(0.6).id(line).transition(.opacity)
                Spacer(minLength: 0)
                Text(WS.vibeHint).font(.system(size: 11)).foregroundColor(VV.dim)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 6)
        .onAppear { line = VV.vibe(.now) }   // a new day may have begun while the app slept
    }
}

// MARK: - Прогноз відпустки

struct ForecastPage: View {
    var body: some View {
        TimelineView(.everyMinute) { ctx in
            let d = ctx.date, today = VV.chance(d), w = VV.week(of: d)
            VStack(alignment: .leading, spacing: 4) {
                Text(WS.forecastTitle).font(VV.mono).foregroundColor(VV.amber).lineLimit(1).minimumScaleFactor(0.6)
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("\(today)%").font(.system(size: 34, weight: .heavy, design: .rounded)).foregroundColor(VV.neon)
                    Text(WS.today).font(.system(size: 12)).foregroundColor(VV.dim)
                }
                Text(String(format: WS.feels, VV.feels(today))).font(.system(size: 12)).foregroundColor(VV.ivory)
                HStack(alignment: .bottom, spacing: 3) {
                    ForEach(0..<7, id: \.self) { i in
                        let pct = VV.chance(VV.cal.date(byAdding: .day, value: i, to: w.monday)!), isToday = i == w.today
                        VStack(spacing: 2) {
                            RoundedRectangle(cornerRadius: 2).fill(isToday ? VV.neon : VV.amber)
                                .frame(height: max(3, 26 * CGFloat(min(pct, 50)) / 50))
                            Text(WS.days[i]).font(.system(size: 9, weight: isToday ? .bold : .regular))
                                .foregroundColor(isToday ? VV.ivory : VV.dim).lineLimit(1).minimumScaleFactor(0.6)
                        }.frame(maxWidth: .infinity)
                    }
                }
                .frame(height: 40, alignment: .bottom)
                Text(VV.note(d)).font(.system(size: 11)).foregroundColor(VV.dim).lineLimit(3).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .padding(.horizontal, 6)
        }
    }
}

// MARK: - Кнопки-фігня

struct ButtonsPage: View {
    @AppStorage("vibes") private var vibes = 0
    @State private var status = WS.statusIdle
    @State private var hot = -1
    @State private var rej = -1
    @State private var purring = false
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(WS.buttonsTitle).font(VV.mono).foregroundColor(VV.amber).lineLimit(1).minimumScaleFactor(0.5)
                    Spacer(minLength: 2)
                    Text(String(format: WS.count, vibes)).font(VV.mono).foregroundColor(VV.mint).lineLimit(1)
                }
                HStack(spacing: 6) {
                    chip(WS.plus, VV.amber) { vibes += 1; status = WS.vibePlusMsg; WKInterfaceDevice.current().play(.success) }
                    chip(WS.hotline, VV.mint) { hot = pickOther(WS.hotlineLines.count, hot); status = WS.hotlineLines[hot]; WKInterfaceDevice.current().play(.click) }
                }
                HStack(spacing: 6) {
                    chip(WS.pet, VV.ivory) { purr() }
                    chip(WS.request, VV.dim) { rej = pickOther(WS.rejections.count, rej); status = WS.rejections[rej]; WKInterfaceDevice.current().play(.failure) }
                }
                Text(status).font(.system(size: 12)).foregroundColor(VV.ivory).fixedSize(horizontal: false, vertical: true)
                    .id(status).transition(.opacity)
            }
            .padding(.horizontal, 4)
        }
    }
    func chip(_ t: String, _ c: Color, _ act: @escaping () -> Void) -> some View {
        Button { withAnimation(.easeInOut(duration: 0.2)) { act() } } label: {
            Text(t).font(.system(size: 11, weight: .heavy, design: .rounded)).foregroundColor(VV.bg).lineLimit(1).minimumScaleFactor(0.5)
                .padding(.vertical, 9).frame(maxWidth: .infinity).background(c).clipShape(Capsule())
        }.buttonStyle(.plain)
    }
    /// A cat purrs in breaths: a run of soft taps on the wrist, a pause, another run.
    func purr() {
        status = WW.petted
        guard !purring else { return }
        purring = true
        Task { @MainActor in
            for breath in 0..<3 {
                for _ in 0..<(breath == 1 ? 7 : 5) {
                    WKInterfaceDevice.current().play(.click)
                    try? await Task.sleep(nanoseconds: 110_000_000)
                }
                try? await Task.sleep(nanoseconds: 450_000_000)
            }
            purring = false
        }
    }
    func pickOther(_ n: Int, _ prev: Int) -> Int {
        guard n > 1 else { return 0 }
        let i = Int.random(in: 0..<(n - 1))
        return prev >= 0 && i >= prev ? i + 1 : i
    }
}
