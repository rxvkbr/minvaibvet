// «Нижня палата» (palata.html): a resolution is written from the template, signed on the Diia portal and sent by mail as a PDF and a .p7s;
// the author reads it first. The page has no server behind it. The template is on the page itself. Without a mailbox (BOX) the page says it is closed instead of offering a dead link.
const { test, expect } = require('@playwright/test');
const LANGS = ['uk', 'en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh'];
const DIIA = 'https://diia.gov.ua/services/pidpisannya-dokumentiv';

async function open(page, { box = ['', ''] } = {}) {
  await page.route('**/palata.html', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text())
    .replace(/var BOX=\[.*?\];/, 'var BOX=' + JSON.stringify(box) + ';') }); });
  await page.goto('/palata.html');
}
const speak = async (page, l, skin = 'nebo') => { await page.evaluate(([a, b]) => { localStorage.setItem('lang', a); localStorage.setItem('vv-ui', JSON.stringify({ skin: b })); }, [l, skin]); await page.reload(); };

test('no mailbox yet: the page says so and offers no dead links', async ({ page }) => {
  await open(page);
  for (const id of ['#lyst', '#skr']) await expect(page.locator(id)).toBeHidden();
  await expect(page.locator('#zakryto')).toBeVisible();
  await expect(page.locator('a[href="' + DIIA + '"]')).toBeVisible();
});

test('with a mailbox the letter is ready, asks for both files and follows the language', async ({ page }) => {
  await open(page, { box: ['box', 'example.org'] });
  await expect(page.locator('#zakryto')).toBeHidden();
  for (const [l, want] of [['uk', 'Додаю два файли'], ['en', 'I attach two files']]) {
    await speak(page, l);
    const u = new URL(await page.locator('#lyst').getAttribute('href'));
    expect(u.protocol + u.pathname).toBe('mailto:box@example.org');
    expect(u.searchParams.get('body')).toContain(want);
    expect(u.searchParams.get('body')).toContain('.p7s');
  }
});

test('the template opens and copies in both languages; when copying is refused, the text is left selected', async ({ page }) => {
  await page.addInitScript(() => { window.__c = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => (window.__no ? Promise.reject(new Error('no')) : ((window.__c = t), Promise.resolve())) } }); });
  await open(page);
  for (const [id, first] of [['tUk', 'ПОСТАНОВА'], ['tEn', 'RESOLUTION']]) {
    const box = page.locator('details:has(#' + id + ')'), b = box.locator('button');
    await expect(b).toBeHidden(); await box.locator('summary').click(); await b.click();
    await expect(b).toHaveText('Скопійовано ✓');
    expect(await page.evaluate(() => window.__c)).toMatch(new RegExp('^' + first));
    await page.evaluate(() => { window.__no = true; document.execCommand = () => false; }); await b.click();
    await expect(b).toHaveText('Текст виділено: скопіюй його');
    expect(await page.evaluate(() => String(getSelection()))).toContain(first);
    await page.evaluate(() => { window.__no = false; });
  }
});

test('eight languages, phone to desktop, dark and light: nothing left in Ukrainian, nothing wider than the screen', async ({ page }) => {
  test.setTimeout(120000);
  await open(page, { box: ['a-rather-long-mailbox-name', 'example.org'] });
  for (const skin of ['nebo', 'nekro-s']) for (const l of LANGS) for (const w of [320, 390, 1280]) {
    await page.setViewportSize({ width: w, height: 800 }); await speak(page, l, skin);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const at = [skin, l, w].join(' ');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
    if (l === 'uk' || l === 'ru') continue;
    expect(await page.evaluate(() => { const o = [], t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = t.nextNode())) if (!n.parentElement.closest('script,style,[data-noi18n]') && /[А-Яа-яІіЇїЄєҐґ]/.test(n.nodeValue)) o.push(n.nodeValue.trim()); return o; }), at).toEqual([]);
  }
});
