import AppKit
import CommonCrypto
import CryptoKit
import SwiftUI

/// The tasks of «Стіл», in the island. They live in the same shape as on the site (the `tasks` list:
/// id, t, col 0/1/2, due, tag) and, once you connect it, sync through the same end-to-end encrypted file
/// in iCloud Drive (stil.vvsync): PBKDF2-SHA256 → AES-256-GCM, the passphrase is never stored, only
/// the derived key, in this Mac's keychain. Only ciphertext touches the file. Merge is the site's:
/// per stored item the newer change wins; the island only ever changes the `tasks` item.
@MainActor
final class Tasks: ObservableObject {
    /// One task as the site keeps it. Fields the island doesn't know stay as they were.
    struct Item: Identifiable {
        var raw: [String: Any]
        var id: String { raw["id"] as? String ?? "" }
        var text: String { raw["t"] as? String ?? "" }
        var col: Int { raw["col"] as? Int ?? 0 }
        var due: String { raw["due"] as? String ?? "" }
        var tag: String { raw["tag"] as? String ?? "" }
        var done: Bool { col == 2 }
    }

    @Published private(set) var items: [Item] = []
    @Published private(set) var status = ""
    @Published private(set) var connected = false
    @Published private(set) var fileName = ""

    private var ts: Double              // when `tasks` last changed here, ms since 1970, like Date.now()
    private var key: SymmetricKey?
    private var panel: FloatPanel?
    private var timer: Timer?
    private var pushSoon: Task<Void, Never>?
    private var busy = false

    nonisolated private static let aad = Data("vaibvet-stil-sync/1".utf8)
    nonisolated private static let keychainService = "ua.pp.minvaibvet.stil-sync"

    init() {
        let d = UserDefaults.standard
        ts = d.double(forKey: "vv-stil-tasks-ts")
        if let s = d.string(forKey: "vv-stil-tasks") { items = Self.decode(s) }
        fileName = d.string(forKey: "vv-stil-file") ?? ""
    }

    var open: [Item] {
        items.filter { !$0.done }.sorted { a, b in
            if a.due.isEmpty != b.due.isEmpty { return !a.due.isEmpty }
            return a.due < b.due
        }
    }
    var dueToday: Int { open.filter { !$0.due.isEmpty && $0.due <= Self.today() }.count }
    var shown: Bool { panel?.isVisible ?? false }

    func start() {
        if UserDefaults.standard.data(forKey: "vv-stil-bookmark") != nil, let k = Self.keychainKey() {
            key = k
            connected = true
            sync()
        }
        timer = Timer.scheduledTimer(withTimeInterval: 90, repeats: true) { [weak self] _ in Task { @MainActor in self?.sync() } }
    }

    func toggle() { shown ? panel?.orderOut(nil) : openPanel() }

    func openPanel() {
        if panel == nil {
            let host = NSHostingView(rootView: TasksView(tasks: self))
            panel = FloatPanel.make(size: NSSize(width: 360, height: 460), min: NSSize(width: 300, height: 300),
                                    autosave: "vv-tasks", content: host)
        }
        panel?.show()
        sync()
    }

    // MARK: editing

    func add(_ text: String) {
        let t = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !t.isEmpty else { return }
        items.append(Item(raw: ["id": Self.uid(), "t": t, "col": 0, "due": Self.today(), "tag": ""]))
        changed()
    }

    func finish(_ id: String) {
        guard let i = items.firstIndex(where: { $0.id == id }) else { return }
        items[i].raw["col"] = 2
        changed()
    }

    func reopen(_ id: String) {
        guard let i = items.firstIndex(where: { $0.id == id }) else { return }
        items[i].raw["col"] = 0
        changed()
    }

