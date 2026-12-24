// Separate pages wear the theme chosen on the main page (vendor/tema.js) and their «← назад» goes one level up (vendor/nazad.js).
// The first tests only read files: tema.js must carry the same palettes as index.html's skins, and every page that should
// follow the theme or step back must load the script before its own styles. The last ones open pages in the browser.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const VARS = ['--bakelite', '--panel', '--panel-edge', '--ivory', '--ivory-dim', '--amber', '--neon', '--mint', '--ink'];

function indexSkins() {
  const css = read('index.html').match(/<style id="skin-css">([\s\S]*?)<\/style>/)[1];
  const out = {};
  // a rule may name several skins: html[data-skin="nekro"],html[data-skin="nekro-m"]{…}; rules for a part of the page are skipped
  for (const m of css.matchAll(/((?:html\[data-skin="[a-z-]+"\],?)+)\{([^}]*)\}/g)) {
    const v = {};
    for (const d of m[2].matchAll(/(--[a-z-]+):([^;]+)/g)) v[d[1]] = d[2].trim();
    if (!VARS.every((k) => v[k])) continue;
    for (const n of m[1].matchAll(/data-skin="([a-z-]+)"/g)) out[n[1]] = VARS.map((k) => v[k].toLowerCase());
  }
  return out;
}
function temaPalettes() {
  const src = read('vendor/tema.js');
  const body = src.match(/var P=\{([\s\S]*?)\};/)[1];
  const out = {};
  for (const m of body.matchAll(/"([a-z-]+)":\[([^\]]*)\]/g)) out[m[1]] = m[2].split(',').map((s) => s.replace(/"/g, '').trim().toLowerCase());
  for (const m of src.matchAll(/P\["([a-z-]+)"\]=P\.([a-z]+);/g)) out[m[1]] = out[m[2]];   // aliases such as nekro-m
  return out;
}

// Pages that keep their own look on purpose (each is named in the pull request that added tema.js).
const OWN_LOOK = ['index.html', 'komediia.html', 'novynarnia.html', 'kaleidoskop.html', 'office.html', 'sova.html', 'stil.html',
  'racia.html', 'radbez.html', 'finansy.html', 'vidnovlennia.html', 'zahubyvsia.html', 'kava.html',
  'korabel.html', 'legion.html', 'polit.html', 'shkola.html', 'podiaka.html'];
// Built from rxvkbr/novynarnia every hour: they get the script there, not here.
const GENERATED = /^kolonka-.*\.html$/;

test('tema.js carries the same palettes as the main page skins', () => {
  const idx = indexSkins(), tema = temaPalettes();
  expect(Object.keys(idx).length).toBeGreaterThan(5);
  for (const [k, pal] of Object.entries(idx)) expect(tema[k], `skin ${k}`).toEqual(pal);
});

test('every themed page loads tema.js before its own styles', () => {
  const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !OWN_LOOK.includes(f) && !GENERATED.test(f));
  expect(pages.length).toBeGreaterThan(15);
  for (const f of pages) {
    const s = read(f), at = s.indexOf('<script src="vendor/tema.js"></script>'), style = s.indexOf('<style');
    expect(at, `${f} loads tema.js`).toBeGreaterThan(0);
    if (style > 0) expect(at, `${f}: tema.js before the first <style>`).toBeLessThan(style);
  }
});

// novynarnia.html has the same step back inline; office.html (Вайбкет Офіс) runs its own history of tabs.
test('every page with a back link loads nazad.js', () => {
  for (const f of fs.readdirSync(ROOT).filter((x) => x.endsWith('.html') && !['index.html', 'novynarnia.html', 'office.html'].includes(x) && !GENERATED.test(x))) {
    const s = read(f);
    if (/id="(back|bk)"|aria-label="Назад"|>←<\/a>/.test(s)) expect(s, f).toContain('<script src="vendor/nazad.js" defer></script>');
  }
});

test('a separate page paints in the chosen theme from the first frame', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-ui', JSON.stringify({ skin: 'nebo' })); localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  await page.goto('/privacy.html');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(10, 26, 51)');   // «Небо», not the old brown
});

test('«Ефір» leaves a page in its own colours', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-ui', JSON.stringify({ skin: 'efir' })); } catch (e) {} });
  await page.goto('/privacy.html');
  expect(await page.evaluate(() => document.getElementById('vv-tema').textContent)).toBe('');
});

test('«← назад» returns to the page the reader came from', async ({ page }) => {
  await page.goto('/merch.html');
  await page.evaluate(() => { const a = document.createElement('a'); a.href = 'privacy.html'; a.id = 'go'; a.textContent = 'go'; document.body.appendChild(a); });
  await page.click('#go');
  await page.waitForURL('**/privacy.html');
  await page.click('#back');
  await page.waitForURL('**/merch.html');
});
