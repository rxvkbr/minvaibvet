/// Позиції — це y-координати центрів рядків, за зростанням.
public enum ScrollMath {
    /// Сусідній рядок (direction: +1 уперед, -1 назад).
    public static func neighbor(of position: Double, in stops: [Double], direction: Int) -> Double {
        if direction > 0 {
            return stops.first { $0 > position + 1 } ?? stops.last ?? position
        }
        return stops.last { $0 < position - 1 } ?? stops.first ?? position
    }

    /// Наступний або попередній розділ. «Назад» із середини розділу веде на його початок.
    public static func section(from position: Double, in stops: [Double], direction: Int) -> Double {
        neighbor(of: position, in: stops, direction: direction)
    }

    public static func pointsPerSecond(span: Double, words: Int, wordsPerMinute: Double) -> Double {
        guard words > 0 else { return 0 }
        return span * wordsPerMinute / (60 * Double(words))
    }
}
