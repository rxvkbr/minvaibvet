import Foundation

public struct ScriptBlock: Equatable {
    public let text: String
    public let isSection: Bool
}

public struct Script: Equatable {
    public let blocks: [ScriptBlock]
    public var wordCount: Int {
        blocks.reduce(0) { total, block in
            total + block.text.split(whereSeparator: \.isWhitespace)
                .filter { $0.contains { $0.isLetter || $0.isNumber } && $0 != "§" }
                .count
        }
    }
}

/// Перетворює markdown або простий текст на абзаци без розмітки.
public enum ScriptParser {
    public static func parse(_ source: String) -> Script {
        var text = source.replacingOccurrences(of: "\r\n", with: "\n")
            .replacingOccurrences(of: "\u{FEFF}", with: "")
        text = replace(text, "\\A---\\n.*?\\n---[ \\t]*(\\n|\\z)", "", options: .dotMatchesLineSeparators)
        text = replace(text, "<!--.*?-->", "", options: .dotMatchesLineSeparators)

        var blocks: [ScriptBlock] = []
        var paragraph: [String] = []
        var inCode = false

        func add(_ raw: String, section: Bool = false) {
            let clean = inline(raw)
            if !clean.isEmpty { blocks.append(ScriptBlock(text: clean, isSection: section)) }
        }
        func flush() {
            if !paragraph.isEmpty { add(paragraph.joined(separator: " ")) }
            paragraph = []
        }

        for rawLine in text.components(separatedBy: "\n") {
            var line = rawLine.trimmingCharacters(in: .whitespaces)

            if line.hasPrefix("```") || line.hasPrefix("~~~") {
                flush()
                inCode.toggle()
                continue
            }
            if inCode {
                if !line.isEmpty { blocks.append(ScriptBlock(text: line, isSection: false)) }
                continue
            }
            line = replace(line, "^(>\\s*)+", "")

            if line.isEmpty
                || matches(line, "^([-*_=]\\s*){3,}$")          // роздільники
                || matches(line, "^\\|?[\\s:|-]*-{2,}[\\s:|-]*$") // шапка таблиці
                || matches(line, "^\\[\\^[^\\]]+\\]:")           // виноски
                || matches(line, "^\\[[^\\]]+\\]:\\s+\\S+$") {   // посилання-довідки
                flush()
                continue
            }

            if matches(line, "^#{1,6}\\s") {
                flush()
                add(replace(replace(line, "^#{1,6}\\s+", ""), "\\s+#+$", ""), section: true)
            } else if matches(line, "^(\\*\\*|__)?§") {
                flush()
                add(line, section: true)
            } else if matches(line, "^[-*+]\\s+") {
                flush()
                add("• " + replace(line, "^[-*+]\\s+(\\[[ xX]\\]\\s+)?", ""))
            } else if matches(line, "^\\d+[.)]\\s+") {
                flush()
                add(line)
            } else if line.hasPrefix("|") {
                flush()
                let cells = line.split(separator: "|").map { $0.trimmingCharacters(in: .whitespaces) }
                add(cells.filter { !$0.isEmpty }.joined(separator: " — "))
            } else {
                paragraph.append(line)
            }
        }
        flush()
        return Script(blocks: blocks)
    }

    private static func inline(_ source: String) -> String {
        var s = source
        let rules: [(String, String)] = [
            ("!\\[[^\\]]*\\]\\([^)]*\\)", ""),                       // картинки
            ("\\[\\^[^\\]]+\\]", ""),                                // виноски
            ("\\[\\[(?:[^\\]|]*\\|)?([^\\]]*)\\]\\]", "$1"),         // wiki-посилання
            ("\\[([^\\]]*)\\]\\((?:[^()]|\\([^()]*\\))*\\)", "$1"),  // посилання
            ("\\[([^\\]]*)\\]\\[[^\\]]*\\]", "$1"),
            ("<(https?://[^>]+)>", "$1"),
            ("</?[a-zA-Z][^>]*>", ""),                                // HTML-теги
            ("`+([^`]*)`+", "$1"),
            ("~~(.+?)~~", "$1"),
            ("==(.+?)==", "$1"),
            ("\\*{1,3}(?=\\S)(.+?)(?<=\\S)\\*{1,3}", "$1"),
            ("(?<![\\p{L}\\p{N}_])_{1,3}(?=\\S)(.+?)(?<=\\S)_{1,3}(?![\\p{L}\\p{N}_])", "$1"),
            ("\\\\([\\\\`*_{}\\[\\]()#+.!>-])", "$1"),               // екранування
            ("\\s{2,}", " "),
        ]
        for (pattern, template) in rules { s = replace(s, pattern, template) }
        return s.trimmingCharacters(in: .whitespaces)
    }

    private static func replace(_ s: String, _ pattern: String, _ template: String,
                                options: NSRegularExpression.Options = []) -> String {
        let regex = try! NSRegularExpression(pattern: pattern, options: options)
        return regex.stringByReplacingMatches(in: s, range: NSRange(s.startIndex..., in: s), withTemplate: template)
    }

    private static func matches(_ s: String, _ pattern: String) -> Bool {
        s.range(of: pattern, options: .regularExpression) != nil
    }
}
