// The lock screen / Control Center card: the radio names its station, its show and its cover (navigator.mediaSession),
// and the card's buttons work the radio.
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} }); });

const card = page => page.evaluate(() => {
  const m = navigator.mediaSession && navigator.mediaSession.metadata;
  return m && { title: m.title, artist: m.artist, art: m.artwork[0].src, state: navigator.mediaSession.playbackState };
});

test('the playing card shows the station and its cover', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto('/index.html');
  await page.locator('.preset[data-s="sumishi"]').click();
  await page.locator('#sound').click();
  await expect.poll(() => card(page)).toMatchObject({ artist: 'Вайбкет FM · 88.1 суміші', state: 'playing' });
  expect((await card(page)).art).toMatch(/img\/radio\/sumishi\.jpg$/);
  expect((await page.request.get('/img/radio/sumishi.jpg')).ok()).toBe(true);
  await page.locator('#sound').click();
  await expect.poll(async () => (await card(page)).state).toBe('paused');
  expect(errs).toEqual([]);
});
