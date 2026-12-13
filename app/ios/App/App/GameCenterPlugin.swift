import Capacitor
import GameKit
import UIKit

/// Game Center: every level earned on the «Досягнення» page (vendor/dosiah.js) is also an achievement in Game Center,
/// with the ID vv.<achievement>.<level>, for example vv.radio.1 (see app/gamecenter/achievements.json).
///
/// report({ids}) marks those achievements as earned, without Game Center's own banner (the page already shows its toast).
/// show() opens the Game Center achievements list, or Apple's sign-in screen if the player is not signed in yet.
/// Sign-in starts only when the page first calls report() or show(). Game Center's own "welcome back" banner takes the sound
/// from the radio (the station goes mute and WebKit tells the page to pause), so the page calls report() only while no station
/// plays (vendor/dosiah.js), and show() only on the listener's own tap. Starting sign-in at launch (build 4) put the banner
/// right on top of the first «Увімкнути звук». If sign-in needs the player's input, the sign-in screen waits for show().
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "report", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise)
    ]

    private var started = false
    private var answered = false
    private var signIn: UIViewController?
    private var waiting: [() -> Void] = []

    /// Runs `then` on the main thread once Game Center has answered whether the player is signed in.
    private func whenKnown(_ then: @escaping () -> Void) {
        // [weak self] here too: a strong capture in this outer closure would make the inner [weak self] below meaningless
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            if GKLocalPlayer.local.isAuthenticated || self.answered { then(); return }
            self.waiting.append(then)
            if self.started { return }
            self.started = true
            GKLocalPlayer.local.authenticateHandler = { [weak self] vc, _ in
                DispatchQueue.main.async {
                    guard let self else { return }
                    self.answered = true
                    self.signIn = GKLocalPlayer.local.isAuthenticated ? nil : vc
                    if GKLocalPlayer.local.isAuthenticated { self.notifyListeners("signedIn", data: [:]) }
                    // the banner may have taken the audio session: take it back, and have the page wake its Web Audio
                    for d in [0.5, 2.0, 5.0] {
                        DispatchQueue.main.asyncAfter(deadline: .now() + d) {
                            SceneDelegate.audioOn()
                            PurrPlugin.shared?.notifyListeners("audio", data: ["state": "after game center"])
                        }
                    }
                    let w = self.waiting
                    self.waiting = []
                    w.forEach { $0() }
                }
            }
        }
    }

    @objc func report(_ call: CAPPluginCall) {
        let ids = Array((call.getArray("ids", String.self) ?? []).filter { !$0.isEmpty && $0.count <= 100 }.prefix(100))
        whenKnown {
            guard GKLocalPlayer.local.isAuthenticated else { call.resolve(["ok": false, "signedIn": false]); return }
            if ids.isEmpty { call.resolve(["ok": true, "signedIn": true]); return }
            let list = ids.map { id -> GKAchievement in
                let a = GKAchievement(identifier: id)
                a.percentComplete = 100
                a.showsCompletionBanner = false
                return a
            }
            GKAchievement.report(list) { error in
                call.resolve(["ok": error == nil, "signedIn": true, "error": error?.localizedDescription ?? ""])
            }
        }
    }

    @objc func show(_ call: CAPPluginCall) {
        whenKnown {
            guard let top = self.bridge?.viewController else { call.resolve(["shown": false]); return }
            if GKLocalPlayer.local.isAuthenticated {
                let vc = GKGameCenterViewController(state: .achievements)
                vc.gameCenterDelegate = self
                top.present(vc, animated: true)
                call.resolve(["shown": true])
            } else if let s = self.signIn {
                top.present(s, animated: true)
                call.resolve(["shown": true, "signIn": true])
            } else {
                // Game Center is switched off or restricted on this device (Settings → Game Center)
                call.resolve(["shown": false])
            }
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
