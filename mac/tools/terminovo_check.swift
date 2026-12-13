// CI check: does Terminovo.parse find the «Терміново» items in the real index.html?
// cp mac/tools/terminovo_check.swift /tmp/tc/main.swift && swiftc mac/Island/Terminovo.swift /tmp/tc/main.swift -o /tmp/tc/check && /tmp/tc/check index.html
import Foundation

let path = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "index.html"
guard let html = try? String(contentsOfFile: path, encoding: .utf8) else { print("cannot read \(path)"); exit(1) }
let items = Terminovo.parse(html)
for h in items { print("#\(h.id) [\(h.tag)] \(h.title)") }
assert(Terminovo.text("A &amp; B &#1046; &#x416; <b>c</b>") == "A & B Ж Ж c")
if items.isEmpty { print("no headlines found"); exit(1) }
print("ok: \(items.count) headlines")
