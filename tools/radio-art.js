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
  ["mertva", "96.66", "мертва", "well", ["#3d5563", "#16222b", "#050809"], "#9fb6c3"],
  ["akva", "97.7", "жібао", "sea", ["#64ffda", "#00bfa5", "#004d40"], "#e0fff7"],
  ["ledi", "99.3", "леді", "vinyl", ["#ffccbc", "#ff8a65", "#6d1b2c"], "#fff1ea"],
  ["soul", "101.1", "соул", "heart", ["#ff4081", "#d81b60", "#4a0026"], "#ffe3ee"],
  ["divy", "104.5", "діви", "pride", ["#e40303", "#ff8c00", "#732982"], "#ffffff"],
  ["podium", "105.5", "подіум", "spot", ["#a1c4fd", "#c2e9fb", "#fbc2eb"], "#2a1b3d"],
  ["music", "106.7", "музика", "disco", ["#ff4fae", "#9c27b0", "#1a0033"], "#ffe4f4"],
  ["trasa", "107.7", "траса", "road", ["#ff7ad9", "#b44dff", "#2a0f3d"], "#2a0f3d"],
  ["blysk", "103.1", "блиск", "glitter", ["#ff9de2", "#c58cff", "#6a3fd0"], "#8fd3ff"],
  ["drazhe", "100.7", "драже", "dragee", ["#b8ec2c", "#ff7ac8", "#3a0f52"], "#c6ff4a"],
  ["sherbur", "93.3", "шербур", "umbrellas", ["#4a7dff", "#2a3fa8", "#141a4a"], "#ff8fb8"],
  ["zghasannia", "98.6", "згасання", "veil", ["#9d7bff", "#3a1d5c", "#07040d"], "#d6455d"],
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
  } else if (motif === "road") {
    // a pink highway drawn as pixel art: the scene is painted on a 128-pixel canvas and blown up four times without smoothing
    const P = 128, s = document.createElement("canvas"); s.width = s.height = P; const q = s.getContext("2d"), HZ = 70;
    const px = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
    ["#3a0f5c", "#561a7d", "#7a2596", "#a32fa8", "#cf46b5", "#ef6cc2", "#ff94cf"].forEach((col, i, a) => px(0, Math.round(i * HZ / a.length), P, Math.ceil(HZ / a.length) + 1, col));   // a banded dusk
    for (let i = 0; i < 26; i++) px(Math.floor(R() * P), Math.floor(R() * 34), 1, 1, R() < 0.5 ? "#ffd6f5" : "#ffffff");                                    // stars
    for (let y = -14; y <= 0; y++) { const hw = Math.round(Math.sqrt(196 - y * y)); if (y > -9 && y % 3 === 0) continue; px(64 - hw, HZ - 3 + y, hw * 2, 1, y < -8 ? "#fff3a8" : "#ffc36b"); }   // a striped sun sinking behind the road
    px(0, HZ - 4, P, 4, "#5a2a8a");                                                                                                                  // far hills
    for (let x = 0; x < P; x += 2) px(x, HZ - 6 - Math.round(2 + 2 * Math.sin(x / 7) + R() * 2), 2, 6, "#4a2276");
    const tree = (cx, base, r, dark, lite) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (x * x + y * y * 1.3 > r * r + R() * r * 1.6) continue; px(cx + x, base - r + y, 1, 1, (x + y) / r < -0.3 && R() < 0.7 ? lite : dark); } px(cx - 1, base, 2, 5, "#3b1d4a"); };
    px(0, HZ, P, P - HZ, "#2f7a5c");                                                                                                                 // the verge
    for (let y = HZ; y < P; y += 3) for (let x = (y % 2) * 2; x < P; x += 5) if (R() < 0.35) px(x, y, 1, 1, "#4fae7a");
    tree(12, HZ + 2, 11, "#1f6b4f", "#5fcf8e"); tree(30, HZ - 2, 8, "#236e52", "#6fd89a"); tree(116, HZ + 4, 13, "#1f6b4f", "#5fcf8e"); tree(98, HZ - 1, 8, "#236e52", "#6fd89a");
    for (let y = HZ; y < P; y++) { const k = (y - HZ) / (P - HZ), hw = 4 + k * 70, cx = 64; px(Math.round(cx - hw), y, Math.round(hw * 2), 1, k < 0.5 ? "#8a7a9e" : "#9a89ad");   // the road
      px(Math.round(cx - hw), y, Math.max(1, Math.round(1 + k * 3)), 1, "#ffd6f5"); px(Math.round(cx + hw - 1 - k * 3), y, Math.max(1, Math.round(1 + k * 3)), 1, "#ffd6f5");
      const dash = Math.floor(Math.pow(k, 0.6) * 9) % 2 === 0; if (dash) px(Math.round(cx - 0.5 - k * 1.5), y, Math.max(1, Math.round(1 + k * 3)), 1, "#fff6c9"); }
    px(0, 104, P, 24, "#ff4fb0"); px(0, 104, P, 2, "#ff94cf"); px(0, 106, P, 1, "#c2187e");                                                       // the dashboard, in pink
    px(54, 112, 20, 9, "#2a0f3d"); px(56, 114, 16, 5, "#5ff2ff"); px(58, 115, 2, 3, "#2a0f3d"); px(62, 115, 4, 3, "#2a0f3d"); px(68, 115, 2, 3, "#2a0f3d");   // a little radio, tuned
    for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180, R0 = 30; for (let t = -4; t <= 4; t++) { const rr = R0 + t + (R() < 0.35 ? (R() < 0.5 ? -1 : 1) : 0), x = Math.round(14 + Math.cos(r) * rr), y = Math.round(132 + Math.sin(r) * rr * 0.9);   // a fluffy pink steering wheel, bottom left
      if (y < P && y > 96) px(x, y, 1, 1, R() < 0.25 ? "#ffd6f5" : R() < 0.5 ? "#ff9ad5" : "#ff6cc4"); } }
    g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, W, W);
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
  } else if (motif === "well") {                   // looking down a stone well at night: rings of stone, black water, one ripple and the moon in it
    const cx = W / 2, cy = 410;
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(220,235,245,${0.15 + R() * 0.35})`; g.beginPath(); g.arc(R() * W, R() * 150, R() * 1.4 + 0.3, 0, 7); g.fill(); }
    g.fillStyle = "#0b1116"; g.beginPath(); g.ellipse(cx, cy, 250, 110, 0, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { const rx = 250 - k * 22, ry = 110 - k * 10;                                             // courses of stone going down
      for (let a = 0; a < 360; a += 15) { const r0 = a * Math.PI / 180, r1 = (a + 13) * Math.PI / 180;
        g.fillStyle = `rgba(${90 - k * 18},${105 - k * 20},${115 - k * 22},${0.9 - k * 0.15})`;
        g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, r0, r1); g.ellipse(cx, cy, rx - 18, ry - 8, 0, r1, r0, true); g.fill(); } }
    g.fillStyle = "#020405"; g.beginPath(); g.ellipse(cx, cy, 160, 70, 0, 0, 7); g.fill();                                // the water
    g.strokeStyle = "#9fb6c355"; g.lineWidth = 2; [30, 58, 90].forEach((r, i) => { g.globalAlpha = 0.7 - i * 0.2; g.beginPath(); g.ellipse(cx + 30, cy + 6, r, r * 0.42, 0, 0, 7); g.stroke(); });
    g.globalAlpha = 1; g.fillStyle = rad(cx - 40, cy - 8, 2, 26, ["#dfe9eecc", "#dfe9ee00"]); g.fillRect(cx - 70, cy - 40, 60, 60);   // the moon, drowned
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
  } else if (motif === "glitter") {                // sequins over a row of Dutch canal houses, one window lit for the home to come
    g.fillStyle = "#ffffffd9";
    [[60, 110, 7], [118, 300, 4], [150, 90, 5], [430, 120, 8], [470, 250, 5], [40, 230, 5], [380, 330, 4], [300, 100, 3], [250, 352, 5], [90, 350, 6], [462, 352, 4], [205, 110, 3], [350, 262, 3]].forEach(([x, y, s]) => {
      g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s * 2); g.lineTo(x - s / 2, y); g.fill();
      g.beginPath(); g.moveTo(x - s * 2, y); g.lineTo(x, y + s / 2); g.lineTo(x + s * 2, y); g.lineTo(x, y - s / 2); g.fill(); });
    const B = 468, houses = [[0, 70, 92, "step"], [70, 58, 110, "neck"], [128, 64, 84, "point"], [192, 62, 118, "step"], [254, 56, 96, "neck"], [310, 68, 106, "point"], [378, 60, 88, "step"], [438, 74, 112, "neck"]];
    const gable = (x, w, T, kind) => kind === "point" ? [[x, T + 30], [x + w / 2, T], [x + w, T + 30]]
      : kind === "neck" ? [[x, T + 30], [x + w * .25, T + 30], [x + w * .25, T], [x + w * .75, T], [x + w * .75, T + 30], [x + w, T + 30]]
      : [[x, T + 30], [x + w / 8, T + 30], [x + w / 8, T + 20], [x + w * 2 / 8, T + 20], [x + w * 2 / 8, T + 10], [x + w * 3 / 8, T + 10], [x + w * 3 / 8, T], [x + w * 5 / 8, T], [x + w * 5 / 8, T + 10], [x + w * 6 / 8, T + 10], [x + w * 6 / 8, T + 20], [x + w * 7 / 8, T + 20], [x + w * 7 / 8, T + 30], [x + w, T + 30]];   // a stepped gable
    houses.forEach(([x, w, h, kind], i) => {
      const T = B - h; g.fillStyle = i % 2 ? "#3a1458" : "#2a0d42"; g.beginPath(); g.moveTo(x, B);
      gable(x, w, T, kind).forEach(([px, py]) => g.lineTo(px, py)); g.lineTo(x + w, B); g.closePath(); g.fill();
      for (let y = T + 40; y < B - 16; y += 22) [x + w * .25 - 6, x + w * .75 - 6].forEach((wx, j) => {
        const lit = i === 3 && y === T + 62 && j === 0;
        if (lit) { g.fillStyle = rad(wx + 6, y + 7, 2, 34, ["#ffd36baa", "#ffd36b00"]); g.fillRect(wx - 30, y - 30, 72, 74); }
        g.fillStyle = lit ? "#ffd36b" : "#4f2470"; g.fillRect(wx, y, 12, 14); });
    });
    g.fillStyle = "#24103a"; g.fillRect(0, B, W, W - B);
    g.fillStyle = "#8fd3ff55"; [[20, 478, 60], [130, 490, 80], [300, 480, 70], [420, 498, 60], [60, 502, 50]].forEach(([x, y, l]) => g.fillRect(x, y, l, 2));
    g.fillStyle = "#ffd36b99"; [[200, 476, 12], [202, 486, 8], [203, 496, 6]].forEach(([x, y, l]) => g.fillRect(x, y, l, 2));
  } else if (motif === "dragee") {                // glossy sugar-coated sweets scattered around, and a silver flute across the bottom
    const D = [[58, 104, 22, -0.5, "#ff7ac8"], [118, 70, 17, 0.4, "#ffffff"], [438, 96, 24, 0.6, "#c6ff4a"], [470, 168, 16, -0.3, "#b9a7ff"], [38, 196, 15, 0.9, "#ffd36b"],
      [404, 52, 13, -0.8, "#8fd3ff"], [70, 392, 21, 0.3, "#c6ff4a"], [150, 372, 15, -0.6, "#ffd36b"], [356, 380, 18, 0.8, "#ff7ac8"], [452, 360, 20, -0.2, "#ffffff"], [250, 386, 13, 0.1, "#b9a7ff"]];
    D.forEach(([x, y, r, a, col]) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = "#00000040"; g.beginPath(); g.ellipse(3, 5, r, r * 0.7, 0, 0, 7); g.fill();
      g.fillStyle = rad(-r * 0.3, -r * 0.3, 1, r * 1.2, ["#ffffff", col, col]); g.beginPath(); g.ellipse(0, 0, r, r * 0.7, 0, 0, 7); g.fill();
      g.fillStyle = "#ffffffcc"; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.3, r * 0.32, r * 0.14, -0.3, 0, 7); g.fill();
      g.restore(); });
    g.save(); g.translate(W / 2, 452); g.rotate(-0.09);
    g.fillStyle = lin(0, -14, 0, 14, ["#ffffff", "#c9ced6", "#7d8591", "#e8ebef"]); g.beginPath(); g.roundRect ? g.roundRect(-236, -12, 472, 24, 12) : g.rect(-236, -12, 472, 24); g.fill();
    g.fillStyle = "#5a6270"; g.fillRect(-180, -12, 4, 24); g.fillRect(150, -12, 4, 24);
    g.fillStyle = "#2a2f38"; g.beginPath(); g.ellipse(-200, 0, 9, 5, 0, 0, 7); g.fill();
    [-110, -78, -46, 6, 38, 70, 102].forEach((x) => { g.fillStyle = lin(0, -9, 0, 9, ["#f4f6f8", "#9aa2ad"]); g.beginPath(); g.arc(x, 0, 9, 0, 7); g.fill(); g.fillStyle = "#4b525e"; g.beginPath(); g.arc(x, 0, 4, 0, 7); g.fill(); });
    g.restore();
  } else if (motif === "veil") {                   // stars going out, a gothic window glowing crimson in the dark, and a dusty record rising in front of it
    for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(235,225,255,${0.12 + R() * 0.4})`; g.beginPath(); g.arc(R() * W, R() * 170, R() * 1.5 + 0.3, 0, 7); g.fill(); }
    const cx = 196, sy = 452, w = 112;                                                                                  // the window: an equilateral pointed arch
    const arch = (k) => { const h = w / 2 - k; g.beginPath(); g.moveTo(cx - h, W + 2); g.lineTo(cx - h, sy); g.arc(cx + w / 2 - k, sy, w - 2 * k, Math.PI, Math.PI * 4 / 3); g.arc(cx - w / 2 + k, sy, w - 2 * k, Math.PI * 5 / 3, Math.PI * 2); g.lineTo(cx + h, W + 2); g.closePath(); };
    g.fillStyle = rad(cx, 440, 10, 190, ["#d6455d66", "#d6455d00"]); g.fillRect(0, 250, W, W - 250);                 // its glow on the dark
    arch(0); g.fillStyle = "#12081c"; g.fill();
    arch(9); g.fillStyle = rad(cx, 470, 6, 120, ["#ffd2c2", "#e2475f", "#5a0f2a"]); g.fill();
    g.strokeStyle = "#12081c"; g.lineWidth = 7; g.beginPath(); g.moveTo(cx, 392); g.lineTo(cx, W); g.stroke();       // the mullion and a rose at the top
    g.beginPath(); g.arc(cx, 392, 17, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 47, 470); g.lineTo(cx + 47, 470); g.stroke();
    const rx = 410, ry = 478, rr = 128;                                                                                 // the record
    g.fillStyle = "#00000066"; g.beginPath(); g.arc(rx + 6, ry + 8, rr, 0, 7); g.fill();
    g.fillStyle = rad(rx - 40, ry - 50, 10, rr, ["#2a2433", "#0b0910", "#050407"]); g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill();
    g.strokeStyle = "#ffffff14"; g.lineWidth = 1; for (let r = 46; r < rr - 4; r += 5) { g.beginPath(); g.arc(rx, ry, r, 0, 7); g.stroke(); }
    g.strokeStyle = "#b9a7ff40"; g.lineWidth = 3; g.beginPath(); g.arc(rx, ry, rr - 30, Math.PI * 1.1, Math.PI * 1.45); g.stroke();   // a sheen
    g.fillStyle = "#d6455d"; g.beginPath(); g.arc(rx, ry, 40, 0, 7); g.fill(); g.fillStyle = "#07040d"; g.beginPath(); g.arc(rx, ry, 5, 0, 7); g.fill();
    g.strokeStyle = "#f3e9ff99"; g.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2, r = 50 + R() * 70, l = 6 + R() * 14;   // dust and scratches: the crackle
      g.beginPath(); g.moveTo(rx + Math.cos(a) * r, ry + Math.sin(a) * r); g.lineTo(rx + Math.cos(a) * r + l, ry + Math.sin(a) * r - l * 0.4); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(243,233,255,${0.2 + R() * 0.5})`; g.fillRect(R() * W, 360 + R() * 152, 1.4, 1.4); }
  } else if (motif === "umbrellas") {             // rain on a street seen from above: open umbrellas in cobalt, pink and yellow
    g.strokeStyle = "#ffffff38"; g.lineWidth = 2; g.lineCap = "round";
    for (let i = 0; i < 70; i++) { const x = R() * 560 - 24, y = R() * W, l = 14 + R() * 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.28, y + l); g.stroke(); }
    const U = [[70, 112, 46, 0.2, "#ff8fb8"], [446, 118, 40, -0.4, "#ffd34a"], [52, 420, 54, 0.5, "#ffd34a"], [168, 452, 44, -0.2, "#4a7dff"],
      [292, 430, 50, 0.7, "#ff8fb8"], [420, 450, 52, 0.1, "#4a7dff"], [500, 330, 34, -0.6, "#ff8fb8"], [10, 290, 30, 0.3, "#4a7dff"]];
    U.forEach(([x, y, r, a, col]) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = "#00000045"; g.beginPath(); g.arc(5, 8, r, 0, 7); g.fill();
      for (let k = 0; k < 8; k++) {                 // eight panels, every other one in the light catching the rain
        const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4, am = (a0 + a1) / 2;
        g.fillStyle = k % 2 ? col : rad(0, 0, 1, r, ["#ffffff", col]);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
        g.quadraticCurveTo(Math.cos(am) * r * 0.86, Math.sin(am) * r * 0.86, Math.cos(a1) * r, Math.sin(a1) * r); g.closePath(); g.fill();
      }
      g.strokeStyle = "#00000030"; g.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) { const a0 = k * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); g.stroke(); }
      g.fillStyle = "#2a2f38"; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill();
      g.restore(); });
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
  g.font = `800 ${f.length > 5 ? 116 : f.length > 4 ? 138 : 158}px Unbounded`;   // 96.66 has five figures and a dot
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
  const want = process.argv.slice(2);              // node tools/radio-art.js trasa — draws only the named stations
  for (const [id, ...rest] of ST.filter(([id]) => !want.length || want.includes(id))) {
    const data = await p.evaluate((args) => window.draw(args), rest);
    fs.writeFileSync(path.join(out, id + ".jpg"), Buffer.from(data, "base64"));
    console.log("img/radio/" + id + ".jpg");
  }
  await browser.close();
  server.close();
})();
