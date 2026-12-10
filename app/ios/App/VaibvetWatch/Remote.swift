import Foundation
import WatchConnectivity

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

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        apply(session.receivedApplicationContext)
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }

    func session(_ session: WCSession, didReceiveApplicationContext ctx: [String: Any]) { apply(ctx) }

    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.reachable = session.isReachable }
    }
}
