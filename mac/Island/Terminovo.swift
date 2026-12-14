import Foundation

/// One item of the newspaper on the front page of minvaibvet.pp.ua.
struct Headline: Identifiable, Equatable {
    let id: String      // the article's anchor on the page, may be empty
    let tag: String     // «Суспільство · Права людини»
    let title: String
    var href = ""       // the link in the headline, if it has one (long reads point to their own pages)
}

/// Reads «Терміново» out of the site's front page. rxvkbr/novynarnia writes it into index.html
/// between <!--ГАЗЕТА:ТЕРМІНОВО--> and <!--/ГАЗЕТА:ТЕРМІНОВО-->, one <article> per item, newest first.
enum Terminovo {
    static let start = "<!--ГАЗЕТА:ТЕРМІНОВО-->"
    static let end = "<!--/ГАЗЕТА:ТЕРМІНОВО-->"

    static func parse(_ html: String, limit: Int = 8) -> [Headline] {
        parse(html, from: start, to: end, limit: limit)
    }

    /// Any block of the newspaper between two markers: «Терміново», «Вісник» (<!--ГАЗЕТА:ВІСНИК-->)
    /// or the shelf of long reads (<!--ЛОНГРІДИ-->).
    static func parse(_ html: String, from start: String, to end: String, limit: Int) -> [Headline] {
        guard let a = html.range(of: start),
              let b = html.range(of: end, range: a.upperBound..<html.endIndex) else { return [] }
        let block = String(html[a.upperBound..<b.lowerBound])
        var out: [Headline] = []
        for m in matches("<article([^>]*)>(.*?)</article>", in: block) where out.count < limit {
            let attrs = m[1], body = m[2]
            let title = text(first("<h3[^>]*>(.*?)</h3>", in: body))
            guard !title.isEmpty else { continue }
            let h3 = first("<h3[^>]*>(.*?)</h3>", in: body)
            out.append(Headline(id: first("\\bid=\"([^\"]*)\"", in: attrs),
                                tag: text(first("<span class=\"tag\">(.*?)</span>", in: body)),
                                title: title,
                                href: first("<a[^>]*\\bhref=\"([^\"]*)\"", in: h3)))
        }
        return out
    }

    /// Plain text from a bit of HTML: no tags, entities decoded, spaces collapsed.
    static func text(_ s: String) -> String {
        var t = s.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
        for (k, v) in [("&nbsp;", " "), ("&quot;", "\""), ("&#39;", "'"), ("&apos;", "'"),
                       ("&lt;", "<"), ("&gt;", ">"), ("&mdash;", "—"), ("&ndash;", "–"),
                       ("&laquo;", "«"), ("&raquo;", "»"), ("&hellip;", "…")] {
            t = t.replacingOccurrences(of: k, with: v)
        }
        for m in matches("&#(x?)([0-9A-Fa-f]+);", in: t).reversed() {
            if let n = UInt32(m[2], radix: m[1].isEmpty ? 10 : 16), let u = Unicode.Scalar(n) {
                t = t.replacingOccurrences(of: m[0], with: String(Character(u)))
            }
        }
        t = t.replacingOccurrences(of: "&amp;", with: "&")
        return t.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    static func matches(_ pattern: String, in s: String) -> [[String]] {
        guard let re = try? NSRegularExpression(pattern: pattern, options: [.dotMatchesLineSeparators]) else { return [] }
        let ns = s as NSString
        return re.matches(in: s, range: NSRange(location: 0, length: ns.length)).map { r in
            (0..<r.numberOfRanges).map { i in
                let g = r.range(at: i)
                return g.location == NSNotFound ? "" : ns.substring(with: g)
            }
        }
    }

    static func first(_ pattern: String, in s: String) -> String {
        matches(pattern, in: s).first.map { $0.count > 1 ? $0[1] : "" } ?? ""
    }
}

/// «Колонка · Вайб і велике село» from the front page: a deck of blocks [id, edition, lines] in
/// `var COL=[ … ];`. A block is one thought, so its lines stay together and in order.
enum KolonkaText {
    struct Block: Equatable {
        let id: String
        let edition: Int
        let lines: [String]
    }

    static func parse(_ html: String) -> [Block] {
        guard let a = html.range(of: "var COL=["),
              let b = html.range(of: "\n  ];", range: a.upperBound..<html.endIndex) else { return [] }
        let body = String(html[a.upperBound..<b.lowerBound])
        var out: [Block] = []
        for m in Terminovo.matches("\\[\"([^\"]+)\",\\s*(\\d+),\\s*\\[(.*?)\\]\\]", in: body) {
            let lines = Terminovo.matches("\"((?:[^\"\\\\]|\\\\.)*)\"", in: m[3]).map { unescape($0[1]) }.filter { !$0.isEmpty }
            if !lines.isEmpty { out.append(Block(id: m[1], edition: Int(m[2]) ?? 1, lines: lines)) }
        }
        return out
    }

    /// The few escapes a JavaScript string in the page may hold.
    static func unescape(_ s: String) -> String {
        guard s.contains("\\") else { return s }
        var out = "", it = Array(s), i = 0
        while i < it.count {
            let c = it[i]
            if c == "\\", i + 1 < it.count {
                let n = it[i + 1]
                switch n {
                case "n": out.append("\n"); i += 2
                case "t": out.append("\t"); i += 2
                case "u" where i + 5 < it.count:
                    let hex = String(it[(i + 2)...(i + 5)])
                    if let v = UInt32(hex, radix: 16), let u = Unicode.Scalar(v) { out.append(Character(u)) }
                    i += 6
                default: out.append(n); i += 2
                }
            } else { out.append(c); i += 1 }
        }
        return out
    }
}
