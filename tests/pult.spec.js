// «Мій пульт» (pult.html): the page works by its own rules without any model, keeps private sections out unless
// the listener turned them on, sends the model only counts, and takes from the model nothing but known block ids.
const { test, expect } = require('@playwright/test');

function watch(page) { const errs = []; page.on('pageerror', e => errs.push(String(e))); return errs; }
async function lang(page, l) { await page.addInitScript(x => localStorage.setItem('lang', x), l); }
async function store(page, kv) { await page.addInitScript(o => { for (const k in o) localStorage.setItem(k, JSON.stringify(o[k])); }, kv); }
/* local evening, so the rules have a known part of the day */
async function at(page, hh) { const d = new Date(); d.setHours(hh, 15, 0, 0); await page.clock.setFixedTime(d); }
const ids = page => page.locator('#cards .blk').evaluateAll(xs => xs.map(x => x.dataset.id));

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} }); });

for (const l of ['uk', 'en', 'ar']) {
  test(`opens without errors in ${l}, by the rules`, async ({ page }) => {
    const errs = watch(page);
    await lang(page, l);
    await page.goto('/pult.html');
    const n = await page.locator('#cards .blk').count();
    expect(n).toBeGreaterThanOrEqual(4);
    expect(n).toBeLessThanOrEqual(6);
    await expect(page.locator('#src')).not.toHaveClass(/ai/);
    if (l === 'en') await expect(page.locator('#src b')).toHaveText('Arranged by simple rules');
    if (l === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    expect(errs).toEqual([]);
  });
}

test('evening with open chores: chores first, then the station', async ({ page }) => {
  const today = new Date(); const td = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
  await at(page, 20);
  await store(page, { spravy: { list: [{ t: 'посуд', rep: 0 }, { t: 'кіт', rep: 0, last: td, lastT: Date.now() }, { t: 'пошта', rep: 0 }] } });
  await page.goto('/pult.html');
  const got = await ids(page);
  expect(got[0]).toBe('spravy');
  await expect(page.locator('#cards .blk').first().locator('.body')).toContainText('2');
  expect(got).not.toContain('tysha');
  expect(got).not.toContain('finansy');
});

test('late at night: the sleep station comes first', async ({ page }) => {
  await at(page, 23);
  await page.goto('/pult.html');
  expect((await ids(page))[0]).toBe('vidbii');
});

test('a private section shows only after the listener turned it on', async ({ page }) => {
  await at(page, 20);
  await store(page, { 'vv-ui': { priv: { rec: true } } });
  await page.goto('/pult.html');
  expect(await ids(page)).toContain('tysha');
  expect(await ids(page)).not.toContain('finansy');
});

test('remove, restore, pin and forget are remembered', async ({ page }) => {
  await at(page, 10);
  await page.goto('/pult.html');
  const first = (await ids(page))[0];
  await page.locator(`#cards .blk[data-id="${first}"] [data-k="hide"]`).click();
  expect(await ids(page)).not.toContain(first);
  await page.reload();
  expect(await ids(page)).not.toContain(first);
  await page.locator(`#hidden button[data-id="${first}"]`).click();
  expect(await ids(page)).toContain(first);
  await page.locator('#cards .blk[data-id="dosiahnennia"] [data-k="pin"]').or(page.locator('#cards .blk').last().locator('[data-k="pin"]')).first().click();
  const pinned = (await ids(page))[0];
  await page.reload();
  expect((await ids(page))[0]).toBe(pinned);
  await page.locator('#sees summary').click();
  await page.locator('#forget').click();
  expect(await page.evaluate(() => localStorage.getItem('vv-pult'))).toBeNull();
});

test('the model gets counts only, and only known blocks come back', async ({ page }) => {
  await at(page, 20);
  await store(page, { spravy: { list: [{ t: 'SECRET-CHORE-TEXT', rep: 0 }] }, 'vv-ui': { priv: {} } });
  await page.addInitScript(() => {
    window.__asked = [];
    window.Capacitor = { isNativePlatform: () => true, Plugins: { Pult: {
      status: () => Promise.resolve({ available: true, reason: 'ok' }),
      arrange: a => { window.__asked.push(a); return Promise.resolve({ picks: [
        { block: 'kurs', reason: 'calm' }, { block: 'nope', reason: 'calm' }, { block: 'tysha', reason: 'own' },
        { block: 'kurs', reason: 'night' }, { block: 'biblioteka', reason: 'not_a_reason' }] }); } } } };
  });
  await page.goto('/pult.html');
  await expect(page.locator('#src')).toHaveClass(/ai/);
  const got = await ids(page);
  expect(got[0]).toBe('kurs');
  expect(got[1]).toBe('biblioteka');
  expect(got).not.toContain('nope');
  expect(got).not.toContain('tysha');
  expect(new Set(got).size).toBe(got.length);
  const asked = await page.evaluate(() => window.__asked[0]);
  expect(JSON.stringify(asked)).not.toContain('SECRET-CHORE-TEXT');
  expect(asked.blocks.map(b => b.id)).not.toContain('tysha');
  expect(asked.state).toContain('Chores today: 1 of 1 still open.');
});

test('when the model is off, the page says why and uses the rules', async ({ page }) => {
  await lang(page, 'en');
  await page.addInitScript(() => {
    window.Capacitor = { isNativePlatform: () => true, Plugins: { Pult: {
      status: () => Promise.resolve({ available: false, reason: 'off' }), arrange: () => Promise.reject(new Error('no')) } } };
  });
  await page.goto('/pult.html');
  await expect(page.locator('#src small')).toHaveText('The model appears once you turn on Apple Intelligence in Settings');
});

test('the page cannot reach the network', async ({ page }) => {
  const outside = [];
  page.on('request', r => { if (!r.url().startsWith('http://localhost:8766/')) outside.push(r.url()); });
  await page.goto('/pult.html');
  const res = await page.evaluate(() => fetch('/index.html').then(() => 'reached', () => 'blocked'));
  expect(res).toBe('blocked');
  expect(outside).toEqual([]);
});

test('index.html#tune=son tunes the radio to 92.3', async ({ page }) => {
  await page.goto('/index.html#tune=son');
  await expect(page.locator('.preset[data-s="son"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page).not.toHaveURL(/#tune=/);
});
