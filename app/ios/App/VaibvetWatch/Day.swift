import SwiftUI
import WatchKit

// «Сьогодні» and «Справи»: the phone's day on the wrist (vendor/hodynnyk.js sends it through App/WatchLink.swift).
// Ticking a chore, taking Котобанк's daily bonus and turning on a station are done by the phone's page, the way
// Справи, Котобанк and the radio do them there, so the котобакси and the streak stay one and the same.

private func L(_ snap: DaySnap?, _ key: String, _ uk: String, _ en: String) -> String { Day.label(snap, key, uk, en) }

// MARK: - Сьогодні

struct TodayPage: View {
    @ObservedObject var r = Remote.shared
    var body: some View {
        NavigationStack {
            List {
                if let snap = r.day {
                    ChoresRow(snap: snap)
                    BankRow(snap: snap)
                    StationRow(snap: snap)
                    if let v = snap.vibes, v > 0 {
                        Text(Day.fill(L(snap, "vibes", "Вайбометр: {1}", "Vibe meter: {1}"), v))
                            .font(.system(size: 12)).foregroundColor(VV.dim).listRowBackground(Color.clear)
                    }
                    if let n = snap.rac, n > 0 {
                        Text(Day.fill(L(snap, "racia", "Нових слів у Рації: {1}", "New words in the walkie-talkie: {1}"), n))
                            .font(.system(size: 12)).foregroundColor(VV.amber).listRowBackground(Color.clear)
                    }
                    if !r.reachable || r.dayAsleep {
                        Text(r.reachable ? WW.radioAsleep : L(snap, "away", "Телефон не на зв'язку", "Phone out of reach"))
                            .font(.system(size: 11)).foregroundColor(VV.dim).listRowBackground(Color.clear)
                    }
                } else {
                    VStack(spacing: 6) {
                        Text("🐾").font(.system(size: 34))
                        Text(r.reachable
                             ? (WS.isUk ? "Відкрий Вайбкет FM на телефоні, і тут з'являться твої справи й Котобанк."
                                        : "Open Vibecat FM on your phone and your chores and Kotobank show up here.")
                             : WW.radioAway)
                            .font(.system(size: 13, design: .serif)).foregroundColor(VV.ivory).multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity).listRowBackground(Color.clear)
                }
            }
            .navigationTitle(L(r.day, "today", "Сьогодні", "Today"))
            .navigationDestination(for: Int.self) { id in ChoreView(id: id) }
        }
        .onAppear { r.tell("sync") }
        .onChange(of: r.reachable) { _, now in if now { r.tell("sync") } }
    }
}

/// The ring of today's chores and what is left; a tap opens the list.
private struct ChoresRow: View {
    let snap: DaySnap
    var body: some View {
        if let c = Day.counts(snap) {
            NavigationLink { SpravyList() } label: {
                HStack(spacing: 8) {
                    Gauge(value: Double(c.total - c.open), in: 0...Double(max(c.total, 1))) {
                        EmptyView()
                    } currentValueLabel: {
                        Text("\(c.total - c.open)").font(.system(size: 13, weight: .heavy, design: .rounded))
                    }
                    .gaugeStyle(.accessoryCircularCapacity).tint(c.open == 0 && c.total > 0 ? VV.mint : VV.amber)
                    .scaleEffect(0.8).frame(width: 40, height: 40)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(L(snap, "chores", "Справи на сьогодні", "Today's chores"))
                            .font(.system(size: 11)).foregroundColor(VV.dim)
                        Text(c.total == 0 ? L(snap, "none", "На сьогодні справ немає", "No chores today")
                             : c.open == 0 ? L(snap, "allDone", "Усе зроблено на сьогодні 🎉", "All done for today 🎉")
                             : Day.fill(L(snap, "left", "Лишилося справ: {1} з {2}", "Chores left: {1} of {2}"), c.open, c.total))
                            .font(.system(size: 14, weight: .semibold)).foregroundColor(VV.ivory)
                            .lineLimit(2).minimumScaleFactor(0.7)
                        let s = Day.streak(snap)
                        if s > 1 {
                            Text(Day.fill(L(snap, "streak", "🔥 серія: {1} дн.", "🔥 streak: {1} d"), s))
                                .font(.system(size: 11)).foregroundColor(VV.amber)
                        }
                    }
                }
            }
        } else {
            Text(L(snap, "notYet", "Список ще не починали", "The list hasn't been started yet"))
                .font(.system(size: 12)).foregroundColor(VV.dim).listRowBackground(Color.clear)
        }
    }
}

/// Котобанк: the balance, and the daily +5 while it is waiting.
private struct BankRow: View {
    let snap: DaySnap
    @ObservedObject var r = Remote.shared
    var body: some View {
        if let kb = snap.kb {
            VStack(alignment: .leading, spacing: 4) {
                Text(Day.fill(L(snap, "bal", "На рахунку: {1} 🐾", "Balance: {1} 🐾"), kb.bal))
                    .font(.system(size: 15, weight: .semibold, design: .rounded)).foregroundColor(VV.ivory)
                if Day.bonusWaiting(snap) {
                    Button {
                        r.tell("bonus")
                        WKInterfaceDevice.current().play(.success)
                    } label: {
                        Text(L(snap, "bonus", "Забрати бонус +5 🐾", "Take the +5 🐾 bonus")).frame(maxWidth: .infinity)
                    }
                    .tint(VV.amber).disabled(!r.reachable)
                } else if let op = kb.ops?.first {
                    Text("\(op.a > 0 ? "+" : "")\(op.a) · \(op.r)").font(.system(size: 11)).foregroundColor(VV.dim).lineLimit(2)
                }
            }
            .listRowBackground(Color.clear)
        }
    }
}

