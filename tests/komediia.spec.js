// «Божествєнна комедія»: the map of scenes, the two-floor вертеп, «Далі буде» and the RSS feed.
const { test, expect } = require('@playwright/test');
const rss = require('../tools/komediia-rss.js');
const fs = require('fs');
const path = require('path');

function watch(page) { const errs = []; page.on('pageerror', e => errs.push(String(e))); return errs; }
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} }); });

const ROOT = path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'komediia.html'), 'utf8');
const BOOK = rss.readBook(HTML);
const norm = s => s.replace(/\s+/g, ' ').trim();

test('Комедія opens with a map point for every scene and «Далі буде»', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/komediia.html');
  let n = 0; BOOK.branches.forEach(b => { n += b.chapters.length; });
  await expect(page.locator('#mapa a[data-ch]')).toHaveCount(n);
  for (const b of BOOK.branches) for (const c of b.chapters)
    await expect(page.locator(`#mapa a[data-ch="${b.id}/${c.id}"]`)).toHaveCount(1);
  if (!BOOK.krapka) await expect(page.locator('#mapa .tbc-sign')).toHaveCount(1);
  await page.locator('#follow').click();
  await expect(page.locator('#fpanel')).toBeVisible();
  await expect(page.locator('#fpanel')).toContainText('komediia.xml');
  expect(errs).toEqual([]);
});

for (const b of BOOK.branches) for (const c of b.chapters) {
  test(`вертеп ${b.id}/${c.id}: every figure speaks a line from the scene`, async ({ page }) => {
    const errs = watch(page);
    await page.goto(`/komediia.html#${b.id}/${c.id}`);
    await expect(page.locator('#vertep svg')).toHaveCount(1);
    const res = await page.evaluate(([bid, cid]) => {
      const B = JSON.parse(document.getElementById('book').textContent);
      const br = B.branches.find(x => x.id === bid), ch = br.chapters.find(x => x.id === cid);
      const sc = VV_VERTEP.scene(B, br, ch);
      return { text: VV_VERTEP.plain(ch.html), lines: [].concat.apply([], sc.items.map(it => it.lines)) };
    }, [b.id, c.id]);
    expect(res.lines.length).toBeGreaterThan(0);
    for (const l of res.lines) {
      expect(norm(res.text)).toContain(norm(l));
    }
    const figs = page.locator('#vertep .fig');
    expect(await figs.count()).toBeGreaterThan(0);
    await figs.first().click();
    await expect(page.locator('#vertep .say q')).not.toBeEmpty();
    expect(errs).toEqual([]);
  });
}

test('the author\'s last full stop takes «Далі буде» down', async ({ page }) => {
  await page.goto('/komediia.html');
  await page.evaluate(() => {
    const B = JSON.parse(document.getElementById('book').textContent); B.krapka = '2027-01-01';
    document.getElementById('mapa').innerHTML = VV_VERTEP.map(B, {});
  });
  await expect(page.locator('#mapa .tbc-sign')).toHaveCount(0);
});

test('komediia.xml is up to date', () => {
  const xml = fs.readFileSync(path.join(ROOT, 'komediia.xml'), 'utf8');
  expect(xml).toBe(rss.build(HTML));
});
