import AppKit
import SwiftUI

/// The cat who lives in the notch. Its eyes follow the pointer, it blinks, and a click on the notch pets it.
/// Every pet adds vibe; every tenth pet earns a «грамота» with confetti. Pure nonsense, as the Ministry intends.
@MainActor
final class Vibe: ObservableObject {
    @Published private(set) var pets = UserDefaults.standard.integer(forKey: "vv-pets")
    @Published private(set) var look = CGSize.zero          // where the pupils point, in points
    @Published private(set) var blinking = false
    @Published private(set) var squish = false
    @Published private(set) var purr: String?               // the bubble under the notch
    @Published private(set) var award: String?              // the «грамота» toast
    @Published private(set) var burst = 0                   // bumps to start confetti
    @Published private(set) var burstAt = Date.distantPast
    @Published private(set) var startled = false           // fresh news: the cat looks surprised

    /// Where the cat's eyes are on screen; set by the island so the pupils can aim at the pointer.
    var eyesAt: CGPoint?

    private var monitors: [Any] = []
    private var purrTask: Task<Void, Never>?
    private var awardTask: Task<Void, Never>?

    static let purrs = ["мур", "мрр", "муррр", "мяу?", "мур-мур", "ще", "вайб +1", "мрряв"]
    static let awards = [
        "Грамота за стабільний вайб у неробочий час",
        "Подяка Мінвайбвету за погладжування чубчика без відриву від виробництва",
        "Орден «Мур» III ступеня",
        "Почесний гладильник вирізу",
        "Грамота за збереження вайбу в умовах дедлайну",
        "Медаль «За м'якість»",
        "Звання «Заслужений котолог»",
        "Довідка про те, що вайб є (видана з першого разу)",
        "Подяка за участь у марафоні «Погладь, не зламай»",
        "Сертифікат: «Чубчик задоволений»",
    ]
    static let levels = ["Новачок вайбу", "Стажист чубчика", "Котолог", "Старший котолог",
                         "Заслужений муркотун", "Народний вайбкіт", "Почесний острів'янин"]

    var level: Int { min(Self.levels.count - 1, Int(Double(pets).squareRoot() / 2)) }
    var levelName: String { Self.levels[level] }

    func start() {
        let handler: (NSEvent) -> Void = { [weak self] _ in
            MainActor.assumeIsolated { self?.aim(at: NSEvent.mouseLocation) }
        }
        if let m = NSEvent.addGlobalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: handler) {
            monitors.append(m)
        }
        if let m = NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: { e in
            handler(e); return e
        }) { monitors.append(m) }
        scheduleBlink()
    }

    private func aim(at p: CGPoint) {
        guard let e = eyesAt else { return }
        let dx = p.x - e.x, dy = e.y - p.y            // screen y grows upward, the view's downward
        let d = max(1, (dx * dx + dy * dy).squareRoot())
        let reach: CGFloat = 2.2
        let k = min(1, d / 120) * reach / d
        let next = CGSize(width: dx * k, height: dy * k)
        if abs(next.width - look.width) > 0.25 || abs(next.height - look.height) > 0.25 { look = next }
    }

    private func scheduleBlink() {
        Task { [weak self] in
            while true {
                try? await Task.sleep(nanoseconds: UInt64(Double.random(in: 2.5...6.5) * 1e9))
                guard let self else { return }
                self.blinking = true
                try? await Task.sleep(nanoseconds: 140_000_000)
                self.blinking = false
                if Int.random(in: 0..<5) == 0 {            // now and then, a double blink
                    try? await Task.sleep(nanoseconds: 160_000_000)
                    self.blinking = true
                    try? await Task.sleep(nanoseconds: 120_000_000)
                    self.blinking = false
                }
            }
        }
    }

    /// One pet: the notch squishes, the cat purrs, the vibe grows.
    func pet() {
        pets += 1
        UserDefaults.standard.set(pets, forKey: "vv-pets")
        squish = true
        purr = Self.purrs.randomElement()
        purrTask?.cancel()
        purrTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 120_000_000)
            self?.squish = false
            try? await Task.sleep(nanoseconds: 1_100_000_000)
            guard !Task.isCancelled else { return }
            self?.purr = nil
        }
        if pets % 10 == 0 { celebrate(Self.awards[(pets / 10 - 1) % Self.awards.count]) }
    }

    /// Confetti from the notch and a «грамота» under it.
    func celebrate(_ text: String) {
        award = text
        burst += 1
        burstAt = Date()
        awardTask?.cancel()
        awardTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 3_600_000_000)
            guard !Task.isCancelled else { return }
            self?.award = nil
        }
    }

    /// Fresh «Терміново»: the cat's eyes go wide for a moment.
    func startle() {
        startled = true
        Task { [weak self] in
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            self?.startled = false
        }
    }
}

/// Two eyes in the left wing of the notch.
struct CatEyes: View {
    @ObservedObject var vibe: Vibe
    var color: Color

    var body: some View {
        HStack(spacing: 4) { eye; eye }
    }

