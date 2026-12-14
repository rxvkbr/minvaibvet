import AppKit
#if canImport(SuflerCore)
import SuflerCore
#endif

/// Малює текст і прокручує його. position — координата тексту, що зараз у центрі вікна.
final class ScriptView: NSView {
    private unowned let model: PrompterModel
    private let storage = NSTextStorage()
    private let manager = NSLayoutManager()
    private let container = NSTextContainer(size: NSSize(width: 100, height: CGFloat.greatestFiniteMagnitude))

    private var script = ScriptParser.parse("")
    private var sectionStarts: [(index: Int, title: String)] = []  // позиція символу
    private var lines: [(mid: Double, index: Int)] = []
    private var sections: [(mid: Double, title: String)] = []
    private var position: Double = 0
    private var link: CADisplayLink?
    private var lastTick: CFTimeInterval = 0
    private var builtFor: (Double, CGFloat, String) = (0, 0, "")
    private let side: CGFloat = 30
    private var notice: String?
    private var noticeEnd: DispatchWorkItem?

    init(model: PrompterModel) {
        self.model = model
        super.init(frame: .zero)
        storage.addLayoutManager(manager)
        wantsLayer = true
        layer?.masksToBounds = true
        container.lineFragmentPadding = 0
        manager.addTextContainer(container)
    }

    required init?(coder: NSCoder) { fatalError() }

    override var isFlipped: Bool { true }

    private var font: NSFont { .systemFont(ofSize: model.fontSize, weight: .medium) }
    var lineHeight: CGFloat { ceil(manager.defaultLineHeight(for: font) * 1.18) }

    func load(_ script: Script) {
        self.script = script
        builtFor = (0, 0, "")
        lines = []
        rebuild(keeping: 0)
    }

    private func rebuild(keeping charIndex: Int) {
        let text = NSMutableAttributedString()
        sectionStarts = []
        for block in script.blocks {
            let style = NSMutableParagraphStyle()
            style.minimumLineHeight = lineHeight
            style.maximumLineHeight = lineHeight
            style.alignment = .center
            if block.isSection { sectionStarts.append((text.length, block.text)) }
            text.append(NSAttributedString(string: block.text + "\n", attributes: [
                .font: block.isSection ? NSFont.systemFont(ofSize: model.fontSize, weight: .bold) : font,
                .foregroundColor: block.isSection ? model.theme.heading : model.theme.text,
                .paragraphStyle: style,
            ]))
        }
        storage.setAttributedString(text)
        builtFor = (model.fontSize, bounds.width, model.themeID)
        container.size = NSSize(width: max(100, bounds.width - side * 2), height: .greatestFiniteMagnitude)
        manager.ensureLayout(for: container)

        lines = []
        manager.enumerateLineFragments(forGlyphRange: manager.glyphRange(for: container)) { rect, _, _, glyphs, _ in
            let index = self.manager.characterIndexForGlyph(at: glyphs.location)
            self.lines.append((Double(rect.midY), index))
        }
        sections = sectionStarts.compactMap { start in
            lines.first { $0.index >= start.index }.map { ($0.mid, start.title) }
        }
        position = (lines.last { $0.index <= charIndex } ?? lines.first)?.mid ?? 0
        moved()
    }

    override func setFrameSize(_ newSize: NSSize) {
        super.setFrameSize(newSize)
        relayoutIfNeeded()
    }

    func relayoutIfNeeded() {
        guard !script.blocks.isEmpty, builtFor != (model.fontSize, bounds.width, model.themeID) else { needsDisplay = true; return }
        rebuild(keeping: lines.last { $0.mid <= position + 1 }?.index ?? 0)
    }

    private func moved() {
        model.sectionTitle = sections.last { $0.mid <= position + 1 }?.title ?? ""
        needsDisplay = true
    }

    private func jump(to target: Double) {
        position = target
        moved()
    }

