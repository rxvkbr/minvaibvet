# Вайбкет FM для Mac у Mac App Store

Mac-острівець іде в той самий запис App Store, що й iPhone-застосунок (bundle ID `ua.pp.minvaibvet`): одна сторінка, одна назва, одна безплатна покупка для iPhone, iPad і Mac.

## Що вже налаштовано в проєкті

- App Sandbox: лише вихідні з'єднання, файли, які обрала людина (Стіл), і закладки на них.
- Hardened Runtime, без мікрофона, камери, Accessibility і запису екрана.
- `PrivacyInfo.xcprivacy`: без стеження і збору даних; UserDefaults з причиною CA92.1.
- Категорія Music, `LSUIElement` (без іконки в Dock), версія 1.0 (1), авторське право «© 2026 Вайбкет FM».
- Острівець стежить лише за тим, де мишка (рух миші, без натискань клавіш): це не потребує дозволів.

## Шифрування (питання в App Store Connect)

Застосунок використовує HTTPS і AES-256-GCM з Apple CryptoKit лише для файлу синхронізації Столу людини у її власному iCloud Drive. Відповідь на питання про експорт шифрування дає власник акаунта.

## Нотатки для App Review (англійською)

> Vibecat FM for Mac has no window and no Dock icon. On a Mac with a camera notch it lives in a small island under the notch: move the pointer to the notch to open it. On every Mac it also lives in the menu bar (📻 icon), which has the same features.
>
> - Radio: press play in the island or the menu; the station list is under ▾.
> - Themes: 🎨 in the island or the menu.
> - Column (Колонка): click the question to get the next one.
> - Tasks (Задачі): works locally; iCloud sync is optional and uses a file the user picks.
> - Puppet theatre (Вертеп) and Walkie-talkie (Рація) open in small panels.
>
> No sign-in or account is needed. The app is a satirical project; the "Ministry" in it is fictional and not connected to any government body.

## Опис

**Українською.** Вайбкет FM на Маці не відкривається вікном. Він живе біля вирізу камери: наведи мишку, і острівець розкриється. Радіо, де новини тільки хороші, 14 станцій і 14 тем, «Терміново», «Вісник» і «Лонгріди», Колонка з питаннями, які ніхто не наважувався поставити, задачі зі Столу, паперовий вертеп «Божествєнної комедії» і Рація Мінвайбвету. А в чубчику живе кіт: погладь його. На Маках без вирізу все те саме є в рядку меню.

**English.** Vibecat FM on the Mac has no window. It lives by your camera notch: move the pointer there and the island opens. Radio with good news only, 14 stations and 14 looks, Urgent, Bulletin and Long reads, the Column with questions nobody dared to ask, your Desk tasks, a paper puppet theatre and the MinVibeCat walkie-talkie. And a cat lives in the notch: pet it. On Macs without a notch, everything is in the menu bar.

## Знімки екрана

Готові кадри 2880×1800 (UA і EN) лежать у файлах проєкту: `appstore-screenshots/mac/`.
