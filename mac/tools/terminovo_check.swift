// CI check: does Terminovo.parse find the «Терміново» items in the real index.html?
// cp mac/tools/terminovo_check.swift /tmp/tc/main.swift && swiftc mac/Island/Terminovo.swift /tmp/tc/main.swift -o /tmp/tc/check && /tmp/tc/check index.html
import Foundation

let path = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "index.html"
guard let html = try? String(contentsOfFile: path, encoding: .utf8) else { print("cannot read \(path)"); exit(1) }
let items = Terminovo.parse(html)
for h in items { print("#\(h.id) [\(h.tag)] \(h.title)") }
assert(Terminovo.text("A &amp; B &#1046; &#x416; <b>c</b>") == "A & B Ж Ж c")
if items.isEmpty { print("no headlines found"); exit(1) }
let visnyk = Terminovo.parse(html, from: "<!--ГАЗЕТА:ВІСНИК-->", to: "<!--/ГАЗЕТА:ВІСНИК-->", limit: 12)
let long = Terminovo.parse(html, from: "<!--ЛОНГРІДИ-->", to: "<!--/ЛОНГРІДИ-->", limit: 12)
let col = KolonkaText.parse(html)
print("Вісник \(visnyk.count), Лонгріди \(long.count) (з посиланнями \(long.filter { !$0.href.isEmpty }.count)), Колонка \(col.count)")
if visnyk.isEmpty || long.isEmpty || col.isEmpty { print("a rubric or the column is missing"); exit(1) }
print("ok: \(items.count) headlines")