    private func changed() {
        ts = Date().timeIntervalSince1970 * 1000
        saveLocal()
        pushSoon?.cancel()
        pushSoon = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 3_000_000_000)
            guard !Task.isCancelled else { return }
            self?.sync()
        }
    }

    private func saveLocal() {
        UserDefaults.standard.set(Self.encode(items), forKey: "vv-stil-tasks")
        UserDefaults.standard.set(ts, forKey: "vv-stil-tasks-ts")
    }

    // MARK: connecting

    /// Pick stil.vvsync in iCloud Drive (the file «Стіл» made) and type its passphrase once.
    func connect() {
        NSApp.activate(ignoringOtherApps: true)
        let op = NSOpenPanel()
        op.message = "Обери файл синхронізації Столу (stil.vvsync), зазвичай iCloud Drive › Вайбкет"
        op.prompt = "Підключити"
        op.canChooseDirectories = false
        op.allowsMultipleSelection = false
        let cloud = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/Mobile Documents/com~apple~CloudDocs/Вайбкет", isDirectory: true)
        op.directoryURL = cloud
        guard op.runModal() == .OK, let url = op.url else { return }

        let reading = url.startAccessingSecurityScopedResource()
        defer { if reading { url.stopAccessingSecurityScopedResource() } }
        guard let text = Self.read(url), let box = Self.envelope(text) else {
            status = "Це не файл синхронізації Столу."
            return
        }
        guard let pass = askPassphrase(), !pass.isEmpty else { return }
        status = "Перевіряю фразу…"
        let salt = box.salt, iter = box.iter
        Task { [weak self] in
            let k = await Task.detached { Self.derive(pass, salt: salt, iter: iter) }.value
            guard let self else { return }
            guard let k, (try? Self.open(text, key: k)) != nil else {
                self.status = "Фраза не підходить до цього файлу."
                return
            }
            guard let mark = try? url.bookmarkData(options: .withSecurityScope, includingResourceValuesForKeys: nil, relativeTo: nil) else {
                self.status = "Не вдалося запам'ятати файл."
                return
            }
            UserDefaults.standard.set(mark, forKey: "vv-stil-bookmark")
            UserDefaults.standard.set(url.lastPathComponent, forKey: "vv-stil-file")
            Self.keychainSave(k)
            self.key = k
            self.fileName = url.lastPathComponent
            self.connected = true
            self.merging = true
            self.sync()
        }
    }

    func disconnect() {
        UserDefaults.standard.removeObject(forKey: "vv-stil-bookmark")
        UserDefaults.standard.removeObject(forKey: "vv-stil-file")
        Self.keychainDelete()
        key = nil
        connected = false
        fileName = ""
        status = "Синхронізацію вимкнено. Задачі лишилися на цьому Маці."
    }

    private func askPassphrase() -> String? {
        let a = NSAlert()
        a.messageText = "Фраза-пароль Столу"
        a.informativeText = "Та сама, що на інших пристроях. Вона не зберігається: на цьому Маці лишиться тільки ключ, у Keychain."
        let f = NSSecureTextField(frame: NSRect(x: 0, y: 0, width: 260, height: 24))
        a.accessoryView = f
        a.addButton(withTitle: "Підключити")
        a.addButton(withTitle: "Скасувати")
        a.window.initialFirstResponder = f
        return a.runModal() == .alertFirstButtonReturn ? f.stringValue : nil
    }

    // MARK: syncing

    /// On the first sync after connecting, tasks made here before are added to the ones in the file.
    private var merging = false

    func sync() {
        guard connected, let key, !busy,
              let mark = UserDefaults.standard.data(forKey: "vv-stil-bookmark") else { return }
        var stale = false
        guard let url = try? URL(resolvingBookmarkData: mark, options: .withSecurityScope, relativeTo: nil, bookmarkDataIsStale: &stale) else {
            status = "Файл синхронізації не знайдено. Підключи його ще раз."
            return
        }
        busy = true
        let reading = url.startAccessingSecurityScopedResource()
        defer {
            if reading { url.stopAccessingSecurityScopedResource() }
            busy = false
        }
        if stale, let fresh = try? url.bookmarkData(options: .withSecurityScope, includingResourceValuesForKeys: nil, relativeTo: nil) {
            UserDefaults.standard.set(fresh, forKey: "vv-stil-bookmark")
        }
        guard let text = Self.read(url) else {
            try? FileManager.default.startDownloadingUbiquitousItem(at: url)
            status = "Чекаю, поки iCloud завантажить файл…"
            return
        }
        do {
            guard var plain = try Self.open(text, key: key) else { status = "Файл пошкоджено."; return }
            var data = plain["data"] as? [String: Any] ?? [:]
            var tsAll = plain["ts"] as? [String: Any] ?? [:]
            let remoteTs = (tsAll["tasks"] as? NSNumber)?.doubleValue ?? 0
            let remote = data["tasks"] as? String
            var push = false
            var got = false
            if merging {
                merging = false
                let theirs = remote.map(Self.decode) ?? []
                let ids = Set(theirs.map(\.id))
                let mine = items.filter { !ids.contains($0.id) }
                items = theirs + mine
                if !mine.isEmpty || remote == nil { ts = Date().timeIntervalSince1970 * 1000; push = true }
                else { ts = remoteTs }
                got = !theirs.isEmpty
            } else if let remote, remoteTs > ts {
                items = Self.decode(remote)
                ts = remoteTs
                got = true
            } else if ts > remoteTs || remote == nil {
                push = !items.isEmpty || remote != nil
            }
            saveLocal()
            if push {
                data["tasks"] = Self.encode(items)
                tsAll["tasks"] = ts
                plain["data"] = data
                plain["ts"] = tsAll
                let out = try Self.seal(plain, key: key, kdf: Self.envelope(text)?.kdf ?? [:])
                try Self.write(out, to: url)
            }
            let time = DateFormatter.localizedString(from: Date(), dateStyle: .none, timeStyle: .short)
            status = "Синхронізовано о \(time)" + (got ? " · отримано зі Столу" : "") + (push ? " · надіслано" : "")
        } catch {
            status = "Не вдалося: фраза не підходить до файлу або файл змінено."
        }
    }

    // MARK: file and crypto

    struct Envelope {
        let salt: Data
        let iter: Int
        let kdf: [String: Any]
    }

    nonisolated static func envelope(_ text: String) -> Envelope? {
        guard let obj = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              obj["app"] as? String == "vaibvet-stil-sync",
              let kdf = obj["kdf"] as? [String: Any],
              let s = kdf["salt"] as? String, let salt = Data(base64Encoded: s),
              let iter = (kdf["iter"] as? NSNumber)?.intValue, iter > 0 else { return nil }
        return Envelope(salt: salt, iter: iter, kdf: kdf)
    }

    /// The same key WebCrypto derives on the site: PBKDF2-SHA256 over the NFC passphrase, 32 bytes.
    nonisolated static func derive(_ pass: String, salt: Data, iter: Int) -> SymmetricKey? {
        let pw = Array(pass.precomposedStringWithCanonicalMapping.utf8)
        var out = [UInt8](repeating: 0, count: 32)
        let rc = salt.withUnsafeBytes { s -> Int32 in
            pw.withUnsafeBufferPointer { p -> Int32 in
                p.baseAddress!.withMemoryRebound(to: Int8.self, capacity: pw.count) { pp in
                    CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2), pp, pw.count,
                                         s.bindMemory(to: UInt8.self).baseAddress, salt.count,
                                         CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), UInt32(iter),
                                         &out, out.count)
                }
            }
        }
        return rc == Int32(kCCSuccess) ? SymmetricKey(data: out) : nil
    }

    /// Opens the box. WebCrypto's AES-GCM puts the 16-byte tag at the end of the ciphertext.
    nonisolated static func open(_ text: String, key: SymmetricKey) throws -> [String: Any]? {
        guard let obj = try JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              let ivS = obj["iv"] as? String, let iv = Data(base64Encoded: ivS),
              let ctS = obj["ct"] as? String, let ct = Data(base64Encoded: ctS), ct.count > 16 else { return nil }
        let box = try AES.GCM.SealedBox(nonce: AES.GCM.Nonce(data: iv), ciphertext: ct.dropLast(16), tag: ct.suffix(16))
        let plain = try AES.GCM.open(box, using: key, authenticating: aad)
        return try JSONSerialization.jsonObject(with: plain) as? [String: Any]
    }

    nonisolated static func seal(_ plain: [String: Any], key: SymmetricKey, kdf: [String: Any]) throws -> String {
        let body = try JSONSerialization.data(withJSONObject: plain, options: [.withoutEscapingSlashes])
        let box = try AES.GCM.seal(body, using: key, nonce: AES.GCM.Nonce(), authenticating: aad)
        let iv = box.nonce.withUnsafeBytes { Data($0) }
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let env: [String: Any] = ["app": "vaibvet-stil-sync", "v": 1, "kdf": kdf,
                                  "iv": iv.base64EncodedString(),
                                  "ct": (box.ciphertext + box.tag).base64EncodedString(),
                                  "at": f.string(from: Date())]
        let out = try JSONSerialization.data(withJSONObject: env, options: [.withoutEscapingSlashes])
        return String(decoding: out, as: UTF8.self)
    }

    nonisolated static func read(_ url: URL) -> String? {
        var result: String?
        var err: NSError?
        NSFileCoordinator().coordinate(readingItemAt: url, options: [], error: &err) { u in
            result = try? String(contentsOf: u, encoding: .utf8)
        }
        return result
    }

    nonisolated static func write(_ text: String, to url: URL) throws {
        var err: NSError?
        var failure: Error?
        NSFileCoordinator().coordinate(writingItemAt: url, options: [], error: &err) { u in
            // In place, not atomically: the sandbox lets the app touch this one file, not its folder.
            do { try Data(text.utf8).write(to: u, options: []) } catch { failure = error }
        }
        if let e = err ?? failure { throw e }
    }

    // MARK: helpers

    nonisolated static func decode(_ s: String) -> [Item] {
        guard let arr = try? JSONSerialization.jsonObject(with: Data(s.utf8)) as? [[String: Any]] else { return [] }
        return arr.map { Item(raw: $0) }
    }

    nonisolated static func encode(_ items: [Item]) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: items.map(\.raw), options: [.withoutEscapingSlashes]) else { return "[]" }
        return String(decoding: d, as: UTF8.self)
    }

    /// The site's uid(): time in base 36 and four random characters.
    nonisolated static func uid() -> String {
        let t = String(Int(Date().timeIntervalSince1970 * 1000), radix: 36)
        let chars = Array("abcdefghijklmnopqrstuvwxyz0123456789")
        return t + String((0..<4).map { _ in chars.randomElement()! })
    }

    /// The site's today(): YYYY-MM-DD in local time.
    nonisolated static func today() -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: Date())
        return String(format: "%04d-%02d-%02d", c.year ?? 2026, c.month ?? 1, c.day ?? 1)
    }

    nonisolated static func keychainSave(_ key: SymmetricKey) {
        keychainDelete()
        let data = key.withUnsafeBytes { Data($0) }
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                kSecAttrService as String: keychainService,
                                kSecAttrAccount as String: "key",
                                kSecValueData as String: data]
        SecItemAdd(q as CFDictionary, nil)
    }

    nonisolated static func keychainKey() -> SymmetricKey? {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                kSecAttrService as String: keychainService,
                                kSecAttrAccount as String: "key",
                                kSecReturnData as String: true]
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let d = out as? Data, d.count == 32 else { return nil }
        return SymmetricKey(data: d)
    }

    nonisolated static func keychainDelete() {
        let q: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                kSecAttrService as String: keychainService,
                                kSecAttrAccount as String: "key"]
        SecItemDelete(q as CFDictionary)
    }
}

