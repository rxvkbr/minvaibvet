import AppKit
import SwiftUI

/// The island under the notch. Closed, it is the notch itself with two small wings (frequency on the
/// left, a red dot for fresh news on the right) and one line of «Терміново» under it. Hovering opens it
/// a little wider with the whole headline and the radio buttons.
@MainActor
final class IslandController {
    let model: IslandModel
    private let panel: IslandPanel
    private let hosting: HoverHostingView
    private var notch: Notch?
    private var collapseTask: Task<Void, Never>?
    private let effects: EffectsController
    private let vibe: Vibe

    init(radio: Radio, news: NewsFeed, vibe: Vibe, prompter: Prompter, racia: Racia, effects: EffectsController) {
        model = IslandModel(radio: radio, news: news)
        model.prompter = prompter
        model.racia = racia
        self.vibe = vibe
        self.effects = effects
        panel = IslandPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                            backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.isMovable = false
        panel.hidesOnDeactivate = false

        hosting = HoverHostingView(rootView: IslandView(model: model, radio: radio, news: news, vibe: vibe))
        panel.contentView = hosting
        hosting.onHover = { [weak self] inside in self?.hover(inside) }

        model.onTuck = { [weak self] in self?.layout(animated: true) }
    }

    func place(at notch: Notch) {
        self.notch = notch
        model.notchWidth = notch.rect.width
        model.notchHeight = notch.rect.height
        layout(animated: false)
        panel.orderFrontRegardless()
    }

    func close() { panel.orderOut(nil) }

    private func hover(_ inside: Bool) {
        collapseTask?.cancel()
        if inside {
            guard !model.expanded else { return }
            model.expanded = true
            model.news.markRead()
            layout(animated: true)
        } else {
            collapseTask = Task { [weak self] in
                try? await Task.sleep(nanoseconds: 350_000_000)
                guard !Task.isCancelled, let self, self.model.expanded else { return }
                self.model.expanded = false
                self.layout(animated: true)
            }
        }
    }

    private func layout(animated: Bool) {
        guard let notch else { return }
        let wing: CGFloat = 80
        let w: CGFloat, h: CGFloat
        if model.expanded {
            w = max(440, notch.rect.width + 2 * wing)
            h = notch.rect.height + 150
        } else {
            w = notch.rect.width + 2 * wing
            h = notch.rect.height + (model.tucked ? 0 : 24)
        }
        let top = notch.screen.frame.maxY
        let frame = NSRect(x: (notch.rect.midX - w / 2).rounded(), y: top - h, width: w, height: h)
        // The cat's eyes sit in the left wing; the effects hang under the island.
        vibe.eyesAt = CGPoint(x: notch.rect.minX - wing + 12 + 11, y: notch.rect.midY)
        effects.place(topCenter: CGPoint(x: notch.rect.midX, y: frame.minY))
        if animated {
            NSAnimationContext.runAnimationGroup { ctx in
                ctx.duration = 0.18
                ctx.allowsImplicitAnimation = true
                panel.animator().setFrame(frame, display: true)
            }
        } else {
            panel.setFrame(frame, display: true)
        }
    }
}

/// A panel that is allowed to sit in the menu bar area over the notch and never takes focus from the app
/// you are working in.
final class IslandPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

/// Hosts the SwiftUI island, reports when the pointer comes and goes, and takes the first click
/// without needing the app to be active.
final class HoverHostingView: NSHostingView<IslandView> {
    var onHover: ((Bool) -> Void)?
    private var area: NSTrackingArea?

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let area { removeTrackingArea(area) }
        let a = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
                               owner: self, userInfo: nil)
        addTrackingArea(a)
        area = a
    }

    override func mouseEntered(with event: NSEvent) { onHover?(true) }
    override func mouseExited(with event: NSEvent) { onHover?(false) }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

@MainActor
final class IslandModel: ObservableObject {
    let radio: Radio
    let news: NewsFeed
    var prompter: Prompter?
    var racia: Racia?
    var onTuck: (() -> Void)?
    @Published var expanded = false
    @Published var tucked = UserDefaults.standard.bool(forKey: "vv-tucked") {
        didSet { UserDefaults.standard.set(tucked, forKey: "vv-tucked"); onTuck?() }
    }
    @Published var notchWidth: CGFloat = 180
    @Published var notchHeight: CGFloat = 32

    init(radio: Radio, news: NewsFeed) {
        self.radio = radio
        self.news = news
    }

    func openCurrent() {
        guard let h = news.current else { NSWorkspace.shared.open(Radio.site); return }
        NSWorkspace.shared.open(news.link(for: h))
    }
}

/// A black shape that hangs from the top of the screen, square on top and round at the bottom,
/// so it reads as part of the notch.
struct HangingShape: Shape {
    var radius: CGFloat
    func path(in r: CGRect) -> Path {
        var p = Path()
        let rad = min(radius, r.height / 2, r.width / 2)
        p.move(to: CGPoint(x: r.minX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - rad))
        p.addQuadCurve(to: CGPoint(x: r.maxX - rad, y: r.maxY), control: CGPoint(x: r.maxX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX + rad, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.minX, y: r.maxY - rad), control: CGPoint(x: r.minX, y: r.maxY))
        p.closeSubpath()
        return p
    }
}

