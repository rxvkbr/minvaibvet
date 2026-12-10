// Draws the radio's cover art: img/radio/<station>.jpg, 512×512.
// The lock screen, Control Center and the Dynamic Island show it while a station plays (navigator.mediaSession).
// Each station has its own colours and its own picture, so a glance at the phone says which one plays.
// Run from the repo root: node tools/radio-art.js
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const http = require("http");

// station, frequency, short name, motif, gradient stops (top-left → bottom-right), accent
// The first stop matches the lamp in index.html (body[data-st=…]{--lamp}) closely enough to read as the same station.
const ST = [
  ["news", "89.3", "новини", "news", ["#ffb347", "#ff6a00", "#c2185b"], "#fff3c4"],
  ["son", "92.3", "сон", "moon", ["#3a2d8f", "#1b1464", "#0b0a2e"], "#c9d1ff"],
  ["weather", "95.5", "прогноз", "sun", ["#4fc3f7", "#1e88e5", "#ffd54f"], "#fffde7"],
  ["main", "102.4", "ефір", "waves", ["#ff5d47", "#ff2a68", "#7a0f3c"], "#ffe0d6"],
  ["sumishi", "88.1", "суміші", "keys", ["#ffe082", "#ffb300", "#8d4b00"], "#2b1600"],
  ["vals", "90.5", "вальс", "swirl", ["#e1bee7", "#b388ff", "#5e35b1"], "#ffffff"],
  ["akva", "97.7", "жібао", "sea", ["#64ffda", "#00bfa5", "#004d40"], "#e0fff7"],
  ["ledi", "99.3", "леді", "vinyl", ["#ffccbc", "#ff8a65", "#6d1b2c"], "#fff1ea"],
  ["soul", "101.1", "соул", "heart", ["#ff4081", "#d81b60", "#4a0026"], "#ffe3ee"],
  ["divy", "104.5", "діви", "pride", ["#e40303", "#ff8c00", "#732982"], "#ffffff"],
  ["podium", "105.5", "подіум", "spot", ["#a1c4fd", "#c2e9fb", "#fbc2eb"], "#2a1b3d"],
  ["music", "106.7", "музика", "disco", ["#ff4fae", "#9c27b0", "#1a0033"], "#ffe4f4"],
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

function draw([f, name, motif, stops, accent]) {
  const c = document.getElementById("c"), g = c.getContext("2d"), W = 512;
  g.save(); g.clearRect(0, 0, W, W);
  const lin = (x0, y0, x1, y1, cs) => { const l = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((s, i) => l.addColorStop(i / (cs.length - 1), s)); return l; };
  const rad = (x, y, r0, r1, cs) => { const l = g.createRadialGradient(x, y, r0, x, y, r1); cs.forEach((s, i) => l.addColorStop(i / (cs.length - 1), s)); return l; };
  let rnd = 1; for (const ch of f + name) rnd = (rnd * 31 + ch.charCodeAt(0)) % 2147483647;
  const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

  // background
  if (motif === "pride") {
    const cols = ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"];
    cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * W / 6, W, W / 6 + 1); });
  } else if (motif === "spot") {
    const cg = g.createConicGradient ? g.createConicGradient(0, W / 2, W / 2) : null;
    if (cg) { ["#ffd1dc", "#ffe8a3", "#c7f9cc", "#a0e7ff", "#d0b3ff", "#ffd1dc"].forEach((s, i, a) => cg.addColorStop(i / (a.length - 1), s)); g.fillStyle = cg; }
    else g.fillStyle = lin(0, 0, W, W, stops);
    g.fillRect(0, 0, W, W);
  } else {
    g.fillStyle = lin(0, 0, W, W, stops); g.fillRect(0, 0, W, W);
  }

  // motif
  g.save();
  if (motif === "news") {                          // ticker stripes and a headline column
    g.globalAlpha = 0.18; g.fillStyle = "#fff";
    for (let x = -W; x < W * 2; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 22, 0); g.lineTo(x + 22 - W, W); g.lineTo(x - W, W); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = "#1a0b00"; g.fillRect(0, 392, W, 52);
    g.fillStyle = "#ffe066"; g.font = "800 26px Unbounded"; g.textAlign = "left";
    g.fillText("ХОРОШІ НОВИНИ · ХОРОШІ НОВИНИ · ХОРОШІ", 14, 428);
  } else if (motif === "moon") {                   // stars, a crescent, a sleepy cloud
    for (let i = 0; i < 70; i++) { const r = R() * 2.2 + 0.4; g.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.6})`; g.beginPath(); g.arc(R() * W, R() * W * 0.75, r, 0, 7); g.fill(); }
    g.fillStyle = rad(380, 120, 10, 110, ["#fff9c4", "#ffe08288", "#ffe08200"]); g.fillRect(250, 0, 262, 260);
    g.save(); g.beginPath(); g.arc(380, 120, 62, 0, 7); g.clip();
    g.fillStyle = "#fff6c8"; g.fillRect(300, 40, 170, 170);
    g.fillStyle = lin(0, 0, W, W, stops); g.beginPath(); g.arc(408, 96, 54, 0, 7); g.fill(); g.restore();
    g.fillStyle = "#ffffff22"; [[60, 440, 70], [140, 420, 90], [250, 450, 80], [370, 430, 100], [470, 455, 70]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  } else if (motif === "sun") {                    // a sun with rays and a fat cloud
    g.translate(150, 150);
    for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = "#fff59d"; g.beginPath(); g.moveTo(0, -78); g.lineTo(12, -128); g.lineTo(-12, -128); g.fill(); }
    g.fillStyle = rad(0, 0, 10, 72, ["#fffde7", "#ffeb3b", "#ffc107"]); g.beginPath(); g.arc(0, 0, 70, 0, 7); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#ffffffee"; [[300, 440, 70], [380, 410, 90], [470, 440, 70], [230, 470, 60]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  } else if (motif === "waves") {                  // ON AIR: rings from a glowing lamp
    g.strokeStyle = "#ffffff"; g.lineCap = "round";
    for (let i = 1; i <= 6; i++) { g.globalAlpha = 0.55 - i * 0.07; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, 470, 60 + i * 62, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = rad(W / 2, 470, 4, 70, ["#ffffff", "#ffd0c8", "#ff5d4700"]); g.beginPath(); g.arc(W / 2, 470, 70, 0, 7); g.fill();
  } else if (motif === "keys") {                   // piano keyboard
    const y = 384, kw = W / 14;
    g.fillStyle = "#fffaf0"; g.fillRect(0, y, W, W - y);
    g.strokeStyle = "#00000033"; g.lineWidth = 2; for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo(i * kw, y); g.lineTo(i * kw, W); g.stroke(); }
    g.fillStyle = "#1b1006"; [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].forEach(i => g.fillRect((i + 1) * kw - kw * 0.3, y, kw * 0.6, 76));
    g.fillStyle = "#ffffff55"; for (let i = 0; i < 5; i++) { g.font = `${40 + i * 8}px serif`; g.fillText("♪♫♩♬♪"[i], 40 + i * 96, 120 + (i % 2) * 40); }
  } else if (motif === "swirl") {                  // a waltz: three-beat spirals
    g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.globalAlpha = 0.5;
    [[120, 400, 1], [270, 380, 1.3], [420, 410, 0.9]].forEach(([cx, cy, s]) => { g.beginPath(); for (let a = 0; a < 16; a += 0.1) { const r = 4 * a * s; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6); } g.stroke(); });
    g.globalAlpha = 0.35; g.font = "800 120px Unbounded"; g.fillStyle = "#fff"; g.fillText("3/4", 330, 140);
  } else if (motif === "sea") {                    // layered waves
    for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(255,255,255,${0.08 + k * 0.05})`; g.beginPath(); g.moveTo(0, W);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, 330 + k * 36 + Math.sin(x / 40 + k) * 14); g.lineTo(W, W); g.fill(); }
    g.fillStyle = "#ffffff99"; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(40 + R() * 430, 60 + R() * 200, 3 + R() * 9, 0, 7); g.fill(); }
  } else if (motif === "vinyl") {                  // a record peeking out
    g.translate(400, 420);
    g.fillStyle = "#151012"; g.beginPath(); g.arc(0, 0, 190, 0, 7); g.fill();
    g.strokeStyle = "#ffffff18"; g.lineWidth = 2; for (let r = 70; r < 186; r += 8) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.fillStyle = "#ff8a65"; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill(); g.fillStyle = "#151012"; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
  } else if (motif === "heart") {                  // a sunburst and a heart
    g.translate(W / 2, 430); g.globalAlpha = 0.18; g.fillStyle = "#fff";
    for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -520); g.lineTo(30, -520); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = "#fff0f5"; g.beginPath();
    g.moveTo(0, 40); g.bezierCurveTo(-110, -30, -60, -120, 0, -70); g.bezierCurveTo(60, -120, 110, -30, 0, 40); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
  } else if (motif === "pride") {                  // sparkles over the flag
    g.fillStyle = "#ffffffcc"; for (let i = 0; i < 14; i++) { const x = R() * W, y = R() * W, s = 4 + R() * 10; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s * 2); g.lineTo(x - s / 2, y); g.fill(); g.beginPath(); g.moveTo(x - s * 2, y); g.lineTo(x, y + s / 2); g.lineTo(x + s * 2, y); g.lineTo(x, y - s / 2); g.fill(); }
  } else if (motif === "spot") {                   // a runway under two spotlights
    g.fillStyle = "#ffffff66"; [[90, 0], [422, 0]].forEach(([x]) => { g.beginPath(); g.moveTo(x - 20, 0); g.lineTo(x + 20, 0); g.lineTo(W / 2 + 120, W); g.lineTo(W / 2 - 120, W); g.fill(); });
    g.fillStyle = "#2a1b3d"; g.beginPath(); g.moveTo(W / 2 - 60, 380); g.lineTo(W / 2 + 60, 380); g.lineTo(W / 2 + 170, W); g.lineTo(W / 2 - 170, W); g.fill();
    g.fillStyle = "#fff59d"; for (let i = 0; i < 6; i++) { const t = i / 5, y = 392 + t * 110, hw = 66 + t * 100; [-1, 1].forEach(s => { g.beginPath(); g.arc(W / 2 + s * hw, y, 4 + t * 3, 0, 7); g.fill(); }); }
  } else if (motif === "disco") {                  // a mirror ball
    g.translate(W / 2, 400);
    g.fillStyle = rad(-30, -40, 10, 120, ["#ffffff", "#e1bee7", "#7b1fa2"]); g.beginPath(); g.arc(0, 0, 110, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 110, 0, 7); g.clip();
    for (let y = -110; y < 110; y += 18) for (let x = -110; x < 110; x += 18) { g.fillStyle = `rgba(255,255,255,${R() * 0.5})`; g.fillRect(x + 1, y + 1, 16, 16); }
    g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.strokeStyle = "#ffffff55"; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = R() * Math.PI * 2; g.beginPath(); g.moveTo(W / 2, 400); g.lineTo(W / 2 + Math.cos(a) * 600, 400 + Math.sin(a) * 600); g.stroke(); }
  }
  g.restore();

  // a soft vignette so the text always reads
  g.fillStyle = rad(W / 2, 220, 40, 330, ["#00000000", "#00000000", "#00000040"]); g.fillRect(0, 0, W, W);

  // brand pill
  g.fillStyle = "#00000059"; const bw = 220; g.beginPath(); g.roundRect ? g.roundRect(W / 2 - bw / 2, 34, bw, 40, 20) : g.rect(W / 2 - bw / 2, 34, bw, 40); g.fill();
  g.fillStyle = "#fff"; g.font = "500 20px Unbounded"; g.textAlign = "center"; g.fillText("ВАЙБКЕТ FM", W / 2, 61);

  // frequency
  g.font = `800 ${f.length > 4 ? 138 : 158}px Unbounded`;
  g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#00000055"; g.strokeText(f, W / 2, 248);
  g.fillStyle = "#ffffff"; g.shadowColor = "#00000066"; g.shadowBlur = 24; g.fillText(f, W / 2, 248); g.shadowBlur = 0;

  // station name in a pill of the accent colour
  g.font = "800 40px Unbounded"; const tw = g.measureText(name).width + 56;
  g.fillStyle = accent; g.beginPath(); g.roundRect ? g.roundRect(W / 2 - tw / 2, 276, tw, 64, 32) : g.rect(W / 2 - tw / 2, 276, tw, 64); g.fill();
  const hex = accent.replace("#", ""), lum = (0.299 * parseInt(hex.slice(0, 2), 16) + 0.587 * parseInt(hex.slice(2, 4), 16) + 0.114 * parseInt(hex.slice(4, 6), 16)) / 255;
  g.fillStyle = lum > 0.55 ? "#1c0f24" : "#ffffff";
  g.fillText(name, W / 2, 322);
  return c.toDataURL("image/jpeg", 0.9).split(",")[1];
}

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch();
  const p = await browser.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.evaluate(() => document.fonts.ready);
  await p.addScriptTag({ content: "window.draw=" + draw.toString() });
  for (const [id, ...rest] of ST) {
    const data = await p.evaluate((args) => window.draw(args), rest);
    fs.writeFileSync(path.join(out, id + ".jpg"), Buffer.from(data, "base64"));
    console.log("img/radio/" + id + ".jpg");
  }
  await browser.close();
  server.close();
})();
