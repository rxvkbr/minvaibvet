import SwiftUI
import WatchKit

// Вайбкет FM on Apple Watch: seven pages, scrolled with the Digital Crown.
// 1. Сьогодні: today's chores, Котобанк and the station for this part of the day (Day.swift).
// 2. Справи: today's chores, ticked from the wrist (Day.swift).
// 3. Рація: friends, their last words and the phrases to answer with (the walkie-talkie itself runs on the phone).
// 4. Радіо: a remote for the radio on the phone (the music itself is written by the page on the phone).
// 5. Вайб дня. 6. Прогноз відпустки. 7. Кнопки-фігня, with a purring cat.
// Вайб, прогноз and кнопки work without the phone; Сьогодні and Справи show the last day the phone sent.

enum Page: String, CaseIterable { case today, spravy, racia, radio, vibe, forecast, buttons }

@main
struct VaibvetWatchApp: App {
    @State private var page: Page = .today
    init() { Remote.shared.start() }
    var body: some Scene {
        WindowGroup {
            TabView(selection: $page) {
                TodayPage().tag(Page.today)
                SpravyPage().tag(Page.spravy)
                RaciaPage().tag(Page.racia)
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

// MARK: - Рація

struct RaciaPage: View {
    @ObservedObject var r = Remote.shared
    var body: some View {
        NavigationStack {
            List {
                if let snap = r.racia, snap.code != nil {
                    if snap.net == false {
                        Text(WW.raciaOffline).font(.system(size: 11)).foregroundColor(VV.dim).listRowBackground(Color.clear)
                    }
                    if let n = snap.reqs, n > 0 {
                        Text(String(format: WW.raciaReqs, n)).font(.system(size: 12)).foregroundColor(VV.amber).listRowBackground(Color.clear)
                    }
                    ForEach(snap.friends ?? []) { f in
                        NavigationLink(value: f.code) { FriendRow(f: f) }
                    }
                    if (snap.friends ?? []).isEmpty {
                        VStack(alignment: .leading, spacing: 6) {
                            Text(WW.raciaNobody).font(.system(size: 13, design: .serif)).foregroundColor(VV.ivory)
                            Text("\(WW.raciaCode): \(snap.code ?? "")").font(VV.mono).foregroundColor(VV.mint)
                        }.listRowBackground(Color.clear)
                    }
                    if let name = snap.name {
                        Text("\(snap.emo ?? "📻") \(name)").font(.system(size: 11)).foregroundColor(VV.dim).listRowBackground(Color.clear)
                    }
                } else {
                    VStack(spacing: 6) {
                        Text("📻").font(.system(size: 34))
                        Text(r.reachable ? WW.raciaWake : WW.radioAway).font(.system(size: 13, design: .serif))
                            .foregroundColor(VV.ivory).multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity).listRowBackground(Color.clear)
                }
            }
            .navigationTitle(r.racia?.title ?? "Рація")
            .navigationDestination(for: String.self) { code in ChatView(code: code) }
        }
        .onAppear { r.racia("sync") }
        .onChange(of: r.reachable) { _, now in if now { r.racia("sync") } }
    }
}

struct FriendRow: View {
    let f: RaciaSnap.Friend
    var body: some View {
        HStack(spacing: 6) {
            Text(f.emo).font(.system(size: 22))
            VStack(alignment: .leading, spacing: 1) {
                Text(f.name).font(.system(size: 14, weight: .semibold)).foregroundColor(VV.ivory).lineLimit(1).minimumScaleFactor(0.7)
                Text(f.msgs.last?.x ?? f.st).font(.system(size: 11)).foregroundColor(VV.dim).lineLimit(1)
            }
            Spacer(minLength: 0)
            if f.unread > 0 {
                Text("\(f.unread)").font(.system(size: 11, weight: .heavy, design: .rounded)).foregroundColor(VV.bg)
                    .padding(.horizontal, 6).padding(.vertical, 2).background(VV.neon).clipShape(Capsule())
            }
        }
    }
}

/// One friend: the last words both ways, and «Сказати» opens the phrases.
struct ChatView: View {
    let code: String
    @ObservedObject var r = Remote.shared
    var friend: RaciaSnap.Friend? { r.racia?.friends?.first { $0.code == code } }
    var body: some View {
        ScrollViewReader { sv in
            ScrollView {
                VStack(alignment: .leading, spacing: 6) {
                    if let st = friend?.st, !st.isEmpty {
                        Text(st).font(.system(size: 11)).foregroundColor(VV.dim)
                    }
                    if (friend?.msgs ?? []).isEmpty {
                        Text(WW.raciaClear).font(.system(size: 13, design: .serif)).foregroundColor(VV.dim)
                    }
                    ForEach(friend?.msgs ?? [], id: \.self) { m in
                        Text(m.x).font(.system(size: m.x.count <= 2 ? 26 : 14)).foregroundColor(m.me ? VV.bg : VV.ivory)
                            .padding(.horizontal, 8).padding(.vertical, 5)
                            .background(m.me ? VV.amber : VV.ivory.opacity(0.14))
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                            .frame(maxWidth: .infinity, alignment: m.me ? .trailing : .leading)
                    }
                    NavigationLink { PhrasesView(code: code) } label: {
                        Label(WW.raciaSay, systemImage: "antenna.radiowaves.left.and.right").frame(maxWidth: .infinity)
                    }
                    .tint(VV.neon).id("say")
                }
            }
            .onAppear { sv.scrollTo("say", anchor: .bottom) }
        }
        .navigationTitle(friend.map { "\($0.emo) \($0.name)" } ?? code)
        .onAppear { if (friend?.unread ?? 0) > 0 { r.racia("read", to: code) } }
    }
}

/// The phrases, by category, in the phone's language. A tap says it and goes back to the chat.
struct PhrasesView: View {
    let code: String
    @ObservedObject var r = Remote.shared
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        List {
            ForEach(r.racia?.cats ?? []) { c in
                Section(c.n) {
                    ForEach(c.ph) { p in
                        Button {
                            r.racia("say", to: code, p: p.id)
                            WKInterfaceDevice.current().play(.success)
                            dismiss()
                        } label: {
                            Text(p.t).font(.system(size: p.t.count <= 2 ? 24 : 14)).foregroundColor(VV.ivory)
                        }
                    }
                }
            }
        }
        .navigationTitle(WW.raciaSay)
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
