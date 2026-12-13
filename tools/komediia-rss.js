// RSS-стрічка «Божествєнної комедії»: komediia.xml збирається з даних книги в komediia.html (одне джерело тексту).
// Кожна сцена з "date" — окремий запис: назва, посилання на сцену й анонс ("teaser" сцени або "about" гілки).
//   node tools/komediia-rss.js          — переписати komediia.xml
//   node tools/komediia-rss.js --check  — вийти з помилкою, якщо komediia.xml застарів
// На main це робить GitHub Action (.github/workflows/komediia-rss.yml), тож нова сцена потрапляє в стрічку сама.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SITE = "https://minvaibvet.pp.ua";
function readBook(html) {
  const m = html.match(/<script type="application\/json" id="book">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("komediia.html: no book data");
  return JSON.parse(m[1]);
}
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/* the feed carries only what the author chose to show: the scene's own "teaser" if it has one, otherwise the branch's "about".
   Scene text never goes into the feed by itself, so nothing the author hasn't picked for a public line leaves the page. */
const teaser = (c, b) => c.teaser || b.about;
const rfc822 = (iso) => new Date(iso).toUTCString().replace("GMT", "+0000");

function build(html) {
  const book = readBook(html);
  const items = [];
  for (const b of book.branches) for (const c of b.chapters) {
    if (!c.date) continue;
    const link = `${SITE}/komediia#${b.id}/${c.id}`;
    items.push({ date: c.date, order: items.length, s:
      `    <item>\n      <title>${xml(b.title + " · " + c.title)}</title>\n      <link>${xml(link)}</link>\n      <guid isPermaLink="true">${xml(link)}</guid>\n` +
      `      <pubDate>${rfc822(c.date)}</pubDate>\n      <category>${xml(b.kick + " · " + b.title)}</category>\n      <description>${xml(teaser(c, b))}</description>\n    </item>\n` });
  }
  items.sort((a, z) => (Date.parse(z.date) - Date.parse(a.date)) || (z.order - a.order));
  const last = items.length ? rfc822(items[0].date) : rfc822("2026-11-25T00:00:00Z");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Зібрано з komediia.html: node tools/komediia-rss.js. Руками не правити. -->\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n` +
    `    <title>${xml(book.title)}</title>\n    <link>${SITE}/komediia</link>\n` +
    `    <atom:link href="${SITE}/komediia.xml" rel="self" type="application/rss+xml"/>\n` +
    `    <description>${xml(book.author + ". " + book.title + " " + book.sub + ". Нові сцени, щойно автор їх напише." + (book.krapka ? "" : " Далі буде."))}</description>\n` +
    `    <language>uk</language>\n    <lastBuildDate>${last}</lastBuildDate>\n` +
    items.map((i) => i.s).join("") + `  </channel>\n</rss>\n`;
}

module.exports = { build, readBook };

if (require.main === module) {
  const out = build(fs.readFileSync(path.join(ROOT, "komediia.html"), "utf8"));
  const file = path.join(ROOT, "komediia.xml");
  if (process.argv.includes("--check")) {
    const now = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (now !== out) { console.error("komediia.xml is stale: run node tools/komediia-rss.js"); process.exit(1); }
    console.log("komediia.xml is up to date");
  } else {
    fs.writeFileSync(file, out);
    console.log("komediia.xml written");
  }
}
