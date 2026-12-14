import AppKit
import QuartzCore

/// Короткий салют поверх тексту. Маленький — з боків від рядка читання, великий — дощ згори.
enum Confetti {
    static func burst(in view: NSView, big: Bool, middle: CGFloat, theme: Theme) {
        guard let host = view.layer else { return }
        let colors = [theme.accent, theme.heading, .systemYellow, .systemTeal, .systemPink, .systemGreen]
        let points = big
            ? [(CGPoint(x: view.bounds.midX, y: -4), CGFloat.pi / 2)]
            : [(CGPoint(x: 16, y: middle), -CGFloat.pi / 2.6), (CGPoint(x: view.bounds.width - 16, y: middle), -CGFloat.pi / 1.6)]

        for (point, angle) in points {
            let emitter = CAEmitterLayer()
            emitter.frame = view.bounds
            emitter.emitterPosition = point
            emitter.emitterShape = big ? .line : .point
            emitter.emitterSize = CGSize(width: big ? view.bounds.width : 1, height: 1)
            emitter.beginTime = CACurrentMediaTime()
            emitter.emitterCells = colors.map { color in
                let cell = CAEmitterCell()
                cell.contents = piece
                cell.color = color.cgColor
                cell.birthRate = big ? 45 : 22
                cell.lifetime = big ? 2.2 : 1.0
                cell.velocity = big ? 70 : 90
                cell.velocityRange = 50
                cell.yAcceleration = big ? 90 : 160
                cell.emissionLongitude = angle
                cell.emissionRange = big ? .pi / 3 : .pi / 5
                cell.spin = 4
                cell.spinRange = 8
                cell.scale = 0.7
                cell.scaleRange = 0.35
                cell.alphaSpeed = big ? -0.4 : -0.9
                return cell
            }
            host.addSublayer(emitter)
            DispatchQueue.main.asyncAfter(deadline: .now() + (big ? 0.7 : 0.18)) { emitter.birthRate = 0 }
            DispatchQueue.main.asyncAfter(deadline: .now() + (big ? 3.2 : 1.4)) { emitter.removeFromSuperlayer() }
        }
    }

    private static let piece: CGImage = {
        let context = CGContext(data: nil, width: 10, height: 6, bitsPerComponent: 8, bytesPerRow: 0,
                                space: CGColorSpaceCreateDeviceRGB(),
                                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        context.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: 10, height: 6))
        return context.makeImage()!
    }()
}
