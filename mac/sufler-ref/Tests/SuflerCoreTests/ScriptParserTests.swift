import XCTest
@testable import SuflerCore

final class ScriptParserTests: XCTestCase {
    private func text(_ s: String) -> [String] { ScriptParser.parse(s).blocks.map(\.text) }

    func testStripsInlineMarkup() {
        XCTAssertEqual(text("Це **жирний**, *курсив*, __теж__, `код` і ~~ні~~."),
                       ["Це жирний, курсив, теж, код і ні."])
    }

    func testKeepsUnderscoresInsideWordsAndLoneAsterisks() {
        XCTAssertEqual(text("файл Той_хто_ділить.md, 2 * 3 = 6"), ["файл Той_хто_ділить.md, 2 * 3 = 6"])
    }

    func testLinksImagesFootnotesCommentsFrontMatter() {
        let source = "---\ntitle: x\n---\nДив. [сайт](https://a.b/c_d) ![фото](p.png)і [[нотатку|назву]].[^1]\n<!-- сховати\nце -->\n\n[^1]: джерело"
        XCTAssertEqual(text(source), ["Див. сайт і назву."])
    }

    func testBlockMarkers() {
        let source = "> цитата\n\n- пункт\n* другий\n1. третій\n\n***\n\n| а | б |\n|---|---|\n| в | г |\n\n```\nx = 1\n```"
        XCTAssertEqual(text(source), ["цитата", "• пункт", "• другий", "1. третій", "а — б", "в — г", "x = 1"])
    }

    func testSoftWrappedLinesJoinIntoOneParagraph() {
        XCTAssertEqual(text("перший рядок\nдругий рядок\n\nновий"), ["перший рядок другий рядок", "новий"])
    }

    func testSections() {
        let script = ScriptParser.parse("# Назва\n\nвступ\n\n## Перший\n\nтекст\n\n§ 2. Другий\n\n§3 Третій")
        XCTAssertEqual(script.blocks.filter(\.isSection).map(\.text), ["Назва", "Перший", "§ 2. Другий", "§3 Третій"])
    }

    func testWordCount() {
        XCTAssertEqual(ScriptParser.parse("## Раз два\n\nтри — чотири.").wordCount, 4)
    }
}
