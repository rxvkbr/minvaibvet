import AppKit
import SwiftUI

/// «Суфлер»: a teleprompter that hangs under the notch, right where the camera looks, so your eyes
/// stay near the lens while you read. It is hidden from screen sharing and recording.
/// The text comes from the clipboard. Hover to pause; the buttons change speed or close it.
@MainActor
final class Prompter: ObservableObject {
    @Published var text = ""
    @Published var speed: Double = UserDefaults.standard.object(forKey: "vv-prompter-speed") as? Double ?? 28 {
        didSet { UserDefaults.standard.set(speed, forKey: "vv-prompter-speed") }
    }
    @Published private(set) var shown = false
    @Published var paused = false
    /// Scrolled distance in points, kept while paused.
    @Published var offset: Double = 0

    private var panel: PrompterPanel?
    private var ticker: Timer?
    private var last = Date()

    static let hint = """
    Це Суфлер Мінвайбвету.
    Скопіюй свій текст і знову натисни «Суфлер»: він попливе тут, просто під камерою.
    Наведи мишку, щоб зупинити. Кнопки праворуч міняють швидкість.
    На запису екрана й у дзвінках цього віконця не видно.
    Читай впевнено. Вайб є.
    """

    func toggle() { shown ? close() : open() }

    func open() {
        let clip = NSPasteboard.general.string(forType: .string)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        text = clip.isEmpty ? Self.hint : clip
        offset = 0
        paused = false
        if panel == nil { panel = PrompterPanel(prompter: self) }
        panel?.show()
        shown = true
        last = Date()
        ticker?.invalidate()
        ticker = Timer.scheduledTimer(withTimeInterval: 1.0 / 60, repeats: true) { [weak self] _ in
            MainActor.assumeIsolated { self?.tick() }
        }
    }

    func close() {
        ticker?.invalidate()
        ticker = nil
        panel?.hide()
        shown = false
    }

    func restart() { offset = 0; paused = false }
    func faster() { speed = min(120, speed + 6) }
    func slower() { speed = max(6, speed - 6) }

    private func tick() {
        let now = Date()
        let dt = now.timeIntervalSince(last)
        last = now
        guard !paused else { return }
        offset += speed * dt
    }
}

@MainActor
final class PrompterPanel {
    private let panel: NSPanel
    static let size = NSSize(width: 560, height: 150)

    init(prompter: Prompter) {
        panel = KeyPanel(contentRect: NSRect(origin: .zero, size: Self.size),
                         styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.sharingType = .none        // not in screen recordings, screenshots or calls
        panel.contentView = NSHostingView(rootView: PrompterView(prompter: prompter))
    }

    func show() {
        let s = Self.size
        let top: CGPoint
        if let n = Notch.find() {
            top = CGPoint(x: n.rect.midX, y: n.rect.minY)
        } else if let sc = NSScreen.main {
            top = CGPoint(x: sc.frame.midX, y: sc.visibleFrame.maxY)
        } else { return }
        panel.setFrame(NSRect(x: (top.x - s.width / 2).rounded(), y: top.y - s.height, width: s.width, height: s.height),
                       display: true)
        panel.orderFrontRegardless()
    }

    func hide() { panel.orderOut(nil) }
}

/// A panel that sits over everything, never takes the focus and lets its buttons work on the first click.
final class KeyPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

struct PrompterView: View {
    @ObservedObject var prompter: Prompter
    @State private var textHeight: CGFloat = 0
    @State private var hovering = false

    var body: some View {
        ZStack(alignment: .topTrailing) {
            HangingShape(radius: 18).fill(Color.black.opacity(0.92))
            GeometryReader { geo in
                Text(prompter.text)
                    .font(.system(size: 22, weight: .semibold, design: .rounded))
                    .foregroundColor(.white)
                    .lineSpacing(6)
                    .multilineTextAlignment(.center)
                    .frame(width: geo.size.width - 60)
                    .fixedSize(horizontal: false, vertical: true)
                    .background(GeometryReader { t in Color.clear.preference(key: HeightKey.self, value: t.size.height) })
                    .offset(x: 30, y: geo.size.height * 0.45 - prompter.offset)
            }
            .clipped()
            .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.22),
                                         .init(color: .black, location: 0.78), .init(color: .clear, location: 1)],
                                 startPoint: .top, endPoint: .bottom))
            .onPreferenceChange(HeightKey.self) { textHeight = $0 }

            if hovering {
                VStack(spacing: 6) {
                    small("xmark") { prompter.close() }
                    small("plus") { prompter.faster() }
                    small("minus") { prompter.slower() }
                    small("arrow.counterclockwise") { prompter.restart() }
                }
                .padding(.top, 10).padding(.trailing, 10)
            }
        }
        .onHover { inside in
            hovering = inside
            prompter.paused = inside
        }
        .onChange(of: prompter.offset) { _, off in
            // At the end the text starts over after a short breath.
            if textHeight > 0 && off > Double(textHeight) + 120 { prompter.offset = -40 }
        }
    }

    private func small(_ symbol: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: symbol).font(.system(size: 10, weight: .bold)).foregroundColor(.white)
                .frame(width: 22, height: 22)
                .background(Circle().fill(Color.white.opacity(0.18)))
        }.buttonStyle(.plain)
    }
}

private struct HeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}
