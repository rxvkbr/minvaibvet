import Foundation
import WatchConnectivity

/// The phone's end of the Apple Watch radio remote (VaibvetWatch/Remote.swift).
/// PurrPlugin.radio hands over what is on air; the watch gets it as an application context (the latest one wins,
/// and it waits for the watch if the watch is asleep). The watch's "toggle", "next" and "prev" go to the page
/// the same way the Dynamic Island's buttons do. Nothing here leaves the phone–watch pair.
final class WatchLink: NSObject, WCSessionDelegate {
    static let shared = WatchLink()
    private var last: [String: Any] = ["on": false]

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// nil when the radio is gone (the page said "end").
    func radio(_ state: [String: Any]?) {
        DispatchQueue.main.async {
            var d = state ?? [:]
            d["on"] = state != nil
            d["t"] = Date().timeIntervalSince1970   // contexts that compare equal are not resent
            self.last = d
            self.push()
        }
    }

    private func push() {
        let s = WCSession.default
        guard WCSession.isSupported(), s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { return }
        try? s.updateApplicationContext(last)
    }

    // MARK: WCSessionDelegate

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { self.push() }
    }

    func sessionDidBecomeInactive(_ session: WCSession) {}

    /// The user switched to another watch: start talking to it.
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) {
        DispatchQueue.main.async {
            guard PurrPlugin.shared != nil else {
                // the app was woken for the watch, but the page with the radio is not running
                replyHandler(["on": false, "asleep": true]); return
            }
            if let cmd = message["cmd"] as? String, ["toggle", "next", "prev", "play", "pause"].contains(cmd) {
                PurrPlugin.radioCommand(cmd)
            }
            replyHandler(["ok": true])   // the new state follows as a context, once the page has pressed its button
        }
    }
}