struct TasksView: View {
    @ObservedObject var tasks: Tasks
    @State private var draft = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("✅ Задачі").font(.system(size: 15, weight: .bold))
                Spacer()
                if tasks.dueToday > 0 {
                    Text("на сьогодні: \(tasks.dueToday)").font(.system(size: 11, weight: .semibold)).foregroundColor(.orange)
                }
            }
            .padding(.top, 22)
            HStack {
                TextField("Нова задача на сьогодні", text: $draft)
                    .textFieldStyle(.roundedBorder)
                    .onSubmit { tasks.add(draft); draft = "" }
                Button("Додати") { tasks.add(draft); draft = "" }.disabled(draft.trimmingCharacters(in: .whitespaces).isEmpty)
            }
            List {
                ForEach(tasks.open) { t in
                    HStack(alignment: .top, spacing: 8) {
                        Button(action: { tasks.finish(t.id) }) {
                            Image(systemName: "circle").font(.system(size: 14))
                        }.buttonStyle(.plain).help("Готово")
                        VStack(alignment: .leading, spacing: 2) {
                            Text(t.text).font(.system(size: 13)).fixedSize(horizontal: false, vertical: true)
                            HStack(spacing: 6) {
                                if !t.due.isEmpty {
                                    Text(t.due).font(.system(size: 10).monospacedDigit())
                                        .foregroundColor(t.due < Tasks.today() ? .red : .secondary)
                                }
                                if !t.tag.isEmpty { Text(t.tag).font(.system(size: 10)).foregroundColor(.secondary) }
                                if t.col == 1 { Text("у роботі").font(.system(size: 10)).foregroundColor(.blue) }
                            }
                        }
                    }
                }
                if tasks.open.isEmpty {
                    Text("Усе зроблено. Мінвайбвет пишається тобою пів хвилини.").font(.system(size: 12)).foregroundColor(.secondary)
                }
            }
            .listStyle(.plain)
            Divider()
            HStack {
                if tasks.connected {
                    Text("🔒 \(tasks.fileName.isEmpty ? "stil.vvsync" : tasks.fileName)").font(.system(size: 11, weight: .medium))
                    Spacer()
                    Button("Синхронізувати") { tasks.sync() }.controlSize(.small)
                    Button("Вимкнути") { tasks.disconnect() }.controlSize(.small)
                } else {
                    Text("Задачі тільки на цьому Маці").font(.system(size: 11)).foregroundColor(.secondary)
                    Spacer()
                    Button("Підключити Стіл (iCloud)") { tasks.connect() }.controlSize(.small)
                }
            }
            if !tasks.status.isEmpty {
                Text(tasks.status).font(.system(size: 10)).foregroundColor(.secondary).lineLimit(2)
            }
        }
        .padding(.horizontal, 14)
        .padding(.bottom, 12)
    }
}
