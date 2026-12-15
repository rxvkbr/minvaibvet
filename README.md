# Вайбкет FM · Мінвайбвет

**A satirical Ukrainian radio station whose music is written live in your browser.**
Сатирична українська радіостанція, музику якої браузер пише наживо.

🔗 **[minvaibvet.pp.ua](https://minvaibvet.pp.ua)** — works in any modern browser; iOS, Android and desktop apps are in testing.

---

## What is in here

| | |
|---|---|
| **Radio** | 11 stations on one dial, in three groups: pleasant noise, classics, and blends. Seven of them have no recordings at all: an engine composes the music as you listen. |
| **Newspaper** | MinVibeCat's own paper: good news, decrees and columns, in seven languages. |
| **Apps** | iOS and Android shells (Capacitor) with home-screen widgets, a desktop app (Electron), and over-the-air content updates. |
| **Toys and tools** | A kaleidoscope instrument, a DJ desk, a walkie-talkie, a play-money cat bank that syncs between devices, a desk of small work tools, and more: 39 pages in all. |

## The music is rules, not recordings

Each written-live station is a small composer in plain JavaScript on top of the Web Audio API. No samples, no loops, no quoted melodies from anyone's records; the one station that quotes, 100.7, quotes only public-domain classics.

| Station | What it writes |
|---|---|
| 88.1 «Суміші» | Rachmaninoff's minor with Bach's brain |
| 90.5 «Туман і вальс» | a two-voice Bach minuet, Debussy's mist, a Tchaikovsky waltz |
| 92.3 «Відбій» | ambient for sleep: a drone, slow pads, a quiet piano, a tide that breathes |
| 93.3 «Шербур» | a rainy-day musical in the manner of 1960s French film: a jazz waltz under rain, two voices that sing everyday questions and answers, and every song ends on «Надія»; no melody, word or sample from any film |
| 97.7 «Аква віта» | ethno-chaos neurovibe |
| 98.6 «Згасання» | Evanescence-style gothic piano, wordless choir and heavy guitars, Portishead-style crackle, slow broken beat, Rhodes and theremin, and a seam of both; a wordless line instead of a voice |
| 99.3 «Леді» | swing ballad, gospel and a two-voice invention for piano trio |
| 100.7 «Драже» | Tchaikovsky and Bach themes, note for note, through a SOPHIE-style hyperpop lab and Charli xcx-style pop; songs alternate composers |
| 101.1 «Соул» | 12/8 retro-soul and modern pop-soul, forms like AABA, related-key modulations |
| 104.5 «Діви» | verse, chorus and club breakdown over a four-on-the-floor beat |

How the engines work:

- **Harmony** is a weighted chain of chords with cadence constraints, secondary dominants, ii–V, passing diminished chords and pivot modulations.
- **Melody** is a rhythm cell plus a contour, stated, answered and moved in sequence, so a tune is recognisable on its return.
- **Counterpoint** (the minuet and the invention) picks the structural notes of both voices together: thirds and sixths, contrary motion, no parallel fifths or octaves.
- **One shared rule:** nobody sits a semitone above anybody else's sounding note. The newer engines keep a ledger of what is ringing and check each new note against it.
- **Seeded and testable:** an engine can run silently against a stand-in audio context, so a check replays hours of music in seconds and counts the clashes. The answer has to be zero.

## How it is built

- **No framework and no build step** for the site: hand-written HTML, CSS and JavaScript, served as static files.
- **One generated file:** `vendor/svitla-tema.css`, the light half of the two light colour themes. The front page was drawn dark, so `node tools/svitla-tema.js` reads its styles in a browser and writes their light counterparts. Run it after changing styles in `index.html`; a test fails when the file is stale.
- **Tests:** more than 70 Playwright tests cover the radio, the engines' musical rules, layouts on phone, tablet and desktop, translations and the apps' shell.
- **Languages:** Ukrainian, English, Dutch, Polish, Arabic (right-to-left), Chinese and Russian.
- **Mobile:** Capacitor shells for iOS and Android; a GitHub Actions workflow builds a content bundle on every push, and installed apps pick it up over the air.
- **Desktop:** an Electron app, «Вайбкет Офіс».
- **Sync without a server of our own:** the cat bank pairs devices with a short code and merges their ledgers as a state-based CRDT over a public MQTT broker, end-to-end encrypted (PBKDF2 → AES-256-GCM).
- **Privacy:** no accounts and no tracking; anonymous daily counts only. What leaves the device, and when, is spelled out on the site's privacy page.

## How it is counted

The app counts devices the way it would count devices in the field: with no accounts, no cookies, no analytics service and no server of our own.

- **What is sent.** Once a day (UTC) each device sends one "alive" message, and on first launch one "install" message, over the same public MQTT brokers the app already uses for sync. The payload is only `{"date", "platform", "version"}`, where platform is `web`, `ios`, `android` or `desktop`. No language, time zone, user agent, pages or actions.
- **Why it can't follow you.** The message's id is random and made anew every day, and the install id is a different random number, so one device's days can't be linked to each other. The counter uses its own connection with a throwaway client name, separate from cat-bank pairing. Like any server, the broker sees the connection's IP address; we never receive or store it.
- **How it is tallied.** Messages sit on the broker as retained messages for three days. Every three hours a GitHub Action ([`tools/stats-tally.js`](tools/stats-tally.js)) collects them, counts distinct ids per day and platform, and commits only the totals to [`stats/daily.json`](stats/daily.json). Ids are never written down.
- **Opting out.** A switch in the Station builder turns it off, and nothing is sent when the browser sends Do Not Track or Global Privacy Control. Daily totals are public at **[minvaibvet.pp.ua/stats.html](https://minvaibvet.pp.ua/stats.html)**.
- **Limits.** Public brokers are open, so anyone could publish fake messages; the tally accepts only messages of the exact shape above. A device on a network that blocks both broker ports is not counted that day.

## Run it

```sh
python3 -m http.server 8799      # then open http://127.0.0.1:8799/
npm ci && npx playwright install chromium
npx playwright test --project=chromium
```

## Who makes it

Made by **Andrew Amand** together with AI pair-programmers: the ideas, the ear and the final word are human; much of the typing is not. Every change ships with tests, and every new station is listened to before it goes on air.

Слава Україні 🇺🇦
