#if canImport(ActivityKit) && !targetEnvironment(macCatalyst)
import ActivityKit
#endif
import AppIntents
import AVFoundation
import Capacitor
import CoreHaptics
import UIKit
import UniformTypeIdentifiers
import WidgetKit

/// The same API as the Android Purr plugin: play({pattern, intensity}), stop(), tick({kind}).
/// A cat purrs at about 25 Hz with a breathing rhythm, a dog thumps its tail, a rat chatters its teeth.
@objc(PurrPlugin)
public class PurrPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PurrPlugin"
    public let jsName = "Purr"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "play", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "tick", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "awake", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "audioMode", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "island", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "racia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "radio", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "koto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "raciaWatch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "watchDay", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widgetFeed", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "torch", returnType: CAPPluginReturnPromise)
    ]

    /// The island's radio buttons (RadioToggle, RadioNext) reach the page through the plugin that is alive now.
    static weak var shared: PurrPlugin?
    override public func load() { PurrPlugin.shared = self }

    /// Tell the page to press its own radio button: "toggle" or "next". index.html listens with Purr.addListener("radio", …).
    static func radioCommand(_ cmd: String) {
        DispatchQueue.main.async { PurrPlugin.shared?.notifyListeners("radio", data: ["cmd": cmd]) }
    }

    private var engine: CHHapticEngine?
    private var player: CHHapticAdvancedPatternPlayer?

    private var supportsHaptics: Bool {
        CHHapticEngine.capabilitiesForHardware().supportsHaptics
    }

    private func startEngine() throws -> CHHapticEngine {
        if let e = engine { try e.start(); return e }
        let e = try CHHapticEngine()
        e.isAutoShutdownEnabled = true
        e.resetHandler = { [weak self] in try? self?.engine?.start() }
        try e.start()
        engine = e
        return e
    }

    private func transient(_ t: TimeInterval, _ intensity: Float, _ sharpness: Float) -> CHHapticEvent {
        CHHapticEvent(eventType: .hapticTransient, parameters: [
            CHHapticEventParameter(parameterID: .hapticIntensity, value: intensity),
            CHHapticEventParameter(parameterID: .hapticSharpness, value: sharpness)
        ], relativeTime: t)
    }

    /// One loop of the pattern and its length in seconds.
    private func events(for pattern: String, intensity: Float) -> ([CHHapticEvent], TimeInterval) {
        switch pattern {
        case "dog":
            return ([transient(0, intensity, 0.5)], 0.30)
        case "rat":
            let v = intensity * 0.55
            return ([transient(0, v, 0.9), transient(0.03, v, 0.9), transient(0.06, v, 0.9)], 0.27)
        default:
            // 25 Hz pulses: 18 on the out-breath, 12 softer ones on the in-breath (about 1.2 s per cycle).
            var list: [CHHapticEvent] = []
            for i in 0..<30 {
                let breath: Float = i < 18 ? 1.0 : 0.55
                list.append(transient(Double(i) * 0.04, intensity * breath, 0.15))
            }
            return (list, 1.2)
        }
    }

    @objc func play(_ call: CAPPluginCall) {
        guard supportsHaptics else { call.resolve(); return }
        let pattern = call.getString("pattern") ?? "cat"
        let intensity = Float(max(0.05, min(1.0, call.getDouble("intensity") ?? 0.5)))
        DispatchQueue.main.async {
            do {
                let e = try self.startEngine()
                try? self.player?.stop(atTime: CHHapticTimeImmediate)
                let (list, length) = self.events(for: pattern, intensity: intensity)
                let p = try e.makeAdvancedPlayer(with: CHHapticPattern(events: list, parameters: []))
                p.loopEnabled = true
                p.loopEnd = length
                try p.start(atTime: CHHapticTimeImmediate)
                self.player = p
            } catch {}
            call.resolve()
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            try? self.player?.stop(atTime: CHHapticTimeImmediate)
            self.player = nil
            call.resolve()
        }
    }

    /// Keep the screen on while the radio plays, so the iPad doesn't lock itself mid-broadcast.
    @objc func awake(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async {
            UIApplication.shared.isIdleTimerDisabled = on
            call.resolve()
        }
    }

    /// The microphone needs the session to record as well as play (Цифрова дудка); "play" goes back to radio mode.
    /// "radio" / "radioOff": while a station plays the app owns the sound like any radio app, so iOS sends it the
    /// lock screen and island buttons (pause, next, previous). A mixable session never gets them.
    @objc func audioMode(_ call: CAPPluginCall) {
        let mode = call.getString("mode") ?? "play"
        DispatchQueue.main.async {
            if mode == "radio" || mode == "radioOff" {
                SceneDelegate.radio = mode == "radio"
            } else {
                SceneDelegate.recording = mode == "record"
            }
            SceneDelegate.audioOn()
            call.resolve()
        }
    }

    /// A short tap: "tick" (selection), "light", "click", "soft", "rigid", "heavy",
    /// "success", "warning" (system feel, two taps), "error" and "hammer" (two blows) and "message" (three taps: Рація only).
    @objc func tick(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "tick"
        DispatchQueue.main.async {
            switch kind {
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "click": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            case "light": UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "soft": UIImpactFeedbackGenerator(style: .soft).impactOccurred()
            case "rigid": UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "error":   // the system error is three taps, and three taps belong to Рація: two firm ones instead
                let g = UIImpactFeedbackGenerator(style: .rigid)
                g.impactOccurred(intensity: 1.0)
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.10) { g.impactOccurred(intensity: 1.0) }
            case "hammer":
                let g = UIImpactFeedbackGenerator(style: .heavy)
                g.impactOccurred(intensity: 0.6)
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.16) { g.impactOccurred(intensity: 1.0) }
            case "message":  // three equal taps: a new message in a Рація chat, and nothing else
                let g = UIImpactFeedbackGenerator(style: .rigid)
                g.impactOccurred(intensity: 0.8)
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.13) { g.impactOccurred(intensity: 0.8) }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.26) { g.impactOccurred(intensity: 0.8) }
            default: UISelectionFeedbackGenerator().selectionChanged()
            }
            call.resolve()
        }
    }
    /// A gentle torch: torch({level: 0…1}); 0 turns it off. Returns {ok, has} so the page knows whether this model has one.
    /// No camera permission is needed for the torch, and nothing is captured.
    @objc func torch(_ call: CAPPluginCall) {
        let level = Float(call.getDouble("level") ?? 0)
        DispatchQueue.main.async {
            guard let d = AVCaptureDevice.default(for: .video), d.hasTorch, d.isTorchAvailable else { call.resolve(["ok": false, "has": false]); return }
            do {
                try d.lockForConfiguration()
                if level <= 0.001 { d.torchMode = .off }
                else { try d.setTorchModeOn(level: min(max(level, 0.01), AVCaptureDevice.maxAvailableTorchLevel)) }
                d.unlockForConfiguration()
                call.resolve(["ok": true, "has": true])
            } catch { call.resolve(["ok": false, "has": true]) }
        }
    }
    /// «Верф» in the Dynamic Island and on the Lock Screen: a local Live Activity, started and updated from the game.
    /// island({action: "start"|"update"|"end", ship, stage, pct, icon, until (ms since 1970, 0 = none)}).
    @objc func island(_ call: CAPPluginCall) {
        #if targetEnvironment(macCatalyst)
        // no Live Activities on the Mac
        call.resolve(["ok": false])
        #else
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        let action = call.getString("action") ?? "update"
        let untilMs = call.getDouble("until") ?? 0
        let state = ShipAttributes.ContentState(
            stage: call.getString("stage") ?? "",
            pct: call.getInt("pct") ?? 0,
            icon: call.getString("icon") ?? "⚓",
            until: untilMs > 0 ? Date(timeIntervalSince1970: untilMs / 1000) : nil)
        let ship = call.getString("ship") ?? "Вайбкет-1"
        Task {
            let content = ActivityContent(state: state, staleDate: nil)
            let running = Activity<ShipAttributes>.activities
            if action == "end" {
                for a in running { await a.end(content, dismissalPolicy: .after(Date().addingTimeInterval(90))) }
            } else if let a = running.first {
                await a.update(content)
            } else if ActivityAuthorizationInfo().areActivitiesEnabled {
                _ = try? Activity.request(attributes: ShipAttributes(ship: ship), content: content, pushType: nil)
            }
            call.resolve(["ok": true])
        }
        #endif
    }
    /// «Рація» statuses in the Dynamic Island: racia({action: "start"|"update"|"end", title, me, meLine, friend, friendName, friendLine}).
    /// Mine on the left, a friend's on the right. Local only: it updates while the app is open.
    @objc func racia(_ call: CAPPluginCall) {
        #if targetEnvironment(macCatalyst)
        // no Live Activities on the Mac
        call.resolve(["ok": false])
        #else
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        let action = call.getString("action") ?? "update"
        let state = RaciaAttributes.ContentState(
            me: call.getString("me") ?? "🌼", meLine: call.getString("meLine") ?? "",
            friend: call.getString("friend") ?? "📻", friendName: call.getString("friendName") ?? "",
            friendLine: call.getString("friendLine") ?? "")
        let title = call.getString("title") ?? "Рація"
        Task {
            let content = ActivityContent(state: state, staleDate: nil)
            let running = Activity<RaciaAttributes>.activities
            if action == "end" {
                for a in running { await a.end(content, dismissalPolicy: .immediate) }
            } else if let a = running.first {
                await a.update(content)
            } else if ActivityAuthorizationInfo().areActivitiesEnabled {
                _ = try? Activity.request(attributes: RaciaAttributes(title: title), content: content, pushType: nil)
            }
            call.resolve(["ok": true])
        }
        #endif
    }

    /// Радіо in the Dynamic Island: the station, framed in its lamp's colour.
    /// radio({action: "update"|"end", freq, name, show, detail, color: "#rrggbb", playing}).
    /// index.html sends it whenever the station, the show or the engine's section changes, and "end" when the page goes.
    @objc func radio(_ call: CAPPluginCall) {
        let action = call.getString("action") ?? "update"
        // the Apple Watch remote shows the same station (App/WatchLink.swift)
        WatchLink.shared.radio(action == "end" ? nil : [
            "freq": call.getString("freq") ?? "", "name": call.getString("name") ?? "",
            "show": call.getString("show") ?? "", "detail": call.getString("detail") ?? "",
            "color": call.getString("color") ?? "#ff5d47", "playing": call.getBool("playing") ?? true])
        #if targetEnvironment(macCatalyst)
        // no Live Activities on the Mac
        call.resolve(["ok": false])
        #else
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        let state = RadioAttributes.ContentState(
            freq: call.getString("freq") ?? "", name: call.getString("name") ?? "",
            show: call.getString("show") ?? "", detail: call.getString("detail") ?? "",
            color: call.getString("color") ?? "#ff5d47", color2: call.getString("color2") ?? (call.getString("color") ?? "#ff5d47"),
            playing: call.getBool("playing") ?? true)
        NSLog("[VV radio island] %@ %@ playing=%@ enabled=%@", action, state.freq, state.playing ? "yes" : "no",
              ActivityAuthorizationInfo().areActivitiesEnabled ? "yes" : "no")
        Task {
            let running = Activity<RadioAttributes>.activities
            if action == "end" {
                for a in running { await a.end(nil, dismissalPolicy: .immediate) }
                call.resolve(["ok": true]); return
            }
            // paused for long, the card dims itself even if the page never says "end" (the app was closed)
            let content = ActivityContent(state: state, staleDate: state.playing ? nil : Date().addingTimeInterval(15 * 60))
            if let a = running.first {
                await a.update(content)
            } else if state.playing {
                guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                    NSLog("[VV radio island] Live Activities are off for this app")
                    call.resolve(["ok": false, "error": "disabled"]); return
                }
                do {
                    let a = try Activity.request(attributes: RadioAttributes(brand: "Вайбкет FM"), content: content, pushType: nil)
                    NSLog("[VV radio island] started %@", a.id)
                } catch {
                    NSLog("[VV radio island] request failed: %@", String(describing: error))
                    call.resolve(["ok": false, "error": String(describing: error)]); return
                }
            }
            call.resolve(["ok": true])
        }
        #endif
    }

    /// Рація on Apple Watch: raciaWatch({snap}) — racia.html's snapshot as JSON text, passed to the watch as it is (App/WatchLink.swift).
    @objc func raciaWatch(_ call: CAPPluginCall) {
        WatchLink.shared.racia(call.getString("snap") ?? "")
        call.resolve(["ok": true])
    }

    /// The day on Apple Watch: watchDay({snap}) — vendor/hodynnyk.js's snapshot as JSON text (Справи, Котобанк, the station
    /// for this time of day), already in the phone's language, passed to the watch as it is (App/WatchLink.swift).
    @objc func watchDay(_ call: CAPPluginCall) {
        WatchLink.shared.day(call.getString("snap") ?? "")
        call.resolve(["ok": true])
    }

    /// The «Газета», «Лонгріди» and «Читалка» widgets (VaibvetWidgets/Novyny.swift): widgetFeed({snap}) from
    /// vendor/vidzhet.js, the paper's fresh news, the long texts and the book's new scenes, already in the reader's
    /// language. A snapshot may carry only some parts (komediia.html sends just the book), so the parts are merged
    /// into what the App Group already holds; the widgets redraw at once.
    @objc func widgetFeed(_ call: CAPPluginCall) {
        guard let snap = call.getString("snap"), let data = snap.data(using: .utf8), data.count < 200_000,
              let part = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let defaults = UserDefaults(suiteName: "group.ua.pp.minvaibvet.watch") else {
            call.resolve(["ok": false]); return
        }
        var all = defaults.data(forKey: "feed").flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [String: Any] } ?? [:]
        for (k, v) in part { all[k] = v }
        guard let merged = try? JSONSerialization.data(withJSONObject: all) else { call.resolve(["ok": false]); return }
        defaults.set(merged, forKey: "feed")
        for kind in ["NovynyWidget", "LonhrydyWidget", "KomediiaWidget", "KalendarWidget"] { WidgetCenter.shared.reloadTimelines(ofKind: kind) }
        call.resolve(["ok": true])
    }

    /// Котобанк in the Dynamic Island: a transfer came, or the ledger arrived from a paired device.
    /// koto({icon, title, line, amount}). The island opens for a moment (with a sound) and the card stays
    /// on the Lock Screen for a quarter of an hour.
    @objc func koto(_ call: CAPPluginCall) {
        #if targetEnvironment(macCatalyst)
        // no Live Activities on the Mac
        call.resolve(["ok": false])
        #else
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        let state = KotoAttributes.ContentState(
            icon: call.getString("icon") ?? "🐾", title: call.getString("title") ?? "",
            line: call.getString("line") ?? "", amount: call.getString("amount") ?? "")
        let bank = call.getString("bank") ?? "Котобанк"
        Task {
            let until = Date().addingTimeInterval(15 * 60)
            let content = ActivityContent(state: state, staleDate: until)
            let alert = AlertConfiguration(title: LocalizedStringResource(String.LocalizationValue(state.title)),
                                           body: LocalizedStringResource(String.LocalizationValue(state.line)), sound: .default)
            if let a = Activity<KotoAttributes>.activities.first {
                await a.update(content, alertConfiguration: alert)
            } else if ActivityAuthorizationInfo().areActivitiesEnabled {
                _ = try? Activity.request(attributes: KotoAttributes(bank: bank), content: content, pushType: nil)
            }
            call.resolve(["ok": true])
            // let go of the island after a minute; the Lock Screen keeps the card until `until`
            try? await Task.sleep(nanoseconds: 60 * 1_000_000_000)
            for a in Activity<KotoAttributes>.activities where a.content.state == state {
                await a.end(content, dismissalPolicy: .after(until))
            }
        }
        #endif
    }

    /// A Live Activity left over from a run that ended without saying goodbye (the app was swiped away).
    static func endLeftovers() {
        #if targetEnvironment(macCatalyst)
        // no Live Activities on the Mac
        return
        #else
        guard #available(iOS 16.2, *) else { return }
        Task {
            for a in Activity<RadioAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            for a in Activity<KotoAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
        }
        #endif
    }
}

