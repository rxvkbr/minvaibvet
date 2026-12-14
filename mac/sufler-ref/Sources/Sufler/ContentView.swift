import SwiftUI

struct ContentView: View {
    @ObservedObject var model: PrompterModel

    static let controlsHeight: CGFloat = 174
    static let bottomPadding: CGFloat = 6

    var body: some View {
        VStack(spacing: 0) {
            ScriptArea(model: model)
                .frame(height: model.textHeight)
                .clipped()
            if model.hovering { controls.frame(height: Self.controlsHeight, alignment: .top) }
        }
        .padding(.bottom, Self.bottomPadding)
        .frame(width: model.width)
        .background(Color(nsColor: model.theme.background).opacity(model.opacity))
        .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: 18, bottomTrailingRadius: 18))
        .environment(\.colorScheme, model.theme.isLight ? .light : .dark)
        // поки вікно ще не змінило розмір, вміст тримається верхнього краю, а не центрується
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }

    private var controls: some View {
        VStack(spacing: 6) {
            Text(model.errorText ?? [model.fileName, model.sectionTitle].filter { !$0.isEmpty }.joined(separator: " · "))
                .font(.caption)
                .foregroundStyle(model.errorText == nil ? Color.secondary : Color.red)
                .lineLimit(1)
            HStack(spacing: 8) {
                button("folder", L("Відкрити")) { model.openFileRequest() }
                button("backward.end.fill", "§") { model.scriptView.stepSection(-1) }
                button(model.playing ? "pause.fill" : "play.fill", model.playing ? L("Пауза") : L("Пуск")) { model.togglePlay() }
                button("forward.end.fill", "§") { model.scriptView.stepSection(1) }
                button("arrow.counterclockwise", L("Спочатку")) { model.scriptView.restart() }
                button("eye.slash", L("Сховати")) { model.hideRequest() }
            }
            HStack(spacing: 8) {
                Text(L("Швидкість")).foregroundStyle(.secondary)
                Button("−") { model.changeSpeed(-1) }
                Slider(value: Binding(get: { model.wpm }, set: { model.setSpeed($0) }), in: PrompterModel.speedRange)
                    .frame(width: 280)
                Button("+") { model.changeSpeed(1) }
                Text(String(format: L("%d сл/хв"), Int(model.wpm))).monospacedDigit().frame(width: 76, alignment: .leading)
            }
            HStack(spacing: 14) {
                stepper(L("Шрифт"), "\(Int(model.fontSize))", { model.changeFont(-2) }, { model.changeFont(2) })
                stepper(L("Ширина"), "\(Int(model.width))", { model.changeWidth(-40) }, { model.changeWidth(40) })
            }
            HStack(spacing: 8) {
                Text(L("Рядків"))
                ForEach(2...8, id: \.self) { count in
                    Button("\(count)") { model.lines = count }
                        .fontWeight(model.lines == count ? .bold : .regular)
                        .foregroundStyle(model.lines == count ? Color(nsColor: model.theme.heading) : Color.primary)
                }
                Button("✨ " + L("Дофамін")) {
                    model.dopamine.toggle()
                    if model.dopamine { model.scriptView.celebrate(big: false) }
                    model.scriptView.needsDisplay = true
                }
                .foregroundStyle(model.dopamine ? Color(nsColor: model.theme.heading) : Color.secondary)
                .padding(.leading, 10)
            }
            HStack(spacing: 8) {
                Text(L("Тема"))
                ForEach(Theme.all) { theme in swatch(theme) }
                Text(model.theme.name).foregroundStyle(.secondary).frame(width: 92, alignment: .leading)
                Text(L("Прозорість"))
                Slider(value: $model.opacity, in: 0.3...1).frame(width: 100)
            }
        }
        .font(.callout)
        .controlSize(.small)
        .padding(.top, 8)
        .padding(.horizontal, 10)
    }

    private func swatch(_ theme: Theme) -> some View {
        Button { model.themeID = theme.id } label: {
            Circle()
                .fill(Color(nsColor: theme.background))
                .overlay(Circle().fill(Color(nsColor: theme.accent)).padding(4))
                .overlay(Circle().stroke(Color.primary.opacity(model.themeID == theme.id ? 0.9 : 0.25),
                                         lineWidth: model.themeID == theme.id ? 2 : 1))
                .frame(width: 18, height: 18)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(theme.name)
    }

    // Підказки .help() навмисно не використані: вони відкриваються окремими вікнами, видимими в записі.
    private func button(_ icon: String, _ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) { Label(title, systemImage: icon) }
    }

    private func stepper(_ title: String, _ value: String,
                         _ less: @escaping () -> Void, _ more: @escaping () -> Void) -> some View {
        HStack(spacing: 4) {
            Text(title).foregroundStyle(.secondary)
            Button("−", action: less)
            Text(value).monospacedDigit()
            Button("+", action: more)
        }
    }
}

private struct ScriptArea: NSViewRepresentable {
    @ObservedObject var model: PrompterModel
    func makeNSView(context: Context) -> ScriptView { model.scriptView }
    func updateNSView(_ view: ScriptView, context: Context) { view.relayoutIfNeeded() }
}
