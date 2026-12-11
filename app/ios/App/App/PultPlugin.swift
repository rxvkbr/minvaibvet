import Capacitor
import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

/// «Мій пульт» (pult.html): Apple's on-device model picks and orders ready blocks.
/// The page sends only counts and the time of day in English, plus the ids of blocks and reasons it may use;
/// the answer is constrained to those ids, so the model never writes text that the listener sees.
/// Nothing leaves the phone: Foundation Models runs on the device. Where the model is missing,
/// status() says why and the page arranges the blocks by its own rules.
@objc(PultPlugin)
public class PultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PultPlugin"
    public let jsName = "Pult"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arrange", returnType: CAPPluginReturnPromise)
    ]

    /// {available, reason}: reason is ok, device, off, downloading, os or other.
    @objc func status(_ call: CAPPluginCall) {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            call.resolve(PultModel.status())
            return
        }
        #endif
        call.resolve(["available": false, "reason": "os"])
    }

    /// arrange({state, blocks:[{id, about}], reasons:[{id, about}], min, max}) → {picks:[{block, reason}]}
    @objc func arrange(_ call: CAPPluginCall) {
        let blocks = Self.pairs(call.getArray("blocks", JSObject.self))
        let reasons = Self.pairs(call.getArray("reasons", JSObject.self))
        guard !blocks.isEmpty, !reasons.isEmpty else {
            call.reject("No blocks or reasons")
            return
        }
        let state = String((call.getString("state") ?? "").prefix(2000))
        let most = max(1, min(call.getInt("max") ?? 6, blocks.count))
        let least = max(1, min(call.getInt("min") ?? 4, most))
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            Task {
                do {
                    let picks = try await PultModel.arrange(state: state, blocks: blocks, reasons: reasons, least: least, most: most)
                    let list: JSArray = picks.map { p -> JSObject in ["block": p.block, "reason": p.reason] }
                    call.resolve(["picks": list])
                } catch {
                    call.reject("The model did not answer", nil, error)
                }
            }
            return
        }
        #endif
        call.reject("The model needs iOS 26")
    }

    /// Plain {id, about} pairs: ids are short words, abouts are one line, and there are never more than 20.
    private static func pairs(_ list: [JSObject]?) -> [(id: String, about: String)] {
        var seen = Set<String>()
        var out: [(id: String, about: String)] = []
        for item in list ?? [] {
            guard let id = item["id"] as? String, !id.isEmpty, id.count <= 40, !seen.contains(id) else { continue }
            seen.insert(id)
            out.append((id, String(((item["about"] as? String) ?? "").prefix(200))))
            if out.count == 20 { break }
        }
        return out
    }
}

#if canImport(FoundationModels)
@available(iOS 26.0, *)
enum PultModel {
    static func status() -> [String: Any] {
        switch SystemLanguageModel.default.availability {
        case .available:
            return ["available": true, "reason": "ok"]
        case .unavailable(let why):
            let reason: String
            switch why {
            case .deviceNotEligible: reason = "device"
            case .appleIntelligenceNotEnabled: reason = "off"
            case .modelNotReady: reason = "downloading"
            @unknown default: reason = "other"
            }
            return ["available": false, "reason": reason]
        @unknown default:
            return ["available": false, "reason": "other"]
        }
    }

    static func arrange(state: String, blocks: [(id: String, about: String)], reasons: [(id: String, about: String)],
                        least: Int, most: Int) async throws -> [(block: String, reason: String)] {
        let blockIds = blocks.map(\.id)
        let reasonIds = reasons.map(\.id)
        let pick = DynamicGenerationSchema(name: "Pick", description: "One block for the console and why it is there", properties: [
            DynamicGenerationSchema.Property(name: "block", description: "The id of the block",
                                             schema: DynamicGenerationSchema(name: "BlockId", anyOf: blockIds)),
            DynamicGenerationSchema.Property(name: "reason", description: "The id of the reason it fits now",
                                             schema: DynamicGenerationSchema(name: "ReasonId", anyOf: reasonIds))
        ])
        let root = DynamicGenerationSchema(name: "Console", description: "Blocks in the order to show them, best first", properties: [
            DynamicGenerationSchema.Property(name: "picks", description: "Different blocks, best first",
                                             schema: DynamicGenerationSchema(arrayOf: pick, minimumElements: least, maximumElements: most))
        ])
        let schema = try GenerationSchema(root: root, dependencies: [])

        let instructions = """
        You arrange the home screen of a calm radio and everyday-life app for one listener. \
        Pick between \(least) and \(most) different blocks from the list and order them, most useful right now first. \
        For each block pick the one reason from the list that explains best why it fits now. \
        Use only the ids given. Never repeat a block.
        """
        let prompt = """
        What the app knows right now:
        \(state)

        Blocks:
        \(blocks.map { "- \($0.id): \($0.about)" }.joined(separator: "\n"))

        Reasons:
        \(reasons.map { "- \($0.id): \($0.about)" }.joined(separator: "\n"))
        """

        let session = LanguageModelSession(instructions: instructions)
        let response = try await session.respond(to: prompt, schema: schema, options: GenerationOptions(temperature: 0.2))
        let items = try response.content.value([GeneratedContent].self, forProperty: "picks")

        var seen = Set<String>()
        var out: [(block: String, reason: String)] = []
        for item in items {
            guard let block = try? item.value(String.self, forProperty: "block"),
                  let reason = try? item.value(String.self, forProperty: "reason"),
                  blockIds.contains(block), reasonIds.contains(reason), !seen.contains(block) else { continue }
            seen.insert(block)
            out.append((block, reason))
            if out.count == most { break }
        }
        return out
    }
}
#endif
