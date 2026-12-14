import Foundation

/// One item of the «Терміново» line on the front page of minvaibvet.pp.ua.
struct Headline: Identifiable, Equatable {
    let id: String      // the article's anchor on the page, may be empty
    let tag: String     // «Суспільство · Права людини»
    let title: String
}

/// Reads «Терміново» out of the site's front page. rxvkbr/novynarnia writes it into index.html
/// between <!--ГАЗЕТА:ТЕРМІНОВО--> and <!--/ГАЗЕТА:ТЕРМІНОВО-->, one <article> per item, newest first.
enum Terminovo {
    static let start = "<!--ГАЗЕТА:ТЕРМІНОВО-->"
    static let end = "<!--/ГАЗЕТА:ТЕРМІНОВО-->"

    static func parse(_ html: String, limit: Int = 8) -> [Headline] {
        guard let a = html.range(of: start),
              let b = html.range(of: end, range: a.upperBound..<html.endIndex) else { return [] }
        let block = String(html[a.upperBound..<b.lowerBound])
        var out: [Headline] = []
        for m in matches("<article([^>]*)>(.*?)</article>", in: block) where out.count < limit {
            let attrs = m[1], body = m[2]
            let title = text(first("<h3[^>]*>(.*?)</h3>", in: body))
            guard !title.isEmpty else { continue }
            out.append(Headline(id: first("\\bid=\"([^\"]*)\"", in: attrs),
                                tag: text(first("<span class=\"tag\">(.*?)</span>", in: body)),
                                title: title))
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

    private static func matches(_ pattern: String, in s: String) -> [[String]] {
        guard let re = try? NSRegularExpression(pattern: pattern, options: [.dotMatchesLineSeparators]) else { return [] }
        let ns = s as NSString
        return re.matches(in: s, range: NSRange(location: 0, length: ns.length)).map { r in
            (0..<r.numberOfRanges).map { i in
                let g = r.range(at: i)
                return g.location == NSNotFound ? "" : ns.substring(with: g)
            }
        }
    }

    private static func first(_ pattern: String, in s: String) -> String {
        matches(pattern, in: s).first.map { $0.count > 1 ? $0[1] : "" } ?? ""
    }
}
