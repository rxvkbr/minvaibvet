import SwiftUI
import WidgetKit

// Complications for the watch face and the Smart Stack: the chance of leave, the vibe of the day,
// a radio button that opens the remote, today's chores and Котобанк. Each opens the watch app on its own page.
// Chores and Котобанк read the day the phone last sent, which the watch app keeps in the App Group (Day.load()).
// Shared.swift and Strings.swift are compiled in from the watch app and the phone widgets.

struct Tick: TimelineEntry { let date: Date }

/// Refreshes just after midnight, so the vibe and the forecast change with the day.
struct DailyProvider: TimelineProvider {
    func placeholder(in context: Context) -> Tick { Tick(date: .now) }
    func getSnapshot(in context: Context, completion: @escaping (Tick) -> Void) { completion(Tick(date: .now)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Tick>) -> Void) {
        let midnight = VV.cal.startOfDay(for: .now.addingTimeInterval(86_400)).addingTimeInterval(5)
        completion(Timeline(entries: [Tick(date: .now)], policy: .after(midnight)))
    }
}

// MARK: - Прогноз відпустки

struct LeaveView: View {
    let entry: Tick
    @Environment(\.widgetFamily) var family
    var body: some View {
        let pct = VV.chance(entry.date)
        Group {
            switch family {
            case .accessoryCircular:
                Gauge(value: Double(min(pct, 50)), in: 0...50) {
                    Text("✈︎")
                } currentValueLabel: {
                    Text("\(pct)%")
                }
                .gaugeStyle(.accessoryCircular)
                .tint(Gradient(colors: [VV.amber, VV.neon]))
            case .accessoryCorner:
                Text("\(pct)%").font(.system(size: 18, weight: .bold, design: .rounded)).foregroundColor(VV.neon)
                    .widgetLabel { Gauge(value: Double(min(pct, 50)), in: 0...50) { Text(WW.leaveShort) }.tint(VV.amber) }
            case .accessoryInline:
                Text("\(WW.leaveShort): \(pct)%")
            default:
                VStack(alignment: .leading, spacing: 1) {
                    Text(WS.forecastTitle).font(.system(size: 11, weight: .bold, design: .monospaced)).foregroundColor(VV.amber)
                        .lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text("\(pct)%").font(.system(size: 22, weight: .heavy, design: .rounded))
                        Text(String(format: WS.feels, VV.feels(pct))).font(.system(size: 11)).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    Text(VV.note(entry.date)).font(.system(size: 11)).foregroundColor(.secondary).lineLimit(1)
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .widgetURL(VV.open("forecast"))
        .containerBackground(VV.bg, for: .widget)
    }
}

struct LeaveComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "LeaveComplication", provider: DailyProvider()) { LeaveView(entry: $0) }
            .configurationDisplayName(WS.forecastName).description(WS.forecastDesc)
            .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryInline, .accessoryRectangular])
    }
}

// MARK: - Вайб дня

struct VibeView: View {
    let entry: Tick
    @Environment(\.widgetFamily) var family
    var body: some View {
        Group {
            if family == .accessoryInline {
                Text(VV.vibe(entry.date))
            } else {
                VStack(alignment: .leading, spacing: 1) {
                    Text(WS.vibeTitle).font(.system(size: 10, weight: .bold, design: .monospaced)).foregroundColor(VV.amber)
                        .lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
                    Text(VV.vibe(entry.date)).font(.system(size: 14, weight: .semibold, design: .serif))
                        .lineLimit(3).minimumScaleFactor(0.7)
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .widgetURL(VV.open("vibe"))
        .containerBackground(VV.bg, for: .widget)
    }
}

struct VibeComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "VibeComplication", provider: DailyProvider()) { VibeView(entry: $0) }
            .configurationDisplayName(WS.vibeName).description(WS.vibeDesc)
            .supportedFamilies([.accessoryRectangular, .accessoryInline])
    }
}

// MARK: - Радіо: a button on the face that opens the remote

struct RadioView: View {
    @Environment(\.widgetFamily) var family
    var body: some View {
        Group {
            if family == .accessoryCorner {
                Image(systemName: "radio.fill").font(.system(size: 20, weight: .bold)).foregroundColor(VV.neon)
                    .widgetLabel("Вайбкет FM")
            } else {
                ZStack {
                    AccessoryWidgetBackground()
                    VStack(spacing: 0) {
                        Image(systemName: "radio.fill").font(.system(size: 16, weight: .bold)).widgetAccentable()
                        Text("FM").font(.system(size: 11, weight: .heavy, design: .rounded))
                    }.foregroundColor(VV.neon)
                }
            }
        }
        .widgetURL(VV.open("radio"))
        .containerBackground(VV.bg, for: .widget)
    }
}

struct RadioComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "RadioComplication", provider: DailyProvider()) { _ in RadioView() }
            .configurationDisplayName(WW.complRadio).description(WW.complRadioDesc)
            .supportedFamilies([.accessoryCircular, .accessoryCorner])
    }
}

// MARK: - Справи і Котобанк: the day from the phone

struct DayTick: TimelineEntry { let date: Date; let snap: DaySnap? }

/// The watch app reloads these when the phone sends a new day; midnight starts a new list of chores by itself.
struct DayProvider: TimelineProvider {
    func placeholder(in context: Context) -> DayTick { DayTick(date: .now, snap: nil) }
    func getSnapshot(in context: Context, completion: @escaping (DayTick) -> Void) { completion(DayTick(date: .now, snap: Day.load())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<DayTick>) -> Void) {
        let snap = Day.load()
        let midnight = VV.cal.startOfDay(for: .now.addingTimeInterval(86_400)).addingTimeInterval(5)
        completion(Timeline(entries: [DayTick(date: .now, snap: snap), DayTick(date: midnight, snap: snap)], policy: .after(midnight)))
    }
}

