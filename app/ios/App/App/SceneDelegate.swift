import AVFoundation
import Capacitor
import UIKit

/// iOS 27 requires apps built with its SDK to use the scene lifecycle.
/// The window and MainViewController come from Main.storyboard (UISceneStoryboardFile in Info.plist);
/// this only forwards opened URLs to Capacitor, as AppDelegate did before.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    /// The radio must keep sounding: put the audio session back to playback every time the app comes to the front,
    /// and after anything that interrupted it (a call, Siri, an alarm). Otherwise Web Audio stays mute after the first interruption.
    /// true while a page listens to the microphone (Цифрова дудка): then the session records and plays.
    static var recording = false
    /// true while a radio station plays: then the session is not mixable, so the app is the "Now Playing" app and
    /// the lock screen / island buttons (pause, next, previous) reach the page's navigator.mediaSession handlers.
    static var radio = false
    static func audioOn() {
        let a = AVAudioSession.sharedInstance()
        if recording {
            try? a.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .defaultToSpeaker, .allowBluetoothA2DP])
        } else if radio {
            try? a.setCategory(.playback, mode: .default, options: [])
        } else {
            try? a.setCategory(.playback, mode: .default, options: [.mixWithOthers])
        }
        try? a.setActive(true)
    }

    func sceneDidBecomeActive(_ scene: UIScene) { SceneDelegate.audioOn() }
    func sceneWillEnterForeground(_ scene: UIScene) { SceneDelegate.audioOn() }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        #if targetEnvironment(macCatalyst)
        // The Mac window: it can shrink to the phone layout and grow to the site's wide-screen sections.
        if let ws = scene as? UIWindowScene {
            ws.title = "Вайбкет FM"
            ws.sizeRestrictions?.minimumSize = CGSize(width: 420, height: 640)
            ws.sizeRestrictions?.maximumSize = CGSize(width: 5000, height: 4000)
            ws.titlebar?.titleVisibility = .hidden
            ws.titlebar?.toolbar = nil
            // The very first launch opens a wide window (the system then keeps whatever size the user gives it).
            if #available(macCatalyst 16.0, *), !UserDefaults.standard.bool(forKey: "vv-mac-sized") {
                UserDefaults.standard.set(true, forKey: "vv-mac-sized")
                let screen = ws.screen.bounds.size
                let size = CGSize(width: min(1280, screen.width - 80), height: min(860, screen.height - 120))
                let origin = CGPoint(x: max(0, (screen.width - size.width) / 2), y: 60)
                ws.requestGeometryUpdate(.Mac(systemFrame: CGRect(origin: origin, size: size))) { _ in }
            }
        }
        #endif
        NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { n in
            let raw = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            if raw == AVAudioSession.InterruptionType.ended.rawValue {
                SceneDelegate.audioOn()
                // and the page brings its Web Audio back at once, instead of waiting for its own retries to catch it
                PurrPlugin.shared?.notifyListeners("audio", data: ["state": "back"])
            }
        }
        NotificationCenter.default.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { _ in
            SceneDelegate.audioOn()
        }
        if let url = connectionOptions.urlContexts.first?.url {
            if url.scheme == "vaibvet" {
                // A widget started the app: wait for the page, then jump.
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.6) { self.open(url) }
            } else {
                _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
            }
        }
        #if DEBUG
        // Simulator check of the radio island without tapping: launch with -vvRadioTest
        // (xcrun simctl launch --console-pty booted ua.pp.minvaibvet -vvRadioTest). The page skips its welcome,
        // switches the sound on and tunes to 88.1 (the simulator needs about 10 s to load the page), so ActivityKit and the island can be watched from the command line.
        if ProcessInfo.processInfo.arguments.contains("-vvRadioTest") {
            let js = "try{localStorage.setItem('vv-welcome','1');document.querySelectorAll('.vvw').forEach(function(e){e.remove();});"
                + "var b=document.getElementById('sound');if(b&&b.getAttribute('aria-pressed')!=='true')b.click();"
                + "setTimeout(function(){var p=document.querySelector('.preset[data-s=\"sumishi\"]');if(p)p.click();},3000);"
                + "console.log('[radio test] sound on');}catch(e){console.log('[radio test] '+e);}"
            DispatchQueue.main.asyncAfter(deadline: .now() + 12) {
                (self.window?.rootViewController as? CAPBridgeViewController)?.webView?.evaluateJavaScript(js, completionHandler: nil)
            }
        }
        #endif
        // Long-press on the app icon started the app: wait for the page, then jump.
        if let item = connectionOptions.shortcutItem {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.6) { self.jump(item.type) }
        }
    }

    /// Long-press on the app icon while the app is running in the background.
    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.jump(shortcutItem.type) }
        completionHandler(true)
    }

    /// Quick actions open Вайбкет Стіл: "ua.pp.minvaibvet.stil-shop" -> stil.html#shop.
    private func jump(_ type: String) {
        let allowed = ["shop", "note", "desk"]
        guard let where_ = type.components(separatedBy: "stil-").last, allowed.contains(where_) else { return }
        let js = "if(/stil\\.html$/.test(location.pathname)){location.hash='';location.hash='\(where_)';}else{location.href='stil.html#\(where_)';}"
        let bridge = window?.rootViewController as? CAPBridgeViewController
        bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        if let url = URLContexts.first?.url {
            if url.scheme == "vaibvet" { DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.open(url) }; return }
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: url, options: [:])
        }
    }

    /// Widgets open "vaibvet://section/<name>": the same sections as the Android widgets.
    private func open(_ url: URL) {
        if url.host == "read" { read(url); return }
        let allowed = ["dron", "hladyty", "prognoz", "gazeta", "kolonka"]
        guard url.host == "section", let section = url.pathComponents.last else { return }
        let bridge = window?.rootViewController as? CAPBridgeViewController
        // The Dynamic Island: the radio card opens the dial, the Котобанк card opens the bank.
        if section == "radio" {
            let js = "if(/(^|\\/)(index\\.html)?$/.test(location.pathname)){var r=document.querySelector('.radio');if(r)r.scrollIntoView({behavior:'smooth',block:'start'});}else{location.href='index.html';}"
            bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
            return
        }
        if section == "kotobank" {
            let js = "if(!/kotobank\\.html$/.test(location.pathname))location.href='kotobank.html';"
            bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
            return
        }
        guard allowed.contains(section) else { return }
        let js = "if(/stil\\.html$/.test(location.pathname)){location.href='index.html#\(section)';}else{location.hash='';location.hash='\(section)';}"
        bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
    }

    /// The «Газета», «Лонгріди» and «Читалка» widgets open "vaibvet://read?u=<page>": an article of the paper (index.html#w=<key>,
    /// vendor/vidzhet.js finds it), a Новинарня text (novynarnia.html#<id>), a column page or a scene of
    /// «Божествєнна комедія» (komediia.html#<branch>/<scene>). Only these pages.
    private func read(_ url: URL) {
        guard let u = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "u" })?.value,
              u.range(of: "^(index|novynarnia|komediia|kolonka-[a-z0-9-]+)\\.html(#[A-Za-z0-9=_/-]+)?$", options: .regularExpression) != nil
        else { return }
        let js = "(function(u){var i=u.indexOf('#'),f=i<0?u:u.slice(0,i),h=i<0?'':u.slice(i+1),here=location.pathname.split('/').pop()||'index.html';" +
            "if(here===f&&h){if(f!=='index.html')location.hash='';location.hash=h;}else if(here!==f){location.href=u;}})('\(u)');"
        let bridge = window?.rootViewController as? CAPBridgeViewController
        bridge?.webView?.evaluateJavaScript(js, completionHandler: nil)
    }
}