// Live Activities (Dynamic Island, Lock Screen) exist only on iPhone; the Mac build leaves these types out.
#if !targetEnvironment(macCatalyst)
/// The same type lives in VaibvetWidgets/ShipIsland.swift: the system matches the two by name.
@available(iOS 16.1, *)
struct RadioAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var freq: String
        var name: String
        var show: String
        var detail: String
        var color: String
        var color2: String
        var playing: Bool
    }
    var brand: String
}

/// The same type lives in VaibvetWidgets/ShipIsland.swift: the system matches the two by name.
@available(iOS 16.1, *)
struct KotoAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var icon: String
        var title: String
        var line: String
        var amount: String
    }
    var bank: String
}

/// The island's radio buttons. The widget extension has twins with the same names; the system runs this copy, in the app,
/// which hands the press to the page: the page presses its own button, so the radio, the card and the island stay in step.
@available(iOS 17.0, *)
struct RadioToggle: LiveActivityIntent {
    static var title: LocalizedStringResource = "Радіо: грати або пауза"
    init() {}
    func perform() async throws -> some IntentResult { PurrPlugin.radioCommand("toggle"); return .result() }
}

@available(iOS 17.0, *)
struct RadioNext: LiveActivityIntent {
    static var title: LocalizedStringResource = "Радіо: наступна станція"
    init() {}
    func perform() async throws -> some IntentResult { PurrPlugin.radioCommand("next"); return .result() }
}

