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
  await expect(page.locator('#sud')).toBeHidden();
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
  await open(page, '/podiaka.html?sud');
  await expect(page.locator('#sud')).toBeHidden();
});

test('Подяка: the page is no wider than the phone and asks only its own site', async ({ page, baseURL }) => {
  const asked = [], errs = [];
  page.on('request', (r) => asked.push(r.url())); page.on('pageerror', (e) => errs.push(String(e)));
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, `/podiaka.html?k=${KEY}&sud`);
  await page.fill('#nm', 'Максиміліан-Святополк Нечуй-Левицький-Перегаворський Третій');
  await expect(page.locator('#save')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(asked.filter((u) => !u.startsWith(baseURL) && !u.startsWith('blob:'))).toEqual([]);
  expect(asked.filter((u) => /%D0|Нечуй/i.test(u))).toEqual([]);
  expect(errs).toEqual([]);
});

test('Подяка: the sheet for the generous is a one-page A4 PDF with its own kind of number', async ({ page }) => {
  await open(page, `/podiaka.html?k=${KEY}&sud`);
  await page.fill('#gn', 'Леся');
  await expect(page.locator('#gsave')).toBeEnabled();
  const f = await save(page, '#gsave'), s = f.data.toString('latin1');
  expect(f.name).toBe(`hramota-shchedrosti-${T}-${code('Щ', T, 'леся')}.pdf`);
  expect(s.startsWith('%PDF-1.4')).toBe(true);
  expect(s).toContain('/MediaBox[0 0 595.28 841.89]');
  const at = +s.match(/startxref\n(\d+)/)[1];
  expect(s.slice(at, at + 4)).toBe('xref');
  s.slice(at).match(/\d{10} 00000 n/g).forEach((o, i) => expect(s.slice(+o.slice(0, 10)).startsWith(`${i + 1} 0 obj`)).toBe(true));
});

test('Подяка: the checker knows real numbers, look-alike letters, repeats and forgeries', async ({ page }) => {
  await open(page, `/podiaka.html?k=${KEY}&sud`);
  const lesia = `${T}-${code('', T, 'леся')}`, ivan = `Щ-${T}-${code('Щ', T, 'іван')}`, dar = `${T}-${code('', T, "дар'я")}`;
  const cyr = lesia.replace(/[ABEKMHPCTX]/g, (c) => ({ A: 'А', B: 'В', E: 'Е', K: 'К', M: 'М', H: 'Н', P: 'Р', C: 'С', T: 'Т', X: 'Х' }[c]));
  await page.fill('#chk', [`Леся, ${cyr}`, `леся ${lesia}`, `Іван № ${ivan}`, `${dar} Дар’я`, `Петро, ${lesia}`, `Леся, ${T}-${code('', T, 'леся', 'OTHERKEY')}`, 'просто рядок'].join('\n'));
  await page.click('#go');
  await expect(page.locator('#res li').first()).toHaveText('Справжніх номерів: 3 з 7');
  const marks = await page.locator('#res li').allTextContents();
  expect(marks.slice(1).map((x) => x[0]).join('')).toBe('✓✗✓✓✗✗✗');
  expect(marks[1]).toContain('24.12.2026, 13:04 за Києвом');
  expect(marks[2]).toContain('уже є в списку');
});

test('Подяка: the oak and the army load, and the rings differ from name to name but not from drawing to drawing', async ({ page }) => {
  const got = {};
  page.on('response', (r) => { const m = r.url().match(/img\/podiaka\/(\w+)\.webp/); if (m) got[m[1]] = r.status(); });
  await open(page, `/podiaka.html?k=${KEY}&sud`);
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
  expect(got).toEqual({ andriiko: 200, armiia: 200 });
});
