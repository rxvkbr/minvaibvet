// podiaka.html: the thank-you certificate donors open from the jar. Numbers are checked against an independent HMAC,
// nothing typed may leave the page, and the picture must exist before the button can be pressed.
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');
const fs = require('fs');

const KEY = 'TESTKEY00000';
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const code = (kind, stamp, name, key = KEY) =>
  [...crypto.createHmac('sha256', key).update(`${kind}|${stamp}|${name}`).digest().subarray(0, 6)].map((x) => ABC[x & 31]).join('');
const T = '261224-1304';

// 13:04 in Kyiv is 11:04 UTC in winter
async function open(page, url) {
  await page.clock.setFixedTime(new Date('2026-12-24T11:04:30Z'));
  await page.goto(url);
  await page.waitForFunction(() => document.getElementById('img').naturalWidth > 0);
}
async function save(page, btn) {
  await page.evaluate(() => { navigator.canShare = () => false; });       // desktop path: a plain download
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(btn)]);
  return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) };
}

test('Подяка: a name gives a 2160×2700 picture whose number matches the key', async ({ page }) => {
  await open(page, `/podiaka.html?k=${KEY}`);
  await expect(page.locator('#nokey')).toBeHidden();
  await page.fill('#nm', '  Леся   Українка ');
  await expect(page.locator('#save')).toHaveText('Зберегти грамоту');
  const f = await save(page, '#save');
  expect(f.name).toBe(`hramota-minvaibvet-${T}-${code('', T, 'леся українка')}.png`);
  expect([f.data.readUInt32BE(16), f.data.readUInt32BE(20)]).toEqual([2160, 2700]);
});

test('Подяка: an empty name saves nothing; without a key it is a sample with no number', async ({ page }) => {
  await open(page, '/podiaka.html');
  await expect(page.locator('#nokey')).toBeVisible();
  await expect(page.locator('#save')).toBeDisabled();
  await page.fill('#nm', '   ');
  await page.waitForTimeout(400);
  await expect(page.locator('#save')).toBeDisabled();
  await page.fill('#nm', 'Анонім');
  await expect(page.locator('#save')).toBeEnabled();
  expect((await save(page, '#save')).name).toBe('hramota-minvaibvet.png');
});

test('Подяка: the page is no wider than the phone and asks only its own site', async ({ page, baseURL }) => {
  const asked = [], errs = [];
  page.on('request', (r) => asked.push(r.url())); page.on('pageerror', (e) => errs.push(String(e)));
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, `/podiaka.html?k=${KEY}`);
  await page.fill('#nm', 'Максиміліан-Святополк Нечуй-Левицький-Перегаворський Третій');
  await expect(page.locator('#save')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(asked.filter((u) => !u.startsWith(baseURL) && !u.startsWith('blob:'))).toEqual([]);
  expect(asked.filter((u) => /%D0|Нечуй/i.test(u))).toEqual([]);
  expect(errs).toEqual([]);
});

test('Подяка: nothing of the owner\'s half is on the site, even with the old ending', async ({ page }) => {
  const asked = [];
  page.on('request', (r) => asked.push(r.url()));
  await open(page, `/podiaka.html?k=${KEY}&sud`);
  await expect(page.locator('input')).toHaveCount(1);
  await expect(page.locator('textarea')).toHaveCount(0);
  expect(await page.content()).not.toMatch(/КЕП|Звірити|особливої щедрості/);
  expect(asked.filter((u) => /armiia/.test(u))).toEqual([]);
});

test('Подяка: the oak loads, and the rings differ from name to name but not from drawing to drawing', async ({ page }) => {
  const got = {};
  page.on('response', (r) => { const m = r.url().match(/img\/podiaka\/(\w+)\.webp/); if (m) got[m[1]] = r.status(); });
  await open(page, `/podiaka.html?k=${KEY}`);
  // a strip of the right edge, where there are only rings
  const strip = async (name) => {
    await page.fill('#nm', name);
    await expect(page.locator('#save')).toBeEnabled();
    return page.evaluate(async () => {
      const i = document.getElementById('img'); await i.decode();
      const c = document.createElement('canvas'); c.width = 60; c.height = 500;
      c.getContext('2d').drawImage(i, 2100, 200, 60, 500, 0, 0, 60, 500); return c.toDataURL();
    });
  };
  const a = await strip('Леся'), b = await strip('Іван'), again = await strip('Леся');
  expect(a).not.toBe(b); expect(again).toBe(a);
  expect(got).toEqual({ andriiko: 200 });
});
