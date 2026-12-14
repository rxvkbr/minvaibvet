import AppKit
import QuartzCore

/// Невидима зона на вирізі камери. Клік ховає або повертає суфлер; поки він схований, наведення показує «язичок».
final class Peek {
    private let panel = PrompterPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                                      backing: .buffered, defer: false)
    private let view = PeekView()
    private unowned let model: PrompterModel
    var onClick: () -> Void = {}
    private var generation = 0
    // зона трохи виходить за верх екрана: курсор, що впирається в край, інакше вважається зовні, і «язичок» блимає
    private static let overshoot: CGFloat = 4
    private var peeking = false  // «язичок» виглядає лише коли суфлер схований

    static let curve = CAMediaTimingFunction(controlPoints: 0.22, 1, 0.36, 1)  // швидкий старт, м'яка посадка

    init(model: PrompterModel) {
        self.model = model
        panel.sharingType = captureSharing
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 2)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.ignoresMouseEvents = false  // інакше прозоре вікно пропускає мишу крізь себе
        panel.animationBehavior = .none
        panel.contentView = view
        view.onHover = { [weak self] in
            guard let self, peeking else { return }
            setExpanded($0)
        }
        view.onClick = { [weak self] in self?.onClick() }
    }

    /// Розмір «язичка», якщо він зараз розгорнутий.
    var tongueSize: NSSize? { view.expanded ? NSSize(width: panel.frame.width, height: panel.frame.height - Self.overshoot) : nil }

    /// Ставить зону на виріз. `peeking` — чи показувати «язичок» при наведенні.
    func arm(peeking: Bool) {
        self.peeking = peeking
        setExpanded(false, animated: false)
        panel.orderFrontRegardless()
    }

    #if DEBUG
    var height: CGFloat { panel.frame.height }

    /// Чи саме ця зона отримає справжній клік по центру вирізу.
    var isTopmost: Bool {
        NSWindow.windowNumber(at: NSPoint(x: panel.frame.midX, y: panel.frame.maxY - 4),
                              belowWindowWithWindowNumber: 0) == panel.windowNumber
    }

    func testClick() {
        let event = NSEvent.mouseEvent(with: .leftMouseDown, location: NSPoint(x: panel.frame.width / 2, y: 8),
                                       modifierFlags: [], timestamp: 0, windowNumber: panel.windowNumber,
                                       context: nil, eventNumber: 0, clickCount: 1, pressure: 1)!
        panel.sendEvent(event)
    }
    #endif

    func setExpanded(_ expanded: Bool, animated: Bool = true) {
        guard let screen = NSScreen.screens.first(where: { $0.safeAreaInsets.top > 0 }) ?? NSScreen.main else { return }
        let notch = screen.safeAreaInsets.top
        var notchWidth: CGFloat = 200
        if let left = screen.auxiliaryTopLeftArea, let right = screen.auxiliaryTopRightArea {
            notchWidth = screen.frame.width - left.width - right.width
        }
        // без вирізу зона зовсім тонка, щоб не заважати меню
        let size = expanded
            ? NSSize(width: notchWidth + 120, height: notch + 34)
            : NSSize(width: notchWidth, height: notch > 0 ? notch + 2 : 4)
        view.notch = notch + Self.overshoot
        view.textWidth = notchWidth + 92
        view.theme = model.theme
        view.line = model.scriptView.currentLineText
        if expanded || !animated { view.expanded = expanded }
        view.needsDisplay = true
        let frame = NSRect(x: (screen.frame.midX - size.width / 2).rounded(), y: screen.frame.maxY - size.height,
                           width: size.width, height: size.height + Self.overshoot)
        generation += 1
        let current = generation
        NSAnimationContext.runAnimationGroup({ context in
            context.duration = animated ? (expanded ? 0.42 : 0.3) : 0
            context.timingFunction = Self.curve
            panel.animator().setFrame(frame, display: true)
        }, completionHandler: { [weak self] in
            // прибираємо малюнок лише коли згорнулись і тим часом не почали розгортатися знову
            guard let self, current == generation, !expanded else { return }
            view.expanded = false
            view.needsDisplay = true
        })
    }
}

final class PeekView: NSView {
    var expanded = false
    var notch: CGFloat = 0
    var line = ""
    var textWidth: CGFloat = 0
    var theme = Theme.all[0]
    var onHover: (Bool) -> Void = { _ in }
    var onClick: () -> Void = {}

    override var isFlipped: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func mouseDown(with event: NSEvent) { onClick() }
    override func mouseEntered(with event: NSEvent) { onHover(true) }
    override func mouseExited(with event: NSEvent) { onHover(false) }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        trackingAreas.forEach(removeTrackingArea)
        addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
                                       owner: self))
    }

    override func draw(_ dirtyRect: NSRect) {
        guard expanded else { return }
        theme.background.setFill()
        // верхні кути сховані за краєм екрана, видно лише заокруглений низ
        NSBezierPath(roundedRect: NSRect(x: 0, y: -18, width: bounds.width, height: bounds.height + 18),
                     xRadius: 16, yRadius: 16).fill()
        let style = NSMutableParagraphStyle()
        style.alignment = .center
        style.lineBreakMode = .byTruncatingTail
        NSAttributedString(string: line, attributes: [
            .font: NSFont.systemFont(ofSize: 13, weight: .medium), .foregroundColor: theme.text, .paragraphStyle: style,
        ]).draw(in: NSRect(x: bounds.midX - textWidth / 2, y: notch + 5, width: textWidth, height: 18))
        theme.accent.setFill()
        NSBezierPath(roundedRect: NSRect(x: bounds.midX - 18, y: bounds.maxY - 7, width: 36, height: 3),
                     xRadius: 1.5, yRadius: 1.5).fill()
    }
}