/// The station «Мій пульт» picks for this part of the day; the phone turns it on.
private struct StationRow: View {
    let snap: DaySnap
    @ObservedObject var r = Remote.shared
    var body: some View {
        if let st = snap.st?[Day.part()] {
            VStack(alignment: .leading, spacing: 4) {
                Text(L(snap, "station", "Станція під настрій", "A station for the mood")).font(.system(size: 11)).foregroundColor(VV.dim)
                Text(st.n).font(.system(size: 14, weight: .semibold)).foregroundColor(VV.ivory).lineLimit(2).minimumScaleFactor(0.7)
                Button {
                    r.tell("tune", s: st.s)
                    WKInterfaceDevice.current().play(.click)
                } label: {
                    Label(L(snap, "play", "Увімкнути на телефоні", "Play on the phone"), systemImage: "play.fill").frame(maxWidth: .infinity)
                }
                .tint(VV.neon).disabled(!r.reachable)
            }
            .listRowBackground(Color.clear)
        }
    }
}

// MARK: - Справи

/// Its own page (and what the chores complication opens): today's chores, open ones first.
struct SpravyPage: View {
    @ObservedObject var r = Remote.shared
    var body: some View {
        NavigationStack {
            SpravyList()
                .navigationDestination(for: Int.self) { id in ChoreView(id: id) }
        }
        .onAppear { r.tell("sync") }
    }
}

struct SpravyList: View {
    @ObservedObject var r = Remote.shared
    var body: some View {
        let snap = r.day
        List {
            if let chores = Day.today(snap) {
                let s = Day.streak(snap)
                if s > 0 {
                    Text(Day.fill(L(snap, "streak", "🔥 серія: {1} дн.", "🔥 streak: {1} d"), s))
                        .font(.system(size: 12)).foregroundColor(VV.amber).listRowBackground(Color.clear)
                }
                ForEach(chores) { c in
                    NavigationLink(value: c.id) { ChoreRow(c: c) }
                }
                if chores.isEmpty {
                    Text(L(snap, "none", "На сьогодні справ немає", "No chores today"))
                        .font(.system(size: 13, design: .serif)).foregroundColor(VV.ivory).listRowBackground(Color.clear)
                }
                Text(L(snap, "addOnPhone", "Нові справи додаються на телефоні, у «Справах»", "New chores are added on the phone, in Chores"))
                    .font(.system(size: 10)).foregroundColor(VV.dim).listRowBackground(Color.clear)
            } else {
                Text(snap == nil
                     ? (WS.isUk ? "Відкрий Вайбкет FM на телефоні, і тут з'являться твої справи."
                                : "Open Vibecat FM on your phone and your chores show up here.")
                     : L(snap, "notYet", "Список ще не починали", "The list hasn't been started yet"))
                    .font(.system(size: 13, design: .serif)).foregroundColor(VV.ivory).listRowBackground(Color.clear)
            }
        }
        .navigationTitle(L(snap, "doneShort", "Справи", "Chores"))
    }
}

private struct ChoreRow: View {
    let c: DaySnap.Chore
    var body: some View {
        let done = Day.isDone(c, .now)
        HStack(spacing: 6) {
            Text(c.e).font(.system(size: 20))
            Text(c.n).font(.system(size: 14, weight: .semibold)).foregroundColor(done ? VV.dim : VV.ivory)
                .strikethrough(done).lineLimit(2).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
            Text(done ? "✓" : "\(c.rw)🐾").font(.system(size: 11, weight: .bold, design: .rounded))
                .foregroundColor(done ? VV.mint : VV.amber)
        }
    }
}

/// One chore: «✓ Зроблено», and «⏱ 2 хвилини» for Справи's own chores (half the котобакси, as on the phone).
struct ChoreView: View {
    let id: Int
    @ObservedObject var r = Remote.shared
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        let snap = r.day
        let c = snap?.sp?.list.first { $0.id == id }
        ScrollView {
            VStack(spacing: 8) {
                if let c {
                    Text(c.e).font(.system(size: 36))
                    Text(c.n).font(.system(size: 15, weight: .semibold, design: .serif)).foregroundColor(VV.ivory)
                        .multilineTextAlignment(.center)
                    if Day.isDone(c, .now) {
                        Text("✓").font(.system(size: 30, weight: .heavy)).foregroundColor(VV.mint)
                    } else {
                        Button { tick(1) } label: {
                            Text("\(L(snap, "done", "✓ Зроблено", "✓ Done")) +\(c.rw)🐾").frame(maxWidth: .infinity)
                        }
                        .tint(VV.mint).disabled(!r.reachable)
                        if c.mini == true {
                            Button { tick(0.5) } label: {
                                Text(L(snap, "mini", "⏱ 2 хвилини", "⏱ 2 minutes")).frame(maxWidth: .infinity)
                            }
                            .disabled(!r.reachable)
                            Text(L(snap, "miniHint", "Двохвилинна версія дає половину котобаксів", "The two-minute version gives half the cat-bucks"))
                                .font(.system(size: 10)).foregroundColor(VV.dim).multilineTextAlignment(.center)
                        }
                        if !r.reachable {
                            Text(L(snap, "away", "Телефон не на зв'язку", "Phone out of reach")).font(.system(size: 11)).foregroundColor(VV.dim)
                        }
                    }
                }
            }
        }
    }

    private func tick(_ part: Double) {
        r.tell("done", id: id, part: part)
        WKInterfaceDevice.current().play(.success)
        dismiss()
    }
}
