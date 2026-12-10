// The anonymous daily counter (vendor/stats.js): one "alive" message a day with a new random id each day, one "install"
// on first launch, only date/platform/version in the payload, and nothing at all when switched off or under Do Not Track.
// The broker is never reached: the MQTT library is swapped for a fake that hands every publish to the test.
const { test, expect } = require('@playwright/test');

const FAKE_MQTT = `window.mqtt={connect:function(url,opts){var h={},c={connected:false,
  on:function(e,f){(h[e]=h[e]||[]).push(f);return c;},
  publish:function(t,p,o,cb){window.__pub({url:url,clientId:opts.clientId,topic:t,payload:String(p),opts:o});setTimeout(function(){cb&&cb();},0);return c;},
  end:function(){c.connected=false;return c;}};
  setTimeout(function(){c.connected=true;(h.connect||[]).forEach(function(f){f();});},5);return c;}};`;

async function setup(page, { welcomed = true, dnt = false, gpc = false } = {}) {
  const pubs = [];
  await page.exposeFunction('__pub', (m) => { pubs.push(m); });
  await page.route('**/vendor/mqtt-5.16.1.min.js', (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE_MQTT }));
  await page.addInitScript(({ welcomed, dnt, gpc }) => {
    window.VV_STATS_DEV = true;   // the counter stays quiet on a developer's localhost unless told otherwise
    if (welcomed) try { localStorage.setItem('vv-welcome', '1'); } catch (e) {}
    if (dnt) Object.defineProperty(Navigator.prototype, 'doNotTrack', { get: () => '1' });
    if (gpc) Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true });
  }, { welcomed, dnt, gpc });
  return pubs;
}
const at = (page, iso) => page.clock.setFixedTime(new Date(iso));
const settle = (page) => page.waitForTimeout(3500);   // the counter waits 2 s after load
const kinds = (pubs) => pubs.map((p) => p.topic.split('/')[3]);
const ROADS = 2;   // every message goes to each road

test('one alive message a day, with a new random id the next day', async ({ page }) => {
  const pubs = await setup(page);
  await at(page, '2026-12-10T09:00:00Z');
  await page.goto('/index.html');
  await expect.poll(() => pubs.length, { timeout: 8000 }).toBe(ROADS);
  expect(kinds(pubs)).toEqual(['alive', 'alive']);                         // an existing device: no install
  const day1 = pubs[0].topic;
  expect(day1).toMatch(/^minvaibvet\/stats\/v1\/alive\/2026-12-10\/[0-9a-f]{24}$/);
  expect(pubs[1].topic).toBe(day1);                                        // the same message to both roads
  expect(new Set(pubs.map((p) => p.url)).size).toBe(ROADS);

  // later the same day: opening again sends nothing
  await at(page, '2026-12-10T21:30:00Z');
  await page.reload(); await settle(page);
  expect(pubs.length).toBe(ROADS);

  // the next day: one more, under a different id
  await at(page, '2026-12-11T07:00:00Z');
  await page.reload();
  await expect.poll(() => pubs.length, { timeout: 8000 }).toBe(2 * ROADS);
  const day2 = pubs[ROADS].topic;
  expect(day2).toMatch(/^minvaibvet\/stats\/v1\/alive\/2026-12-11\/[0-9a-f]{24}$/);
  expect(day2.split('/').pop()).not.toBe(day1.split('/').pop());
  await page.reload(); await settle(page);
  expect(pubs.length).toBe(2 * ROADS);
  // the id is not left behind once the day is counted
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vv-stats')).id)).toBeUndefined();
});

