import Foundation

#if targetEnvironment(macCatalyst)
/// On the Mac there is no Apple Watch pairing (WatchConnectivity is iPhone-only), so the Mac build gets the same calls doing nothing.
final class WatchLink {
    static let shared = WatchLink()
    func start() {}
    func radio(_ state: [String: Any]?) {}
    func racia(_ json: String) {}
    func day(_ json: String) {}
}
#else
import WatchConnectivity

/// The phone's end of the Apple Watch app (VaibvetWatch/Remote.swift): the radio remote, Рація and the day.
/// PurrPlugin.radio hands over what is on air, PurrPlugin.raciaWatch the walkie-talkie's snapshot (friends, last words, phrases),
/// PurrPlugin.watchDay the day's snapshot from vendor/hodynnyk.js (today's chores, Котобанк, the station for this time of day).
/// The watch gets all three in one application context (the latest one wins, and it waits for the watch if the watch is asleep).
/// The watch's "toggle", "next" and "prev" go to the page the same way the Dynamic Island's buttons do; its Рація phrases go
/// to index.html, which hands them to racia.html. Nothing here leaves the phone–watch pair; racia.html sends phrases as before.
final class WatchLink: NSObject, WCSessionDelegate {
    static let shared = WatchLink()
    private var last: [String: Any] = ["on": false]
    private var racia = ""   // racia.html's snapshot, JSON
    private var day = ""     // vendor/hodynnyk.js's snapshot, JSON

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

    /// Рація's snapshot, as JSON text from racia.html (via index.html and PurrPlugin.raciaWatch).
    func racia(_ json: String) {
        DispatchQueue.main.async {
            guard json != self.racia else { return }
            self.racia = json
            self.push()
        }
    }

    /// The day's snapshot, as JSON text from vendor/hodynnyk.js (via PurrPlugin.watchDay).
    func day(_ json: String) {
        DispatchQueue.main.async {
            guard json != self.day else { return }
            self.day = json
            self.push()
        }
    }

    private func push() {
        let s = WCSession.default
        guard WCSession.isSupported(), s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { return }
        try? s.updateApplicationContext(["radio": last, "racia": racia, "day": day, "t": Date().timeIntervalSince1970])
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
            if let cmd = message["racia"] as? String, ["say", "read", "sync"].contains(cmd) {
                // Рація: index.html wakes racia.html (it listens out of sight) and hands it the phrase
                var d: [String: Any] = ["cmd": cmd]
                if let to = message["to"] as? String { d["to"] = to }
                if let p = message["p"] as? Int { d["p"] = p }
                PurrPlugin.shared?.notifyListeners("racia", data: d)
                if cmd == "sync" { self.push() }
            }
            if let cmd = message["day"] as? String, ["done", "bonus", "tune", "sync"].contains(cmd) {
                // the day: vendor/hodynnyk.js marks the chore done, collects the bonus or tunes the radio, then sends a fresh snapshot
                var d: [String: Any] = ["cmd": cmd]
                if let id = message["id"] as? Int { d["id"] = id }
                if let part = message["part"] as? Double { d["part"] = part }
                if let st = message["s"] as? String { d["s"] = st }
                PurrPlugin.shared?.notifyListeners("watchday", data: d)
                if cmd == "sync" { self.push() }
            }
            if let cmd = message["cmd"] as? String, ["toggle", "next", "prev", "play", "pause"].contains(cmd) {
                PurrPlugin.radioCommand(cmd)
            }
            replyHandler(["ok": true])   // the new state follows as a context, once the page has pressed its button
        }
    }
}
#endif