struct ChoresView: View {
    let entry: DayTick
    @Environment(\.widgetFamily) var family
    var body: some View {
        let c = Day.counts(entry.snap, entry.date) ?? (0, 0)
        let doneN = c.total - c.open
        let all = c.total > 0 && c.open == 0
        Group {
            switch family {
            case .accessoryCircular:
                Gauge(value: Double(doneN), in: 0...Double(max(c.total, 1))) {
                    Text("✓")
                } currentValueLabel: {
                    Text(all ? "✓" : "\(doneN)/\(c.total)")
                }
                .gaugeStyle(.accessoryCircularCapacity)
                .tint(all ? VV.mint : VV.amber)
            case .accessoryCorner:
                Text(all ? "✓" : "\(c.open)").font(.system(size: 18, weight: .bold, design: .rounded)).foregroundColor(all ? VV.mint : VV.amber)
                    .widgetLabel { Gauge(value: Double(doneN), in: 0...Double(max(c.total, 1))) { Text(WW.complChores) }.tint(VV.mint) }
            case .accessoryInline:
                Text(all ? Day.label(entry.snap, "allDone", "Усе зроблено на сьогодні 🎉", "All done for today 🎉")
                     : "\(WW.complChores): \(doneN)/\(c.total)")
            default:
                VStack(alignment: .leading, spacing: 1) {
                    Text(Day.label(entry.snap, "chores", "Справи на сьогодні", "Today's chores").uppercased())
                        .font(.system(size: 10, weight: .bold, design: .monospaced)).foregroundColor(VV.amber)
                        .lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
                    Text(entry.snap?.sp == nil ? Day.label(entry.snap, "notYet", "Список ще не починали", "The list hasn't been started yet")
                         : c.total == 0 ? Day.label(entry.snap, "none", "На сьогодні справ немає", "No chores today")
                         : all ? Day.label(entry.snap, "allDone", "Усе зроблено на сьогодні 🎉", "All done for today 🎉")
                         : Day.fill(Day.label(entry.snap, "left", "Лишилося справ: {1} з {2}", "Chores left: {1} of {2}"), c.open, c.total))
                        .font(.system(size: 14, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.7)
                    let s = Day.streak(entry.snap, entry.date)
                    if s > 1 {
                        Text(Day.fill(Day.label(entry.snap, "streak", "🔥 серія: {1} дн.", "🔥 streak: {1} d"), s))
                            .font(.system(size: 11)).foregroundColor(.secondary).lineLimit(1)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .widgetURL(VV.open("spravy"))
        .containerBackground(VV.bg, for: .widget)
    }
}

struct ChoresComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "ChoresComplication", provider: DayProvider()) { ChoresView(entry: $0) }
            .configurationDisplayName(WW.complChores).description(WW.complChoresDesc)
            .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryInline, .accessoryRectangular])
    }
}

struct BankView: View {
    let entry: DayTick
    @Environment(\.widgetFamily) var family
    var body: some View {
        let bal = entry.snap?.kb?.bal
        let waits = Day.bonusWaiting(entry.snap, entry.date)
        Group {
            switch family {
            case .accessoryCircular:
                ZStack {
                    AccessoryWidgetBackground()
                    VStack(spacing: 0) {
                        Text(waits ? "🎁" : "🐾").font(.system(size: 13)).widgetAccentable()
                        Text(bal.map { "\($0)" } ?? "–").font(.system(size: 15, weight: .heavy, design: .rounded))
                            .lineLimit(1).minimumScaleFactor(0.5)
                    }.foregroundColor(VV.amber)
                }
            case .accessoryInline:
                Text(Day.fill(Day.label(entry.snap, "bankShort", "Котобанк: {1} 🐾", "Kotobank: {1} 🐾"), bal.map { "\($0)" } ?? "–"))
            default:
                VStack(alignment: .leading, spacing: 1) {
                    Text(Day.label(entry.snap, "bank", "Котобанк", "Kotobank").uppercased())
                        .font(.system(size: 10, weight: .bold, design: .monospaced)).foregroundColor(VV.amber)
                        .lineLimit(1).minimumScaleFactor(0.6).widgetAccentable()
                    Text(bal.map { "\($0) 🐾" } ?? "–").font(.system(size: 20, weight: .heavy, design: .rounded))
                    if entry.snap?.kb != nil {
                        Text(waits ? Day.label(entry.snap, "bonusWaits", "бонус чекає", "bonus waiting")
                             : Day.label(entry.snap, "bonusTaken", "бонус забрано", "bonus taken"))
                            .font(.system(size: 11)).foregroundColor(.secondary).lineLimit(1)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .widgetURL(VV.open("today"))
        .containerBackground(VV.bg, for: .widget)
    }
}

struct BankComplication: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "BankComplication", provider: DayProvider()) { BankView(entry: $0) }
            .configurationDisplayName(WW.complBank).description(WW.complBankDesc)
            .supportedFamilies([.accessoryCircular, .accessoryInline, .accessoryRectangular])
    }
}

@main
struct VaibvetComplications: WidgetBundle {
    var body: some Widget {
        LeaveComplication()
        VibeComplication()
        RadioComplication()
        ChoresComplication()
        BankComplication()
    }
}