test('the payload holds only the date, the platform and the version', async ({ page }) => {
  const pubs = await setup(page, { welcomed: false });
  await at(page, '2026-12-10T12:00:00Z');
  await page.goto('/index.html');
  await expect.poll(() => pubs.length, { timeout: 8000 }).toBe(2 * ROADS);
  expect(kinds(pubs).sort()).toEqual(['alive', 'alive', 'install', 'install']);   // a first launch: install as well
  for (const p of pubs) {
    const body = JSON.parse(p.payload);
    expect(Object.keys(body).sort()).toEqual(['date', 'platform', 'version']);
    expect(body).toEqual({ date: '2026-12-10', platform: 'web', version: expect.stringMatching(/^\d+\.\d+\.\d+$/) });
    expect(p.topic).toMatch(/^minvaibvet\/stats\/v1\/(alive|install)\/2026-12-10\/[0-9a-f]{24}$/);
    expect(p.opts).toEqual({ qos: 1, retain: true, properties: { messageExpiryInterval: 259200 } });
    expect(p.clientId).toMatch(/^s_[0-9a-f]{24}$/);                         // a throwaway name, nothing from pairing
  }
  const [alive, install] = ['alive', 'install'].map((k) => pubs.find((p) => p.topic.includes('/' + k + '/')).topic.split('/').pop());
  expect(alive).not.toBe(install);                                          // the two cannot be joined by id
  // the install goes once only
  await at(page, '2026-12-11T12:00:00Z');
  await page.reload();
  await expect.poll(() => pubs.length, { timeout: 8000 }).toBe(3 * ROADS);
  expect(kinds(pubs.slice(2 * ROADS))).toEqual(['alive', 'alive']);
});

test('switched off in the Station builder: nothing is sent, and on again counts the day once', async ({ page }) => {
  const pubs = await setup(page);
  await page.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('vv-stats', JSON.stringify({ off: 1, inst: 'old' })); } });
  await at(page, '2026-12-10T09:00:00Z');
  await page.goto('/index.html?app#nalashtuvannia');
  const grp = page.locator('#s-nalashtuvannia .grp.stats');
  await expect(grp.locator('button', { hasText: 'Не рахувати' })).toHaveAttribute('aria-pressed', 'true');
  await settle(page);
  expect(pubs).toEqual([]);

  await grp.locator('button', { hasText: /^Рахувати$/ }).click();
  await expect.poll(() => pubs.length, { timeout: 8000 }).toBe(ROADS);
  await page.locator('#s-nalashtuvannia .grp.stats button', { hasText: 'Не рахувати' }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vv-stats')))).toMatchObject({ off: 1 });
  await page.goto('/index.html?app#nalashtuvannia'); await settle(page);
  expect(pubs.length).toBe(ROADS);
  await page.locator('#s-nalashtuvannia .grp.stats button', { hasText: /^Рахувати$/ }).click();   // back on the same day: already counted
  await settle(page);
  expect(pubs.length).toBe(ROADS);
});

test('Do Not Track or Global Privacy Control: nothing is sent', async ({ browser }) => {
  for (const flag of [{ dnt: true }, { gpc: true }]) {
    const page = await browser.newPage();
    const pubs = await setup(page, { welcomed: false, ...flag });
    await page.goto('/index.html?app#nalashtuvannia');
    await settle(page);
    expect(pubs).toEqual([]);
    await expect(page.locator('#s-nalashtuvannia .grp.stats button', { hasText: 'Не рахувати' })).toHaveAttribute('aria-pressed', 'true');
    await page.close();
  }
});

test('on a developer server the counter stays quiet', async ({ page }) => {
  const pubs = [];
  await page.exposeFunction('__pub', (m) => pubs.push(m));
  await page.route('**/vendor/mqtt-5.16.1.min.js', (r) => r.fulfill({ contentType: 'application/javascript', body: FAKE_MQTT }));
  await page.goto('/index.html');
  await settle(page);
  expect(pubs).toEqual([]);
});

test('the public counts page reads the daily totals', async ({ page }) => {
  await page.route('**/stats/daily.json', (r) => r.fulfill({ json: { days: {
    '2026-12-10': { alive: { web: 5, ios: 2 }, install: { ios: 1 } },
    '2026-12-11': { alive: { web: 3, android: 1, desktop: 1 } } } } }));
  await page.goto('/stats.html');
  const rows = page.locator('#t tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).locator('td')).toHaveText(['2026-12-11', '3', '·', '1', '1', '5', '·', '·', '·', '·', '0']);
  await expect(rows.nth(1).locator('td')).toHaveText(['2026-12-10', '5', '2', '·', '·', '7', '·', '1', '·', '·', '1']);
});
