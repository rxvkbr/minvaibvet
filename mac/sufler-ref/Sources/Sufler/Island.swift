import AppKit
import QuartzCore

/// Вміст вікна суфлера плюс «острівна» анімація: форма витікає з вирізу камери й стягується назад.
/// Вікно сягає верху екрана й має прозорі поля (кліки крізь них проходять), тож під час руху
/// воно не змінює розмір: рухаються лише шари, і анімацію веде система.
final class IslandView: NSView {
    static let margin: CGFloat = 24

    private let content: NSView
    private let backing = CAShapeLayer()
    private let shape = CAShapeLayer()  // маска, діє тільки під час анімації
    private var generation = 0

    init(content: NSView) {
        self.content = content
        super.init(frame: .zero)
        wantsLayer = true
        content.wantsLayer = true
        backing.isHidden = true
        layer?.addSublayer(backing)
        addSubview(content)
    }

    required init?(coder: NSCoder) { nil }

    /// Відступ зверху під виріз камери.
    var topInset: CGFloat = 0 { didSet { fitContent() } }

    // вміст переставляється разом зі зміною розміру вікна, до перемальовування, інакше він на мить стрибає
    override func resizeSubviews(withOldSize oldSize: NSSize) { fitContent() }

    private func fitContent() {
        content.frame = NSRect(x: Self.margin, y: Self.margin, width: max(bounds.width - Self.margin * 2, 0),
                               height: max(bounds.height - Self.margin - topInset, 0))
    }

    #if DEBUG
    static var slowdown: Double = 1
    var shapeSize: CGSize { (shape.presentation()?.path ?? shape.path)?.boundingBoxOfPath.size ?? .zero }
    var animating: Bool { layer?.mask != nil }
    #else
    static let slowdown: Double = 1
    #endif

    /// Прямокутник «острова» під верхнім краєм вікна.
    private func island(_ size: NSSize) -> CGPath {
        Self.path(CGRect(x: bounds.midX - size.width / 2, y: bounds.maxY - size.height,
                         width: size.width, height: size.height), top: 0.5, bottom: 12)
    }

    private var opened: CGPath { Self.path(content.frame, top: 0.5, bottom: 18) }

    // однаковий набір сегментів за будь-яких розмірів, тому Core Animation плавно переливає одну форму в іншу
    private static func path(_ r: CGRect, top: CGFloat, bottom: CGFloat) -> CGPath {
        let p = CGMutablePath()
        p.move(to: CGPoint(x: r.midX, y: r.maxY))
        p.addArc(tangent1End: CGPoint(x: r.maxX, y: r.maxY), tangent2End: CGPoint(x: r.maxX, y: r.minY), radius: top)
        p.addArc(tangent1End: CGPoint(x: r.maxX, y: r.minY), tangent2End: CGPoint(x: r.minX, y: r.minY), radius: bottom)
        p.addArc(tangent1End: CGPoint(x: r.minX, y: r.minY), tangent2End: CGPoint(x: r.minX, y: r.maxY), radius: bottom)
        p.addArc(tangent1End: CGPoint(x: r.minX, y: r.maxY), tangent2End: CGPoint(x: r.maxX, y: r.maxY), radius: top)
        p.closeSubpath()
        return p
    }

    /// Розгортання з острова розміром `from`.
    func open(from: NSSize, color: NSColor, completion: @escaping () -> Void) {
        let interrupted = layer?.mask != nil
        let startPath = (interrupted ? shape.presentation()?.path : nil) ?? island(from)
        let startContent = interrupted ? content.layer?.presentation()?.opacity ?? 0 : 0
        begin(color: color, completion: completion) {
            for target in [self.shape, self.backing] {
                let spring = CASpringAnimation(keyPath: "path")
                spring.mass = 1
                spring.stiffness = 240
                spring.damping = 24
                spring.fromValue = startPath
                spring.toValue = self.opened
                spring.duration = spring.settlingDuration
                spring.speed = Float(1 / Self.slowdown)
                spring.fillMode = .both
                spring.isRemovedOnCompletion = false
                target.add(spring, forKey: "path")
            }
            // чорний, як виріз, переходить у колір теми
            self.animate(self.backing, "fillColor", from: NSColor.black.cgColor, to: color.cgColor, delay: 0, duration: 0.2)
            self.animate(self.content.layer, "opacity", from: startContent, to: 1, delay: 0.1, duration: 0.24)
            self.animate(self.content.layer, "transform.translation.y", from: 12, to: 0, delay: 0.06, duration: 0.36)
            // підкладка тане, коли вміст уже видно, щоб напівпрозорість не стрибнула в кінці
            self.animate(self.backing, "opacity", from: 1, to: 0, delay: 0.34, duration: 0.2)
        }
    }

    /// Стягування в острів розміром `to`.
    func close(to: NSSize, color: NSColor, completion: @escaping () -> Void) {
        let interrupted = layer?.mask != nil
        let startPath = (interrupted ? shape.presentation()?.path : nil) ?? opened
        let startContent = interrupted ? content.layer?.presentation()?.opacity ?? 1 : 1
        begin(color: color, completion: completion) {
            for target in [self.shape, self.backing] {
                self.animate(target, "path", from: startPath, to: self.island(to), delay: 0, duration: 0.34,
                             timing: CAMediaTimingFunction(controlPoints: 0.5, 0, 0.15, 1))
            }
            self.animate(self.backing, "opacity", from: 0, to: 1, delay: 0, duration: 0.08)
            self.animate(self.backing, "fillColor", from: color.cgColor, to: NSColor.black.cgColor, delay: 0.14, duration: 0.18)
            self.animate(self.content.layer, "opacity", from: startContent, to: 0, delay: 0, duration: 0.14)
            self.animate(self.content.layer, "transform.translation.y", from: 0, to: 14, delay: 0, duration: 0.24)
        }
    }

    /// Прибирає всі сліди анімації.
    func reset() {
        generation += 1
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        layer?.mask = nil
        backing.isHidden = true
        backing.removeAllAnimations()
        shape.removeAllAnimations()
        content.layer?.removeAllAnimations()
        CATransaction.commit()
    }

    private func begin(color: NSColor, completion: @escaping () -> Void, animations: () -> Void) {
        reset()
        let current = generation
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        CATransaction.setCompletionBlock { [weak self] in
            guard let self, current == generation else { return }
            completion()
        }
        backing.fillColor = color.cgColor
        backing.isHidden = false
        shape.path = opened
        layer?.mask = shape
        animations()
        CATransaction.commit()
    }

    private func animate(_ target: CALayer?, _ keyPath: String, from: Any, to: Any, delay: Double, duration: Double,
                         timing: CAMediaTimingFunction = Peek.curve) {
        guard let target else { return }
        let animation = CABasicAnimation(keyPath: keyPath)
        animation.fromValue = from
        animation.toValue = to
        animation.beginTime = target.convertTime(CACurrentMediaTime(), from: nil) + delay * Self.slowdown
        animation.duration = duration * Self.slowdown
        animation.timingFunction = timing
        animation.fillMode = .both
        animation.isRemovedOnCompletion = false
        target.add(animation, forKey: keyPath)
    }
}