/// The same type lives in VaibvetWidgets/ShipIsland.swift: the system matches the two by name.
@available(iOS 16.1, *)
struct RaciaAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var me: String
        var meLine: String
        var friend: String
        var friendName: String
        var friendLine: String
    }
    var title: String
}

/// The same type lives in VaibvetWidgets/ShipIsland.swift: the system matches the two by name.
@available(iOS 16.1, *)
struct ShipAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var stage: String
        var pct: Int
        var icon: String
        var until: Date?
    }
    var ship: String
}
#endif


/// Lets the listener pick a coloured app icon (Конструктор → Іконка застосунку).
/// The icons are AppIcon-<name> in Assets.xcassets; "efir" is the original one.
@objc(AppIconPlugin)
public class AppIconPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AppIconPlugin"
    public let jsName = "AppIcon"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]
    static let names = ["zona", "nich", "burshtyn", "okop", "ukr", "mono", "svitanok"]

    @objc func get(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let cur = UIApplication.shared.alternateIconName ?? ""
            let name = cur.hasPrefix("AppIcon-") ? String(cur.dropFirst(8)) : "efir"
            call.resolve(["name": name, "supported": UIApplication.shared.supportsAlternateIcons])
        }
    }

    @objc func set(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? "efir"
        if name != "efir" && !AppIconPlugin.names.contains(name) {
            call.reject("Unknown icon")
            return
        }
        DispatchQueue.main.async {
            guard UIApplication.shared.supportsAlternateIcons else {
                call.reject("Alternate icons are not supported")
                return
            }
            UIApplication.shared.setAlternateIconName(name == "efir" ? nil : "AppIcon-" + name) { error in
                if let error = error { call.reject(error.localizedDescription) } else { call.resolve(["name": name]) }
            }
        }
    }
}


