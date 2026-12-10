import Foundation
import WatchConnectivity
import WatchKit

/// The radio remote: the phone (App/WatchLink.swift) sends what is on air as an application context,
/// and the watch sends back "toggle", "next" or "prev". The page presses its own button, so the radio,
/// the Dynamic Island and the watch stay in step. Nothing leaves the phone–watch pair.
final class Remote: NSObject, ObservableObject, WCSessionDelegate {
    static let shared = Remote()

    @Published var on = false            // the phone's radio has a station (playing or paused)
    @Published var playing = false
    @Published var freq = ""
    @Published var name = ""
    @Published var show = ""
    @Published var detail = ""
    @Published var color = "#ff5d47"
    @Published var reachable = false
    @Published var asleep = false        // the phone answered, but its page is not running

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// Рація: the phone's snapshot of racia.html, decoded.
    @Published var racia: RaciaSnap?
    /// The phone has said nothing about Рація yet (first launch, or the phone's app is closed).
    @Published var raciaAsleep = false

    /// "say" (to, p), "read" (to) or "sync": the phone hands it to racia.html, and a fresh snapshot comes back as a context.
    func racia(_ cmd: String, to: String? = nil, p: Int? = nil) {
        let s = WCSession.default
        guard s.activationState == .activated, s.isReachable else { reachable = false; return }
        var m: [String: Any] = ["racia": cmd]
        if let to { m["to"] = to }
        if let p { m["p"] = p }
        s.sendMessage(m, replyHandler: { [weak self] reply in
            if reply["asleep"] as? Bool == true { DispatchQueue.main.async { self?.raciaAsleep = true } }
        }, errorHandler: { [weak self] _ in DispatchQueue.main.async { self?.reachable = WCSession.default.isReachable } })
    }

    func send(_ cmd: String) {
        let s = WCSession.default
        guard s.activationState == .activated, s.isReachable else { reachable = false; return }
        if cmd == "toggle", on { playing.toggle() }   // answer the finger at once; the phone's reply corrects it
        s.sendMessage(["cmd": cmd], replyHandler: { [weak self] reply in if reply["on"] != nil { self?.apply(reply) } },
                      errorHandler: { [weak self] _ in DispatchQueue.main.async { self?.reachable = WCSession.default.isReachable } })
    }

    private func apply(_ d: [String: Any]) {
        DispatchQueue.main.async {
            self.asleep = d["asleep"] as? Bool ?? false
            self.on = d["on"] as? Bool ?? false
            self.playing = self.on && (d["playing"] as? Bool ?? false)
            self.freq = d["freq"] as? String ?? ""
            self.name = d["name"] as? String ?? ""
            self.show = d["show"] as? String ?? ""
            self.detail = d["detail"] as? String ?? ""
            self.color = d["color"] as? String ?? "#ff5d47"
        }
    }

    // MARK: WCSessionDelegate

    /// The phone's context: ["radio": what is on air, "racia": racia.html's snapshot as JSON].
    private func context(_ ctx: [String: Any]) {
        if let radio = ctx["radio"] as? [String: Any] { apply(radio) }
        if let json = ctx["racia"] as? String, let data = json.data(using: .utf8), !json.isEmpty {
            let snap = try? JSONDecoder().decode(RaciaSnap.self, from: data)
            DispatchQueue.main.async {
                let before = self.racia?.unreadTotal ?? 0
                self.racia = snap
                self.raciaAsleep = false
                // a new word from a friend: three taps, as on the phone
                if let snap, snap.unreadTotal > before { WKInterfaceDevice.current().play(.notification) }
            }
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        context(session.receivedApplicationContext)
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }

    func session(_ session: WCSession, didReceiveApplicationContext ctx: [String: Any]) { context(ctx) }

    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }
}

/// racia.html's watchSnap(): everything is already in the phone's language.
struct RaciaSnap: Decodable {
    struct Msg: Decodable, Hashable { let me: Bool; let t: Double; let x: String }
    struct Friend: Decodable, Identifiable, Hashable {
        let code: String, name: String, emo: String, st: String, unread: Int
        let msgs: [Msg]
        var id: String { code }
    }
    struct Phrase: Decodable, Identifiable, Hashable { let id: Int; let t: String }
    struct Cat: Decodable, Identifiable, Hashable { let n: String; let ph: [Phrase]; var id: String { n } }

    let code: String?
    let name: String?
    let emo: String?
    let net: Bool?
    let title: String?
    let nobody: String?
    let reqs: Int?
    let listening: Bool?
    let friends: [Friend]?
    let cats: [Cat]?

    var unreadTotal: Int { (friends ?? []).reduce(0) { $0 + $1.unread } }
}