    /// Текст рядка, що зараз читається.
    var currentLineText: String {
        guard let i = lines.lastIndex(where: { $0.mid <= position + 1 }) ?? lines.indices.first else { return "" }
        let start = lines[i].index
        let end = i + 1 < lines.count ? lines[i + 1].index : storage.length
        return (storage.string as NSString).substring(with: NSRange(location: start, length: end - start))
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    func stepLine(_ direction: Int) {
        jump(to: ScrollMath.neighbor(of: position, in: lines.map(\.mid), direction: direction))
    }

    func stepSection(_ direction: Int) {
        jump(to: ScrollMath.section(from: position, in: sections.map(\.mid), direction: direction))
    }

    func restart() { jump(to: lines.first?.mid ?? 0) }

    func playingChanged() {
        link?.invalidate()
        link = nil
        guard model.playing else { return }
        if let end = lines.last?.mid, position >= end { restart() }
        lastTick = 0
        link = displayLink(target: self, selector: #selector(tick(_:)))
        link?.add(to: .main, forMode: .common)
    }

    private var pointsPerSecond: Double {
        guard let first = lines.first?.mid, let end = lines.last?.mid else { return 0 }
        return ScrollMath.pointsPerSecond(span: end - first, words: script.wordCount, wordsPerMinute: model.wpm)
    }

    /// Коротко показує нову швидкість: сама зміна темпу на око майже непомітна.
    func showSpeed() {
        let speed = pointsPerSecond
        guard speed > 0 else { return }
        let perLine = String(format: "%.1f", Double(lineHeight) / speed).replacingOccurrences(of: ".", with: L(","))
        notice = String(format: L("%d сл/хв · рядок за %@ с"), Int(model.wpm), perLine) + (model.playing ? "" : L(" · пауза"))
        flashNotice()
    }

    private func flashNotice() {
        needsDisplay = true
        noticeEnd?.cancel()
        let end = DispatchWorkItem { [weak self] in
            self?.notice = nil
            self?.needsDisplay = true
        }
        noticeEnd = end
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: end)
    }

    @objc private func tick(_ link: CADisplayLink) {
        defer { lastTick = link.timestamp }
        guard lastTick > 0, let end = lines.last?.mid else { return }
        let section = sections.lastIndex { $0.mid <= position + 1 }
        position = min(end, position + pointsPerSecond * min(link.timestamp - lastTick, 0.1))
        moved()
        if position >= end {
            model.togglePlay()
            finish()
        } else if model.dopamine, section != sections.lastIndex(where: { $0.mid <= position + 1 }) {
            celebrate(big: false)  // ще один § позаду
        }
    }

    func celebrate(big: Bool) {
        let middle = lineHeight * (CGFloat((model.lines - 1) / 2) + 0.5)
        Confetti.burst(in: self, big: big, middle: middle, theme: model.theme)
    }

    private func finish() {
        guard model.dopamine else { return }
        notice = L("Дочитано! 🎉")
        flashNotice()
        celebrate(big: true)
    }

    override func scrollWheel(with event: NSEvent) {
        guard let first = lines.first?.mid, let end = lines.last?.mid else { return }
        let delta = event.hasPreciseScrollingDeltas ? event.scrollingDeltaY : event.scrollingDeltaY * 10
        jump(to: min(end, max(first, position - Double(delta))))
    }

    override func draw(_ dirtyRect: NSRect) {
        // Рядок читання — середній; при 2 і 4 рядках трохи вище центру, щоб усі рядки були цілими.
        let middle = lineHeight * (CGFloat((model.lines - 1) / 2) + 0.5)
        // позначка «зараз читаю»
        model.theme.accent.withAlphaComponent(model.theme.isLight ? 0.2 : 0.16).setFill()
        NSBezierPath(roundedRect: NSRect(x: 8, y: middle - lineHeight / 2, width: bounds.width - 16, height: lineHeight),
                     xRadius: 8, yRadius: 8).fill()
        model.theme.accent.setFill()
        for (x, tip) in [(CGFloat(12), CGFloat(22)), (bounds.width - 12, bounds.width - 22)] {
            let arrow = NSBezierPath()
            arrow.move(to: NSPoint(x: x, y: middle - 7))
            arrow.line(to: NSPoint(x: tip, y: middle))
            arrow.line(to: NSPoint(x: x, y: middle + 7))
            arrow.fill()
        }
        let origin = NSPoint(x: side, y: middle - CGFloat(position))
        let visible = NSRect(x: 0, y: CGFloat(position) - middle, width: container.size.width, height: bounds.height)
        manager.drawGlyphs(forGlyphRange: manager.glyphRange(forBoundingRect: visible, in: container), at: origin)

        // смужка прогресу
        if model.dopamine, let first = lines.first?.mid, let end = lines.last?.mid, end > first {
            let done = CGFloat((position - first) / (end - first))
            model.theme.accent.setFill()
            NSBezierPath(roundedRect: NSRect(x: 16, y: bounds.maxY - 3, width: max(3, (bounds.width - 32) * done), height: 3),
                         xRadius: 1.5, yRadius: 1.5).fill()
        }

        if let notice {
            let text = NSAttributedString(string: notice, attributes: [
                .font: NSFont.systemFont(ofSize: 14, weight: .semibold), .foregroundColor: model.theme.background,
            ])
            let size = text.size()
            let pill = NSRect(x: bounds.midX - size.width / 2 - 10, y: model.lines > 2 ? 2 : bounds.maxY - size.height - 8,
                              width: size.width + 20, height: size.height + 6)
            model.theme.accent.setFill()
            NSBezierPath(roundedRect: pill, xRadius: pill.height / 2, yRadius: pill.height / 2).fill()
            text.draw(at: NSPoint(x: pill.minX + 10, y: pill.minY + 3))
        }
    }
}
