# Ачівки в Game Center (версія 1.1)

Кожен рівень кожного досягнення зі сторінки «Досягнення» тепер є й ачівкою в Game Center: 10 досягнень × 3 рівні (Довідка, Грамота, Медаль) = **30 ачівок**, разом **750 балів** (у Apple ліміт 1000, тож лишається запас на нові).

Застосунок сам надсилає здобуте в Game Center (код: `app/ios/App/App/GameCenterPlugin.swift` і `vendor/dosiah.js`). Ачівка з'явиться в гравця лише тоді, коли в App Store Connect є ачівка з **точно таким самим ID**, як у таблиці нижче. Картинки лежать у `images/` (1024×1024, назва файлу = ID ачівки).

## Що зробити в App Store Connect, крок за кроком

**А. Створити ачівки.** 10 грудня 2026 року всі 30 ачівок разом із текстами й картинками вже створила дія GitHub **Game Center achievements** (`asc-upload.js`, той самий ключ API, що й для збірок). Якщо додасте нові рядки в `achievements.json`, запустіть її ще раз: GitHub → **Actions** → **Game Center achievements** → **Run workflow**. Вона додає лише те, чого бракує. Нижче той самий шлях вручну, про всяк випадок:

1. Відкрийте [appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **Вайбкет FM**.
2. У лівій колонці натисніть **Game Center**. Якщо Apple попросить увімкнути Game Center для застосунку, погодьтеся (**Enable**).
3. У розділі **Achievements** натисніть **Add Achievement** (коли вже є хоч одна, це кнопка **+**).
4. **Reference Name**: скопіюйте з колонки «Назва для себе». **Achievement ID**: скопіюйте з колонки «ID» *точно*, з крапками (наприклад `vv.radio.1`). ID потім змінити не можна. Натисніть **Create**.
5. **Point Value**: число з колонки «Бали». **Hidden**: не ставити. **Achievable More Than Once**: не ставити.
6. У розділі **Achievement Localization** натисніть **Add Localization** → мова **Ukrainian**:
   - **Display Name** = «Назва», **Pre-earned Description** = «До здобуття», **Earned Description** = «Після здобуття» (усе з українського блоку таблиці);
   - **Image**: перетягніть файл `<ID>.png` (наприклад `vv.radio.1.png`).
   - **Save**.
7. Ще раз **Add Localization** → **English (U.S.)** (або та англійська, що вже є у сторінці застосунку) → тексти з англійського блоку, та сама картинка → **Save**.
8. Натисніть **Save** угорі сторінки ачівки й поверніться до списку. Повторіть для наступного рядка.

**Б. Прив'язати ачівки до версії 1.1**

1. **Apps** → **Вайбкет FM** → у лівій колонці під **iOS App** відкрийте версію **1.1** (якщо її ще немає, натисніть **+** біля **iOS App** і введіть `1.1`).
2. Прокрутіть до розділу **Game Center**, поставте галочку, натисніть **+** біля **Achievements**, виділіть усі 30 і натисніть **Done**.
3. Додайте збірку 1.1 і відправте на перевірку як звичайно: ачівки перевіряють разом із версією.

Якщо в Apple щось перейменували, їхня довідка тут: [Manage achievements](https://developer.apple.com/help/app-store-connect/configure-game-center/manage-achievements).

## Як перевірити до релізу

У TestFlight-збірці 1.1 (на iPhone, де ви ввійшли в Game Center) відкрийте «Ще» → «Досягнення» → **🎮 Game Center →**. Ачівки, створені в App Store Connect, видно в тестовій збірці ще до перевірки Apple. Здобуте раніше надсилається саме, за кілька секунд після запуску.

## Таблиця ачівок

### `vv.radio.1` · 5 балів

Назва для себе (Reference Name): Радіо 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Радіо · Довідка | Radio · Certificate |
| До здобуття (Pre-earned) | Наслухай 1 годину на будь-якій станції Вайбкет FM. | Listen for 1 hour on any Vibecat FM station. |
| Після здобуття (Earned) | Година в ефірі Вайбкет FM. | An hour on air with Vibecat FM. |

### `vv.radio.2` · 20 балів

Назва для себе (Reference Name): Радіо 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Радіо · Грамота | Radio · Diploma |
| До здобуття (Pre-earned) | Наслухай 10 годин на будь-якій станції Вайбкет FM. | Listen for 10 hours on any Vibecat FM station. |
| Після здобуття (Earned) | 10 годин в ефірі Вайбкет FM. | 10 hours on air with Vibecat FM. |

### `vv.radio.3` · 50 балів

Назва для себе (Reference Name): Радіо 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Радіо · Медаль | Radio · Medal |
| До здобуття (Pre-earned) | Наслухай 100 годин на будь-якій станції Вайбкет FM. | Listen for 100 hours on any Vibecat FM station. |
| Після здобуття (Earned) | 100 годин в ефірі Вайбкет FM. | 100 hours on air with Vibecat FM. |

### `vv.waves.1` · 5 балів

Назва для себе (Reference Name): Усі хвилі 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Усі хвилі · Довідка | All the waves · Certificate |
| До здобуття (Pre-earned) | Послухай хоч хвилину 3 різні станції. | Listen to 3 different stations for at least a minute each. |
| Після здобуття (Earned) | Прослухано 3 станції. | 3 stations listened to. |

### `vv.waves.2` · 20 балів

Назва для себе (Reference Name): Усі хвилі 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Усі хвилі · Грамота | All the waves · Diploma |
| До здобуття (Pre-earned) | Послухай хоч хвилину 7 різних станцій. | Listen to 7 different stations for at least a minute each. |
| Після здобуття (Earned) | Прослухано 7 станцій. | 7 stations listened to. |

### `vv.waves.3` · 50 балів

Назва для себе (Reference Name): Усі хвилі 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Усі хвилі · Медаль | All the waves · Medal |
| До здобуття (Pre-earned) | Послухай хоч хвилину усі 12 станцій. | Listen to all 12 stations for at least a minute each. |
| Після здобуття (Earned) | Прослухано усі 12 станцій. | All 12 stations listened to. |

### `vv.gazeta.1` · 5 балів

Назва для себе (Reference Name): Газета 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Газета · Довідка | Newspaper · Certificate |
| До здобуття (Pre-earned) | Прочитай у газеті 10 матеріалів: новини, статті, страви чи легенди. | Read 10 pieces in the newspaper: news, articles, dishes or legends. |
| Після здобуття (Earned) | Прочитано в газеті 10 матеріалів. | 10 pieces read in the newspaper. |

### `vv.gazeta.2` · 20 балів

Назва для себе (Reference Name): Газета 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Газета · Грамота | Newspaper · Diploma |
| До здобуття (Pre-earned) | Прочитай у газеті 40 матеріалів: новини, статті, страви чи легенди. | Read 40 pieces in the newspaper: news, articles, dishes or legends. |
| Після здобуття (Earned) | Прочитано в газеті 40 матеріалів. | 40 pieces read in the newspaper. |

### `vv.gazeta.3` · 50 балів

Назва для себе (Reference Name): Газета 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Газета · Медаль | Newspaper · Medal |
| До здобуття (Pre-earned) | Прочитай у газеті 120 матеріалів: новини, статті, страви чи легенди. | Read 120 pieces in the newspaper: news, articles, dishes or legends. |
| Після здобуття (Earned) | Прочитано в газеті 120 матеріалів. | 120 pieces read in the newspaper. |

### `vv.kolonka.1` · 5 балів

Назва для себе (Reference Name): Колонка 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Колонка · Довідка | Column · Certificate |
| До здобуття (Pre-earned) | Прочитай 5 блоків колонки. | Read 5 blocks of the column. |
| Після здобуття (Earned) | Прочитано 5 блоків колонки. | 5 blocks of the column read. |

### `vv.kolonka.2` · 20 балів

Назва для себе (Reference Name): Колонка 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Колонка · Грамота | Column · Diploma |
| До здобуття (Pre-earned) | Прочитай 15 блоків колонки. | Read 15 blocks of the column. |
| Після здобуття (Earned) | Прочитано 15 блоків колонки. | 15 blocks of the column read. |

### `vv.kolonka.3` · 50 балів

Назва для себе (Reference Name): Колонка 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Колонка · Медаль | Column · Medal |
| До здобуття (Pre-earned) | Прочитай 30 блоків колонки. | Read 30 blocks of the column. |
| Після здобуття (Earned) | Прочитано 30 блоків колонки. | 30 blocks of the column read. |

### `vv.btn.1` · 5 балів

Назва для себе (Reference Name): Кнопки 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Кнопки · Довідка | Buttons · Certificate |
| До здобуття (Pre-earned) | Натисни 100 кнопок, плиток чи посилань. | Press 100 buttons, tiles or links. |
| Після здобуття (Earned) | Натиснуто 100 кнопок. | 100 buttons pressed. |

### `vv.btn.2` · 20 балів

Назва для себе (Reference Name): Кнопки 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Кнопки · Грамота | Buttons · Diploma |
| До здобуття (Pre-earned) | Натисни 1000 кнопок, плиток чи посилань. | Press 1,000 buttons, tiles or links. |
| Після здобуття (Earned) | Натиснуто 1000 кнопок. | 1,000 buttons pressed. |

### `vv.btn.3` · 50 балів

Назва для себе (Reference Name): Кнопки 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Кнопки · Медаль | Buttons · Medal |
| До здобуття (Pre-earned) | Натисни 10 000 кнопок, плиток чи посилань. | Press 10,000 buttons, tiles or links. |
| Після здобуття (Earned) | Натиснуто 10 000 кнопок. | 10,000 buttons pressed. |

### `vv.shch.1` · 5 балів

Назва для себе (Reference Name): Щедрик 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Щедрик · Довідка | Shchedryk · Certificate |
| До здобуття (Pre-earned) | Почуй «Щедрик» хоч раз: на 101.1, у Бібліотеці чи в Чарівній школі. | Hear “Shchedryk” at least once: on 101.1, in the Library or in the Magic School. |
| Після здобуття (Earned) | «Щедрик» почуто вперше. | “Shchedryk” heard for the first time. |

### `vv.shch.2` · 20 балів

Назва для себе (Reference Name): Щедрик 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Щедрик · Грамота | Shchedryk · Diploma |
| До здобуття (Pre-earned) | Почуй «Щедрик» 12 разів: на 101.1, у Бібліотеці чи в Чарівній школі. | Hear “Shchedryk” 12 times: on 101.1, in the Library or in the Magic School. |
| Після здобуття (Earned) | «Щедрик» почуто 12 разів. | “Shchedryk” heard 12 times. |

### `vv.shch.3` · 50 балів

Назва для себе (Reference Name): Щедрик 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Щедрик · Медаль | Shchedryk · Medal |
| До здобуття (Pre-earned) | Почуй «Щедрик» 100 разів: на 101.1, у Бібліотеці чи в Чарівній школі. | Hear “Shchedryk” 100 times: on 101.1, in the Library or in the Magic School. |
| Після здобуття (Earned) | «Щедрик» почуто 100 разів. | “Shchedryk” heard 100 times. |

### `vv.disko.1` · 5 балів

Назва для себе (Reference Name): Диско 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Диско · Довідка | Disco · Certificate |
| До здобуття (Pre-earned) | Протанцюй 5 хвилин під диско на 105.5 «Подіум». | Dance 5 minutes to disco on 105.5 “Runway”. |
| Після здобуття (Earned) | 5 хвилин диско на 105.5 «Подіум». | 5 minutes of disco on 105.5 “Runway”. |

### `vv.disko.2` · 20 балів

Назва для себе (Reference Name): Диско 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Диско · Грамота | Disco · Diploma |
| До здобуття (Pre-earned) | Протанцюй годину під диско на 105.5 «Подіум». | Dance an hour to disco on 105.5 “Runway”. |
| Після здобуття (Earned) | Година диско на 105.5 «Подіум». | An hour of disco on 105.5 “Runway”. |

### `vv.disko.3` · 50 балів

Назва для себе (Reference Name): Диско 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Диско · Медаль | Disco · Medal |
| До здобуття (Pre-earned) | Протанцюй 10 годин під диско на 105.5 «Подіум». | Dance 10 hours to disco on 105.5 “Runway”. |
| Після здобуття (Earned) | 10 годин диско на 105.5 «Подіум». | 10 hours of disco on 105.5 “Runway”. |

### `vv.vog.1` · 5 балів

Назва для себе (Reference Name): Вогінг 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вогінг · Довідка | Voguing · Certificate |
| До здобуття (Pre-earned) | Витримай 10 поз на 105.5 «Подіум», коли музика завмирає. | Hold 10 poses on 105.5 “Runway” when the music freezes. |
| Після здобуття (Earned) | Витримано 10 поз вогінгу. | 10 poses of voguing held. |

### `vv.vog.2` · 20 балів

Назва для себе (Reference Name): Вогінг 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вогінг · Грамота | Voguing · Diploma |
| До здобуття (Pre-earned) | Витримай 100 поз на 105.5 «Подіум», коли музика завмирає. | Hold 100 poses on 105.5 “Runway” when the music freezes. |
| Після здобуття (Earned) | Витримано 100 поз вогінгу. | 100 poses of voguing held. |

### `vv.vog.3` · 50 балів

Назва для себе (Reference Name): Вогінг 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вогінг · Медаль | Voguing · Medal |
| До здобуття (Pre-earned) | Витримай 1000 поз на 105.5 «Подіум», коли музика завмирає. | Hold 1,000 poses on 105.5 “Runway” when the music freezes. |
| Після здобуття (Earned) | Витримано 1000 поз вогінгу. | 1,000 poses of voguing held. |

### `vv.pet.1` · 5 балів

Назва для себе (Reference Name): Гладити 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Гладити · Довідка | Petting · Certificate |
| До здобуття (Pre-earned) | Погладь котика, капібару чи одеську кішку 10 разів. | Stroke the kitten, the capybara or the Odesa cat 10 times. |
| Після здобуття (Earned) | Погладжено 10 разів. | Stroked 10 times. |

### `vv.pet.2` · 20 балів

Назва для себе (Reference Name): Гладити 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Гладити · Грамота | Petting · Diploma |
| До здобуття (Pre-earned) | Погладь котика, капібару чи одеську кішку 100 разів. | Stroke the kitten, the capybara or the Odesa cat 100 times. |
| Після здобуття (Earned) | Погладжено 100 разів. | Stroked 100 times. |

### `vv.pet.3` · 50 балів

Назва для себе (Reference Name): Гладити 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Гладити · Медаль | Petting · Medal |
| До здобуття (Pre-earned) | Погладь котика, капібару чи одеську кішку 1000 разів. | Stroke the kitten, the capybara or the Odesa cat 1,000 times. |
| Після здобуття (Earned) | Погладжено 1000 разів. | Stroked 1,000 times. |

### `vv.vibe.1` · 5 балів

Назва для себе (Reference Name): Вайб 1 (Довідка)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вайб · Довідка | Vibe · Certificate |
| До здобуття (Pre-earned) | Натисни «+ вайб» під новинами 10 разів. | Press “+ vibe” under the news 10 times. |
| Після здобуття (Earned) | Вайб додано 10 разів. | Vibe added 10 times. |

### `vv.vibe.2` · 20 балів

Назва для себе (Reference Name): Вайб 2 (Грамота)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вайб · Грамота | Vibe · Diploma |
| До здобуття (Pre-earned) | Натисни «+ вайб» під новинами 100 разів. | Press “+ vibe” under the news 100 times. |
| Після здобуття (Earned) | Вайб додано 100 разів. | Vibe added 100 times. |

### `vv.vibe.3` · 50 балів

Назва для себе (Reference Name): Вайб 3 (Медаль)

| | Ukrainian | English |
|---|---|---|
| Назва (Display Name) | Вайб · Медаль | Vibe · Medal |
| До здобуття (Pre-earned) | Натисни «+ вайб» під новинами 1000 разів. | Press “+ vibe” under the news 1,000 times. |
| Після здобуття (Earned) | Вайб додано 1000 разів. | Vibe added 1,000 times. |


## Як змінити

Тексти й бали — у `achievements.json` (таблиця вище й `achievements.csv` повторюють його). Картинки перемальовує `node app/gamecenter/render.js`. ID змінювати не можна: і в App Store Connect, і в `vendor/dosiah.js` вони мають вигляд `vv.<id досягнення>.<рівень>`.
