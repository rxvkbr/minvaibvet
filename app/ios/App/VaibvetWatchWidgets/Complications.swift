import SwiftUI
import WidgetKit

// Complications for the watch face and the Smart Stack: the chance of leave, the vibe of the day,
// and a radio button that opens the remote. Each opens the watch app on its own page.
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

@main
struct VaibvetComplications: WidgetBundle {
    var body: some Widget {
        LeaveComplication()
        VibeComplication()
        RadioComplication()
    }
}
