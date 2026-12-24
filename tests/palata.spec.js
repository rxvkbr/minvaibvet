// «Нижня палата» (palata.html): the page has no server behind it, so it must never say an idea was submitted.
// Two routes, picked by BOX in the page: a letter from the visitor's own mail, or the public GitHub Discussions form.
const { test, expect } = require('@playwright/test');
const LANGS = ['uk', 'en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh'];

async function open(page, { lang = 'uk', skin = 'nebo', box = null } = {}) {
  await page.addInitScript(([l, s]) => {
    try { localStorage.setItem('lang', l); localStorage.setItem('vv-ui', JSON.stringify({ skin: s })); } catch (e) {}
    window.__go = []; HTMLAnchorElement.prototype.click = function () { window.__go.push([this.href, this.target]); };   // nothing really opens
  }, [lang, skin]);
  if (box) await page.route('**/palata.html', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace('var BOX=["",""]', 'var BOX=' + JSON.stringify(box)) }); });
  await page.goto('/palata.html');
}
const fill = async (page) => { await page.fill('#nazva', 'Лавка & «тиша»'); await page.fill('#ideia', 'Рядок 1\nРядок 2 #?&'); await page.fill('#pidpys', 'Кіт'); };

test('an empty form opens nothing and says what is missing', async ({ page }) => {
  await open(page);
  await page.locator('#f button[type=submit]:visible').click();
  await expect(page.locator('#st')).toContainText('Ще не подано.');
  await expect(page.locator('#nazva')).toHaveAttribute('aria-invalid', 'true');
  expect(await page.evaluate(() => window.__go)).toEqual([]);
});

test('public route: the Reception form opens with the title, and the page still says «Ще не подано»', async ({ page }) => {
  await open(page); await fill(page);
  await page.locator('#f button[type=submit]:visible').click();
  const go = await page.evaluate(() => window.__go);
  expect(go.length).toBe(1);
  const u = new URL(go[0][0]);
  expect(u.origin + u.pathname).toBe('https://github.com/rxvkbr/novynarnia/discussions/new');
  expect(u.searchParams.get('title')).toBe('Нижня палата: Лавка & «тиша»');
  await expect(page.locator('#st')).toContainText('Ще не подано.');
});

test('mail route: a ready letter with the whole text, and the page still says «Ще не подано»', async ({ page }) => {
  await open(page, { box: ['box', 'example.org'] }); await fill(page);
  await page.locator('#f button[type=submit]:visible').click();
  const u = new URL((await page.evaluate(() => window.__go))[0][0]);
  expect(u.protocol + u.pathname).toBe('mailto:box@example.org');
  expect(u.searchParams.get('body')).toContain('Рядок 2 #?&');
  await expect(page.locator('#st')).toContainText('Ще не подано.');
  await expect(page.locator('#adr')).toHaveText('box@example.org');
});

test('when copying is refused, the ready text is shown', async ({ page }) => {
  await open(page); await fill(page);
  await page.evaluate(() => { document.execCommand = () => false; });
  await page.click('#copy');
  await expect(page.locator('#hotove')).toBeVisible();
  await expect(page.locator('#st')).toContainText('Скопіювати не вдалося.');
});

test('eight languages, phone to desktop, dark and light: nothing left in Ukrainian, nothing wider than the screen', async ({ page }) => {
  test.setTimeout(120000);
  await open(page);
  for (const skin of ['nebo', 'nekro-s']) for (const l of LANGS) for (const w of [320, 390, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    await page.addInitScript(([l, s]) => { localStorage.setItem('lang', l); localStorage.setItem('vv-ui', JSON.stringify({ skin: s })); }, [l, skin]);
    await page.reload();
    const at = [skin, l, w].join(' ');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
    if (l === 'uk' || l === 'ru') continue;
    expect(await page.evaluate(() => { const o = [], t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = t.nextNode())) if (!n.parentElement.closest('script,style,[data-noi18n]') && /[А-Яа-яІіЇїЄєҐґ]/.test(n.nodeValue)) o.push(n.nodeValue.trim()); return o; }), at).toEqual([]);
  }
});
