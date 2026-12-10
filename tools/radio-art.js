// Draws the radio's cover art: img/radio/<station>.jpg, 512×512.
// The lock screen, Control Center and the Dynamic Island show it while a station plays (navigator.mediaSession).
// Run from the repo root: node tools/radio-art.js
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const http = require("http");

// station, frequency, short name, lamp colour (index.html: body[data-st=…]{--lamp}), dial position (stations[…].pos)
const ST = [
  ["news", "89.3", "новини", "#f0a93a", 8],
  ["son", "92.3", "сон", "#8f9cf5", 24],
  ["weather", "95.5", "прогноз", "#6ec6ea", 38],
  ["main", "102.4", "ефір", "#ff5d47", 72],
  ["sumishi", "88.1", "суміші", "#ffd879", 2],
  ["vals", "90.5", "вальс", "#c3b1f2", 14],
  ["akva", "97.7", "жібао", "#4fd1a5", 49],
  ["ledi", "99.3", "леді", "#f0a58a", 56],
  ["soul", "101.1", "соул", "#e0527d", 65],
  ["divy", "104.5", "діви", "#ff5fb7", 80],
  ["podium", "105.5", "подіум", "#e8ecff", 85],
  ["music", "106.7", "музика", "#ff4fae", 91],
];

const root = path.join(__dirname, "..");
const out = path.join(root, "img", "radio");
fs.mkdirSync(out, { recursive: true });

const page = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/fonts.css"></head>
<body style="margin:0;background:#000"><canvas id="c" width="512" height="512"></canvas>
<div style="font-family:'PT Mono';position:absolute;opacity:0">0 а</div><div style="font-family:'Unbounded';font-weight:800;position:absolute;opacity:0">0 а</div>
<div style="font-family:'Unbounded';font-weight:500;position:absolute;opacity:0">0 а</div></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === "/") { res.setHeader("content-type", "text/html"); return res.end(page); }
  const f = path.join(root, decodeURIComponent(req.url.split("?")[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
  if (f.endsWith(".css")) res.setHeader("content-type", "text/css");
  if (f.endsWith(".woff2")) res.setHeader("content-type", "font/woff2");
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch();
  const p = await browser.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.evaluate(() => document.fonts.ready);
  for (const [id, f, name, lamp, pos] of ST) {
    const data = await p.evaluate(([f, name, lamp, pos]) => {
      const c = document.getElementById("c"), g = c.getContext("2d"), W = 512;
      g.clearRect(0, 0, W, W);
      // bakelite body with the station's lamp glowing behind the glass
      g.fillStyle = "#120b08"; g.fillRect(0, 0, W, W);
      let r = g.createRadialGradient(W * 0.5, W * 0.42, 10, W * 0.5, W * 0.42, W * 0.75);
      r.addColorStop(0, lamp + "cc"); r.addColorStop(0.35, lamp + "44"); r.addColorStop(1, "#00000000");
      g.fillStyle = r; g.fillRect(0, 0, W, W);
      // speaker grille: soft vertical slats at the bottom
      g.fillStyle = "#ffffff10";
      for (let x = 36; x < W - 30; x += 14) g.fillRect(x, 400, 6, 80);
      // brand
      g.fillStyle = "#ffffffd0"; g.font = "500 24px Unbounded"; g.textAlign = "center";
      g.fillText("ВАЙБКЕТ FM", W / 2, 70);
      // frequency
      g.fillStyle = "#fff"; g.shadowColor = lamp; g.shadowBlur = 34;
      g.font = `800 ${f.length > 4 ? 132 : 150}px Unbounded`;
      g.fillText(f, W / 2, 250);
      g.shadowBlur = 0;
      // station name
      g.fillStyle = lamp; g.font = "400 44px 'PT Mono'";
      g.fillText(name, W / 2, 316);
      // dial: ticks and the needle at the station's place
      const x0 = 56, x1 = W - 56, y = 366;
      g.strokeStyle = "#ffffff55"; g.lineWidth = 2;
      for (let i = 0; i <= 40; i++) {
        const x = x0 + (x1 - x0) * i / 40, h = i % 5 ? 8 : 16;
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y); g.stroke();
      }
      const nx = x0 + (x1 - x0) * pos / 100;
      g.strokeStyle = lamp; g.lineWidth = 5; g.shadowColor = lamp; g.shadowBlur = 14;
      g.beginPath(); g.moveTo(nx, y - 34); g.lineTo(nx, y + 8); g.stroke();
      g.shadowBlur = 0;
      return c.toDataURL("image/jpeg", 0.88).split(",")[1];
    }, [f, name, lamp, pos]);
    fs.writeFileSync(path.join(out, id + ".jpg"), Buffer.from(data, "base64"));
    console.log("img/radio/" + id + ".jpg");
  }
  await browser.close();
  server.close();
})();
