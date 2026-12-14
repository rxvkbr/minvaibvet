import XCTest
@testable import SuflerCore

final class ScrollMathTests: XCTestCase {
    let stops: [Double] = [10, 60, 110]

    func testNeighbor() {
        XCTAssertEqual(ScrollMath.neighbor(of: 10, in: stops, direction: 1), 60)
        XCTAssertEqual(ScrollMath.neighbor(of: 70, in: stops, direction: -1), 60)
        XCTAssertEqual(ScrollMath.neighbor(of: 110, in: stops, direction: 1), 110)
        XCTAssertEqual(ScrollMath.neighbor(of: 10, in: stops, direction: -1), 10)
    }

    func testSpeed() {
        // 600 точок на 120 слів при 120 сл/хв — рівно хвилина
        XCTAssertEqual(ScrollMath.pointsPerSecond(span: 600, words: 120, wordsPerMinute: 120), 10)
        XCTAssertEqual(ScrollMath.pointsPerSecond(span: 600, words: 0, wordsPerMinute: 120), 0)
    }
}