    private var eye: some View {
        let h: CGFloat = vibe.blinking ? 1.2 : (vibe.startled ? 9 : 7)
        return ZStack {
            Capsule().fill(color).frame(width: vibe.startled ? 8 : 7, height: h)
            if !vibe.blinking {
                Capsule().fill(Color.black)
                    .frame(width: 2.2, height: vibe.startled ? 3 : 5)
                    .offset(vibe.look)
            }
        }
        .frame(width: 9, height: 9)
        .animation(.easeOut(duration: 0.08), value: vibe.blinking)
        .animation(.spring(response: 0.25, dampingFraction: 0.6), value: vibe.startled)
    }
}

/// Bubbles, the «грамота» and confetti, drawn in a see-through window under the notch that never takes clicks.
@MainActor
final class EffectsController {
    private let panel: NSPanel
    private let vibe: Vibe
    static let size = NSSize(width: 380, height: 260)

    init(vibe: Vibe) {
        self.vibe = vibe
        panel = NSPanel(contentRect: NSRect(origin: .zero, size: Self.size),
                        styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.ignoresMouseEvents = true
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 2)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.contentView = NSHostingView(rootView: EffectsView(vibe: vibe))
    }

    /// Hangs the effects window from the given point (the bottom middle of the island or the top of the screen).
    func place(topCenter: CGPoint) {
        let s = Self.size
        panel.setFrame(NSRect(x: (topCenter.x - s.width / 2).rounded(), y: topCenter.y - s.height,
                              width: s.width, height: s.height), display: true)
        panel.orderFrontRegardless()
    }
}

struct EffectsView: View {
    @ObservedObject var vibe: Vibe

    var body: some View {
        ZStack(alignment: .top) {
            Confetti(seed: vibe.burst, start: vibe.burstAt)
            VStack(spacing: 6) {
                if let p = vibe.purr {
                    Text(p)
                        .font(.system(size: 12, weight: .semibold, design: .rounded))
                        .foregroundColor(.black)
                        .padding(.horizontal, 10).padding(.vertical, 4)
                        .background(Capsule().fill(Color.white))
                        .transition(.scale(scale: 0.4, anchor: .top).combined(with: .opacity))
                }
                if let a = vibe.award {
                    VStack(spacing: 2) {
                        Text("ГРАМОТА").font(.system(size: 9, weight: .heavy)).foregroundColor(Color(red: 0, green: 0.36, blue: 0.73))
                        Text(a).font(.system(size: 12, weight: .semibold)).multilineTextAlignment(.center)
                            .foregroundColor(.black)
                        Text("Мінвайбвет · \(vibe.pets) погладжувань").font(.system(size: 9)).foregroundColor(.gray)
                    }
                    .padding(.horizontal, 14).padding(.vertical, 8)
                    .background(RoundedRectangle(cornerRadius: 12).fill(Color(red: 1, green: 0.97, blue: 0.82)))
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color(red: 1, green: 0.84, blue: 0), lineWidth: 2))
                    .frame(maxWidth: 300)
                    .transition(.move(edge: .top).combined(with: .opacity))
                }
            }
            .padding(.top, 6)
            .animation(.spring(response: 0.3, dampingFraction: 0.65), value: vibe.purr)
            .animation(.spring(response: 0.35, dampingFraction: 0.8), value: vibe.award)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
}

/// Blue and yellow confetti falling out of the notch for two seconds after each burst.
struct Confetti: View {
    var seed: Int
    var start: Date
    private let duration: Double = 2.2

    var body: some View {
        TimelineView(.animation(minimumInterval: 1.0 / 60, paused: Date().timeIntervalSince(start) > duration)) { tl in
            Canvas { ctx, size in
                let t = tl.date.timeIntervalSince(start)
                guard seed > 0, t >= 0, t < duration else { return }
                var rng = SeededRandom(seed: UInt64(seed) &* 2654435761)
                let colors: [Color] = [Color(red: 0, green: 0.36, blue: 0.73), Color(red: 1, green: 0.84, blue: 0),
                                       .white, Color(red: 1, green: 0.5, blue: 0.7)]
                for _ in 0..<70 {
                    let vx = rng.next(in: -110...110), vy = rng.next(in: 20...140)
                    let spin = rng.next(in: -9...9), w = rng.next(in: 3...7), h = rng.next(in: 2...4)
                    let c = colors[Int(rng.next(in: 0...3.99))]
                    let x = size.width / 2 + vx * t
                    let y = vy * t + 160 * t * t
                    guard y < size.height else { continue }
                    var p = ctx
                    p.opacity = max(0, 1 - t / duration)
                    p.translateBy(x: x, y: y)
                    p.rotate(by: .radians(spin * t))
                    p.fill(Path(CGRect(x: -w / 2, y: -h / 2, width: w, height: h)), with: .color(c))
                }
            }
        }
        .allowsHitTesting(false)
    }
}

/// Small repeatable random numbers, so one burst draws the same confetti on every frame.
struct SeededRandom {
    private var state: UInt64
    init(seed: UInt64) { state = seed == 0 ? 0x9E3779B97F4A7C15 : seed }
    mutating func next() -> UInt64 {
        state ^= state << 13; state ^= state >> 7; state ^= state << 17
        return state
    }
    mutating func next(in r: ClosedRange<Double>) -> Double {
        r.lowerBound + Double(next() % 10_000) / 10_000 * (r.upperBound - r.lowerBound)
    }
}
