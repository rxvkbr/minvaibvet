// Draws the 30 Game Center achievement images (1024x1024 PNG, opaque RGB) into images/ from achievements.json.
// Run from the repo root: node app/gamecenter/render.js  (needs Playwright's Chromium and the Noto Color Emoji font).
// Game Center shows them in a circle, so everything that matters stays inside it.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const data = require('./achievements.json');
const LV = [
  { ring: '#c79a3c', face: '#fbf3dc', ink: '#3a1f10', glow: '#f2e3bd33', mark: '📄' },        // Довідка: paper
  { ring: '#ff5d47', face: '#f6dcb4', ink: '#8a2a1c', glow: '#ff5d4740', mark: '📜' },        // Грамота: red seal
  { ring: '#f0a93a', face: '#ffd977', ink: '#5a3208', glow: '#f0a93a66', mark: '🏅' },        // Медаль: gold
];
const page = (icon, l) => `<!doctype html><meta charset=utf-8><style>
html,body{margin:0;width:1024px;height:1024px;background:radial-gradient(circle at 50% 38%,#4a2a17 0,#1a100b 72%);overflow:hidden}
.c{position:absolute;left:112px;top:112px;width:800px;height:800px;border-radius:50%;box-sizing:border-box;
 background:radial-gradient(circle at 50% 35%,#fff8 0,${LV[l].face} 55%);border:44px solid ${LV[l].ring};
 box-shadow:0 0 0 14px #1a100b,0 0 0 26px ${LV[l].ring}88,0 0 120px 40px ${LV[l].glow};display:grid;place-items:center}
.i{font:380px/1 "Noto Color Emoji";transform:translateY(-30px)}
.s{position:absolute;bottom:70px;left:0;right:0;text-align:center;font:0/0 a}
.s b{display:inline-block;width:62px;height:62px;margin:0 10px;border-radius:50%;background:${LV[l].ink};box-shadow:inset 0 -6px 0 #0004}
.s b.o{background:none;border:8px solid ${LV[l].ink}55;box-sizing:border-box}
</style><div class=c><div class=i>${icon}</div><div class=s>${[0,1,2].map(i=>`<b class="${i<=l?'':'o'}"></b>`).join('')}</div></div>`;
(async () => {
  const out = path.join(__dirname, 'images'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  for (const f of data.families) for (let l = 0; l < 3; l++) {
    await p.setContent(page(f.icon, l)); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, `vv.${f.id}.${l + 1}.png`), omitBackground: false });
  }
  await b.close();
  console.log('images ready:', fs.readdirSync(out).length);
})();