/// Стіл sync through the listener's own iCloud Drive. The app never sees the passphrase or plain data here:
/// Стіл encrypts on the device and only hands over ciphertext. The file is picked once (Files app), then
/// remembered as a security-scoped bookmark and read/written with file coordination, so iCloud keeps it in step.
@objc(SyncFilePlugin)
public class SyncFilePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    public let identifier = "SyncFilePlugin"
    public let jsName = "SyncFile"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "write", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlink", returnType: CAPPluginReturnPromise)
    ]
    static let key = "vv-sync-bookmark"
    private var pending: CAPPluginCall?

    private func linkedURL() -> URL? {
        guard let data = UserDefaults.standard.data(forKey: SyncFilePlugin.key) else { return nil }
        var stale = false
        guard let url = try? URL(resolvingBookmarkData: data, options: [], relativeTo: nil, bookmarkDataIsStale: &stale) else { return nil }
        if stale {
            let ok = url.startAccessingSecurityScopedResource()
            if let fresh = try? url.bookmarkData() { UserDefaults.standard.set(fresh, forKey: SyncFilePlugin.key) }
            if ok { url.stopAccessingSecurityScopedResource() }
        }
        return url
    }

    @objc func status(_ call: CAPPluginCall) {
        if let u = linkedURL() {
            call.resolve(["linked": true, "name": u.lastPathComponent, "folder": u.deletingLastPathComponent().lastPathComponent])
        } else {
            call.resolve(["linked": false])
        }
    }

    /// create: true saves a new file (with `data`) where the listener chooses, e.g. iCloud Drive → Вайбкет.
    /// create: false opens an existing one made on another device.
    @objc func pick(_ call: CAPPluginCall) {
        let create = call.getBool("create") ?? false
        let content = call.getString("data") ?? ""
        DispatchQueue.main.async {
            let picker: UIDocumentPickerViewController
            if create {
                let tmp = FileManager.default.temporaryDirectory.appendingPathComponent("stil.vvsync")
                do { try Data(content.utf8).write(to: tmp, options: .atomic) } catch { call.reject("Could not prepare the file"); return }
                picker = UIDocumentPickerViewController(forExporting: [tmp], asCopy: false)
            } else {
                picker = UIDocumentPickerViewController(forOpeningContentTypes: [UTType.item], asCopy: false)
            }
            picker.delegate = self
            self.pending = call
            self.bridge?.viewController?.present(picker, animated: true)
        }
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let call = pending, let url = urls.first else { return }
        pending = nil
        let ok = url.startAccessingSecurityScopedResource()
        defer { if ok { url.stopAccessingSecurityScopedResource() } }
        do {
            let bm = try url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil)
            UserDefaults.standard.set(bm, forKey: SyncFilePlugin.key)
            call.resolve(["linked": true, "name": url.lastPathComponent, "folder": url.deletingLastPathComponent().lastPathComponent])
        } catch {
            call.reject("Could not remember the file: \(error.localizedDescription)")
        }
    }

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        pending?.reject("cancelled")
        pending = nil
    }

    @objc func read(_ call: CAPPluginCall) {
        guard let url = linkedURL() else { call.reject("not linked"); return }
        DispatchQueue.global(qos: .userInitiated).async {
            let ok = url.startAccessingSecurityScopedResource()
            defer { if ok { url.stopAccessingSecurityScopedResource() } }
            try? FileManager.default.startDownloadingUbiquitousItem(at: url)
            var err: NSError?
            var text: String?
            NSFileCoordinator(filePresenter: nil).coordinate(readingItemAt: url, options: [], error: &err) { u in
                text = try? String(contentsOf: u, encoding: .utf8)
            }
            if let t = text { call.resolve(["data": t]) } else { call.reject(err?.localizedDescription ?? "The file could not be read") }
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let url = linkedURL() else { call.reject("not linked"); return }
        let data = Data((call.getString("data") ?? "").utf8)
        DispatchQueue.global(qos: .userInitiated).async {
            let ok = url.startAccessingSecurityScopedResource()
            defer { if ok { url.stopAccessingSecurityScopedResource() } }
            var err: NSError?
            var wErr: Error?
            NSFileCoordinator(filePresenter: nil).coordinate(writingItemAt: url, options: .forReplacing, error: &err) { u in
                do { try data.write(to: u, options: .atomic) } catch { wErr = error }
            }
            if let e = err { call.reject(e.localizedDescription) }
            else if let e = wErr { call.reject(e.localizedDescription) }
            else { call.resolve() }
        }
    }

    @objc func unlink(_ call: CAPPluginCall) {
        UserDefaults.standard.removeObject(forKey: SyncFilePlugin.key)
        call.resolve()
    }
}
