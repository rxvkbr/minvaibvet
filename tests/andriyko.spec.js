// «до Андрійка» (andriyko.html): a started phrase is continued on the device from the knight's lines in komediia.html.
// Nothing leaves the device until the reader connects a model, and names of people never get into the word chain.
const { test, expect } = require('@playwright/test');

function watch(page) { const errs = []; page.on('pageerror', e => errs.push(String(e))); return errs; }
async function openAt(page, lang) { await page.addInitScript(l => localStorage.setItem('lang', l), lang); await page.goto('/andriyko.html'); }

test('до Андрійка: continues a phrase on the device, without the network', async ({ page }) => {
  const errs = watch(page), out = [];
  page.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) out.push(r.url()); });
  await openAt(page, 'uk');
  await page.locator('#seed').fill('кіт');
  await page.locator('#go').click();
  await expect(page.locator('#paper')).toBeHidden();               // one word is not a phrase yet
  await page.locator('#seed').fill('Театр це');
  await page.locator('#go').click();
  await expect(page.locator('#paper')).toBeVisible();
  await expect(page.locator('#said')).toContainText(/^Театр це .{30,}[.!?…]$/s);
  await expect(page.locator('#src')).toContainText('без мережі');
  await expect(page.locator('#hits a').first()).toHaveAttribute('href', /^komediia\.html#[a-z]+\/[a-z0-9]+$/);
  expect(out).toEqual([]);
  expect(errs).toEqual([]);
});

test('до Андрійка: no names, private topics or excerpts of videos in the voice', async ({ page }) => {
  await openAt(page, 'uk');
  const text = await page.evaluate(() => ANDRIYKO.load().then(v => v.docs.map(d => d.text).join('\n')));
  expect(text.length).toBeGreaterThan(20000);
  expect(text).not.toMatch(/Ігор|Давид|Девід|Дейв|Катя|Наталі|діагноз|кетамін|лікарн/);
  expect(text).not.toMatch(/[а-яіїєґ,] [А-ЯІЇЄҐ][а-яіїєґ]{2,}/);
  expect(await page.evaluate(() => typeof window.ANDRIYKO_CORPUS)).toBe('undefined');
});

test('до Андрійка: a connected model gets the phrase; when it fails, the device answers', async ({ page }) => {
  await openAt(page, 'uk');
  let body, headers, ok = true;
  await page.route('https://api.anthropic.com/**', r => { body = r.request().postDataJSON(); headers = r.request().headers();
    return ok ? r.fulfill({ json: { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: 'відповідь моделі' }] }, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 529, json: {}, headers: { 'access-control-allow-origin': '*' } }); });
  await page.locator('#cfgS').click();
  await page.locator('#pre [data-k="proxy"]').click();
  await page.locator('#ep').fill('http://example.com/v1');
  await page.locator('#save').click();
  expect(await page.evaluate(() => ANDRIYKO.settings().endpoint)).toBe('');   // the key never goes over plain http
  await page.locator('#pre [data-k="claude"]').click();
  await page.locator('#key').fill('test-key');
  await page.locator('#save').click();
  await expect(page.locator('#now')).toContainText('api.anthropic.com');
  await page.locator('#seed').fill('Театр це');
  await page.locator('#go').click();
  await expect(page.locator('#said')).toHaveText('Театр це відповідь моделі');
  expect(body.messages).toEqual([{ role: 'user', content: 'Театр це' }]);
  expect(headers['x-api-key']).toBe('test-key');
  ok = false;
  await page.locator('#again').click();
  await expect(page.locator('#src')).toContainText('HTTP 529');
  await page.locator('#wipe').click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('andriyko-')))).toEqual([]);
});

test('до Андрійка speaks all eight languages, and «Ще» has its tile', async ({ page }) => {
  const errs = watch(page);
  const want = { uk: 'до Андрійка', en: 'to Andriyko', nl: 'naar Andriyko', de: 'an Andrijko', pl: 'do Andrijka', ru: 'к Андрийко', ar: 'إلى أندرييكو', zh: '致安德里伊科' };
  await page.goto('/andriyko.html');
  for (const [l, title] of Object.entries(want)) {
    await page.evaluate(x => localStorage.setItem('lang', x), l);
    await page.reload();
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.locator('html')).toHaveAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    await expect(page.locator('body')).not.toContainText('undefined');
  }
  expect(errs).toEqual([]);
  await page.goto('/index.html');
  expect(await page.evaluate(() => VV_TILES.some(t => t.go === 'andriyko' && t.kind === 'page'))).toBe(true);
});