struct IslandView: View {
    @ObservedObject var model: IslandModel
    @ObservedObject var radio: Radio
    @ObservedObject var news: NewsFeed
    @ObservedObject var vibe: Vibe

    private let accent = Color(red: 1.0, green: 0.84, blue: 0.0)   // the yellow of the icon
    private let urgent = Color(red: 1.0, green: 0.27, blue: 0.23)

    var body: some View {
        ZStack(alignment: .top) {
            HangingShape(radius: model.expanded ? 18 : 10).fill(Color.black)
            VStack(spacing: 0) {
                wings.frame(height: model.notchHeight)
                    .contentShape(Rectangle())
                    .onTapGesture { vibe.pet() }
                    .scaleEffect(vibe.squish ? 0.94 : 1, anchor: .top)
                    .animation(.spring(response: 0.18, dampingFraction: 0.45), value: vibe.squish)
                    .help("Погладь кота")
                if model.expanded {
                    expandedBody
                } else if !model.tucked {
                    line
                }
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .foregroundColor(.white)
        .animation(.easeOut(duration: 0.15), value: model.expanded)
    }

    /// The two strips left and right of the camera.
    private var wings: some View {
        HStack(spacing: 0) {
            HStack(spacing: 5) {
                CatEyes(vibe: vibe, color: accent)
                if radio.playing {
                    Text(radio.frequency).font(.system(size: 11, weight: .semibold).monospacedDigit())
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.leading, 12)
            Color.clear.frame(width: model.notchWidth)
            HStack {
                if news.fresh {
                    Circle().fill(urgent).frame(width: 7, height: 7)
                } else if vibe.pets > 0 {
                    Text("♥ \(vibe.pets)").font(.system(size: 10, weight: .semibold).monospacedDigit())
                        .foregroundColor(.white.opacity(0.7))
                }
            }
            .frame(maxWidth: .infinity, alignment: .trailing)
            .padding(.trailing, 14)
        }
    }

    /// One line of «Терміново» under the notch; a click plays or pauses the radio.
    private var line: some View {
        Button(action: { radio.toggle() }) {
            HStack(spacing: 6) {
                Image(systemName: radio.playing ? "pause.fill" : "play.fill")
                    .font(.system(size: 9, weight: .bold))
                    .foregroundColor(accent)
                Text(news.current?.title ?? (radio.ready ? "Вайбкет FM" : "Вайбкет FM · завантаження"))
                    .font(.system(size: 11, weight: .medium))
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
            .padding(.horizontal, 12)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .frame(height: 24)
    }

    private var expandedBody: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                Text("ТЕРМІНОВО").font(.system(size: 10, weight: .heavy)).foregroundColor(urgent)
                if let tag = news.current?.tag, !tag.isEmpty {
                    Text(tag).font(.system(size: 10, weight: .semibold)).foregroundColor(.white.opacity(0.6))
                }
                Spacer()
                if news.items.count > 1 {
                    Button(action: { news.turn() }) {
                        Image(systemName: "chevron.right").font(.system(size: 10, weight: .bold))
                    }.buttonStyle(.plain).help("Наступна новина")
                }
            }
            Button(action: { model.openCurrent() }) {
                Text(news.current?.title ?? "Поки тихо. Нічого термінового.")
                    .font(.system(size: 13, weight: .semibold))
                    .multilineTextAlignment(.leading)
                    .lineLimit(2)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }.buttonStyle(.plain).help("Читати на сайті")

            HStack(spacing: 10) {
                Button(action: { radio.toggle() }) {
                    Image(systemName: radio.playing ? "pause.circle.fill" : "play.circle.fill")
                        .font(.system(size: 22)).foregroundColor(accent)
                }.buttonStyle(.plain).disabled(!radio.ready)
                Button(action: { radio.next() }) {
                    Image(systemName: "forward.fill").font(.system(size: 12))
                }.buttonStyle(.plain).disabled(!radio.ready).help("Наступна станція")
                Text(radio.station.isEmpty ? "Вайбкет FM" : radio.station)
                    .font(.system(size: 11, weight: .medium)).foregroundColor(.white.opacity(0.75))
                    .lineLimit(1)
                Spacer()
                Button(model.tucked ? "Показати рядок" : "Сховати рядок") { model.tucked.toggle() }
                    .buttonStyle(.plain)
                    .font(.system(size: 10)).foregroundColor(.white.opacity(0.55))
            }

            HStack(spacing: 8) {
                chip("📻 Рація") { model.racia?.toggle() }
                chip("📜 Суфлер") { model.prompter?.toggle() }
                Spacer()
                Text("\(vibe.levelName) · ♥ \(vibe.pets)")
                    .font(.system(size: 10, weight: .medium)).foregroundColor(.white.opacity(0.55))
                    .lineLimit(1)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 6)
        .padding(.bottom, 12)
    }

    private func chip(_ title: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title).font(.system(size: 11, weight: .semibold))
                .padding(.horizontal, 10).padding(.vertical, 4)
                .background(Capsule().fill(Color.white.opacity(0.14)))
        }.buttonStyle(.plain)
    }
}
