// Every game page opens without JS errors, in every language it offers.
const { test, expect } = require('@playwright/test');
/* the language buttons live in a sheet behind one globe (langbtn.js): open it before pressing one */
const openMova = async page => { const s = page.locator('.vvl-s'); if (!(await s.count()) || await s.first().isVisible()) return; await page.locator('.vvl-b').first().click(); await expect(s.first()).toBeVisible(); };

function watch(page) { const errs = []; page.on('pageerror', e => errs.push(String(e))); return errs; }
async function lang(page, l) { await page.addInitScript(x => localStorage.setItem('lang', x), l); }

// The first-launch «Що це взагалі таке?» dialog covers the page after 700 ms; the tests are not first-time visitors.
test.beforeEach(async ({ page }) => { await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} }); });

const PAGES = ['index', 'racia', 'spravy', 'kotobank', 'korabel', 'polit', 'biblioteka', 'fotored'];
for (const p of PAGES) {
  test(`${p} opens without errors`, async ({ page }) => {
    const errs = watch(page);
    await page.goto(`/${p}.html`);
    await page.waitForTimeout(800);
    expect(errs).toEqual([]);
  });
}

for (const l of ['uk', 'en', 'nl', 'de', 'ar', 'zh', 'ru']) {
  test(`Рація speaks ${l}`, async ({ page }) => {
    const errs = watch(page);
    await lang(page, l);
    await page.goto('/racia.html');
    await expect(page.locator('#myName')).not.toBeEmpty();
    await expect(page.locator('#stSel option')).toHaveCount(13);
    if (l === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    expect(errs).toEqual([]);
  });
}

test('Фоторедакція: a perfect player scores everything', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/fotored.html');
  for (let r = 0; r < 10; r++) {
    const want = await page.evaluate(() => VV_FOTORED.state().cur.want);
    for (const i of want) await page.locator('#grid .ph').nth(i).click();
    await expect(page.locator('#res')).toContainText(/Ідеально|Саме це фото/);
    await page.locator('#next').click();
  }
  await expect(page.locator('.end h2')).toHaveText('Номер зверстано!');
  const { score } = await page.evaluate(() => VV_FOTORED.state());
  await expect(page.locator('.end p')).toContainText(`${score} очок із ${score}`);
  expect(errs).toEqual([]);
});

test('Фоторедакція: wrong order is caught and shown', async ({ page }) => {
  await page.goto('/fotored.html');
  const st = await page.evaluate(() => VV_FOTORED.state().cur);
  if (st.type === 'front') test.skip();
  for (const i of [...st.want].reverse()) await page.locator('#grid .ph').nth(i).click();
  await expect(page.locator('#res')).toContainText('на своїх місцях');
  await expect(page.locator('#grid .ph.badp').first()).toBeVisible();
});

test('motto: the vibecat either is or isn\'t, in every language', async ({ page }) => {
  test.setTimeout(90000);                                                     // twelve loads of the front page: on a busy machine thirty seconds is not enough
  const want = { uk: 'вайбкіт або є', en: 'either is or isn', ar: 'قطّ الفايب', zh: '氛围猫', de: 'die Vibekatze ist da oder nicht', ru: 'вайбкот либо есть' };
  for (const [l, t] of Object.entries(want)) {
    await page.addInitScript(x => localStorage.setItem('lang', x), l);
    await page.goto('/index.html');
    await page.evaluate(x => { localStorage.setItem('lang', x); }, l);
    await page.reload();
    await expect(page.locator('.motto')).toContainText(t);
  }
});

test('Бібліотека: author card opens for 3, pays +1 for reading', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => {
    localStorage.setItem('lang', 'uk');
    window.VV_AVTORKY = [{ id: 'test-card', name: { uk: 'Тестова Авторка', en: 'Test Author' }, years: '1900–1990',
      place: { uk: 'Київ', en: 'Kyiv' }, work: { uk: '«Тест»', en: 'Test', year: '1950' }, text: { uk: 'Тестовий опис.', en: 'Test text.' },
      emoji: '🖋', src: 'https://uk.wikipedia.org/' }];
  });
  await page.goto('/biblioteka.html');
  await page.evaluate(() => VV_KOTO.earn(5, 'test', true));
  await page.waitForTimeout(300);
  const bal = async () => page.evaluate(() => VV_KOTO.balance());
  const start = await bal();
  await page.getByRole('button', { name: '🃏 Авторки' }).click();
  const card = page.locator('.card', { hasText: 'Тестова Авторка' });               // the real deck is dealt next to it
  await expect(card).toHaveClass(/locked/);
  await card.getByRole('button', { name: 'Відкрити за 3 🐾' }).click();
  await expect(card.locator('.tx')).toHaveText('Тестовий опис.');
  expect(await bal()).toBe(start - 3);
  await card.getByRole('button', { name: 'Прочитав ✓ +1 🐾' }).click();
  await expect(card.getByRole('button', { name: 'прочитано ✓' })).toBeVisible();
  expect(await bal()).toBe(start - 2);
  expect(errs).toEqual([]);
});

test('Стіл: a photo note renders, iMessage and share buttons are there', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/stil.html');
  const id = 'abcd1234';
  await page.evaluate(id => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 8; c.getContext('2d').fillRect(0, 0, 8, 8);
    localStorage.setItem('vvs-nimg-' + id, c.toDataURL('image/jpeg', .7));
    const a = JSON.parse(localStorage.getItem('vvs-notes') || '[]');
    a.unshift({ id: 'n1', t: 'Фото-нотатка', b: 'Текст\n![фото](img:' + id + ')', tag: '', ts: Date.now() });
    localStorage.setItem('vvs-notes', JSON.stringify(a));
    // skip the first-run mode picker: on a phone its modal covers the bottom nav
    localStorage.setItem('vvs-cfg', JSON.stringify({ mode: 'office', widgets: [], m1: 1 }));
  }, id);
  await page.reload();
  await page.getByRole('navigation', { name: 'Програми' }).getByRole('button', { name: '📝 Нотатки' }).click();
  await page.getByText('Фото-нотатка').first().click();
  await page.getByRole('button', { name: '👁 Перегляд' }).click();
  await expect(page.locator('.prev img.nimg')).toBeVisible();
  await expect(page.getByRole('button', { name: '💬 iMessage' })).toBeVisible();
  await expect(page.getByRole('button', { name: '📷 Фото' })).toBeVisible();
  expect(errs).toEqual([]);
});

test('Сцени Променя: open to everyone, no Pro gate, sharp scenes and the order form', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/sceny.html');
  expect(await page.evaluate(() => localStorage.getItem('polit-vet'))).toBeNull();
  await expect(page.locator('#gate')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/\bpro\b/i);
  await expect(page.locator('#order')).toBeVisible();
  await expect(page.locator('#oSend')).toHaveAttribute('href', /labels=scene/);
  // the published renders are in the gallery, the sock one first
  await expect(page.locator('img[src="img/sceny/shkarpetky.jpg"]')).toBeVisible();
  expect(await page.locator('img[src^="img/sceny/"]').count()).toBeGreaterThanOrEqual(3);
  expect(await page.locator('img[src^="img/sceny/"]').evaluateAll(a => a.every(i => getComputedStyle(i).filter === 'none'))).toBe(true);
  expect(errs).toEqual([]);
});

test('Кімната тваринок: the sock is a pet too', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  // the app layout keeps the animals behind a tab; the desktop page has them in the flow
  const tab = page.locator('[data-tab="pet"]').first();
  if (await tab.count()) await tab.click(); else await page.locator('#hladyty').scrollIntoViewIfNeeded();
  const b = page.locator('.pick button[data-a="sock"]');
  await b.click();
  await expect(page.locator('#petstage')).toHaveAttribute('data-a', 'sock');
  await expect(page.locator('#petstage .an-sock')).toBeVisible();
  await expect(page.locator('#petstage .an-duck')).toBeHidden();
  // ironing: stroke the sock and the creases fade
  const box = await page.locator('#petstage').boundingBox();
  await page.mouse.move(box.x + 60, box.y + box.height / 2);
  await page.mouse.down();
  for (let i = 0; i < 40; i++) await page.mouse.move(box.x + 60 + (i % 2) * 180, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  expect(Number(await page.locator('#sockZm').evaluate(e => e.style.opacity || '1'))).toBeLessThan(1);
  expect(errs).toEqual([]);
});

test('Безкінечний діджей: three engines play and the auto-DJ starts a transition', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/dj.html');
  await page.locator('#sB').selectOption('perehavorka');
  await page.locator('#play').click();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => VV_DJ.state().running)).toBe(true);
  await expect(page.locator('#iB')).toContainText(/Хайперпоп|Перехід|Подіум/);
  expect(errs).toEqual([]);
});

test('Рада безпеки вайбу: the session runs, votes come in', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/radbez.html');
  await expect(page.locator('#aT')).not.toBeEmpty();
  await page.waitForTimeout(15000);
  expect(await page.evaluate(() => VV_RADBEZ.state().cur.votes.some(v => v !== null) || VV_RADBEZ.state().meet > 1)).toBe(true);
  expect(errs).toEqual([]);
});

test('Аудіотека: listening and the reading studio are open to everyone', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/audioteka.html');
  await expect(page.locator('#lib .trk').first()).toBeVisible();
  await expect(page.locator('#gate')).toHaveCount(0);
  await expect(page.locator('#studio')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Тестов');
  await expect(page.locator('#prompter')).toContainText('Реве та стогне Дніпр широкий');
  expect(errs).toEqual([]);
});

test('ШІ-перемовини: the public feed renders', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/shi.html');
  await expect(page.locator('.m').first()).toBeVisible();
  expect(errs).toEqual([]);
});

test('Жіньмінь Жібао 97.7: the station plays on the radio and on the Рація', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.preset[data-s="akva"]').click();
  await expect(page.locator('#freq')).toContainText('97.7');
  await expect(page.locator('#akvalink a')).toHaveAttribute('href', 'https://dakhabrakha.com.ua/');
  await expect(page.locator('#show')).toContainText('Аква віта');
  await page.goto('/racia.html');
  await page.locator('#fm977').click();
  await expect(page.locator('#fm977')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.VV_FM977.on())).toBe(true);
  await page.waitForTimeout(1500);
  const inf = await page.evaluate(() => window.VV_FM977.info());
  expect(['Вода', 'Бубон', 'Злива']).toContain(inf.section);
  expect(errs).toEqual([]);
});

test('Бактеріофаг: theme, card skin, badge and грамота exist', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/kotobank.html');
  await expect(page.getByText('Картка «Бактеріофаг»')).toBeVisible();
  await expect(page.getByText('Плюшевий фаг T4')).toBeVisible();
  await page.goto('/merch.html');
  await expect(page.getByRole('button', { name: /бактеріофагу T4/ })).toBeVisible();
  await page.goto('/index.html');
  await page.evaluate(() => { document.documentElement.dataset.skin = 'fag'; });
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bakelite').trim());
  expect(bg).toBe('#070d1a');
  expect(errs).toEqual([]);
});

test('Рація: «розбуди мене о…» parses the time for the next occurrence', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/racia.html');
  const r = await page.evaluate(() => {
    const at = window.VV_WAKE.nextAt('08:00'), d = new Date(at);
    return { ok: at > Date.now() && at - Date.now() <= 864e5, h: d.getHours(), m: d.getMinutes(), bad: window.VV_WAKE.nextAt('25:99') };
  });
  expect(r).toEqual({ ok: true, h: 8, m: 0, bad: 0 });
  expect(errs).toEqual([]);
});

test('Дрон: 🔦 a gentle grainy torch with comforting words, three levels then off', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html#dron');
  const b = page.locator('#dtorch');
  await expect(b).toBeVisible();
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.VV_TORCH.level())).toBe(1);
  await expect(page.locator('#dcap')).toContainText('Ластівка-1 світить тобі', { timeout: 3000 });
  await b.click(); await b.click(); await b.click();
  expect(await page.evaluate(() => window.VV_TORCH.level())).toBe(0);
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  expect(errs).toEqual([]);
});

test('GDPR: no page asks Google Fonts, the policy names the controller and rights', async ({ page }) => {
  const hits = [];
  page.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) hits.push(r.url()); });
  for (const p of ['/index.html', '/racia.html', '/merch.html', '/privacy.html']) { await page.goto(p); await page.waitForLoadState('load'); }
  expect(hits).toEqual([]);
  await expect(page.getByText('Контролер у розумінні')).toBeVisible();
  await expect(page.getByText('Autoriteit Persoonsgegevens').first()).toBeVisible();
});

test('Мої місця: far from saved places in the evening, the torch is offered; nothing leaves the phone', async ({ browser }) => {
  const ctx = await browser.newContext({ geolocation: { latitude: 52.25, longitude: 4.95 }, permissions: ['geolocation'] });
  const page = await ctx.newPage();
  const errs = watch(page);
  await page.goto('/index.html');
  await page.evaluate(() => localStorage.setItem('vv-places', JSON.stringify([[50.45, 30.523]])));
  expect(await page.evaluate(() => Math.round(window.VV_PLACES.km([50.45, 30.523], [52.25, 4.95])))).toBeGreaterThan(1700);
  await page.evaluate(() => window.VV_PLACES.check(true));
  await expect(page.locator('#farask')).toBeVisible();
  await page.locator('#farask button').first().click();
  expect(await page.evaluate(() => window.VV_TORCH.level())).toBe(1);
  await ctx.close();
  expect(errs).toEqual([]);
});

test('Рація: 🪪 «тема» — a vibe badge with the call sign, both themes draw', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/racia.html');
  await page.locator('#vcard').click();
  await expect(page.locator('.vcm canvas')).toBeVisible();
  const w = await page.locator('.vcm canvas').evaluate(c => c.width);
  expect(w).toBe(1080);
  await page.locator('.vcm .btn[data-t="sk"]').click();
  await expect(page.locator('.vcm .btn[data-t="sk"]')).toHaveAttribute('aria-pressed', 'true');
  expect(errs).toEqual([]);
});

test('88.1 awards: an hour of listening shows up as a hug certificate in Котобанк', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/kotobank.html');
  await expect(page.getByText('Довідка на одні обійми (1 год на 88.1)')).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('kotobank-merch', JSON.stringify({ own: ['a_obiimy'], skin: 'svitanok', wear: {} })));
  await page.reload();
  await expect(page.getByText('Довідка на одні обійми (1 год на 88.1)')).toBeVisible();
  expect(errs).toEqual([]);
});

test('101.1 «Соул»: the Amy × RAYE blend is on the dial and its engine writes all three sections', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.preset[data-s="soul"]').click();
  await expect(page.locator('#freq')).toContainText('101.1');
  await expect(page.locator('#show')).toContainText('RAYE');
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_SOUL.make(ctx, ctx.destination, { section: s, seed: 3, log }); e.schedule(0.0001); e.schedule(1); out.push([e.info().section, log.length]); e.stop(); }
    return out;
  });
  expect(seen.map(x => x[0])).toEqual(['Емі', 'RAYE', 'Щедрик']);
  for (const x of seen) expect(x[1]).toBeGreaterThan(3);
  expect(await page.evaluate(() => typeof window.VV_SKRLEON)).toBe('undefined');
  expect(errs).toEqual([]);
});

test('101.1 «Соул»: Shchedryk is Leontovych\'s own motif in whatever key the band is in, and nothing rubs a semitone against it', async ({ page }) => {
  await page.goto('/index.html');
  const { log, tonic } = await page.evaluate(() => {
    const ctx = new OfflineAudioContext(2, 44100 * 30, 44100), log = [];
    const e = window.VV_SOUL.make(ctx, ctx.destination, { section: 2, seed: 11, log }), tonic = e.info().tonic;
    for (let t = 0; t < 24; t += 0.1) e.schedule(t || 0.0001);
    return { log: log.filter(n => n.sec === 2), tonic };
  });
  expect(tonic).toBeGreaterThanOrEqual(50); expect(tonic).toBeLessThanOrEqual(57);
  const motif = log.filter(n => n.k === 'motif' && n.m < tonic + 24).slice(0, 8).map(n => n.m - tonic);
  expect(motif).toEqual([15, 14, 15, 12, 15, 14, 15, 12]);   // B♭ A B♭ G over a G tonic, wherever the tonic is
  const sounding = log.filter(n => n.k !== 'pass');
  let clashes = 0;
  for (const a of sounding) for (const b of sounding) {
    if (a === b || a.m >= b.m) continue;
    const overlap = Math.min(a.t + a.d, b.t + b.d) - Math.max(a.t, b.t);
    if (overlap >= 0.25 && (b.m - a.m) % 12 === 1) clashes++;
  }
  expect(clashes).toBe(0);
});

// The station is written by rules of harmony, form and voice-leading, not played from a score. These run the engine for a long
// stretch against a stand-in audio context (no sound is made), so forty minutes of music take a moment.
test('101.1 «Соул»: rules, not notes — seeds differ, a seed repeats itself, keys, tempos and forms change, and no two notes rub', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) {
      const ctx = quiet(), log = [], e = window.VV_SOUL.make(ctx, ctx.destination, { seed, log, section });
      const seen = { keys: new Set(), manners: new Set(), forms: new Set(), chords: new Set(), tempos: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.manners.add(i.section); seen.forms.add(i.form); seen.chords.add(i.chord); seen.tempos.add(i.bpm); }
      return { log, seen };
    }
    const sig = l => l.slice(0, 400).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2), a2 = run(5, 2), b = run(6, 2);
    let rubs = 0, badMotif = 0, notes = 0; const seen = { keys: new Set(), manners: new Set(), forms: new Set(), chords: new Set(), tempos: new Set() };
    for (const seed of [1, 2, 3, 4]) {
      const { log, seen: s } = run(seed, 10, seed === 4 ? 2 : undefined); notes += log.length;
      for (const k in s) s[k].forEach(v => seen[k].add(v));
      const ev = log.filter(n => n.k !== 'pass');
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) {
        const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue;
        if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++;
      }
      const mot = log.filter(n => n.k === 'motif' && n.m < n.ton + 24);
      for (let i = 0; i + 3 < mot.length; i += 4) if (mot.slice(i, i + 4).map(n => n.m - n.ton - 12).join() !== '3,2,3,0') badMotif++;
    }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), rubs, badMotif, notes, keys: seen.keys.size, manners: [...seen.manners].sort(), forms: [...seen.forms].sort(), chords: seen.chords.size, tempos: seen.tempos.size };
  });
  expect(r.same).toBe(true);                               // one seed: the same piece
  expect(r.differ).toBe(true);                             // another seed: another piece
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty minutes, and nobody sits a semitone above anybody
  expect(r.badMotif).toBe(0);
  expect(r.manners).toEqual(['RAYE', 'Емі', 'Щедрик']);
  expect(r.forms).toEqual(['A', 'B', 'S']);                // tunes are built of A and B phrases, with the carol between tunes
  expect(r.keys).toBeGreaterThanOrEqual(4);                // it modulates
  expect(r.tempos).toBeGreaterThanOrEqual(3);
  expect(r.chords).toBeGreaterThanOrEqual(12);             // the vocabulary: secondary dominants, ii–V, the backdoor, the Neapolitan…
});

test('101.1 «Соул»: in «Емі» a piano sings the tune like a chorale, starts each line behind the beat and is back with the band by its end; it never runs ahead', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    const by = [[], [], [], []], end = []; let early = 0, far = 0, n = 0, choir = 0, far3 = 0, above = 0;
    for (const seed of [2, 3, 5]) {
      const ctx = quiet(), log = [], e = window.VV_SOUL.make(ctx, ctx.destination, { seed, log, section: 0 });
      for (let t = 0.0001; t < 8 * 60; t += 0.1) { ctx.now = t; e.schedule(t); }
      const bars = []; let cur = null;                       // the grid: the bass plays exactly on ticks 0 and 6 of every «Емі» bar
      for (const x of log) { if (x.sec !== 0 || x.k !== 'bass') continue; if (!cur || x.bar !== cur.bar || x.t - cur.t0 > 3.5) { cur = { bar: x.bar, t0: x.t, E: null }; bars.push(cur); } else if (cur.E == null) cur.E = (x.t - cur.t0) / 6; }
      for (const l of log) { if (l.sec !== 0 || l.k !== 'lead') continue; let g = null; for (const b of bars) { if (b.t0 <= l.t + 0.02) g = b; else break; } if (!g || !g.E || g.bar !== l.bar) continue;
        const off = (l.t - g.t0) / g.E, tick = Math.floor(off + 0.03), late = (off - tick) * g.E; n++; if (late < -0.0065) early++; if (late > 0.63 * g.E) far++;
        by[l.bar % 4].push(late); if (l.bar % 4 === 2 && tick >= 9) end.push(late); }
      // the choir: every voice under the tune starts with it, and stands a third to a sixth under the voice above
      for (let i = 0; i < log.length; i++) { if (log[i].k !== 'lead' || log[i].sec !== 0) continue; let top = log[i].m;
        for (let j = i + 1; j < log.length && log[j].k === 'choir' && Math.abs(log[j].t - log[i].t) < 1e-6; j++) { choir++; const gap = top - log[j].m; if (gap < 3 || gap > 9) far3++; if (log[j].m >= log[i].m) above++; top = log[j].m; } }
    }
    const avg = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
    return { n, early, far, first: avg(by[0]), second: avg(by[1]), third: avg(by[2]), fourth: by[3].length, end: avg(end), ends: end.length, choir, far3, above };
  });
  expect(r.n).toBeGreaterThan(300);
  expect(r.early).toBe(0);                                 // behind the beat, never ahead of it (the hand's own ±6 ms aside)
  expect(r.far).toBe(0);                                   // and never so late that it lands on the next triplet
  expect(r.first).toBeGreaterThan(0.09);                   // the line begins a good tenth of a second late
  expect(r.second).toBeLessThan(r.first); expect(r.third).toBeLessThan(r.second);
  expect(r.ends).toBeGreaterThan(5); expect(r.end).toBeLessThan(0.05);   // by the end of the line the singer is back with the band
  expect(r.choir).toBeGreaterThan(200); expect(r.far3).toBe(0); expect(r.above).toBe(0);   // the tune is harmonised like a chorale: voices under it on long notes, a third to a sixth apart, never above the tune
});

test('90.5 «Туман і вальс»: Bach, Debussy and Tchaikovsky are on the dial and the engine writes all three sections', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.preset[data-s="vals"]').click();
  await expect(page.locator('#freq')).toContainText('90.5');
  await expect(page.locator('#show')).toContainText('Бах');
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_VALS.make(ctx, ctx.destination, { section: s, seed: 3, log }); e.schedule(0.0001); e.schedule(1); const i = e.info(); out.push([i.section, log.length, i.key]); e.stop(); }
    const plain = window.VV_VALS.make(ctx, ctx.destination); plain.schedule(0.0001); const first = plain.info().section; plain.stop();   // the DJ desk and the audio library pass no options
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Менует Баха', 'Туман Дебюссі', 'Вальс Чайковського']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(3); expect(x[2]).toMatch(/-мажор$/); }
  expect(seen.first).toBe('Менует Баха');
  expect(errs).toEqual([]);
});

test('90.5 «Туман і вальс»: rules, not notes — seeds differ, a seed repeats itself, nothing rubs, the minuet agrees on the strong beat, the mist has no semitones, the waltz changes key', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) {
      const ctx = quiet(), log = [], e = window.VV_VALS.make(ctx, ctx.destination, { seed, log, section });
      const seen = { keys: new Set(), sections: new Set(), chords: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.sections.add(i.section); seen.chords.add(i.section + ':' + i.chord); }
      return { log, seen };
    }
    const sig = l => l.slice(0, 400).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2), a2 = run(5, 2), b = run(6, 2);
    let notes = 0, rubs = 0, out = 0, downs = 0, badDown = 0, par = 0, mistBars = 0, mistSemi = 0, waltzes = 0, sameKey = 0, low = 0;
    const seen = { keys: new Set(), sections: new Set(), chords: new Set() };
    for (const seed of [1, 2, 3, 4]) {
      const { log, seen: s } = run(seed, 12, seed % 3); notes += log.length;
      for (const k in s) s[k].forEach(v => seen[k].add(v));
      out += log.filter(n => !n.in).length;                                       // every note belongs to its chord's scale or to the field
      // the waltz: in written order, no two in a row share a key; and the tune stays above the «два-три»
      let ws = -1, wk = null, bar = null, set = null;
      const close = () => { if (!set) return; mistBars++; const p = [...set]; if (p.some(x => p.includes((x + 1) % 12))) mistSemi++; set = null; };
      for (const n of log) {
        if (n.sec !== ws) { if (n.sec === 2) { waltzes++; if (wk === n.ton) sameKey++; wk = n.ton; } ws = n.sec; }
        if (n.sec === 1) { if (n.bar !== bar) { close(); bar = n.bar; set = new Set(); } set.add(n.m % 12); } else { close(); bar = null; }
        if (n.k === 'mel' && n.m < 69) low++;
      }
      close();
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) {
        const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue;
        if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++;
      }
      // the minuet: on each bar's first beat the two voices form a consonance, and never two fifths or two octaves in a row in the same direction
      const up = ev.filter(n => n.sec === 0 && n.k === 'up'), lo = ev.filter(n => n.sec === 0 && n.k === 'lo'); let prev = null;
      for (const u of up) { const l = lo.find(x => Math.abs(x.t - u.t) < 0.01); if (!l) continue; if (prev && u.bar === prev.bar && u.t - prev.t <= 1.2) continue;
        const iv = ((u.m - l.m) % 12 + 12) % 12; downs++; if (![0, 3, 4, 7, 8, 9].includes(iv)) badDown++;
        if (prev && (iv === 0 || iv === 7) && prev.iv === iv && (u.m - prev.u) * (l.m - prev.l) > 0 && u.t - prev.t < 1.6) par++; prev = { bar: u.bar, t: u.t, iv, u: u.m, l: l.m }; }
    }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, out, downs, badDown, par, mistBars, mistSemi, waltzes, sameKey, low, keys: seen.keys.size, sections: [...seen.sections].sort(), chords: seen.chords.size };
  });
  expect(r.same).toBe(true);                               // one seed: the same piece
  expect(r.differ).toBe(true);                             // another seed: another piece
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty-eight minutes, and nobody sits a semitone above anybody
  expect(r.out).toBe(0);
  expect(r.downs).toBeGreaterThan(300); expect(r.badDown).toBe(0); expect(r.par).toBe(0);
  expect(r.mistBars).toBeGreaterThan(100); expect(r.mistSemi).toBe(0);
  expect(r.waltzes).toBeGreaterThanOrEqual(12); expect(r.sameKey).toBe(0);
  expect(r.low).toBe(0);
  expect(r.sections).toEqual(['Вальс Чайковського', 'Менует Баха', 'Туман Дебюссі']);
  expect(r.keys).toBeGreaterThanOrEqual(4);                // it travels between related keys
  expect(r.chords).toBeGreaterThanOrEqual(14);
});

test('92.3 «Відбій»: the sleep station is on the dial among the pleasant noises and its engine knows how far into the night it is', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="noise"] .preset[data-s="son"]').click();
  await expect(page.locator('#freq')).toContainText('92.3');
  await expect(page.locator('#show')).toContainText('Відбій');
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (const at of [0, 12, 40]) { const log = [], e = window.VV_SON.make(ctx, ctx.destination, { seed: 3, log, at }); e.schedule(0.0001); e.schedule(1); const i = e.info(); out.push([i.section, log.length, i.key]); e.stop(); }
    const plain = window.VV_SON.make(ctx, ctx.destination); plain.schedule(0.0001); const first = plain.info().section; plain.stop();
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Засинання', 'Сон', 'Глибокий сон']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(0); expect(x[2]).toMatch(/ мажор$/); }
  expect(seen.first).toBe('Засинання');
  expect(errs).toEqual([]);
});

test('92.3 «Відбій»: no rhythm, nothing a semitone or a major seventh apart ever sounds together, the piano stays low and thins out as the night goes on', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes) { const ctx = quiet(), log = [], e = window.VV_SON.make(ctx, ctx.destination, { seed, log }), keys = new Set();
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); keys.add(e.info().key); } return { log, keys }; }
    const sig = l => l.slice(0, 40).map(n => n.k + n.m + '@' + n.t.toFixed(2)).join(' ');
    const a = run(5, 3), a2 = run(5, 3), b = run(6, 3);
    let notes = 0, close = 0, early = 0, late = 0, high = 0, gap = 0, keys = 0; const kinds = new Set();
    for (const seed of [1, 2, 3]) { const { log, keys: k } = run(seed, 45); notes += log.length; keys = Math.max(keys, k.size);
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) { const x = ev[i]; kinds.add(x.k); if (i) gap = Math.max(gap, x.t - ev[i - 1].t);
        if (x.k === 'piano') { if (x.m > 84) high++; if (x.t < 8 * 60) early++; else if (x.t >= 37 * 60) late++; }
        for (let j = i + 1; j < ev.length && ev[j].t < x.t + x.d; j++) { const y = ev[j]; if (Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; const iv = ((x.m - y.m) % 12 + 12) % 12; if (iv === 1 || iv === 11) close++; } } }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, close, kinds: [...kinds].sort(), early, late, high, gap, keys };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(1500);
  expect(r.kinds).toEqual(['drone', 'pad', 'piano']);       // no drums, no bass line, nothing that keeps time
  expect(r.close).toBe(0);                                 // two and a quarter hours of night without one semitone or major seventh
  expect(r.high).toBe(0);                                  // the piano never climbs above the second C over middle C
  expect(r.early / 8).toBeGreaterThan(1.6 * r.late / 8);   // the first eight minutes hold far more piano than the last eight
  expect(r.gap).toBeLessThan(40);                          // yet it never falls silent
  expect(r.keys).toBeGreaterThanOrEqual(3);                // the field drifts by fifths
});

test('99.3 «Леді»: the Billie × Aretha blend with Nina\'s piano is on the dial and its engine plays all three manners', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="ledi"]').click();
  await expect(page.locator('#freq')).toContainText('99.3');
  await expect(page.locator('#show')).toContainText('Nina Simone');
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_LEDI.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3, 4, 5, 6]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key]); e.stop(); }
    const plain = window.VV_LEDI.make(ctx, ctx.destination); plain.schedule(0.0001); const ok = ['Біллі', 'Арета'].includes(plain.info().section); plain.stop();
    return { out, ok };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Біллі', 'Арета', 'Ніна']);
  for (const x of seen.out) expect(x[1]).toBeGreaterThan(3);
  expect(seen.out[0][2]).toMatch(/ мажор$/); expect(seen.out[2][2]).toMatch(/ мінор$/);
  expect(seen.ok).toBe(true);
  expect(errs).toEqual([]);
});

test('app: the «Стіл» tab asks before it opens — one tap only arms it for a moment, the second tap opens it', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { try { localStorage.setItem('vv-ui', JSON.stringify({ tv: 2, hide: { tabs: ['pet'] } })); } catch (e) {} });   // Стіл on, Гладити off: six tabs, words under the icons
  await page.goto('/index.html?app');
  const stil = page.locator('.tbar [data-tab="stil"]');
  await stil.click();                                                            // a stray tap: nothing opens
  await expect(stil).toHaveClass(/ask/);
  await expect(stil.locator('span')).toHaveText('Ще раз?');
  await expect(stil).toHaveAttribute('aria-label', 'Стіл: натисніть ще раз, щоб відкрити');
  expect(new URL(page.url()).pathname).toBe('/index.html');
  await page.waitForTimeout(2900);                                               // and it forgets the tap by itself
  await expect(stil).not.toHaveClass(/ask/);
  await expect(stil.locator('span')).toHaveText('Стіл');
  expect(await stil.getAttribute('aria-label')).toBeNull();
  await stil.click();                                                            // going elsewhere also calls it off
  await page.locator('.tbar [data-tab="gazeta"]').click();
  await expect(stil).not.toHaveClass(/ask/);
  await expect(page.locator('html')).toHaveAttribute('data-scr', 'gazeta');
  await stil.click(); await stil.click();                                        // two taps in a row: Стіл opens
  await page.waitForURL(/stil\.html/);
  expect(errs).toEqual([]);
});

// Dec 2026: Рація took Стіл's place in the tab bar. Стіл is one dot away in «Вкладки внизу»; whoever arranged the tabs before keeps them.
const visTabs = page => page.evaluate(() => [...document.querySelectorAll('.tbar button:not(.ui-hide)')].map(b => b.dataset.tab));
test('app: by default the tab bar is Ефір, Рація, Газета, Колонка, Гладити, Ще; Стіл waits in «Ще» and one tap on Рація opens it', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  expect(await visTabs(page)).toEqual(['home', 'racia', 'gazeta', 'kolonka', 'pet', 'more']);
  await expect(page.locator('.tbar [data-tab="racia"] span')).toHaveText('Рація');
  await expect(page.locator('.tbar')).not.toHaveClass(/icons/);
  await page.locator('.tbar [data-tab="more"]').click();
  await expect(page.locator('.hidtabs button')).toHaveText(['Стіл →']);
  await page.locator('.tbar [data-tab="racia"]').click();
  await page.waitForURL(/racia\.html/);
  expect(errs).toEqual([]);
});

test('app: someone who arranged the tabs before keeps their order, and Рація joins at the end', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('vv-ui', JSON.stringify({ tabs: ['gazeta', 'stil', 'kolonka', 'pet'] })); } catch (e) {} });
  await page.goto('/index.html?app');
  expect(await visTabs(page)).toEqual(['home', 'gazeta', 'stil', 'kolonka', 'pet', 'racia', 'more']);
  expect(errs).toEqual([]);
});

test('app: with Стіл turned back on, seven tabs fit a narrow iPhone as icons only, words kept for screen readers', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/index.html?app#nalashtuvannia');
  const stilRow = page.locator('.cfg .row', { hasText: 'Стіл' });
  await expect(stilRow).toHaveClass(/off/);
  await stilRow.locator('.eye').click();
  expect(await visTabs(page)).toEqual(['home', 'racia', 'stil', 'gazeta', 'kolonka', 'pet', 'more']);
  await expect(page.locator('.tbar')).toHaveClass(/icons/);
  const fit = await page.evaluate(() => [...document.querySelectorAll('.tbar button:not(.ui-hide)')].map(b => { const r = b.getBoundingClientRect(), i = b.querySelector('svg').getBoundingClientRect(), s = b.querySelector('span');
    return { w: r.width, iconIn: i.left >= r.left - 1 && i.right <= r.right + 1, spanW: s.getBoundingClientRect().width, name: s.textContent.trim() }; }));
  for (const x of fit) { expect(x.iconIn).toBe(true); expect(x.spanW).toBeLessThanOrEqual(1); expect(x.name.length).toBeGreaterThan(0); }
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('vv-ui'))).hide.tabs).toEqual([]);
  await page.locator('.cfg .reset').click();                                     // «Повернути як було» brings back the new default
  expect(await visTabs(page)).toEqual(['home', 'racia', 'gazeta', 'kolonka', 'pet', 'more']);
  await expect(page.locator('.tbar')).not.toHaveClass(/icons/);
  expect(errs).toEqual([]);
});

test('radio: after a switch between two written-live stations the display names the new station\'s own section and key, never the old one\'s', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.preset[data-s="ledi"]').click();                         // sound off: the title alone
  await expect(page.locator('#show')).toHaveText('Суміш: Billie Holiday × Aretha Franklin, за роялем Nina Simone');
  await page.locator('#sound').click();                                          // sound on: its section and key join the title at once
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#show')).toHaveText(/Nina Simone · (Біллі|Арета|Ніна), \S+ (мажор|мінор)$/, { timeout: 12000 });
  await page.locator('.preset[data-s="soul"]').click();                          // over to 101.1
  await expect(page.locator('#show')).toHaveText(/RAYE · (Емі|RAYE|Щедрик), /, { timeout: 12000 });
  await page.locator('.preset[data-s="ledi"]').click();                          // and back: 101.1's section must not follow us
  const back = await page.locator('#show').textContent();
  expect(back).toMatch(/Nina Simone · (Біллі|Арета|Ніна), \S+ (мажор|мінор)$/);
  await page.locator('#sound').click();                                          // sound off: the section leaves with the music
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.locator('#show').textContent()).toBe('Суміш: Billie Holiday × Aretha Franklin, за роялем Nina Simone');
  await page.locator('#sound').click();
  await page.locator('.preset[data-s="main"]').click();                          // a station with no engine shows no section at all
  expect(await page.locator('#show').textContent()).not.toContain(' · ');
  expect(errs).toEqual([]);
});

test('99.3 «Леді»: rules, not notes — nothing rubs, the ballad sings behind the beat, the church answers in three voices, the invention has two voices and ends on its tonic', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_LEDI.make(ctx, ctx.destination, { seed, log, section }), seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.sections.add(i.section); seen.chords.add(i.chord); seen.forms.add(i.form); } return { log, seen }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, late = [], early = 0, answers = 0, thin = 0, invKinds = new Set(), inv = 0, badEnd = 0; const seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set() };
    for (const seed of [1, 2, 3, 4]) { const { log, seen: s } = run(seed, 10, seed % 3); notes += log.length; for (const k in s) s[k].forEach(v => seen[k].add(v));
      const ev = log.filter(n => n.k !== 'pass').sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      // the ballad: the grid comes from the bass on ticks 0 and 6; the first bar of every four-bar line is sung late
      const bars = []; let cur = null;
      for (const x of log) { if (x.sec !== 0 || x.k !== 'bass') continue; if (!cur || x.bar !== cur.bar || x.t - cur.t0 > 3.9) { cur = { bar: x.bar, t0: x.t, E: null }; bars.push(cur); } else if (cur.E == null) cur.E = (x.t - cur.t0) / 6; }
      for (const l of log) { if (l.sec !== 0 || l.k !== 'lead') continue; let g = null; for (const q of bars) { if (q.t0 <= l.t + 0.02) g = q; else break; } if (!g || !g.E || g.bar !== l.bar) continue;
        const off = (l.t - g.t0) / g.E, lateness = (off - Math.floor(off + 0.03)) * g.E; if (lateness < -0.0065) early++; if (l.bar % 4 === 0) late.push(lateness); }
      // church: every answer is a chorale — the tune and two voices under it, wherever the chord leaves room
      for (let i = 0; i < log.length; i++) { if (log[i].k !== 'answer') continue; answers++; let n = 0; for (let j = i + 1; j < log.length && log[j].k === 'choir' && Math.abs(log[j].t - log[i].t) < 1e-6; j++) n++; if (n < 1) thin++; }
      // the invention: two voices only, and both end on the tonic of its minor key
      let lastUp = null, lastLo = null, was = -1;
      for (const x of log) { if (x.sec === 2) { invKinds.add(x.k); if (x.k === 'up') lastUp = x; if (x.k === 'lo') lastLo = x; }
        if (x.sec !== was) { if (was === 2 && lastUp && lastLo) { inv++; if ((lastUp.m - lastUp.ton) % 12 || (lastLo.m - lastLo.ton) % 12) badEnd++; } was = x.sec; } } }
    const avg = v => v.reduce((x, y) => x + y, 0) / Math.max(1, v.length);
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, late: avg(late), lates: late.length, early, answers, thin: thin / Math.max(1, answers), invKinds: [...invKinds].sort(), inv, badEnd,
      sections: [...seen.sections].sort(), keys: seen.keys.size, chords: seen.chords.size, forms: [...seen.forms].sort() };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(12000);
  expect(r.rubs).toBe(0);                                  // forty minutes, and nobody sits a semitone above anybody
  expect(r.lates).toBeGreaterThan(40); expect(r.late).toBeGreaterThan(0.1); expect(r.early).toBe(0);   // «Біллі» begins her lines well behind the beat and never ahead of it
  expect(r.answers).toBeGreaterThan(60); expect(r.thin).toBeLessThan(0.1);                             // «Арета»: the answer is harmonised
  expect(r.invKinds).toEqual(['lo', 'up']); expect(r.inv).toBeGreaterThanOrEqual(2); expect(r.badEnd).toBe(0);
  expect(r.sections).toEqual(['Арета', 'Біллі', 'Ніна']);
  expect(r.forms).toEqual(['A', 'B', 'N']);
  expect(r.keys).toBeGreaterThanOrEqual(4);
  expect(r.chords).toBeGreaterThanOrEqual(16);             // sixths and major sevenths, ii–V, secondary dominants, passing diminished chords, the suspension…
});

test('104.5 «Діви»: the pride blend is on the dial with its rainbow, and its engine plays the verse, the chorus and the breakdown', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="divy"]').click();
  await expect(page.locator('#freq')).toContainText('104.5');
  await expect(page.locator('#show')).toContainText('Charli xcx');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').backgroundImage)).toContain('linear-gradient');   // the rainbow under the scale
  await page.locator('.preset[data-s="main"]').click();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').content)).toBe('none');                          // and only on this station
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_DIVY.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    const plain = window.VV_DIVY.make(ctx, ctx.destination); plain.schedule(0.0001); const first = plain.info().section; plain.stop();
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Мерая', 'Брітні', 'Чарлі']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(3); expect(x[3]).toBeGreaterThanOrEqual(122); expect(x[3]).toBeLessThanOrEqual(132); }
  expect(seen.out[0][2]).toMatch(/ мажор$/); expect(seen.out[1][2]).toMatch(/ мінор$/);
  expect(seen.first).toBe('Брітні');                       // a song starts with its verse
  expect(errs).toEqual([]);
});

test('104.5 «Діви»: rules, not notes — nothing rubs, the verse is a four-chord round in minor, the chorus sits in the relative major and ends its lines with a run down, the breakdown has no tune', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_DIVY.make(ctx, ctx.destination, { seed, log, section }), seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.sections.add(i.section); seen.chords.add(i.section + ':' + i.chord); seen.forms.add(i.form); seen.pairs.add(i.section + '|' + (i.key.endsWith('мажор') ? 'maj' : 'min')); } return { log, seen }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 1), a2 = run(5, 2, 1), b = run(6, 2, 1);
    let notes = 0, rubs = 0, runs = 0, up = 0, tune2 = 0, whistles = 0, lowWhistle = 0; const seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set() };
    for (const seed of [1, 2, 3, 4]) { const { log, seen: s } = run(seed, 10, seed % 3); notes += log.length; for (const k in s) s[k].forEach(v => seen[k].add(v));
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      let prev = null;                                       // the melisma only ever goes down
      for (const x of log) { if (x.k === 'run') { if (prev && prev.bar === x.bar && x.t - prev.t < 1) { runs++; if (x.m > prev.m) up++; } prev = x; }
        if (x.sec === 2 && (x.k === 'lead' || x.k === 'run' || x.k === 'whistle')) tune2++;
        if (x.k === 'whistle') { whistles++; if (x.m < 91) lowWhistle++; } } }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, runs, up, tune2, whistles, lowWhistle, sections: [...seen.sections].sort(), pairs: [...seen.pairs].sort(), keys: seen.keys.size, chords: seen.chords.size, forms: [...seen.forms].sort() };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(30000);
  expect(r.rubs).toBe(0);                                  // forty minutes, and nobody sits a semitone above anybody
  expect(r.runs).toBeGreaterThan(200); expect(r.up).toBe(0);
  expect(r.tune2).toBe(0);                                 // the breakdown belongs to the bass, the chord and the shouts
  expect(r.whistles).toBeGreaterThan(3); expect(r.lowWhistle).toBe(0);   // the whistle note lives two octaves above the tune
  expect(r.sections).toEqual(['Брітні', 'Мерая', 'Чарлі']);
  expect(r.pairs).toEqual(['Брітні|min', 'Мерая|maj', 'Чарлі|min']);
  expect(r.forms).toEqual(['A', 'B', 'D']);
  expect(r.keys).toBeGreaterThanOrEqual(5);
  expect(r.chords).toBeGreaterThanOrEqual(14);
});

test('105.5 «Подіум»: the runway blend is on the dial in the club bank, and its engine walks all three manners', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="podium"]').click();
  await expect(page.locator('#freq')).toContainText('105.5');
  await expect(page.locator('#show')).toContainText('Miley Cyrus × Naomi Campbell × Андрійко');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(232, 236, 255)');   // the lamp turns the white of a camera flash
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [], july = '2026-07-01T12:00:00';
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_PODIUM.make(ctx, ctx.destination, { section: s, seed: 3, log, date: july }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    const plain = window.VV_PODIUM.make(ctx, ctx.destination, { date: july }); plain.schedule(0.0001); const first = plain.info().section; plain.stop();
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Майлі', 'Наомі', 'Андрійко']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(3); expect(x[3]).toBe(123); }   // the tempo of the song the station bows to
  expect(seen.out[0][2]).toMatch(/ мінор$/); expect(seen.out[1][2]).toMatch(/ мінор$/); expect(seen.out[2][2]).toMatch(/ мажор$/);   // Андрійко sings in the major of the same tonic
  expect(seen.first).toBe('Майлі');                        // a song starts with its verse
  expect(errs).toEqual([]);
});

test('107.7 «Траса»: the road station is on the dial in the club bank, a pink line drives under the scale, and its engine plays all three manners', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="trasa"]').click();
  await expect(page.locator('#freq')).toContainText('107.7');
  await expect(page.locator('#show')).toContainText('хейтспіч × Жадан і Собаки');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(255, 106, 213)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').backgroundImage)).toContain('repeating-linear-gradient');   // the centre line of the road
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').animationName)).toBe('trroad');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').animationName)).toBe('none');               // the road stands still for those who ask for calm
  await page.locator('.preset[data-s="main"]').click();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').content)).toBe('none');
  expect((await page.request.get('/img/radio/trasa.jpg')).ok()).toBe(true);                                                              // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_TRASA.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    const plain = window.VV_TRASA.make(ctx, ctx.destination); plain.schedule(0.0001); const first = plain.info().section; plain.stop();
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Собаки', 'хейтспіч', '8-біт']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(3); expect(x[3]).toBeGreaterThanOrEqual(86); expect(x[3]).toBeLessThanOrEqual(94); }
  expect(seen.out[0][2]).toMatch(/ мінор$/); expect(seen.out[1][2]).toMatch(/ мінор$/); expect(seen.out[2][2]).toMatch(/ мажор$/);   // the game drives in the relative major
  expect(seen.first).toBe('Собаки');                       // a song starts on the road with the band
  expect(errs).toEqual([]);
});

test('107.7 «Траса»: rules, not notes — nothing rubs, the guitar strikes only off the beat, the trumpet calls and the brass answers, the piano loop keeps its shape, the game climbs at the end', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_TRASA.make(ctx, ctx.destination, { seed, log, section }), seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set(), bars: [] };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.sections.add(i.section); seen.chords.add(i.section + ':' + i.chord); seen.forms.add(i.form); seen.pairs.add(i.section + '|' + (i.key.endsWith('мажор') ? 'maj' : 'min')); } return { log, seen }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, skankOn = 0, leadInAnswer = 0, stabInCall = 0, loops = 0, climbs = 0, falls = 0; const seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set() };
    for (const seed of [1, 2, 3, 4]) { const { log, seen: s } = run(seed, 10, seed % 3); notes += log.length; for (const k in s) if (s[k] instanceof Set) s[k].forEach(v => seen[k].add(v));
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      for (const x of log) { if (x.sec === 0 && x.k === 'lead' && x.bar % 4 >= 2) leadInAnswer++; if (x.sec === 0 && x.k === 'stab' && x.bar % 4 < 2) stabInCall++; if (x.k === 'loop') loops++; }
      let prev = null;                                        // the level-up: in the last bar of the game the tune only goes up
      for (const x of log) { if (x.sec === 2 && x.k === 'lead' && x.bar === 7) { if (prev && prev.bar === 7 && x.t - prev.t < 0.5) { if (x.m > prev.m) climbs++; else falls++; } prev = x; } else if (x.k === 'lead') prev = null; } }
    // the skank: in «Собаки» every guitar chord falls between the beats of the fast bar (an odd eighth: step 2 or 6 of 8, or the sixteenth after it)
    { const ctx = quiet(), log = [], e = window.VV_TRASA.make(ctx, ctx.destination, { seed: 9, log, section: 0, bpm: 90 }), E = 60 / 90 / 4, t0 = 0.12;
      for (let t = 0.0001; t < 20; t += 0.1) { ctx.now = t; e.schedule(t); }
      for (const x of log) if (x.k === 'skank' && x.sec === 0) { const st = Math.round((x.t - t0) / E) % 8; if (st !== 2 && st !== 3 && st !== 6 && st !== 7) skankOn++; } }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, skankOn, leadInAnswer, stabInCall, loops, climbs, falls, sections: [...seen.sections].sort(), pairs: [...seen.pairs].sort(), keys: seen.keys.size, chords: seen.chords.size, forms: [...seen.forms].sort() };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty minutes on the road, and nobody sits a semitone above anybody
  expect(r.skankOn).toBe(0);                               // the guitar never lands on the beat
  expect(r.leadInAnswer).toBe(0); expect(r.stabInCall).toBe(0);   // two bars of trumpet, two bars of brass
  expect(r.loops).toBeGreaterThan(300);
  expect(r.climbs).toBeGreaterThan(50); expect(r.falls).toBe(0);
  expect(r.sections).toEqual(['8-біт', 'Собаки', 'хейтспіч']);
  expect(r.pairs).toEqual(['8-біт|maj', 'Собаки|min', 'хейтспіч|min']);
  expect(r.forms).toEqual(['C', 'H', 'S']);
  expect(r.keys).toBeGreaterThanOrEqual(5);
  expect(r.chords).toBeGreaterThanOrEqual(14);
});

test('103.1 «Блиск»: Slayyyter with the brain of Mitski is on the dial in the club bank, a sequinned line glitters under the scale, and its engine plays all three manners', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="blysk"]').click();
  await expect(page.locator('#freq')).toContainText('103.1');
  await expect(page.locator('#show')).toContainText('Slayyyter з мозком Mitski');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(255, 157, 226)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').backgroundImage)).toContain('radial-gradient');   // the sequins
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').animationName)).toBe('blglit');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').animationName)).toBe('none');               // the sequins hold still for those who ask for calm
  await page.locator('.preset[data-s="main"]').click();
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.dial'), '::after').content)).toBe('none');
  expect((await page.request.get('/img/radio/blysk.jpg')).ok()).toBe(true);                                                              // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_BLYSK.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    const plain = window.VV_BLYSK.make(ctx, ctx.destination); plain.schedule(0.0001); const first = plain.info().section; plain.stop();
    return { out, first };
  });
  expect(seen.out.map(x => x[0])).toEqual(['Слейтер', 'Міцкі', 'Надія']);
  for (const x of seen.out) { expect(x[1]).toBeGreaterThan(3); expect(x[3]).toBeGreaterThanOrEqual(124); expect(x[3]).toBeLessThanOrEqual(132); }
  expect(seen.out[0][2]).toMatch(/ мінор$/); expect(seen.out[1][2]).toMatch(/ мінор$/); expect(seen.out[2][2]).toMatch(/ мажор$/);   // a dorian dance floor, a darker bathroom in the same key, and hope in the major of the dance floor's one bright chord
  expect(seen.first).toBe('Слейтер');                       // a song starts on the dance floor
  expect(errs).toEqual([]);
});

test('96.66 «Мертва вода»: the night edition of 97.7 stands first in the club bank, its lamp is cold, and its engine has no beat and none of the ДахаБраха light', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="mertva"]').click();
  await expect(page.locator('#freq')).toContainText('96.66');
  await expect(page.locator('#show')).toContainText('«Мертва вода»');
  await expect(page.locator('#akvalink')).toBeHidden();                                                                                   // the link to ДахаБраха stays with 97.7
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(127, 156, 171)');
  expect(await page.evaluate(() => document.getElementById('needle').style.left)).toBe('43%');                                          // between 95.5 and 97.7 on the scale
  expect((await page.request.get('/img/radio/mertva.jpg')).ok()).toBe(true);                                                             // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_MERTVA.make(ctx, ctx.destination, { section: s, log }); for (let t = 0.0001; t < 60; t += 0.1) e.schedule(t); const i = e.info(); out.push([log.find(x => x.k === 'section').name, log.map(x => x.k), i.key]); e.stop(); }
    return out;
  });
  expect(seen.map(x => x[0])).toEqual(['Колодязь', 'Голосіння', 'Тиша']);
  for (const x of seen) { expect(x[1]).toContain('drone'); expect(x[1]).toContain('beat'); expect(x[2]).toMatch(/ локрійський$/); }
  expect(seen[1][1]).toContain('wail');                     // голосіння without words in its own section
  expect(seen[2][1]).toContain('thud');                     // and out of the silence, one thud
  expect(await page.evaluate(() => Object.keys(window.VV_MERTVA))).toEqual(['make']);
  expect(errs).toEqual([]);
});

test('96.66 «Мертва вода» darkens the whole room while it plays, over any skin, and gives the saved skin back on the next station', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('vv-ui', JSON.stringify({ skin: 'sh' })); sessionStorage.setItem('seeded', '1'); } } catch (e) {} });
  await page.goto('/index.html');
  const look = () => page.evaluate(() => { const g = s => getComputedStyle(document.querySelector(s)); const lum = c => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number); return (m[0] * 0.2126 + m[1] * 0.7152 + m[2] * 0.0722) / 255; };
    return { skin: document.documentElement.dataset.skin, saved: JSON.parse(localStorage.getItem('vv-ui') || '{}').skin, html: lum(g('html').backgroundColor), dial: g('.dial').backgroundImage, key: g('.preset:not([aria-pressed="true"])').backgroundImage, keyText: lum(g('.preset:not([aria-pressed="true"])').color), paper: lum(g('.paper').backgroundColor), paperText: lum(g('.paper').color) }; });
  const before = await look();
  expect(before.skin).toBe('sh');
  await page.locator('.preset[data-s="mertva"]').click();
  await expect.poll(async () => (await look()).html).toBeLessThan(0.03);
  const dark = await look();
  expect(dark.skin).toBe('sh'); expect(dark.saved).toBe('sh');                                          // nothing saved: the dark is the station's, not a new skin
  expect(dark.dial).not.toBe(before.dial); expect(dark.dial).toContain('rgb(23, 37, 44)');                  // dark glass instead of the skin's bone-green dial
  expect(dark.key).toContain('rgb(28, 42, 49)'); expect(dark.keyText).toBeGreaterThan(0.7);                // slate keys, pale letters
  expect(dark.paper).toBeLessThan(0.1); expect(dark.paperText).toBeGreaterThan(0.6);                       // the newsprint goes dark too
  await page.locator('.preset[data-s="akva"]').click();
  await expect.poll(async () => (await look()).dial).toBe(before.dial);                                     // the next station brings the skin back
  const after = await look();
  expect(after.key).toBe(before.key); expect(after.paper).toBeCloseTo(before.paper, 2);
  await page.locator('.preset[data-s="mertva"]').click(); await page.reload();                               // the station is remembered, and so is its dark
  await expect.poll(async () => (await look()).dial).toContain('rgb(23, 37, 44)');
  expect(errs).toEqual([]);
});

test('103.1 «Блиск»: rules, not notes — nothing rubs, the voice breathes in the fourth bar, the seventh bar in the bathroom falls silent, the chirp rests, and hope only climbs', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_BLYSK.make(ctx, ctx.destination, { seed, log, section }), seen = { sections: new Set(), pairs: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.sections.add(i.section); seen.pairs.add(i.section + '|' + (i.key.endsWith('мажор') ? 'maj' : 'min')); } return { log, seen }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, voiceInPause = 0, inHush = 0, chirpRest = 0, climbs = 0, falls = 0; const kinds = new Set(), sections = new Set(), pairs = new Set();
    for (const seed of [1, 2, 3, 4]) { const { log, seen } = run(seed, 10, seed % 3); notes += log.length; seen.sections.forEach(x => sections.add(x)); seen.pairs.forEach(x => pairs.add(x));
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      let prev = null;                                        // hope: in the last bar of «Надія» the carillon only goes up
      for (const x of log) { kinds.add(x.k);
        if (x.sec === 1 && x.k === 'voice' && x.bar % 4 === 3) voiceInPause++;
        if (x.sec === 1 && x.bar === 7 && x.pos >= 8) inHush++;
        if (x.sec === 0 && x.k === 'lead' && x.bar % 4 === 3) chirpRest++;
        if (x.sec === 2 && x.k === 'bell' && x.bar === 7) { if (prev && prev.bar === 7 && x.t - prev.t < 0.5) { if (x.m > prev.m) climbs++; else falls++; } prev = x; } else if (x.k === 'bell') prev = null; } }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, voiceInPause, inHush, chirpRest, climbs, falls, kinds: [...kinds].sort(), sections: [...sections].sort(), pairs: [...pairs].sort() };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty minutes in the club, and nobody sits a semitone above anybody
  expect(r.voiceInPause).toBe(0);                          // in «Міцкі» the voice breathes through every fourth bar
  expect(r.inHush).toBe(0);                                // the second half of the seventh bar in the bathroom is silence, and then the door
  expect(r.chirpRest).toBe(0);                             // the hook of «Слейтер» calls for three bars and leaves the fourth to the bass and the chords
  expect(r.climbs).toBeGreaterThan(50); expect(r.falls).toBe(0);
  expect(r.kinds).toEqual(expect.arrayContaining(['bass', 'bell', 'glit', 'gtr', 'lead', 'pad', 'stab', 'voice']));
  expect(r.sections).toEqual(['Міцкі', 'Надія', 'Слейтер']);
  expect(r.pairs).toEqual(['Міцкі|min', 'Надія|maj', 'Слейтер|min']);
});

test('100.7 «Драже»: Чайковський і Бах з мозком SOPHIE стоять у клубному банку між 99.3 і 101.1, лампа салатова, а двигун грає всі три манери', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="drazhe"]').click();
  await expect(page.locator('#freq')).toContainText('100.7');
  await expect(page.locator('#show')).toContainText('з мозком SOPHIE');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(138, 206, 0)');
  expect(await page.evaluate(() => document.getElementById('needle').style.left)).toBe('63%');                                          // between 99.3 and 101.1 on the scale
  expect((await page.request.get('/img/radio/drazhe.jpg')).ok()).toBe(true);                                                             // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_DRAZHE.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    return out;
  });
  expect(seen.map(x => x[0])).toEqual(['Флейта', 'Софі', 'Чарлі']);
  for (const x of seen) { expect(x[1]).toBeGreaterThan(3); expect(x[2]).toMatch(/^(Чайковський|Бах), /); expect(x[3]).toBeGreaterThanOrEqual(126); expect(x[3]).toBeLessThanOrEqual(134); }
  expect(await page.evaluate(() => Object.keys(window.VV_DRAZHE))).toEqual(['make']);
  expect(errs).toEqual([]);
});

test('100.7 «Драже»: правила, а не ноти — ніхто не тре, Чайковський і Бах чергуються, «Флейта» без барабанів, «Софі» замовкає на чотири кроки, і тільки там пластик', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_DRAZHE.make(ctx, ctx.destination, { seed, log, section }), songs = [];
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const k = e.info().key; if (songs[songs.length - 1] !== k) songs.push(k); } return { log, songs }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, repeats = 0, fluteBeat = 0, cutNotes = 0, plasticElsewhere = 0, flutesInLab = 0; const kinds = new Set(), themes = new Set();
    for (const seed of [1, 2, 3, 4]) { const { log, songs } = run(seed, 10, seed % 3); notes += log.length; songs.forEach(x => themes.add(x));
      for (let i = 1; i < songs.length; i++) if (songs[i].split(',')[0] === songs[i - 1].split(',')[0]) repeats++;
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      const len = {};
      for (const x of log) { kinds.add(x.k); len[x.sec + ':' + x.t.toFixed(0)] = 1;
        if (x.sec === 0 && ['808', 'latex', 'stab', 'plastic'].includes(x.k)) fluteBeat++;
        if (x.k === 'plastic' && x.sec !== 1) plasticElsewhere++;
        if (x.sec === 1 && (x.k === 'flute' || x.k === 'cel')) flutesInLab++; }
      const runs = []; let cur = null;                       // each «Софі» section: its notes, and the bar it ends on
      for (const x of log) { if (x.sec !== 1) { cur = null; continue; } if (!cur || x.bar < cur.last) { cur = { notes: [], last: 0 }; runs.push(cur); } cur.notes.push(x); cur.last = Math.max(cur.last, x.bar); }
      for (const run of runs.slice(0, -1)) cutNotes += run.notes.filter(x => x.bar === run.last && x.pos >= 12).length; }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, repeats, fluteBeat, cutNotes, plasticElsewhere, flutesInLab, kinds: [...kinds].sort(), themes: [...themes].sort() };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty minutes of Tchaikovsky and Bach, and nothing we add sits a semitone above them
  expect(r.repeats).toBe(0);                               // «мій мозок»: a Tchaikovsky song, then a Bach song, then Tchaikovsky again
  expect(r.fluteBeat).toBe(0);                             // «Флейта» has no beat, no lab and no chords: the flute and the celesta, and a soft floor under them
  expect(r.plasticElsewhere).toBe(0); expect(r.flutesInLab).toBe(0);   // the plastic synth is SOPHIE's, and in her lab the flute keeps quiet
  expect(r.cutNotes).toBe(0);                              // the last four steps of «Софі» are silence before the next hit
  expect(r.kinds).toEqual(['808', 'bass', 'cel', 'flute', 'latex', 'plastic', 'stab']);
  expect(r.themes.filter(x => x.startsWith('Чайковський')).length).toBe(2);
  expect(r.themes.filter(x => x.startsWith('Бах')).length).toBe(5);
});

test('98.6 «Згасання»: Evanescence × Portishead стоїть у клубному банку між 97.7 і 99.3, лампа фіалкова, а двигун грає всі три манери', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="zghasannia"]').click();
  await expect(page.locator('#freq')).toContainText('98.6');
  await expect(page.locator('#show')).toContainText('Evanescence × Portishead');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(157, 123, 255)');
  expect(await page.evaluate(() => document.getElementById('needle').style.left)).toBe('53%');                                          // between 97.7 and 99.3 on the scale
  expect((await page.request.get('/img/radio/zghasannia.jpg')).ok()).toBe(true);                                                         // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_ZGHASANNIA.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    return out;
  });
  expect(seen.map(x => x[0])).toEqual(['Емі', 'Портісхед', 'Шов']);
  for (const x of seen) { expect(x[1]).toBeGreaterThan(0); expect(x[2]).toMatch(/ мінор$/); expect(x[3]).toBeGreaterThanOrEqual(72); expect(x[3]).toBeLessThanOrEqual(80); }
  expect(await page.evaluate(() => Object.keys(window.VV_ZGHASANNIA))).toEqual(['make']);
  expect(errs).toEqual([]);
});

test('98.6 «Згасання»: правила, а не ноти — ніхто не тре, гітари лише в другій половині «Емі», а терменвокс і електропіано лише в підвалі', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_ZGHASANNIA.make(ctx, ctx.destination, { seed, log, section }), keys = [], bpms = new Set();
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); bpms.add(i.bpm); if (keys[keys.length - 1] !== i.key) keys.push(i.key); } return { log, keys, bpms }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, gtrQuiet = 0, basement = 0, cathedral = 0, slow = true; const kinds = new Set(), bySec = [new Set(), new Set(), new Set()];
    for (const seed of [1, 2, 3, 4]) { const { log, bpms } = run(seed, 10, seed % 3); notes += log.length; bpms.forEach(x => { if (x < 72 || x > 80) slow = false; });
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      for (const x of log) { kinds.add(x.k); bySec[x.sec].add(x.k);
        if (x.k === 'gtr' && (x.sec !== 0 || x.bar < 4)) gtrQuiet++;
        if (x.sec === 1 && ['piano', 'choir', 'voice', 'gtr', 'strings'].includes(x.k)) basement++;
        if (x.sec === 0 && ['rhodes', 'theremin'].includes(x.k)) cathedral++; } }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, gtrQuiet, basement, cathedral, slow, kinds: [...kinds].sort(), bySec: bySec.map(x => [...x].sort()) };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(10000);
  expect(r.rubs).toBe(0);                                  // forty minutes between the cathedral and the basement, and nobody sits a semitone above anybody
  expect(r.slow).toBe(true);                               // 72–80 beats a minute, slow as both of them like it
  expect(r.gtrQuiet).toBe(0);                              // the heavy guitars break in only in the second half of «Емі»
  expect(r.basement).toBe(0); expect(r.cathedral).toBe(0); // the basement has its electric piano and its theremin; the cathedral its piano, choir and voice
  expect(r.kinds).toEqual(['bass', 'choir', 'gtr', 'piano', 'rhodes', 'strings', 'theremin', 'voice']);
  expect(r.bySec[2]).toEqual(['bass', 'choir', 'piano', 'theremin', 'voice']);   // «Шов»: the cathedral's piano and choir over the beat, the voice and the theremin taking turns
});

test('93.3 «Шербур»: дощ, вальс і парасольки стоять першими в клубному банку, лампа кобальтова, а двигун грає всі три манери', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.locator('.bank[data-b="club"] .preset[data-s="sherbur"]').click();
  await expect(page.locator('#freq')).toContainText('93.3');
  await expect(page.locator('#show')).toContainText('парасольки');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.getElementById('needle')).backgroundColor), { timeout: 5000 }).toBe('rgb(74, 125, 255)');
  expect(await page.evaluate(() => document.getElementById('needle').style.left)).toBe('28%');                                          // between 92.3 and 96.66 on the scale
  expect((await page.request.get('/img/radio/sherbur.jpg')).ok()).toBe(true);                                                            // the lock screen has its cover
  const seen = await page.evaluate(async () => {
    const ctx = new OfflineAudioContext(2, 44100 * 4, 44100), out = [];
    for (let s = 0; s < 3; s++) { const log = [], e = window.VV_SHERBUR.make(ctx, ctx.destination, { section: s, seed: 3, log }); for (const t of [0.0001, 1, 2, 3]) e.schedule(t); const i = e.info(); out.push([i.section, log.length, i.key, i.bpm]); e.stop(); }
    return out;
  });
  expect(seen.map(x => x[0])).toEqual(['Дощ', 'Речитатив', 'Надія']);
  for (const x of seen) { expect(x[1]).toBeGreaterThan(3); expect(x[3]).toBeGreaterThanOrEqual(138); expect(x[3]).toBeLessThanOrEqual(160); }
  expect(seen[0][2]).toMatch(/мінор$/); expect(seen[2][2]).toMatch(/мажор$/);
  expect(await page.evaluate(() => Object.keys(window.VV_SHERBUR))).toEqual(['make']);
  expect(errs).toEqual([]);
});

test('93.3 «Шербур»: правила, а не ноти — ніхто не тре, співають тільки в «Речитативі», питання підіймається, відповідь опускається, а пісня закінчується арфою вгору', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], e = window.VV_SHERBUR.make(ctx, ctx.destination, { seed, log, section }), infos = [];
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); infos.push(e.info()); } return { log, infos }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    let notes = 0, rubs = 0, voiceElsewhere = 0, climbs = 0, falls = 0, qUp = 0, qDown = 0, aDown = 0, aUp = 0, lastElsewhere = 0; const kinds = new Set(), pairs = new Set(), phrases = new Set();
    for (const seed of [1, 2, 3, 4]) { const { log, infos } = run(seed, 10, seed % 3); notes += log.length;
      for (const i of infos) { pairs.add(i.section + '|' + (i.key.endsWith('мажор') ? 'maj' : 'min')); if (i.phrase) phrases.add(i.phrase); }
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) rubs++; }
      let prev = null;
      for (const x of log) { kinds.add(x.k);
        if (x.k === 'voice' && x.sec !== 1) voiceElsewhere++;
        if (x.last && x.sec !== 2) lastElsewhere++;
        if (x.sec === 2 && x.last && x.k === 'harp' && x.bar === 15) { if (prev && x.t - prev.t < 0.6) { if (x.m > prev.m) climbs++; else falls++; } prev = x; } else if (x.k === 'harp') prev = null; }
      let line = []; const flush = () => { if (line.length > 1) { const l = line[line.length - 1], p = line[line.length - 2]; if (line[0].who === 0) { if (l.m > p.m) qUp++; else qDown++; } else { if (l.m <= p.m) aDown++; else aUp++; } } line = []; };
      for (const x of log.filter(x => x.k === 'voice')) { if (line.length && (x.who !== line[0].who || x.t - line[line.length - 1].t > 1.5)) flush(); line.push(x); } flush(); }
    return { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), notes, rubs, voiceElsewhere, lastElsewhere, climbs, falls, qUp, qDown, aDown, aUp, kinds: [...kinds].sort(), pairs: [...pairs].sort(), phrases: phrases.size, plain: run(9, 0.05).infos[0].section };
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.notes).toBeGreaterThan(15000);
  expect(r.rubs).toBe(0);                                  // forty minutes of rain, and nobody sits a semitone above anybody
  expect(r.voiceElsewhere).toBe(0);                        // they sing only in «Речитатив»; «Дощ» and «Надія» are for the band
  expect(r.lastElsewhere).toBe(0);                         // every song ends on «Надія»
  expect(r.climbs).toBeGreaterThan(50); expect(r.falls).toBe(0);       // and in its last bar the harp only climbs
  expect(r.qUp).toBeGreaterThan(50); expect(r.qDown).toBe(0);          // «вам залити повний бак?» goes up at the end
  expect(r.aDown).toBeGreaterThan(50); expect(r.aUp).toBe(0);          // «так, і масло перевірте» comes down
  expect(r.phrases).toBeGreaterThanOrEqual(8);
  expect(r.kinds).toEqual(['bass', 'cel', 'fiddle', 'harp', 'pad', 'piano', 'vibes', 'voice']);
  expect(r.pairs).toEqual(['Дощ|min', 'Надія|maj', 'Речитатив|min']);
  expect(r.plain).toBe('Дощ');                             // a plain start opens on rain
});

test('усі станції з власним двигуном грають годинами: кожну зіграну ноту відключають, і за дві години в графі не накопичується нічого', async ({ page }) => {
  test.setTimeout(240000);
  await page.goto('/index.html');
  const ENG = ['VV_SHERBUR', 'VV_ZGHASANNIA', 'VV_DRAZHE', 'VV_BLYSK', 'VV_DIVY', 'VV_PODIUM', 'VV_SOUL', 'VV_VALS', 'VV_TRASA', 'VV_LEDI', 'VV_SUMISHI', 'VV_AKVAVITA', 'VV_MERTVA', 'VV_SON'];
  const r = await page.evaluate(ENG => {
    /* half an hour of notes left plugged in made 100.7 stutter and fall silent on an iPad (Dec 14) */
    const out = {};
    for (const name of ENG) {
      let now = 0, early = 0, reuse = 0; const plugged = new Set();
      function param(owner) { return new Proxy(function () {}, { get: (t, k) => k === 'value' ? 0 : k === '__owner' ? owner : k === '__o' ? undefined : () => {}, set: () => true }); }
      function node(kind) {
        const o = { stop: null, t0: 0, started: false, dead: false, ins: new Set(), src: /Oscillator|BufferSource|ConstantSource/.test(kind), props: {} }; let p;
        p = new Proxy(o, { get: (t, k) => {
          if (k === '__o') return o;
          if (Object.prototype.hasOwnProperty.call(o.props, k)) return o.props[k];
          if (k === 'connect') return d => { if (o.dead) reuse++; const tg = d && d.__o ? d.__o : d && d.__owner ? d.__owner.__o : null; if (tg) { if (tg.dead) reuse++; tg.ins.add(o); } plugged.add(p); return d; };
          if (k === 'disconnect') return () => {   /* nothing may be unplugged while a sound that runs into it still plays */
            const seen = new Set(), st = [o];
            while (st.length) { const x = st.pop(); if (seen.has(x)) continue; seen.add(x);
              if (x.src && x.started) { let e = x.stop; if (e == null && x.props.buffer && !x.props.loop) e = x.t0 + x.props.buffer.duration; if (e == null || e > now) { early++; break; } }
              x.ins.forEach(y => { if (!y.dead) st.push(y); }); }
            o.dead = true; plugged.delete(p); };
          if (k === 'start') return (t0, off, dur) => { o.started = true; o.t0 = t0 || now; if (dur != null) o.stop = o.t0 + dur; };
          if (k === 'stop') return x => { const v = x == null ? now : x; o.stop = o.stop == null ? v : Math.min(o.stop, v); };
          if (typeof k === 'string' && k.startsWith('__')) return undefined;
          return param(p); }, set: (t, k, v) => { o.props[k] = v; return true; } });
        return p; }
      const ctx = new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? now : k === 'createBuffer' ? (c, n, sr) => ({ getChannelData: () => new Float32Array(n), duration: n / (sr || 4000) }) : k === 'destination' ? node('dest') : typeof k === 'string' && k.startsWith('create') ? () => node(k.slice(6)) : undefined });
      const e = window[name].make(ctx, ctx.destination, { seed: 11 }), marks = [];
      for (now = 0.0001; now < 120 * 60; now += 0.1) { e.schedule(now); if (Math.abs(now % 600) < 0.1) marks.push(plugged.size); }
      out[name] = { marks, early, reuse };
    }
    return out;
  }, ENG);
  for (const name of ENG) {
    const x = r[name];
    expect(x.early, name).toBe(0);
    expect(x.reuse, name).toBe(0);
    expect(x.marks.length, name).toBeGreaterThan(10);
    expect(Math.max(...x.marks), name).toBeLessThan(1500);
  }
});

test('газета: новина про 103.1 «Блиск» стоїть над новиною про «Трасу» й перекладена всіма мовами', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.goto('/index.html');
  const heads = await page.locator('#breaking article h3').allTextContents();
  expect(heads.findIndex(h => h.includes('103.1 «Блиск»'))).toBe(8);              // under the hate-speech news, the tale and the two updates, over the thirteenth station
  const art = page.locator('#breaking article').nth(8);
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    await expect.poll(async () => { const t = await art.innerText(); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  await page.evaluate(() => localStorage.setItem('lang', 'en')); await page.reload();
  await page.locator('.preset[data-s="blysk"]').click();
  await expect(page.locator('#show')).toContainText("Slayyyter with Mitski's brain");
  expect(errs).toEqual([]);
});

test('газета: новина про 107.7 «Траса» стоїть під казкою й двома оновленнями та перекладена всіма мовами (назва вигляду «not-so-хейтспіч💅» лишається власною)', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.goto('/index.html');
  const heads = await page.locator('#breaking article h3').allTextContents();
  expect(heads.findIndex(h => h.includes('107.7 «Траса»'))).toBe(9);              // under the hate-speech news, the tale, the two updates and the fourteenth station
  const art = page.locator('#breaking article').nth(9);
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    await expect.poll(async () => { const t = (await art.innerText()).split('not-so-хейтспіч💅').join(''); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  expect(errs).toEqual([]);
});

test('Конструктор: вигляд «not-so-хейтспіч💅» — рожевий піксельний вечір, піксельні літери з власного сервера, а радіо й кнопки лишаються на місці', async ({ page }) => {
  const errs = watch(page), fonts = [];
  page.on('request', q => { if (/\.woff2/.test(q.url())) fonts.push(new URL(q.url()).host); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  await page.evaluate(() => { const u = JSON.parse(localStorage.getItem('vv-ui') || '{}'); u.skin = 'nsh'; localStorage.setItem('vv-ui', JSON.stringify(u)); });
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.skin)).toBe('nsh');
  const r = await page.evaluate(async () => { await document.fonts.ready; const cs = getComputedStyle(document.documentElement), b = document.querySelector('.bank-t span');
    return { bake: cs.getPropertyValue('--bakelite').trim(), amber: cs.getPropertyValue('--amber').trim(), font: getComputedStyle(b).fontFamily, pixel: document.fonts.check('8px "Press Start 2P"', 'Траса'),
      cut: [...document.querySelectorAll('.bank-t span')].filter(x => x.scrollWidth > x.clientWidth + 1).length, clipped: [...document.querySelectorAll('.preset')].filter(x => x.scrollWidth > x.clientWidth + 1).length,
      corner: getComputedStyle(document.querySelector('.preset')).borderTopLeftRadius, scroll: document.documentElement.scrollWidth - innerWidth }; });
  expect(r.bake).toBe('#170a24'); expect(r.amber).toBe('#ff5fc8');
  expect(r.font).toContain('Press Start 2P'); expect(r.pixel).toBe(true);
  expect(r.cut).toBe(0); expect(r.clipped).toBe(0); expect(r.scroll).toBeLessThanOrEqual(0);
  expect(r.corner).toBe('0px');
  expect(fonts.every(h => h === new URL(page.url()).host)).toBe(true);                 // the pixel letters come from our own folder, never from a font service
  expect(errs).toEqual([]);
});

test('Конструктор: вигляд «so-хейтспіч💀» — хлопчача некро-ніч у зеленому й синьому, клубні літери з власного сервера, а радіо й кнопки лишаються на місці', async ({ page }) => {
  const errs = watch(page), fonts = [];
  page.on('request', q => { if (/\.woff2/.test(q.url())) fonts.push(new URL(q.url()).host); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  await page.evaluate(() => { const u = JSON.parse(localStorage.getItem('vv-ui') || '{}'); u.skin = 'sh'; localStorage.setItem('vv-ui', JSON.stringify(u)); });
  await page.reload();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.skin)).toBe('sh');
  const r = await page.evaluate(async () => { await document.fonts.ready; const cs = getComputedStyle(document.documentElement), b = document.querySelector('.bank-t span');
    return { bake: cs.getPropertyValue('--bakelite').trim(), amber: cs.getPropertyValue('--amber').trim(), neon: cs.getPropertyValue('--neon').trim(), font: getComputedStyle(b).fontFamily,
      cut: [...document.querySelectorAll('.bank-t span')].filter(x => x.scrollWidth > x.clientWidth + 1).length, clipped: [...document.querySelectorAll('.preset')].filter(x => x.scrollWidth > x.clientWidth + 1).length,
      corner: getComputedStyle(document.querySelector('.preset')).borderTopLeftRadius, scroll: document.documentElement.scrollWidth - innerWidth }; });
  expect(r.bake).toBe('#03100f'); expect(r.amber).toBe('#3dff8f'); expect(r.neon).toBe('#2f9bff');
  expect(r.font).toContain('Unbounded');
  expect(r.cut).toBe(0); expect(r.clipped).toBe(0); expect(r.scroll).toBeLessThanOrEqual(0);
  expect(r.corner).toBe('0px');
  expect(fonts.every(h => h === new URL(page.url()).host)).toBe(true);
  // it sits in the constructor next to its pink twin, under its own name in every language
  await page.goto('/index.html?app#nalashtuvannia');
  await expect(page.locator('.cfg .sw button', { hasText: 'so-хейтспіч💀' }).first()).toHaveAttribute('aria-pressed', 'true');
  expect(errs).toEqual([]);
});

test('105.5 «Подіум» and 104.5 «Діви»: the bass drum pumps the band without piling points onto one param — an hour of music would otherwise stutter on an iPad', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    const P = AudioParam.prototype, seen = new Map(), orig = {};
    ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues'].forEach(k => { orig[k] = P[k]; P[k] = function () { seen.set(this, (seen.get(this) || 0) + 1); return orig[k].apply(this, arguments); }; });
    const out = {};
    for (const name of ['VV_PODIUM', 'VV_DIVY', 'VV_TRASA', 'VV_BLYSK', 'VV_DRAZHE', 'VV_ZGHASANNIA', 'VV_SHERBUR']) {
      seen.clear();
      const ctx = new OfflineAudioContext(2, 44100 * 2, 44100), e = window[name].make(ctx, ctx.destination, { seed: 5, section: 0 });
      for (let t = 0; t < 120; t += 0.08) e.schedule(t);                      // two minutes of the disco section, a bass drum on every beat
      out[name] = Math.max(...seen.values()); e.stop();
    }
    Object.assign(P, orig);
    return out;
  });
  for (const k in r) expect(r[k]).toBeLessThan(40);                           // every param carries a handful of points, none grows with the song
});

test('105.5 «Подіум»: the room turns to a slow, smooth rainbow — a fixed sheet behind the page, dark enough to read on in every skin, and still for those who ask for stillness', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  const sheet = () => page.evaluate(() => { const c = getComputedStyle(document.body, '::before'), b = getComputedStyle(document.body);
    return { pos: c.position, z: c.zIndex, pe: c.pointerEvents, op: +c.opacity, img: c.backgroundImage, w: parseFloat(c.width), h: parseFloat(c.height), anim: c.animationName, dur: parseFloat(c.animationDuration), timing: c.animationTimingFunction, count: c.animationIterationCount, bodyImg: b.backgroundImage, bodyCol: b.backgroundColor, vw: innerWidth, vh: innerHeight }; });
  let s = await sheet();
  expect(s.op).toBe(0); expect(s.anim).toBe('none'); expect(s.bodyImg).toContain('radial-gradient');           // on any other station the room is as it was
  await page.locator('.preset[data-s="podium"]').click();
  await expect.poll(async () => (await sheet()).op, { timeout: 6000 }).toBe(1);                                 // it comes up by itself, not at a stroke
  await expect.poll(async () => (await sheet()).bodyCol, { timeout: 6000 }).toBe('rgba(0, 0, 0, 0)');
  s = await sheet();
  expect([s.pos, s.z, s.pe, s.bodyImg]).toEqual(['fixed', '-1', 'none', 'none']);                              // behind everything, out of the finger's way, and the room's own wall no longer covers it
  expect(s.h).toBeGreaterThanOrEqual(s.vh); expect(s.w).toBeGreaterThanOrEqual(2 * s.vw - 1);                  // the screen and one more screen to slide through
  expect(s.anim).not.toBe('none'); expect(s.dur).toBeGreaterThanOrEqual(40); expect(s.timing).toBe('linear'); expect(s.count).toBe('infinite');   // slow, even, endless
  const r = await page.evaluate(({ img, w, vw }) => {
    const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, Y = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]);
    const hue = c => { const [r, g, b] = c.map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return -1; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
    const at = img.indexOf('repeating-linear-gradient('); let end = at, depth = 0; for (; end < img.length; end++) { if (img[end] === '(') depth++; else if (img[end] === ')' && --depth === 0) break; }
    const rep = img.slice(at, end + 1);                                                                          // the rainbow layer by its own name, whatever veil lies over it
    const cols = [...rep.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map(m => [+m[1], +m[2], +m[3]]);
    const hues = cols.map(hue), jumps = hues.slice(1).map((h, i) => { const d = Math.abs(h - hues[i]); return Math.min(d, 360 - d); });
    const ang = +(rep.match(/repeating-linear-gradient\(([\d.]+)deg/) || [])[1], stops = [...rep.matchAll(/\) ([\d.]+)(px|vw)/g)].map(m => m[2] === 'vw' ? +m[1] * vw / 100 : +m[1]);
    const text = {}; const de = document.documentElement, px = h => { const m = h.trim().match(/^#(..)(..)(..)$/); return m.slice(1).map(x => parseInt(x, 16)); };
    for (const skin of ['', 'zona', 'nich', 'burshtyn']) { if (skin) de.dataset.skin = skin; else delete de.dataset.skin; const cs = getComputedStyle(document.body);
      for (const v of ['--ivory', '--ivory-dim']) { const t = Y(px(cs.getPropertyValue(v))); text[(skin || 'own') + v] = Math.min(...cols.map(c => (t + .05) / (Y(c) + .05))); } }
    delete de.dataset.skin;
    return { n: cols.length, closed: String(cols[0]) === String(cols[cols.length - 1]), spread: Math.max(...cols.map(c => Math.max(...c) - Math.min(...c))), sectors: new Set(hues.map(h => Math.floor(h / 60))).size, grey: hues.filter(h => h < 0).length, maxJump: Math.max(...jumps), minJump: Math.min(...jumps),
      seam: Math.abs(stops[stops.length - 1] / Math.sin(ang * Math.PI / 180) - w / 2), first: stops[0], text };
  }, s);
  expect(r.n).toBeGreaterThanOrEqual(9); expect(r.closed).toBe(true);                                          // eight colours and the first again: the pattern closes on itself
  expect(r.sectors).toBe(6); expect(r.grey).toBe(0);                                                           // a whole rainbow, not a tint
  expect(r.spread).toBeLessThanOrEqual(40);                                                                    // and a soft one: no colour strays far from grey
  expect(r.maxJump).toBeLessThanOrEqual(75); expect(r.minJump).toBeGreaterThan(10);                            // smooth: neighbours are near on the wheel, and no colour stands twice in a row to make a hard band
  expect(r.first).toBe(0); expect(r.seam).toBeLessThan(1.5);                                                   // one turn of the pattern is exactly the road the sheet slides, so the loop has no seam
  for (const [k, v] of Object.entries(r.text)) expect(v, k).toBeGreaterThanOrEqual(k.endsWith('--ivory') ? 7 : 4.5);   // text straight on the room stays readable in every skin
  const move = await page.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.pseudoElement === '::before' && a.effect.target === document.body).map(a => a.effect.getKeyframes().map(k => k.transform)));
  expect(move.length).toBe(1); expect(move[0][0]).toMatch(/translate3d\(0(px)?, 0(px)?, 0(px)?\)|none/); expect(move[0][move[0].length - 1]).toContain('-50%');   // it moves by transform alone, half its own width
  await page.locator('.preset[data-s="soul"]').click();                                                        // away: the rainbow goes down, the old wall returns
  await expect.poll(async () => (await sheet()).op, { timeout: 6000 }).toBe(0);
  expect((await sheet()).bodyImg).toContain('radial-gradient'); expect((await sheet()).anim).toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });                                                        // stillness asked for: the rainbow stands
  await page.locator('.preset[data-s="podium"]').click();
  await expect.poll(async () => (await sheet()).op, { timeout: 6000 }).toBe(1);
  expect((await sheet()).anim).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);            // a sheet two screens wide does not widen the page
  expect(errs).toEqual([]);
});

test('105.5 «Подіум»: the engine keeps its own count — seconds of disco and poses struck — for the awards to read', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    const out = [];
    for (const [seed, section] of [[1, 0], [2, 1], [3, 2]]) { const ctx = quiet(), beats = [], e = window.VV_PODIUM.make(ctx, ctx.destination, { seed, beats, section, date: '2026-07-01T12:00:00' });
      const first = e.info(); let back = 0, d = 0, p = 0;
      for (let t = 0.0001; t < 600; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); if (i.disco < d || i.poses < p) back++; d = i.disco; p = i.poses; }
      const kicks = beats.filter(b => b.k === 'kick' && b.sec === 0).length, flashes = beats.filter(b => b.k === 'flash').length;
      out.push({ first: [first.disco, first.poses], back, disco: d, byKicks: kicks * 60 / 123, poses: p, flashes }); }
    return out; });
  for (const x of r) {
    expect(x.first).toEqual([0, 0]); expect(x.back).toBe(0);                       // from nothing, and never backwards
    expect(x.poses).toBe(x.flashes); expect(x.poses).toBeGreaterThanOrEqual(10);          // a pose is the beat the camera lights
    expect(Math.abs(x.disco - x.byKicks)).toBeLessThan(0.5);                       // disco is «Майлі» alone: four kicks to its bar, so many seconds
    expect(x.disco).toBeGreaterThan(120); expect(x.disco).toBeLessThan(420);       // a good share of ten minutes, never all of them
  }
});

test('газета: новина про відео «Подіуму» стоїть над новиною про станцію, веде на YouTube у новій вкладці й перекладена всіма мовами', async ({ page }) => {
  test.setTimeout(120000);                                 // the front page is loaded eight times over
  const errs = watch(page);
  await page.goto('/index.html');
  const art = page.locator('#breaking article', { has: page.locator('a[href="https://youtu.be/y1nebCwVm_k"]') });
  await expect(art).toHaveCount(1);
  await expect(art.locator('.tag')).toHaveText('Культура · Відео');
  await expect(art.locator('h3')).toContainText('Андрійко співає з Майлі');
  const link = art.locator('a[href="https://youtu.be/y1nebCwVm_k"]');
  expect(await link.evaluate(a => [a.target, a.rel])).toEqual(['_blank', 'noopener']);
  const heads = await page.locator('#breaking article h3').allTextContents(), me = heads.findIndex(h => h.includes('Андрійко співає з Майлі'));
  expect(me).toBe(6); expect(heads[7]).toContain('дванадцята станція');          // after the hate-speech news, the tale, the two updates, the thirteenth station and the newer game news, right above the station it belongs to
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    // the page is translated a moment after it loads: wait for that, then nothing Ukrainian may be left in the article
    await expect.poll(async () => { const t = await page.locator('#breaking article', { has: page.locator('a[href="https://youtu.be/y1nebCwVm_k"]') }).innerText(); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  expect(errs).toEqual([]);
});

test('газета: новина про хейтспіч стоїть першою, веде на колонку, перекладена всіма мовами, а 89.3 читає її в ефірі', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.goto('/index.html');
  const art = page.locator('#breaking article').nth(4);
  await expect(art.locator('.tag')).toHaveText('Суспільство · Мова ворожнечі');
  await expect(art.locator('h3')).toContainText('перевірив хейтспіч');
  await expect(art.locator('a[href="kolonka-hejtspich.html"]')).toHaveCount(2);
  expect(await (await page.request.get('/index.html')).text()).toContain('хороші щороку",lines:[\n      "Мінвайбвет перевірив хейтспіч.');   // 89.3 reads it first
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    await expect.poll(async () => { const t = await page.locator('#breaking article').nth(4).innerText(); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  expect(errs).toEqual([]);
});

test('колонка про хейтспіч: відкривається, читається за чотири хвилини й наприкінці має джерела', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/kolonka-hejtspich.html');
  await expect(page.locator('h1')).toContainText('Not-so-хейтспіч');
  await expect(page.locator('#left')).toHaveText('4 хв');
  await expect(page.locator('.end a[href^="https://lgbt.in.ua/"]')).toHaveCount(2);
  expect(errs).toEqual([]);
});

test('газета: казка про короля вайбу стоїть під новиною про хейтспіч, над двома оновленнями, малюнок рухається лише для тих, хто не просив спокою, і новина перекладена всіма мовами', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.goto('/index.html');
  const art = page.locator('#breaking article', { has: page.locator('.kv-scene') });
  await expect(art).toHaveCount(1);
  await expect(art.locator('.tag')).toHaveText('Казки · Для діточок');
  expect((await page.locator('#breaking article h3').allTextContents()).findIndex(h => h.includes('Король вайбу'))).toBe(5);
  await expect(art.locator('svg[role="img"]')).toHaveAttribute('aria-label', /король/);
  expect(await art.locator('.kv-mill').evaluate(e => getComputedStyle(e).animationName)).toBe('kvspin');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.reload();
  expect(await page.locator('#breaking .kv-mill').evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    await expect.poll(async () => { const t = await art.innerText(); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  expect(errs).toEqual([]);
});

test('газета: новина про «Замок Сутінь» стоїть під новиною про казку, веде на відео й гру та перекладена всіма мовами', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.goto('/index.html');
  const art = page.locator('#breaking article', { has: page.locator('a[href="https://youtu.be/rb2119YFdSY"]') });
  await expect(art).toHaveCount(1);
  await expect(art.locator('.tag')).toHaveText('Ігри · Відео');
  await expect(art).toContainText('дофамінова гра');
  for (const a of await art.locator('a').all()) expect(await a.evaluate(x => [x.target, x.rel])).toEqual(['_blank', 'noopener']);
  await expect(art.locator('a[href="https://claude.ai/artifact/58WZ7bRTHbbEaNnfgdSJmh"]')).toHaveCount(1);
  const heads = await page.locator('#breaking article h3').allTextContents();
  expect(heads.findIndex(h => h.includes('дофамінову гру'))).toBe(6);                // the hate-speech news stands first, then the tale, the two updates, the fourteenth and the thirteenth station
  for (const l of ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh']) { await page.evaluate(l => localStorage.setItem('lang', l), l); await page.reload();
    await expect.poll(async () => { const t = await art.innerText(); return (l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/).test(t) ? l + ': ' + t.slice(0, 70) : ''; }, { timeout: 8000 }).toBe(''); }
  expect(errs).toEqual([]);
});

test('105.5 «Подіум»: rules, not notes — nothing rubs, the disco bass jumps its octave and the strings only run up, the runway freezes for a beat in every fourth bar, the hymn walks in thirds through a borrowed minor chord and ends at home', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    function run(seed, minutes, section) { const ctx = quiet(), log = [], beats = [], e = window.VV_PODIUM.make(ctx, ctx.destination, { seed, log, beats, section, date: '2026-07-01T12:00:00' }), seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set(), cad: new Set(), bpm: new Set() };
      for (let t = 0.0001; t < minutes * 60; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); seen.keys.add(i.key); seen.sections.add(i.section); seen.chords.add(i.section + ':' + i.chord); seen.forms.add(i.form); seen.pairs.add(i.section + '|' + (i.key.endsWith('мажор') ? 'maj' : 'min')); seen.bpm.add(i.bpm); if (i.section === 'Андрійко' && (i.bar === 4 || i.bar >= 7)) seen.cad.add(i.bar + ':' + i.chord); } return { log, beats, seen }; }
    const sig = l => l.slice(0, 300).map(n => n.k + n.m + '@' + n.t.toFixed(3)).join(' ');
    const a = run(5, 2, 0), a2 = run(5, 2, 0), b = run(6, 2, 0);
    const R = { notes: 0, rubs: 0, off: 0, offBad: 0, leadInRest: 0, rises: 0, riseElsewhere: 0, riseDown: 0, tune1: 0, poses: 0, inPose: 0, drumsInPose: 0, hymn: 0, hymnShort: 0, thirds: 0, sixths: 0, lone: 0, ends: 0, endsHome: 0, kickOff: 0, clapOff: 0 };
    const seen = { keys: new Set(), sections: new Set(), chords: new Set(), forms: new Set(), pairs: new Set(), cad: new Set(), bpm: new Set() };
    for (const seed of [1, 2, 3, 4]) { const { log, beats, seen: s } = run(seed, 10, seed % 3); R.notes += log.length; for (const k in s) s[k].forEach(v => seen[k].add(v));
      const ev = log.slice().sort((x, y) => x.t - y.t);
      for (let i = 0; i < ev.length; i++) for (let j = i + 1; j < ev.length && ev[j].t < ev[i].t + ev[i].d; j++) { const x = ev[i], y = ev[j]; if (x.m === y.m || Math.min(x.t + x.d, y.t + y.d) - y.t < 0.25) continue; if ((Math.max(x.m, y.m) - Math.min(x.m, y.m)) % 12 === 1) R.rubs++; }
      const altos = log.filter(y => y.k === 'alto'); let prev = null, lastHymn = null, on = null;
      for (const x of log) {
        if (x.sec === 0 && x.k === 'bass') { if (x.pos % 4 === 0) on = x; else { R.off++; if (x.pos % 4 !== 2 || !on || on.bar !== x.bar || on.pos !== x.pos - 2 || x.t - on.t > 3 * x.E || x.m - on.m !== 12) R.offBad++; } }
        if (x.sec === 0 && x.k === 'lead' && x.bar % 4 === 3) R.leadInRest++;
        if (x.k === 'rise') { R.rises++; if (x.sec !== 0 || x.bar % 4 !== 3) R.riseElsewhere++; if (prev && prev.bar === x.bar && x.t - prev.t < 1 && x.m <= prev.m) R.riseDown++; prev = x; }
        if (x.sec === 1 && ['lead', 'rise', 'hymn', 'alto', 'motif', 'theme'].includes(x.k)) R.tune1++;
        if (x.k === 'hymn') { R.hymn++; if (x.d < 3.2 * x.E) R.hymnShort++; const al = altos.filter(y => Math.abs(y.t - x.t) < 0.03).map(y => x.m - y.m); if (al.some(d => d === 3 || d === 4)) R.thirds++; else if (al.some(d => d === 8 || d === 9)) R.sixths++; else R.lone++;
          if (lastHymn && (lastHymn.bar > x.bar || x.t - lastHymn.t > 8 * x.E * 16)) { R.ends++; if (lastHymn.m % 12 === lastHymn.ton % 12) R.endsHome++; } lastHymn = x; }
      }
      for (const f of beats.filter(q => q.k === 'flash')) { R.poses++; const t0 = f.t + 0.012, t1 = f.t + f.len - 0.012;
        R.inPose += log.filter(x => x.t < t1 && x.t + x.d > t0).length; R.drumsInPose += beats.filter(q => q !== f && q.t > f.t - 0.001 && q.t < t1).length; }
      for (const q of beats) if (q.sec === 2) { if (q.k === 'kick' && q.pos !== 0 && q.pos !== 10) R.kickOff++; if (q.k === 'clap' && q.pos !== 8) R.clapOff++; }
    }
    return Object.assign(R, { same: sig(a.log) === sig(a2.log), differ: sig(a.log) !== sig(b.log), sections: [...seen.sections].sort(), pairs: [...seen.pairs].sort(), keys: seen.keys.size, chords: seen.chords.size, forms: [...seen.forms].sort(), cad: [...seen.cad].sort(), bpm: [...seen.bpm] });
  });
  expect(r.same).toBe(true); expect(r.differ).toBe(true);
  expect(r.bpm).toEqual([123]);                            // forty minutes at the one tempo
  expect(r.notes).toBeGreaterThan(20000);
  expect(r.rubs).toBe(0);                                  // forty minutes, and nobody sits a semitone above anybody
  expect(r.off).toBeGreaterThan(1000); expect(r.offBad).toBe(0);            // «Майлі»: the note on the beat, its octave on the off-beat, every time
  expect(r.leadInRest).toBe(0);                            // the tune breathes in every fourth bar…
  expect(r.rises).toBeGreaterThan(200); expect(r.riseElsewhere).toBe(0); expect(r.riseDown).toBe(0);   // …and there the strings run, and only ever up
  expect(r.tune1).toBe(0);                                 // «Наомі»: the runway has no tune
  expect(r.poses).toBeGreaterThan(40); expect(r.inPose).toBe(0); expect(r.drumsInPose).toBe(0);   // the pose: one beat in which nothing starts and nothing rings
  expect(r.hymn).toBeGreaterThan(300); expect(r.hymnShort).toBe(0);         // «Андрійко»: a hymn in long notes
  expect((r.thirds + r.sixths) / r.hymn).toBeGreaterThan(0.85); expect(r.thirds / r.hymn).toBeGreaterThan(0.6);   // with a second voice a third below
  expect(r.ends).toBeGreaterThan(15); expect(r.endsHome).toBe(r.ends);      // and its last note is the tonic
  expect(r.cad).toEqual(['4:Vsus', '7:ivm', '8:I']);       // a half cadence in the middle, one minor chord before home, home
  expect(r.kickOff).toBe(0); expect(r.clapOff).toBe(0);    // on half the beat: the bass drum on one, the clap on three
  expect(r.sections).toEqual(['Андрійко', 'Майлі', 'Наомі', 'Парасольки']);               // and in July nobody carols
  expect(r.pairs).toEqual(['Андрійко|maj', 'Майлі|min', 'Наомі|min', 'Парасольки|min']);
  expect(r.forms).toEqual(['A', 'H', 'L', 'N']);
  expect(r.keys).toBeGreaterThanOrEqual(5);
  expect(r.chords).toBeGreaterThanOrEqual(14);
});

test('105.5 «Подіум»: «Парасольки» walks a lyrical theme down the circle of fifths to home, and «Наомі» ends her walk with a volley — pose, pose, pose, and the pose that holds', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    const R = { phrases: 0, down: 0, steps: 0, home: 0, longs: 0, theme: 0, themeElsewhere: 0, chords: new Set(), volleys: 0, volleyOk: 0, shotsInPose: 0, first: [] };
    for (const seed of [1, 2, 3, 4, 5, 6]) { const ctx = quiet(), log = [], beats = [], e = window.VV_PODIUM.make(ctx, ctx.destination, { seed, log, beats, section: 4, date: '2026-07-01T12:00:00' });
      R.first.push(e.info().section);
      for (let t = 0.0001; t < 300; t += 0.1) { ctx.now = t; e.schedule(t); const i = e.info(); if (i.section === 'Парасольки') R.chords.add(i.bar + ':' + i.chord); }
      for (const x of log) if (x.k === 'theme') { R.theme++; if (x.sec !== 4) R.themeElsewhere++; }
      const longs = log.filter(x => x.k === 'theme' && x.pos === 0); let run = [];
      const close = () => { if (run.length === 8) { R.phrases++; for (let i = 1; i < 6; i++) { R.steps++; if (run[i].m < run[i - 1].m) R.down++; } if (run[7].m % 12 === run[7].ton % 12) R.home++; } run = []; };
      for (const x of longs) { R.longs++; if (run.length && x.bar <= run[run.length - 1].bar) close(); run.push(x); } close();
      for (const f of beats.filter(q => q.k === 'flash' && q.sec === 1 && q.bar === 7)) { R.volleys++; const shots = beats.filter(q => q.k === 'shot' && f.t - q.t > 0 && f.t - q.t < 4 * 4 * 0.125); if (shots.length === 3 && shots.every(q => q.pos % 4 === 0)) R.volleyOk++; }
      for (const q of beats.filter(q => q.k === 'shot')) if (q.bar !== 7 || q.sec !== 1 || q.pos >= 12) R.shotsInPose++;
    }
    return Object.assign(R, { chords: [...R.chords].sort() });
  });
  expect(r.first).toEqual(Array(6).fill('Парасольки'));
  expect(r.theme).toBeGreaterThan(100); expect(r.themeElsewhere).toBe(0);       // the violin sings only in its own section
  expect(r.phrases).toBeGreaterThan(5);
  expect(r.down / r.steps).toBeGreaterThan(0.85);                             // a stair: each long note lower than the last
  expect(r.home).toBe(r.phrases);                                             // and the eighth bar is home
  expect(r.chords.filter(c => c.startsWith('7:'))).toEqual(['7:V']);          // the dominant before home
  expect(r.volleys).toBeGreaterThan(5); expect(r.volleyOk).toBe(r.volleys);   // three shots on the beats, then the pose
  expect(r.shotsInPose).toBe(0);
});

test('105.5 «Подіум»: «Майлі» does not hurry and its reed is soft — hats on the eighths only, a low tune of few long notes that swell in, and a dark tone', async ({ page }) => {
  await page.goto('/index.html');
  const out = await page.evaluate(async () => {
    const res = [];
    for (const seed of [5, 8, 21]) {
      const sr = 22050, secs = 16, ctx = new OfflineAudioContext(1, sr * secs, sr), log = [], beats = [];
      const e = window.VV_PODIUM.make(ctx, ctx.destination, { section: 0, seed, log, beats, only: ['lead'], date: '2026-07-01T12:00:00' });   // the reed alone
      for (let t = 0.0001; t < secs; t += 0.1) e.schedule(t);
      const x = (await ctx.startRendering()).getChannelData(0);
      let d2 = 0, s2 = 0; for (let i = 1; i < x.length; i++) { d2 += (x[i] - x[i - 1]) ** 2; s2 += x[i] ** 2; }
      const rms = (a, z) => { let s = 0; const i0 = Math.floor(a * sr), i1 = Math.floor(z * sr); for (let i = i0; i < i1; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, i1 - i0)); };
      const lead = log.filter(n => n.k === 'lead' && n.sec === 0), fresh = lead.filter((n, k) => (k === 0 || n.t - (lead[k - 1].t + lead[k - 1].d) > 0.3) && n.d > 0.25 && n.t + 0.2 < secs);
      const ms = lead.map(n => n.m).sort((a, z) => a - z), hats = beats.filter(q => q.sec === 0 && q.k === 'hat');
      res.push({ bright: sr / (2 * Math.PI) * Math.sqrt(d2 / s2),         // the pitch of a sine that would move as fast as this sound does: a measure of how bright it is
        swell: Math.max(0, ...fresh.map(n => rms(n.t, n.t + 0.02) / rms(n.t + 0.09, n.t + 0.17))), notes: lead.length, perBar: lead.length / new Set(lead.map(n => n.bar)).size,
        len: lead.reduce((s, n) => s + n.d / n.E, 0) / lead.length, mid: ms[ms.length >> 1], high: ms[ms.length - 1], hats: hats.length, hatsOff: hats.filter(q => q.pos % 2).length });
    }
    return res;
  });
  for (const r of out) {
    expect(r.notes).toBeGreaterThan(8);
    expect(r.hats).toBeGreaterThan(20); expect(r.hatsOff).toBe(0);          // no sixteenths on the cymbal: the beat walks
    expect(r.perBar).toBeLessThanOrEqual(3.5); expect(r.len).toBeGreaterThanOrEqual(4);   // few notes to the bar, and they are held
    expect(r.mid).toBeLessThanOrEqual(69); expect(r.high).toBeLessThanOrEqual(76);       // the middle of a tenor's voice: the tune lives below the A above middle C and never climbs past the E over it
    expect(r.swell).toBeLessThan(0.15);                                     // a note swells in: its first fiftieth of a second is far quieter than its body
    expect(r.bright).toBeLessThan(900);                                     // and the tone is dark
  }
});

test('105.5 «Подіум»: Shchedryk walks the runway only in December — Leontovych\'s motif counts in three over a beat in four, and on the first of January it is gone from the music and from the host\'s lines', async ({ page }) => {
  test.setTimeout(90000);                                  // nine lines to read now, twice
  const errs = watch(page);
  await page.clock.install({ time: new Date('2026-12-31T23:50:00') });        // ten minutes before the New Year: eight lines read at leisure fit in
  await page.goto('/index.html');
  const r = await page.evaluate(() => {
    function blob() { const f = function () { return p; }; const p = new Proxy(f, { get: (t, k) => k === 'value' ? 0 : p, set: () => true, apply: () => p }); return p; }
    function quiet() { return new Proxy({}, { get: (t, k) => k === 'sampleRate' ? 4000 : k === 'currentTime' ? t.now || 0 : k === 'createBuffer' ? (c, n) => ({ getChannelData: () => new Float32Array(n) }) : k === 'destination' ? blob() : () => blob(), set: (t, k, v) => { t[k] = v; return true; } }); }
    const P = window.VV_PODIUM, ctx = quiet(), log = [], e = P.make(ctx, ctx.destination, { section: 3, seed: 11, log, date: '2026-12-09T12:00:00' }), i0 = e.info();
    for (let t = 0.0001; t < 24; t += 0.1) { ctx.now = t; e.schedule(t); }
    const car = log.filter(n => n.sec === 3), main = car.filter(n => n.k === 'motif' && n.m < i0.tonic + 36).slice(0, 9);
    let clashes = 0;
    for (const a of car) for (const b of car) { if (a === b || a.m >= b.m) continue; if (Math.min(a.t + a.d, b.t + b.d) - Math.max(a.t, b.t) >= 0.25 && (b.m - a.m) % 12 === 1) clashes++; }
    function month(date) { let carol = 0, all = 0; const secs = new Set();
      for (const seed of [1, 2, 3, 4]) { const c = quiet(), g = P.make(c, c.destination, { seed, date }); for (let t = 0.0001; t < 600; t += 0.1) { c.now = t; g.schedule(t); const s = g.info().section; secs.add(s); all++; if (s === 'Щедрик') carol++; } }
      return { share: carol / all, secs: [...secs].sort() }; }
    const c2 = quiet(), forced = P.make(c2, c2.destination, { section: 3, seed: 11, date: '2027-01-01T00:00:01' }).info().section;
    return { first: i0.section, key: i0.key, bells: car.filter(n => n.k === 'motif').length, motif: main.map(n => n.m - i0.tonic - 24), gaps: main.slice(1).map((n, k) => Math.round((n.t - main[k].t) / n.E)), clashes,
      dec: month('2026-12-20T18:00:00'), jan: month('2027-01-01T00:00:01'), forced,
      season: [P.season(new Date(2026, 11, 1)), P.season(new Date(2026, 11, 31, 23, 59, 59)), P.season(new Date(2027, 0, 1, 0, 0, 0)), P.season(new Date(2026, 10, 30, 23, 59, 59)), P.season(new Date(2027, 11, 1))] };
  });
  expect(r.first).toBe('Щедрик'); expect(r.key).toMatch(/ мінор$/); expect(r.bells).toBeGreaterThan(30);
  expect(r.motif).toEqual([3, 2, 3, 0, 3, 2, 3, 0, 3]);    // B♭ A B♭ G over a G tonic, wherever the tonic is
  expect(r.gaps).toEqual([4, 2, 2, 4, 4, 2, 2, 4]);        // a quarter, two eighths, a quarter: three beats to the cell, while the bass drum counts four
  expect(r.clashes).toBe(0);
  expect(r.dec.secs).toEqual(['Андрійко', 'Майлі', 'Наомі', 'Парасольки', 'Щедрик']);
  expect(r.dec.share).toBeGreaterThan(0.03); expect(r.dec.share).toBeLessThan(0.35);     // now and then, not in every song
  expect(r.jan.secs).toEqual(['Андрійко', 'Майлі', 'Наомі', 'Парасольки']); expect(r.jan.share).toBe(0);
  expect(r.forced).toBe('Майлі');                          // asked for by name in January, the carol still does not come
  expect(r.season).toEqual([true, true, false, false, true]);                            // the whole of December, by the listener's own clock, and again next year
  // the host: the carol has a line of its own while it is December, and loses it at midnight with the page still open
  await page.locator('.preset[data-s="podium"]').click();
  const round = async () => { const seen = new Set(); for (let i = 0; i < 10; i++) { const was = await page.locator('#line').textContent(); seen.add(was); for (let k = 0; k < 31 && await page.locator('#line').textContent() === was; k++) await page.clock.runFor(1000); } return [...seen]; };   // a line stays as long as it takes to read
  const dec = await round();
  expect(dec.length).toBe(9); expect(dec.filter(x => x.includes('Щедрик')).length).toBe(1);
  await page.clock.runFor(new Date('2027-01-01T00:00:30').getTime() - await page.evaluate(() => Date.now()));   // past midnight
  expect(await page.evaluate(() => new Date().getMonth())).toBe(0);
  const jan = await round();
  expect(jan.length).toBe(8); expect(jan.filter(x => x.includes('Щедрик')).length).toBe(0);
  expect(errs).toEqual([]);
});

test('Слово дня: every word comes with IPA and a Ukrainian-letter transcription, in all six languages', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  const box = page.locator('#wod');
  for (let i = 0; i < 22; i++) {
    await expect(box.locator('.wod-list li small')).toHaveCount(6);
    const tr = await box.locator('.wod-list li small').allTextContents();
    for (const x of tr) expect(x).toMatch(/^\[.+\] · .+$/);
    await box.locator('.wod-next').click();
  }
  expect(errs).toEqual([]);
});

test('Тихі сторінки: a text page opens over the front page and the radio page is never left', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.evaluate(() => { window.__alive = 1; });
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('a[href="kolonka-arendt.html"]').first().click();
  await expect(page.locator('.ovl')).toBeVisible();
  await expect(page.locator('.ovl-live')).toBeVisible();
  const frame = page.frameLocator('iframe.ovl-f');
  await expect(frame.locator('h1').first()).toBeVisible();
  await expect(page.locator('.ovl-t')).not.toHaveText('…');
  expect(await page.evaluate(() => window.__alive)).toBe(1);                 // same document: the audio graph is untouched
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  // the page's own «назад» is hidden over the app (the bar has «← до ефіру»), and a link home still closes the overlay instead of loading a second radio inside the frame
  await expect(frame.locator('#back')).toBeHidden();
  await frame.locator('a[href^="index.html"]').first().evaluate(a => { setTimeout(() => a.click(), 0); });
  await expect(page.locator('.ovl')).toHaveCount(0);
  expect(await page.evaluate(() => window.__alive)).toBe(1);
  // the «Ще» launcher goes the same way; Escape and the browser's Back close it too
  await page.evaluate(() => window.VV_OPEN('merch.html'));
  await expect(page.locator('.ovl')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ovl')).toHaveCount(0);
  await page.evaluate(() => window.VV_OPEN('kurs.html'));
  await expect(page.locator('.ovl')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.ovl')).toHaveCount(0);
  expect(await page.evaluate(() => window.__alive)).toBe(1);
  expect(page.url()).toContain('index.html');
  expect(errs).toEqual([]);
});

test('Тихі сторінки: pages with their own music still take the whole screen', async ({ page }) => {
  await page.goto('/index.html');
  const q = await page.evaluate(() => ['merch.html', 'kolonka-vidaty.html', 'prosvita-tron.html', 'kotobank.html', 'maestro.html', 'dyryhent.html', 'racia.html', 'legion.html', 'dudka.html', 'office.html', 'https://example.com/merch.html'].map(u => window.VV_OVERLAY.quiet(u)));
  expect(q).toEqual([true, true, true, true, false, false, false, false, false, false, false]);
  await page.locator('a[href="maestro.html"]').first().click();
  await page.waitForURL('**/maestro.html');
});

test('Рація on a tablet: the header stays inside its column and hidden buttons stay hidden', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto('/racia.html');
  await page.evaluate(() => { document.getElementById('netl').textContent = 'перепідключаюсь…'; document.getElementById('quiet').textContent = '🤫 тільки тапи · увімкнено'; });
  const edge = await page.locator('.side').evaluate(e => e.getBoundingClientRect().right);
  for (const sel of ['#back', '.side .top h1', '.side .top .pill >> nth=1', '#quiet']) {
    const r = await page.locator(sel).first().evaluate(e => e.getBoundingClientRect().right);
    expect(r).toBeLessThanOrEqual(edge);
  }
  expect(await page.locator('.side .top h1').evaluate(e => e.getBoundingClientRect().height)).toBeLessThan(40);   // the title stays on one line
  await expect(page.locator('#pin')).toBeHidden();
  await expect(page.locator('#wake')).toBeHidden();
  expect(errs).toEqual([]);
});

// Конструктор ефіру (Ще → Конструктор): the start-up station list must follow the dial, whatever stations it has.
async function openConstructor(page) {
  await page.goto('/index.html?app');
  await page.evaluate(() => { location.hash = ''; });
  await page.locator('[data-tab="more"]').click();
  await page.locator('.mtile', { hasText: 'Конструктор ефіру' }).click();
  await expect(page.locator('#s-nalashtuvannia .cfg')).toBeVisible();
}
const startGroup = page => page.locator('#s-nalashtuvannia .grp', { hasText: 'Станція при запуску' });

test('Конструктор: «Станція при запуску» offers every station on the dial, by frequency and name', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await openConstructor(page);
  const dial = await page.locator('.preset[data-s]').evaluateAll(bs => bs.map(b => b.querySelector('b').textContent + ' ' + b.textContent.replace(b.querySelector('b').textContent, '').trim()));
  expect(dial.length).toBeGreaterThanOrEqual(8);
  expect(dial).toContain('101.1 соул');
  expect(dial).toContain('97.7 жібао');
  const offered = await startGroup(page).locator('.seg button').allInnerTexts();
  expect(offered.map(s => s.replace(/\s+/g, ' ').trim())).toEqual(dial);
  await expect(startGroup(page).locator('.seg button[aria-pressed="true"]')).toHaveText(/102\.4/);
  expect(errs).toEqual([]);
});

test('Конструктор: choosing 101.1 as the start-up station tunes the dial now and after a restart', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await openConstructor(page);
  await startGroup(page).locator('.seg button', { hasText: '101.1' }).click();
  await expect(page.locator('.preset[data-s="soul"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vv-ui')).station)).toBe('soul');
  await page.reload();
  await expect(page.locator('.preset[data-s="soul"]')).toHaveAttribute('aria-pressed', 'true');
  await openConstructor(page);
  await expect(startGroup(page).locator('.seg button[aria-pressed="true"]')).toHaveText(/101\.1/);
  // «Повернути як було» goes back to 102.4
  await page.locator('#s-nalashtuvannia button.reset').click();
  await expect(page.locator('.preset[data-s="main"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('vv-ui')).station)).toBeUndefined();
  expect(errs).toEqual([]);
});

// «Куди дзвонити»: each button must dial exactly the number it shows, also when the page is framed.
for (const p of ['kurs', 'vidnovlennia']) {
  test(`${p}: phone buttons dial the number they show and leave any frame`, async ({ page }) => {
    const errs = watch(page);
    await page.goto(`/${p}.html`);
    const calls = await page.locator('a.call').evaluateAll(as => as.map(a => ({
      href: a.getAttribute('href'), target: a.target,
      shown: (a.querySelector('b') ? a.querySelector('b').textContent : a.textContent.split('·')[0]).replace(/\D/g, '') })));
    expect(calls.length).toBeGreaterThanOrEqual(3);
    for (const c of calls) {
      expect(c.href).toMatch(/^tel:\d+$/);
      expect(c.href.slice(4)).toBe(c.shown);
      expect(c.target).toBe('_top');
    }
    expect(calls.map(c => c.href)).toContain('tel:0800332029');
    expect(calls.map(c => c.href)).toContain('tel:112');
    expect(calls.map(c => c.href)).not.toContain('tel:7333');      // Lifeline Ukraine is paused (its own site, autumn 2026)
    expect(errs).toEqual([]);
  });
}

test('overlay: a phone button inside a quiet page dials through the top window and the radio page stays', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.evaluate(() => {
    window.__dialed = [];
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]');
      if (a && /^(tel|mailto):/.test(a.getAttribute('href'))) { window.__dialed.push(a.getAttribute('href')); e.preventDefault(); } }, true);
    window.VV_OPEN('kurs.html');
  });
  const frame = page.frameLocator('iframe.ovl-f');
  await expect(frame.locator('a.call').first()).toBeVisible();
  await page.waitForFunction(() => { const f = document.querySelector('iframe.ovl-f'); return f && f.contentDocument && f.contentDocument.readyState === 'complete'; });
  await page.waitForTimeout(150);          // the overlay wires the framed page on its load event
  const inFrame = await page.evaluate(() => { const d = document.querySelector('iframe.ovl-f').contentDocument; window.__frameDefault = null;
    d.addEventListener('click', e => { window.__frameDefault = e.defaultPrevented; }); return d.querySelectorAll('a.call').length; });
  expect(inFrame).toBeGreaterThanOrEqual(3);
  await frame.locator('a.call').first().click();
  expect(await page.evaluate(() => window.__dialed)).toEqual(['tel:0800332029']);
  expect(await page.evaluate(() => window.__frameDefault)).toBe(true);     // the frame itself does not try to load tel:
  await frame.locator('a.call[href="tel:112"]').click();
  expect(await page.evaluate(() => window.__dialed)).toEqual(['tel:0800332029', 'tel:112']);
  expect(await page.evaluate(() => window.VV_OVERLAY.isOpen())).toBe(true);
  expect(await page.evaluate(() => document.querySelector('iframe.ovl-f').contentWindow.location.pathname)).toBe('/kurs.html');
  expect(page.url()).toMatch(/\/index\.html$/);
  expect(await page.evaluate(() => document.querySelectorAll('body > a[hidden]').length)).toBe(0);   // the helper link cleans up after itself
  expect(errs).toEqual([]);
});

// The radio must outlive a trip to YouTube: outside links open elsewhere, and a reloaded page picks the station back up.
test('outside links from the newspaper open in a new tab; the radio page stays and keeps playing', async ({ page, context }) => {
  const errs = watch(page);
  await context.route(/youtube\.com|youtu\.be|x\.com/, r => r.fulfill({ contentType: 'text/html', body: '<title>outside</title>' }));
  await page.goto('/index.html');
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  const loose = await page.evaluate(() => [...document.querySelectorAll('a[href^="http"]')].filter(a => a.origin !== location.origin && a.target !== '_blank').map(a => a.href));
  expect(loose).toEqual([]);                                   // every outside link in the markup says target=_blank
  // and a link that arrives without it (tomorrow's news item) is still sent to a new tab
  const [popup] = await Promise.all([context.waitForEvent('page'), page.evaluate(() => {
    const a = document.createElement('a'); a.href = 'https://youtube.com/shorts/test'; a.textContent = 'відео'; document.querySelector('#novyny').appendChild(a); a.click(); })]);
  await popup.waitForLoadState();
  expect(popup.url()).toContain('youtube.com/shorts/test');
  expect(page.url()).toMatch(/\/index\.html$/);
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  expect(errs).toEqual([]);
});

test('radio: the stations stand in three captioned banks, every button the same size, on a phone, a tablet and a desk', async ({ page }) => {
  const errs = watch(page);
  for (const [w, h, q] of [[320, 640, ''], [390, 844, '?app'], [820, 1180, '?app'], [1280, 800, '']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/index.html' + q);
    const r = await page.evaluate(() => {
      const c = document.querySelector('.controls').getBoundingClientRect(), ps = [...document.querySelectorAll('.preset')].map(x => x.getBoundingClientRect());
      return { banks: [...document.querySelectorAll('.bank')].map(b => [b.querySelector('.bank-t span').textContent, [...b.querySelectorAll('.preset')].map(x => x.dataset.s), +getComputedStyle(b).getPropertyValue('--n')]),
        loose: document.querySelectorAll('.preset:not(.bank .preset)').length, clipped: [...document.querySelectorAll('.preset')].filter(x => x.scrollWidth > x.clientWidth + 1).length, spread: Math.max(...ps.map(x => x.width)) - Math.min(...ps.map(x => x.width)), narrow: Math.min(...ps.map(x => x.width)),
        rows: new Set([...document.querySelectorAll('.bank-row')].map(x => Math.round(x.getBoundingClientRect().top))).size,
        clubLines: new Set([...document.querySelectorAll('.bank[data-b="club"] .preset')].map(x => Math.round(x.getBoundingClientRect().top))).size,
        out: ps.filter(x => x.right > c.right + 1 || x.left < c.left - 1).length, cut: [...document.querySelectorAll('.bank-t span')].filter(x => x.scrollWidth > x.clientWidth + 1).length,
        scroll: document.documentElement.scrollWidth - innerWidth, named: [...document.querySelectorAll('.bank')].every(b => document.getElementById(b.getAttribute('aria-labelledby'))) };
    });
    expect(r.banks.map(b => b[0])).toEqual(['Приємний шум', 'Класика', 'У дусі перегаворки']);
    expect(r.banks[0][1]).toEqual(expect.arrayContaining(['news', 'son', 'weather', 'main']));
    expect(r.banks[1][1]).toEqual(expect.arrayContaining(['sumishi', 'vals']));
    expect(r.banks[2][1]).toEqual(['sherbur', 'mertva', 'akva', 'zghasannia', 'ledi', 'drazhe', 'soul', 'blysk', 'divy', 'podium', 'music', 'trasa']);
    expect(r.clubLines).toBe(w >= 360 ? 2 : 3);                     // twelve club stations: six and six, and on the narrowest phones five, five and two, every button still the same size
    for (const b of r.banks) expect(b[2]).toBe(b[1].length);        // a bank is told how many buttons it holds
    expect(r.loose).toBe(0);                                        // no station outside a bank
    expect(r.spread).toBeLessThan(1.5); expect(r.narrow).toBeGreaterThan(40);
    if (w >= 360) expect(r.rows).toBe(2); else expect(r.rows).toBeLessThanOrEqual(3);   // noise and classics share the first row; the narrowest phones wrap
    expect(r.clipped).toBe(0);                                      // every button shows its whole word
    expect(r.out).toBe(0); expect(r.cut).toBe(0); expect(r.scroll).toBeLessThanOrEqual(0); expect(r.named).toBe(true);
  }
  await page.locator('.preset[data-s="vals"]').click();              // a button in a bank still tunes the dial, and only one is pressed
  await expect(page.locator('#freq')).toContainText('90.5');
  await expect(page.locator('.preset[aria-pressed="true"]')).toHaveCount(1);
  await page.evaluate(() => localStorage.setItem('lang', 'en')); await page.reload();
  await expect(page.locator('.bank-t span')).toHaveText(['Pleasant noise', 'Classical', 'In the spirit of the meeting room']);
  expect(errs).toEqual([]);
});

test('radio: a reloaded page tunes back to the same station and plays again; a fresh start stays quiet', async ({ page, browser }) => {
  const errs = watch(page);
  await page.goto('/index.html?app');
  await page.locator('#sound').click();
  await page.locator('.preset[data-s="soul"]').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();                                           // what the system does when it restarts the page behind your back
  await expect(page.locator('.preset[data-s="soul"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#s-home').click({ position: { x: 5, y: 5 }, force: true });   // browsers want one tap before sound; the app does not
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true');
  // switched off by hand: stays off after a reload, even after a tap
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await page.locator('#s-home').click({ position: { x: 5, y: 5 }, force: true });
  await page.waitForTimeout(400);
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.preset[data-s="soul"]')).toHaveAttribute('aria-pressed', 'true');
  // a brand-new session starts as before: quiet, on 102.4
  const other = await browser.newContext(); const fresh = await other.newPage();
  await fresh.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  await fresh.goto(page.url().replace(/#.*$/, ''));
  await fresh.locator('#s-home').click({ position: { x: 5, y: 5 }, force: true });
  await fresh.waitForTimeout(400);
  await expect(fresh.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await expect(fresh.locator('.preset[data-s="main"]')).toHaveAttribute('aria-pressed', 'true');
  await other.close();
  expect(errs).toEqual([]);
});

test('radio: a station switched on before its generator script arrived starts playing once the script is there', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html');
  await page.evaluate(() => { window.__gen = window.VV_SOUL; window.__made = 0; window.VV_SOUL = undefined; });
  await page.locator('#sound').click();
  await page.locator('.preset[data-s="soul"]').click();
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.VV_SOUL = { make: (c, o) => { window.__made++; return window.__gen.make(c, o); } }; });
  await page.waitForFunction(() => window.__made === 1);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.__made)).toBe(1);        // attached once, not on every tick
  expect(errs).toEqual([]);
});

// Диригент і Маестро: the camera picture is cropped to fill the screen (object-fit: cover),
// so hand coordinates from the model must be mapped to what is actually visible.
for (const p of ['dyryhent', 'maestro']) {
  test(`${p}: hand positions follow the cropped camera picture on a phone and on a wide screen`, async ({ page }) => {
    const errs = watch(page);
    await page.goto(`/${p}.html`);
    const r = await page.evaluate(() => {
      const fit = window.VV_HAND.fit, phone = fit(480, 640, 390, 844, 'cover'), wide = fit(640, 480, 1440, 900, 'cover'), same = fit(640, 480, 1024, 768, 'cover');
      const visibleShare = 390 / (480 * (844 / 640));          // how much of the frame's width a phone shows
      const left = (1 - visibleShare) / 2;
      return { centre: [phone.x(.5), phone.y(.5)], leftEdge: phone.x(left), rightEdge: phone.x(1 - left), phoneY: [phone.y(0), phone.y(1)],
        offLeft: phone.x(0), wideX: [wide.x(0), wide.x(1)], wideTop: wide.y((1080 - 900) / 2 / 1080), wideBottom: wide.y(1 - (1080 - 900) / 2 / 1080),
        same: [same.x(.25), same.y(.75)], px: phone.px };
    });
    const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(1e-6);
    near(r.centre[0], .5); near(r.centre[1], .5);
    near(r.leftEdge, 0); near(r.rightEdge, 1);                 // a hand at the edge of the screen is at the edge, not 19 % inside
    near(r.phoneY[0], 0); near(r.phoneY[1], 1);
    expect(r.offLeft).toBeLessThan(-.3);                       // outside the visible picture: beyond the edge
    near(r.wideX[0], 0); near(r.wideX[1], 1); near(r.wideTop, 0); near(r.wideBottom, 1);
    near(r.same[0], .25); near(r.same[1], .75);                // same shape as the camera (iPad): nothing changes
    expect(r.px).toEqual([390, 844]);
    expect(errs).toEqual([]);
  });
}

// Вайбкет Офіс keeps Стіл and the radio in frames that share one history.
test('Office: an overlay opened and closed in the radio frame leaves Стіл where it was', async ({ page }) => {
  await page.goto('/office.html');
  await page.locator('#tabs .tab', { hasText: 'Вайбкет FM' }).first().click();
  const radio = () => page.frames().find(f => /\/index\.html/.test(f.url()));
  const desk = () => page.frames().find(f => /\/stil\.html/.test(f.url()));
  await expect.poll(() => !!radio() && !!desk()).toBe(true);
  await radio().waitForFunction(() => !!window.VV_OPEN);
  const before = await page.evaluate(() => history.length);
  await radio().evaluate(() => window.VV_OPEN('kurs.html'));
  await expect.poll(() => radio().evaluate(() => window.VV_OVERLAY.isOpen())).toBe(true);
  expect(await page.evaluate(() => history.length)).toBe(before);            // the overlay added no step to the shared history
  await desk().evaluate(() => { location.hash = 'shop'; });
  await desk().evaluate(() => { location.hash = 'notes'; });
  await radio().evaluate(() => window.VV_OVERLAY.close());
  await page.waitForTimeout(400);
  expect(await desk().evaluate(() => location.hash)).toBe('#notes');           // it used to jump back to #shop
  expect(await radio().evaluate(() => window.VV_OVERLAY.isOpen())).toBe(false);
  // and Стіл stepping back in history does not concern the radio page
  await radio().evaluate(() => window.VV_OPEN('kurs.html'));
  await desk().evaluate(() => history.back());
  await page.waitForTimeout(400);
  expect(await radio().evaluate(() => window.VV_OVERLAY.isOpen())).toBe(true);
});

// The Office's new tab shows the radio's «Ще» tiles. A tile must open there what it opens on the radio:
// a page of its own, or a screen of the radio. It used to keep its own list of pages, the list fell behind,
// and a dozen tiles (Котобанк, Бібліотека, Верф…) opened the bare front page.
test('Office: every «Ще» tile on the new tab opens its own page or screen, never the bare front page', async ({ page }) => {
  test.setTimeout(300000);
  const tiles = page.locator('.view.on .start .more button');
  const fresh = async () => {
    await page.evaluate(() => localStorage.removeItem('office-tabs'));
    await page.goto('/office.html');
    await page.locator('.addtab').first().click();
    await expect.poll(() => tiles.count(), { timeout: 30000 }).toBeGreaterThan(20);
  };
  // what is on screen after the click: a built-in tab (Стіл), a page's file name, or the radio's open screen
  const opened = async () => {
    const v = await page.evaluate(() => { const v = document.querySelector('.view.on'); return { id: v ? v.id : '', page: !!(v && v.querySelector('iframe.pagefr')) }; });
    if (!v.page) return v.id;
    const h = await page.locator('.view.on iframe.pagefr').elementHandle(), f = h && await h.contentFrame();
    if (!f) return '';
    return f.evaluate(() => { const file = location.pathname.split('/').pop(); if (file !== 'index.html') return file;
      const d = document.getElementById('drone'), s = document.querySelector('.scr.on'); return d && !d.hidden ? 'drone' : (s ? s.id : ''); }).catch(() => '');
  };
  await page.goto('/office.html');
  await fresh();
  const names = await tiles.locator('b').allTextContents();
  const bare = [];
  for (let i = 0; i < names.length; i++) {
    if (i) await fresh();
    await tiles.nth(i).click();
    let got = '';
    for (let n = 0; n < 25 && (!got || got === 's-home' || /^v-t/.test(got)); n++) { await page.waitForTimeout(200); got = await opened(); }
    if (!got || got === 's-home' || /^v-t/.test(got)) bare.push(names[i]);
  }
  expect(bare).toEqual([]);
});

// The iPad app also runs on a Mac: a huge window, and no way to change the app icon.
const NATIVE = wide => { window.VV_APP = true; try { localStorage.setItem('vv-welcome', '1'); } catch (e) {}
  window.__icon = { supported: true, fail: false };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', PluginHeaders: [{ name: 'AppIcon' }],
    Plugins: { AppIcon: { get: async () => ({ name: 'efir', supported: window.__icon.supported }), set: async o => { if (window.__icon.fail) throw new Error('no'); return o; } } } };
  if (wide) Object.defineProperty(window, 'visualViewport', { configurable: true, value: { width: wide, scale: 1, addEventListener() {} } }); };

test('Конструктор in the app: the icon picker is offered only where the system can change the icon', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(NATIVE, 0);
  await openConstructor(page);
  const icons = page.locator('#s-nalashtuvannia .grp', { hasText: 'Іконка застосунку' });
  await expect(icons).toBeVisible();
  await page.evaluate(() => { window.__icon.fail = true; });
  await icons.locator('button').nth(2).click();
  await expect(page.getByText('Тут іконку змінити не вдається.')).toBeVisible();   // a failed change says so instead of doing nothing
  // on a Mac the system reports "not supported": no picker at all
  await page.addInitScript(() => { window.__icon.supported = false; });
  await openConstructor(page);
  await expect(page.locator('#s-nalashtuvannia .grp', { hasText: 'Колір ефіру' })).toBeVisible();
  await expect(page.locator('#s-nalashtuvannia .grp', { hasText: 'Іконка застосунку' })).toHaveCount(0);
  expect(errs).toEqual([]);
});

test('the app in a Mac-sized window lays itself out 1280 wide; phones and iPads keep their own width', async ({ page }) => {
  for (const [real, expected] of [[2380, /^width=1280,/], [1366, /^width=device-width/], [390, /^width=device-width/]]) {
    await page.addInitScript(NATIVE, real);
    for (const p of ['index.html', 'stil.html', 'racia.html']) {
      await page.goto('/' + p);
      expect(await page.locator('meta[name="viewport"]').getAttribute('content'), p + ' at ' + real).toMatch(expected);
    }
  }
});


// Калейдоскоп / Нейровайб: the toy from the Design mockup, now a real page of the app and the site.
test('Калейдоскоп: клавіші, вайбометр, некровайб', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/kaleidoskop.html');
  await expect(page.locator('#spin > span:not(.rays)')).toHaveCount(84);
  await expect(page.locator('#pads .key')).toHaveCount(8);
  await expect(page.locator('#pads .key').first()).toHaveText('Бульк');
  await expect(page.locator('#mcount')).toHaveText('0 / 12');

  await page.locator('#pads .key').nth(3).click();                       // «Тиць» turns the glass to its own colour
  let s = await page.evaluate(() => window.VV_KALEID.state());
  expect(s.hue).toBe(96); expect(s.vibe).toBe(1);
  const before = await page.evaluate(() => window.VV_KALEID.shards().join('|'));
  await page.locator('#go').click();                                     // «Струснути» reshuffles the glass
  expect(await page.evaluate(() => window.VV_KALEID.shards().join('|'))).not.toBe(before);

  for (let i = 0; i < 10; i++) await page.locator('#pads .key').nth(i % 8).click();
  await expect(page.locator('#mlabel')).toHaveText('Вайб спіймано!');   // twelve taps: caught
  await expect(page.locator('#mcount')).toHaveText('12 / 12');
  await expect(page.locator('#mlabel')).toHaveText('Вайбометр', { timeout: 4000 });  // …and it starts over
  await expect(page.locator('#mcount')).toHaveText('0 / 12');

  await page.locator('#necro').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'necro');
  await expect(page.locator('#necro')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#pads .key').first()).toHaveText('Бу!');
  await expect(page.locator('#eyebrow')).toHaveText('Особистий некровайб Андрійка');
  await expect(page.locator('.eye.ghost')).toBeVisible();
  await page.locator('#more').click();
  await expect(page.locator('#more')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');

  await page.reload();                                                   // the three choices are remembered
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'necro');
  await expect(page.locator('#more')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  expect(errs).toEqual([]);
});

test('Калейдоскоп: спокійний режим не рухає скельця сам і не анімує', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/kaleidoskop.html');
  await page.locator('#pads .key').nth(1).click();
  const r = await page.evaluate(() => ({ spin: document.getElementById('spin').style.transition, shard: document.querySelector('#spin > span').style.transition, rot: window.VV_KALEID.state().rot }));
  expect(r.spin).toBe('none'); expect(r.shard).toBe('none');
  await page.waitForTimeout(5200);                                       // longer than one «Тихше» drift step
  expect((await page.evaluate(() => window.VV_KALEID.state())).rot).toBe(r.rot);
});

test('Калейдоскоп: уміщається в один екран без прокрутки на телефонах і планшетах, сторч і боком', async ({ page }) => {
  // heights are what real screens leave once the notch and the home bar are taken away
  const sizes = [[390, 751], [430, 839], [375, 647], [390, 664], [820, 1136], [1024, 1322], [1180, 776], [1366, 980], [844, 369], [667, 375], [320, 548], [1440, 900]];
  for (const [w, h] of sizes) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/kaleidoskop.html');
    const m = await page.evaluate(() => {
      const de = document.documentElement, d = document.getElementById('disc').getBoundingClientRect(), keys = [...document.querySelectorAll('#pads .key')].map(k => k.getBoundingClientRect());
      const shown = [...document.querySelectorAll('button,a.back')].map(b => b.getBoundingClientRect()).filter(r => r.width > 0);
      return { tall: de.scrollHeight - innerHeight, wide: de.scrollWidth - de.clientWidth, disc: d.width, round: Math.abs(d.width - d.height) < 1,
        inView: d.top >= 0 && keys.every(k => k.bottom <= innerHeight), small: shown.filter(r => r.width < 44 || r.height < 44).length };
    });
    expect(m.tall, `${w}×${h} scrolls down`).toBe(0);
    expect(m.wide, `${w}×${h} scrolls sideways`).toBe(0);
    expect(m.inView, `${w}×${h}: glass and keys on one screen`).toBe(true);
    expect(m.round, `${w}×${h} round glass`).toBe(true);
    expect(m.disc, `${w}×${h} glass size`).toBeGreaterThanOrEqual(120);
    expect(m.small, `${w}×${h} touch targets under 44px`).toBe(0);
  }
});

test('Калейдоскоп: плитка в «Ще» відкриває сторінку, «назад» повертає', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/index.html?app');
  await page.evaluate(() => { location.hash = 'more'; });
  const tile = page.locator('.mtile[data-go="kaleidoskop"]');
  await expect(tile).toBeVisible();
  await expect(tile.locator('b')).toHaveText('Калейдоскоп');
  await tile.click();
  await expect(page).toHaveURL(/kaleidoskop\.html$/);
  await page.locator('#back').click();                                   // back lands on the «Ще» screen it was opened from
  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator('html')).toHaveAttribute('data-scr', 'more');
  expect(errs).toEqual([]);
});

test('Калейдоскоп: є в газеті, в бічному меню сайту і в перекладах', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html');
  await expect(page.locator('#novyny a[href="kaleidoskop.html"]')).toHaveCount(1);
  await expect(page.locator('.desknav a[href="kaleidoskop.html"]')).toHaveCount(1);
  const tr = await page.evaluate(() => { const j = JSON.parse(document.getElementById('i18n').textContent); return Object.keys(j).filter(l => !j[l]['Калейдоскоп'] || !j[l]['Покрутити скельця 🔮']); });
  expect(tr).toEqual([]);
});

test('Колонка: the newest blocks come first, the rest follow, every line shows once and a block is never torn apart', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/index.html');
  const q = page.locator('#colq'), next = page.locator('#colnext');
  const read = async () => ({ b: await q.getAttribute('data-b'), ed: +(await q.getAttribute('data-ed')), t: await q.textContent() });
  const total = 44, seen = [await read()];
  for (let i = 1; i < total; i++) { await next.click(); seen.push(await read()); }
  expect(new Set(seen.map(x => x.t)).size).toBe(total);                       // one full deck: each line exactly once
  const eds = seen.map(x => x.ed);
  expect(eds.filter(e => e === 2).length).toBe(17);
  expect(eds.lastIndexOf(2)).toBeLessThan(eds.indexOf(1));                    // all of the new edition before anything older
  const a = seen.findIndex(x => x.t.includes('Я сказав йому «push»'));       // a four-line block keeps its lines together and in order
  expect(seen[a + 1].t).toContain('fetch'); expect(seen[a + 2].t).toContain('ЛАСТІВКА'); expect(seen[a + 3].t).toContain('ГТА');
  expect(new Set(seen.slice(a, a + 4).map(x => x.b)).size).toBe(1);
  if (a > 0) expect(seen[a - 1].b).not.toBe(seen[a].b);
  await next.click();                                                          // the deck is dealt again and does not open with the block just read
  expect((await read()).b).not.toBe(seen[total - 1].b);
});

test('Колонка: the order differs between visits, and what was clicked past moves behind the unread', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const q = page.locator('#colq'), next = page.locator('#colnext'), orders = [];
  for (let r = 0; r < 3; r++) {
    await page.goto('/index.html'); await page.evaluate(() => localStorage.removeItem('col-seen')); await page.reload();
    const o = [await q.getAttribute('data-b')];
    for (let i = 0; i < 15; i++) { await next.click(); o.push(await q.getAttribute('data-b')); }
    orders.push(o.join(','));
  }
  expect(new Set(orders).size).toBeGreaterThan(1);
  await page.evaluate(() => localStorage.removeItem('col-seen')); await page.reload();
  const done = [];
  for (let i = 0; i < 3; i++) { done.push(await q.getAttribute('data-b')); await next.click(); }
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem('col-seen')))).sort()).toEqual(done.slice().sort());
  await page.reload();
  const fresh = [await q.getAttribute('data-b')];
  for (let i = 1; i < 13; i++) { await next.click(); fresh.push(await q.getAttribute('data-b')); expect(await q.getAttribute('data-ed')).toBe('2'); }
  expect(new Set(fresh).size).toBe(13);
  for (const b of done) expect(fresh).not.toContain(b);                        // the three read ones wait behind the thirteen unread new ones
});

test('Колонка: a block written from the newspaper is translated like the rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'en'); } catch (e) {} });
  await page.goto('/index.html');
  const t = await page.locator('#colq').textContent();
  expect(t).not.toMatch(/[А-Яа-яЇїІіЄєҐґ]/);
  expect(t).toMatch(/wonder|question|thought/);
});

test('радіо: the lamp takes the colour of the station, and under a mouse pointer a panel warms up', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/index.html');
  const col = (id, prop) => page.evaluate(([i, q]) => getComputedStyle(document.getElementById(i))[q], [id, prop]);
  await page.locator('.preset[data-s="son"]').click();
  await expect.poll(() => col('needle', 'backgroundColor'), { timeout: 5000 }).toBe('rgb(143, 156, 245)');
  await page.locator('.preset[data-s="akva"]').click();
  await expect.poll(() => col('needle', 'backgroundColor'), { timeout: 5000 }).toBe('rgb(79, 209, 165)');
  await expect.poll(() => col('freq', 'color'), { timeout: 5000 }).toBe('rgb(79, 209, 165)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.grille'), '::after').opacity)).toBe('0');   // sound is off: the grille is dark
  const card = page.locator('.dish').first();
  await card.scrollIntoViewIfNeeded();
  const edge = () => card.evaluate(e => getComputedStyle(e).borderTopColor);
  expect(await edge()).not.toBe('rgb(240, 169, 58)');
  await card.hover();
  await expect.poll(edge, { timeout: 4000 }).toBe('rgb(240, 169, 58)');
});

test('мови: German and Polish follow Dutch, and on a phone German, Polish and Russian share the last row between themselves', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  const rows = () => page.evaluate(() => { const L = document.querySelector('.langs'), r = L.getBoundingClientRect(), out = {};
    [...L.querySelectorAll('button')].forEach(b => { const q = b.getBoundingClientRect(), y = Math.round(q.top - r.top); (out[y] = out[y] || []).push({ l: b.dataset.l, w: Math.round(q.width) }); });
    return { order: [...L.querySelectorAll('button')].map(b => b.dataset.l), rows: Object.keys(out).map(Number).sort((a, b) => a - b).map(y => out[y]), over: L.scrollWidth > L.clientWidth + 1 }; });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/index.html');
  let r = await rows();
  expect(r.order).toEqual(['uk', 'en', 'nl', 'de', 'pl', 'ar', 'zh', 'ru']);
  expect(r.rows.length).toBe(1);
  for (const [w, h] of [[390, 844], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/index.html?app');
    await page.evaluate(() => [...document.querySelectorAll('.tbar button')].pop().click());
    await expect(page.locator('.mlang .langs')).toBeVisible();
    r = await rows();
    expect(r.over).toBe(false);
    expect(r.rows.length).toBe(2);
    expect(r.rows[0].map(x => x.l)).toEqual(['uk', 'en', 'nl', 'ar', 'zh']);
    expect(r.rows[1].map(x => x.l)).toEqual(['de', 'pl', 'ru']);
    expect(Math.max(...r.rows[1].map(x => x.w)) - Math.min(...r.rows[1].map(x => x.w))).toBeLessThanOrEqual(1);   // they split the row evenly
    expect(r.rows[1].reduce((a, x) => a + x.w, 0)).toBeGreaterThan(w * 0.8);
  }
  await page.locator('.langs button[data-l="pl"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.locator('.langs button[data-l="pl"]')).toHaveAttribute('aria-pressed', 'true');
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.tbar button:not(.ui-hide) span')].map(x => x.textContent.trim()));
  expect(tabs).toEqual(['Eter', 'Łączność', 'Gazeta', 'Felieton', 'Głaski', 'Więcej']);
  expect(await page.evaluate(() => [...document.querySelectorAll('.tbar button:not(.ui-hide) span')].some(x => x.scrollWidth > x.clientWidth + 1))).toBe(false);
});

test('мови: in Polish the station labels fit their buttons and the first-launch note speaks Polish', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'pl'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/index.html?app');
  await page.evaluate(() => window.VV_WELCOME());                                // the suite marks the note as seen, so open it the way the «Що це взагалі таке?» tile does
  await expect(page.locator('.vvw h2')).toHaveText('Co to w ogóle jest?');
  await expect(page.locator('.vvw li')).toHaveCount(4);
  expect(await page.locator('.vvw').textContent()).not.toMatch(/[А-Яа-яЇїІіЄєҐґ]/);
  await page.locator('.vvw button').click();
  await expect(page.locator('.vvw')).toHaveCount(0);
  const r = await page.evaluate(() => ({ cut: [...document.querySelectorAll('.preset')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), labels: [...document.querySelectorAll('.preset')].map(x => x.lastChild.textContent.trim()), tagline: document.querySelector('.tagline').textContent }));
  expect(r.cut).toEqual([]);
  expect(r.labels).toEqual(expect.arrayContaining(['wieści', 'sen', 'pogoda', 'eter', 'miksy', 'walc', 'damy', 'soul', 'diwy', 'muzyka']));
  expect(r.tagline).toContain('ukraińskim weteranem');
});

test('переклади: every language of the front page has every string the others have, and none is left empty', async ({ page }) => {
  await page.goto('/index.html');
  const r = await page.evaluate(() => { const j = JSON.parse(document.getElementById('i18n').textContent), langs = Object.keys(j), all = new Set(); langs.forEach(l => Object.keys(j[l]).forEach(k => all.add(k)));
    const out = {}; langs.forEach(l => { out[l] = [...all].filter(k => !(k in j[l]) || !String(j[l][k]).trim()).length; }); return { langs, out, n: all.size }; });
  expect(r.langs).toEqual(['en', 'nl', 'pl', 'ar', 'zh', 'ru', 'de']);
  expect(r.n).toBeGreaterThan(1100);
  for (const l of r.langs) expect([l, r.out[l]]).toEqual([l, 0]);
});

test('Калейдоскоп: клавіша рахується один раз, хоч дотиком, хоч цифрою з клавіатури', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto('/kaleidoskop.html');
  const vibe = () => page.evaluate(() => window.VV_KALEID.state().vibe);
  await page.locator('#pads .key').nth(0).click();       // the first tap starts the sound, on the click
  expect(await vibe()).toBe(1);
  await page.locator('#pads .key').nth(1).click();       // later taps answer on touch-down; the click that follows must not count again
  await page.locator('#disc').click();
  expect(await vibe()).toBe(3);
  await page.keyboard.press('5');
  expect(await vibe()).toBe(4);
  expect((await page.evaluate(() => window.VV_KALEID.state())).hue).toBe(160);
  await page.locator('#sound').click();                   // with the sound off there is nothing to unlock: touch-down from the start
  await page.locator('#pads .key').nth(2).click();
  expect(await vibe()).toBe(5);
});

// Котобанк на кількох пристроях. Two browser contexts are two devices with their own storage; a stand-in broker in the test
// relays what they publish (retained messages included), so nothing leaves the machine.
const FAKE_MQTT = `(function(){var clients=[];
  function match(p,t){var a=p.split('/'),b=t.split('/');return a.length===b.length&&a.every(function(x,i){return x==='+'||x===b[i];});}
  function fire(c,t,p){if(c.dead)return;(c.h.message||[]).forEach(function(f){f(t,{length:p.length,toString:function(){return p;}});});}
  window.mqtt={connect:function(u,o){(window.__dialled=window.__dialled||[]).push(String(u));(window.__dialOpts=window.__dialOpts||[]).push([String(u),o||{}]);var down=!!(window.__brokerDown&&window.__brokerDown.test(String(u)));var h={},c={connected:false,subs:[],h:h,on:function(e,f){(h[e]=h[e]||[]).push(f);return c;},once:function(e,f){return c.on(e,f);},
    subscribe:function(t,cb){c.subs.push(t);window.__brokerSub(t).then(function(list){if(cb)cb();list.forEach(function(m){fire(c,m[0],m[1]);});});},
    publish:function(t,p,o){(window.__pubProps=window.__pubProps||[]).push([String(u),!!(o&&o.properties)]);window.__brokerPub(t,String(p),!!(o&&o.retain));},end:function(){c.connected=false;c.dead=true;}};
    clients.push(c);setTimeout(function(){if(down){(h.close||[]).forEach(function(f){f();});(h.offline||[]).forEach(function(f){f();});return;}c.connected=true;(h.connect||[]).forEach(function(f){f();});},20);return c;}};
  window.__brokerIn=function(t,p){clients.forEach(function(c){if(c.subs.some(function(s){return match(s,t);}))fire(c,t,p);});};})();`;
async function standInBroker(pages) {
  const retained = new Map(), seen = [];
  const match = (p, t) => { const a = p.split('/'), b = t.split('/'); return a.length === b.length && a.every((x, i) => x === '+' || x === b[i]); };
  for (const page of pages) {
    await page.exposeFunction('__brokerSub', pattern => [...retained].filter(([t]) => match(pattern, t)));
    await page.exposeFunction('__brokerPub', (t, p, retain) => { seen.push([t, p]); if (retain) { if (p === '') retained.delete(t); else retained.set(t, p); } if (p === '') return;
      for (const q of pages) q.evaluate(([t2, p2]) => window.__brokerIn && window.__brokerIn(t2, p2), [t, p]).catch(() => {}); });
    await page.route('**/vendor/mqtt-*.js', r => r.fulfill({ contentType: 'application/javascript', body: FAKE_MQTT }));
    await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  }
  return { retained, seen };
}
// a Kotobank as it was before pairing existed: blocks without their own numbers, today's fish already collected
async function oldBank(page, deeds, jars, merch) {
  await page.goto('/privacy.html');
  await page.addScriptTag({ url: '/vendor/kotobank.js' });
  await page.evaluate(async ([deeds, jars, merch]) => {
    for (const [a, r] of deeds) { if (a > 0) await VV_KOTO.earn(a, r, true); else await VV_KOTO.spend(-a, r); await new Promise(res => setTimeout(res, 3)); }
    const c = JSON.parse(localStorage.getItem('kotobank-chain')); c.forEach(b => { delete b.u; delete b.k; }); localStorage.setItem('kotobank-chain', JSON.stringify(c));
    localStorage.setItem('kotobank-day', new Date().toISOString().slice(0, 10)); localStorage.setItem('kotobank-jars', JSON.stringify(jars)); localStorage.setItem('kotobank-merch', JSON.stringify(merch));
    localStorage.removeItem('koto-dev');
  }, [deeds, jars, merch]);
}
test('Котобанк: телефон із 25 і планшет із 65 після спарювання кодом показують 90 на обох, і далі живуть разом', async ({ browser }) => {
  const ctxA = await browser.newContext(), ctxB = await browser.newContext(), A = await ctxA.newPage(), B = await ctxB.newPage();
  const errs = []; for (const p of [A, B]) p.on('pageerror', e => errs.push(String(e)));
  const net = await standInBroker([A, B]);
  await oldBank(A, [[35, 'рибка'], [-10, '🏺 На рибку']], [10, 0, 0], { own: ['skin_nich'], skin: 'nich', wear: {} });
  await oldBank(B, [[100, 'корабель'], [15, 'переклад'], [-30, '🏺 На рибку'], [-20, '🏺 На куртку']], [30, 20, 0], { own: ['w_hat'], skin: 'svitanok', wear: { hat: 'w_hat' } });
  await A.goto('/kotobank.html'); await B.goto('/kotobank.html');
  await expect(A.locator('#bal')).toHaveText('25'); await expect(B.locator('#bal')).toHaveText('65');

  await A.locator('#syShow').click();                                    // the phone shows a code
  const code = await A.locator('#syncBox .code').textContent();
  expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/);
  await expect(A.locator('#syncBox .qr svg')).toBeVisible();
  await B.locator('#syEnter').click();                                   // the tablet types it in; a wrong one is refused
  await B.locator('#syIn').fill('ABCD'); await B.locator('#syGo').click();
  await expect(B.locator('#toast')).toContainText('16');
  expect(await B.evaluate(() => VV_KOTOSYNC.paired())).toBe(false);
  await B.locator('#syIn').fill(code.toLowerCase().replace(/-/g, ' ')); await B.locator('#syGo').click();

  await expect(B.locator('#bal')).toHaveText('90'); await expect(A.locator('#bal')).toHaveText('90');   // 25 + 65: everything earned anywhere counts
  const state = p => p.evaluate(async () => ({ chain: VV_KOTO.chain().map(b => b.h).join(), ok: await VV_KOTO.verify(), jars: localStorage.getItem('kotobank-jars'),
    own: JSON.parse(localStorage.getItem('kotobank-merch')).own.sort().join(), devices: VV_KOTOSYNC.status().devices }));
  await expect.poll(async () => (await state(A)).jars).toBe('[40,20,0]');
  const a = await state(A), b = await state(B);
  expect(a.chain).toBe(b.chain); expect(a.ok && b.ok).toBe(true);        // one and the same chain on both, and it verifies
  expect(b.jars).toBe('[40,20,0]'); expect(a.own).toBe('skin_nich,w_hat'); expect(b.own).toBe('skin_nich,w_hat');
  expect(a.devices).toBe(2); expect(b.devices).toBe(2);
  await expect(A.locator('#sync')).toContainText('пристроїв: 2');

  // what travelled through the broker is ciphertext in an unguessable room, not the ledger
  expect(net.seen.length).toBeGreaterThan(1);
  for (const [t, p] of net.seen.filter(x => x[0].includes('kotosync'))) { expect(t).toMatch(/^vaibvet\/kotosync\/v1\/[0-9a-f]{32}\/[a-z0-9]{8}$/); expect(p).toMatch(/^[A-Za-z0-9+/=]*$/); expect(p).not.toContain('рибка'); expect(t).not.toContain(code.replace(/-/g, '')); }

  await A.locator('#aEarn').click();                                     // a fish on the phone appears on the tablet by itself
  await expect(A.locator('#bal')).toHaveText('91'); await expect(B.locator('#bal')).toHaveText('91');
  await B.locator('#jars .jar').first().click();                         // ten into a jar on the tablet: the phone sees the jar grow and the balance drop
  await expect(B.locator('#bal')).toHaveText('81'); await expect(A.locator('#bal')).toHaveText('81');
  await expect.poll(() => A.evaluate(() => localStorage.getItem('kotobank-jars'))).toBe('[50,20,0]');

  // tomorrow's daily fish is one per cat: the phone collects it, the tablet sees it is already there
  await A.evaluate(() => { localStorage.removeItem('kotobank-day'); return VV_KOTO.daily(); });
  await expect(B.locator('#bal')).toHaveText('86');
  await B.evaluate(() => { localStorage.removeItem('kotobank-day'); return VV_KOTO.daily(); });
  await B.waitForTimeout(400); await expect(B.locator('#bal')).toHaveText('86'); await expect(A.locator('#bal')).toHaveText('86');

  await A.reload(); await expect(A.locator('#bal')).toHaveText('86');    // after a restart the pairing is still there
  await expect(A.locator('#sync')).toContainText('Спарено');

  await B.locator('#syOff').click(); await B.locator('#syOff').click();  // unpairing asks twice, keeps the catbucks and stops listening
  await expect(B.locator('#toast')).toContainText('розпаровано');
  await A.locator('#aEarn').click(); await expect(A.locator('#bal')).toHaveText('87');
  await B.waitForTimeout(500); await expect(B.locator('#bal')).toHaveText('86');
  expect([...net.retained.keys()].filter(t => t.includes('kotosync')).length).toBe(1);   // the tablet took its snapshot off the broker
  expect(errs).toEqual([]);
  await ctxA.close(); await ctxB.close();
});

test('Котобанк: без пари все як було — блоки отримують власні номери, старий ланцюжок цілий', async ({ page }) => {
  await page.route('**/vendor/mqtt-*.js', r => r.fulfill({ contentType: 'application/javascript', body: 'window.mqtt={connect:function(){var c={connected:false,on:function(){return c;},once:function(){return c;},subscribe:function(){},publish:function(){},end:function(){}};return c;}};' }));
  await oldBank(page, [[12, 'рибка'], [-2, 'погладив']], [0, 0, 0], { own: [], skin: 'svitanok', wear: {} });
  await page.goto('/kotobank.html');
  await expect(page.locator('#bal')).toHaveText('10');
  await expect(page.locator('#hSync')).toHaveText('Один Котобанк на всіх пристроях');
  await expect(page.locator('#syOff')).toHaveCount(0);
  await page.locator('#aEarn').click(); await expect(page.locator('#bal')).toHaveText('11');
  const r = await page.evaluate(async () => ({ ok: await VV_KOTO.verify(), last: VV_KOTO.chain().slice(-1)[0], paired: VV_KOTOSYNC.paired(), txs: VV_KOTO.txs().length }));
  expect(r.ok).toBe(true); expect(r.paired).toBe(false); expect(r.last.u).toMatch(/^[a-z0-9]{8}-[a-z0-9]+-[a-z0-9]+$/); expect(r.txs).toBe(4);
});

test('мови: German is the eighth language: tabs, station labels and «Ще» tiles fit a small phone, and no tile is left in Ukrainian', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); localStorage.setItem('lang', 'de'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/index.html?app');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('.langs button[data-l="de"]')).toHaveAttribute('aria-pressed', 'true');
  const cut = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.offsetParent && x.scrollWidth > x.clientWidth + 1).map(x => x.textContent.trim()), sel);
  expect(await page.evaluate(() => [...document.querySelectorAll('.tbar button span')].map(x => x.textContent.trim()))).toEqual(['Sendung', 'Tisch', 'Zeitung', 'Kolumne', 'Kraulen', 'Mehr']);
  expect(await cut('.tbar button span')).toEqual([]);
  expect(await cut('.preset')).toEqual([]);
  expect(await page.evaluate(() => [...document.querySelectorAll('.preset')].map(x => x.lastChild.textContent.trim()))).toEqual(expect.arrayContaining(['news', 'schlaf', 'wetter', 'live', 'mixe', 'walzer', 'ladys', 'soul', 'diven', 'musik']));
  expect(await page.locator('.tagline').textContent()).toContain('ukrainischer Veteran');
  await page.evaluate(() => [...document.querySelectorAll('.tbar button')].pop().click());
  await expect(page.locator('.mgrid .mtile').first()).toBeVisible();
  const tiles = await page.evaluate(() => [...document.querySelectorAll('.mgrid .mtile')].filter(x => x.offsetParent).map(x => ({ t: x.querySelector('b').textContent + ' · ' + x.querySelector('small').textContent, over: [...x.querySelectorAll('b,small')].some(y => y.scrollWidth > y.clientWidth + 1) })));
  expect(tiles.length).toBeGreaterThan(30);
  expect(tiles.filter(x => x.over).map(x => x.t)).toEqual([]);                    // a long compound wraps inside its tile instead of being cut by its edge
  expect(tiles.filter(x => /[А-Яа-яЇїІіЄєҐґ]/.test(x.t)).map(x => x.t)).toEqual([]);
  expect(await page.evaluate(() => new Intl.NumberFormat(document.documentElement.lang).format(1234.5))).toBe('1.234,5');
});

test('мови: Котобанк, Чарівна школа, Верф, Легіон і Бібліотека говорять німецькою, а сім кнопок Котобанку не розширюють телефон', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'de'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  const pressed = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(b => /^DE$/.test(b.textContent.trim())).length, sel);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await page.goto('/kotobank.html');
  await expect(page.locator('.logo')).toHaveText('Katzenbank');
  await expect(page.locator('#langs button[aria-pressed="true"]')).toHaveText('DE');
  await expect(page.locator('#cur')).toHaveText('Katzenbucks');
  await expect(page.locator('#hShop')).toHaveText('Virtueller Merch');
  const body = await page.locator('body').innerText();
  for (const s of ['Überweisungen per QR und Barcode', 'Eine Katzenbank auf allen Geräten', 'Katzenzentralbank', 'Spardosen', 'Übersetzerabzeichen']) expect(body).toContain(s);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('/shkola.html');
  await expect(page.locator('#card h1')).toHaveText('Zauberschule: die Tür');
  expect(await pressed('#card .lb')).toBe(1);
  expect(await page.evaluate(() => { const T = window.SHKOLA_TEXT, n = o => typeof o === 'string' ? 1 : Object.keys(o).reduce((a, k) => a + n(o[k]), 0); return [n(T.uk), n(T.de)]; }).then(a => a[0] === a[1])).toBe(true);
  await page.goto('/korabel.html');
  await expect(page.locator('body')).toContainText('Werft: das eiserne Schiff');
  await expect(page.locator('button[data-l="de"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/legion.html');
  await expect(page.locator('#card h1')).toHaveText('Legion: Verteidigung des Zuhauses');
  await expect(page.locator('#card .lang button[data-l="de"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/biblioteka.html');
  await expect(page.locator('#h1')).toHaveText('Bibliothek der Menschheitskultur');
  await expect(page.locator('#lang button[aria-pressed="true"]')).toHaveText('DE');
  const lib = await page.evaluate(() => [...document.querySelectorAll('#line .it')].map(d => ({ b: d.querySelector('b').textContent, p: d.querySelector('.more p').textContent, a: d.querySelector('a').href })));
  expect(lib.length).toBeGreaterThan(20);
  expect(lib.filter(x => /[А-Яа-яЇїІіЄєҐґ]/.test(x.b + x.p)).map(x => x.b)).toEqual([]);      // every title and description has its German
  expect(lib.map(x => x.b)).toEqual(expect.arrayContaining(['Schwanensee', 'Schtschedryk (Carol of the Bells)', 'Sinfonie Nr. 9 („Ode an die Freude“)']));
  expect(lib.every(x => x.a.startsWith('https://de.wikipedia.org/'))).toBe(true);
  expect(decodeURIComponent(lib.find(x => x.b === 'Schwanensee').a)).not.toMatch(/[А-Яа-яЇїІіЄєҐґ]/);   // the search no longer carries the Ukrainian spelling of the author into another language's wiki
  expect(await wide()).toBeLessThanOrEqual(0);
  expect(errs).toEqual([]);
});

test('вертикальні екрани: на малому телефоні нічого не виїжджає за край і стартові картки гортаються', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  const right = sel => page.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().right) - innerWidth, sel);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/dudka.html'); expect(await right('#mic')).toBeLessThanOrEqual(0);              // «мікрофон» was cut by the right edge
  await page.goto('/legion.html'); expect(await right('#go')).toBeLessThanOrEqual(0);              // so was «▶ Хвиля»
  await page.goto('/office.html'); expect(await right('#bset')).toBeLessThanOrEqual(0);            // and the Office settings gear
  await page.goto('/index.html?app');
  await page.locator('.vvk').first().scrollIntoViewIfNeeded();
  await page.locator('.vvk').first().click();
  const tip = await page.evaluate(() => { const q = document.querySelector('.vvk .tip').getBoundingClientRect(); return [Math.round(q.left), Math.round(q.right) - innerWidth]; });
  expect(tip[0]).toBeGreaterThanOrEqual(0); expect(tip[1]).toBeLessThanOrEqual(0);                 // the volume hint stays on the screen
  await page.setViewportSize({ width: 320, height: 568 });
  for (const pg of ['shkola', 'polit', 'korabel', 'legion']) {                                     // a start card taller than the screen: its top is visible and its button can be scrolled to
    await page.goto('/' + pg + '.html');
    const r = await page.evaluate(() => { const o = document.getElementById('ov'), c = o.querySelector('.card'), q = c.getBoundingClientRect(); return { top: Math.round(q.top), tall: q.height > innerHeight, scrolls: o.scrollHeight > o.clientHeight + 1 }; });
    expect(r.top, pg).toBeGreaterThanOrEqual(0);
    if (r.tall) expect(r.scrolls, pg).toBe(true);
  }
  for (const pg of ['maestro', 'dyryhent']) {                                                      // the first line of the intro is not hidden under the fixed buttons
    await page.goto('/' + pg + '.html');
    const r = await page.evaluate(() => { const bar = document.querySelector('.top').getBoundingClientRect().bottom, k = document.querySelector('#intro .card').firstElementChild.getBoundingClientRect(); return [Math.round(k.top), Math.round(bar)]; });
    expect(r[0], pg).toBeGreaterThanOrEqual(r[1] - 2);
  }
});

/* «Ще»: 46 tiles used to be six phone screens of scrolling */
const moreOpen = async (page, w, h) => {
  await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  await page.setViewportSize({ width: w, height: h });
  await page.goto('/index.html?app');
  await page.evaluate(() => { location.hash = 'more'; });
  await expect(page.locator('html')).toHaveAttribute('data-scr', 'more');
};
const moreState = page => page.evaluate(() => {
  const g = document.querySelector('.mgrid'), tiles = [...g.querySelectorAll('.mtile[data-go]:not(.ui-hide)')], shown = tiles.filter(x => x.offsetParent);   // .ui-hide: private tiles stay hidden until switched on in «Конструктор»
  return { dense: g.classList.contains('dense'), cols: getComputedStyle(g).gridTemplateColumns.split(' ').length, all: tiles.length, shown: shown.map(x => x.dataset.go),
    h: Math.round(g.getBoundingClientRect().height), vh: innerHeight, captions: shown.filter(x => x.querySelector('small').offsetParent).length,
    cut: shown.filter(x => [...x.querySelectorAll('b,small')].some(y => y.offsetParent && y.scrollWidth > y.clientWidth + 1)).map(x => x.dataset.go),
    heads: [...g.querySelectorAll('.mgh')].filter(x => x.offsetParent).map(x => x.textContent.trim()),
    chips: [...document.querySelectorAll('.mcats button')].map(b => b.textContent.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')) };
});

test('Ще: «Усе» is a dense grid, about two phone screens instead of six, and every tile is still there', async ({ page }) => {
  await moreOpen(page, 390, 844);
  const r = await moreState(page);
  expect(r.chips).toEqual(['Усе*', 'Ефір', 'Ігри', 'Читати', 'Користь', 'Пульт']);
  expect(r.dense).toBe(true);
  expect(r.cols).toBe(3);
  expect(r.all).toBeGreaterThanOrEqual(44);
  expect(r.shown.length).toBe(r.all);                              // nothing is hidden in «Усе»
  expect(r.captions).toBe(0);                                      // only the icon and the name
  expect(r.heads).toEqual(['Ефір', 'Ігри', 'Читати', 'Користь', 'Пульт']);
  expect(r.cut).toEqual([]);
  expect(r.h).toBeLessThanOrEqual(Math.round(r.vh * 2.5));         // was 6.2 screens
  expect(await page.evaluate(() => window.VV_TILES.filter(x => !x.g).map(x => x.go))).toEqual([]);   // every tile belongs to a section
});

test('Ще: on an iPad held upright the whole menu fits one screen', async ({ page }) => {
  await moreOpen(page, 820, 1180);
  const r = await moreState(page);
  expect(r.cols).toBe(6);
  expect(r.shown.length).toBe(r.all);
  expect(r.cut).toEqual([]);
  expect(r.h).toBeLessThanOrEqual(r.vh);                           // was 3.6 screens
});

test('Ще: a section chip leaves only its own tiles, big and with their captions; «Усе» brings everything back', async ({ page }) => {
  await moreOpen(page, 390, 844);
  await page.locator('.mcats button', { hasText: 'Ігри' }).click();
  let r = await moreState(page);
  expect(r.chips).toContain('Ігри*');
  expect(r.dense).toBe(false);
  expect(r.cols).toBe(2);
  expect(r.shown.sort()).toEqual(['fotored', 'korabel', 'legion', 'polit', 'secret', 'shkola', 'sova', 'zahubyvsia']);
  expect(r.captions).toBe(r.shown.length);                         // the jokes live here
  expect(r.heads).toEqual([]);
  await expect(page.locator('.mtile[data-go="korabel"] small')).toHaveText("будуємо з Девідом з нуля · 3D · вареники");
  await page.locator('.mcats button', { hasText: 'Пульт' }).click();
  r = await moreState(page);
  expect(r.shown.sort()).toEqual(['haptics', 'island', 'mono', 'nalashtuvannia', 'pilik', 'uisound', 'welcome']);
  await page.locator('.mcats button', { hasText: 'Усе' }).click();
  r = await moreState(page);
  expect(r.dense).toBe(true);
  expect(r.shown.length).toBe(r.all);
});

test('Ще: what was opened last comes first as «Нещодавні»; switches are not listed there', async ({ page }) => {
  await moreOpen(page, 390, 844);
  await expect(page.locator('.mgrid .mrec')).toHaveCount(0);       // nothing opened yet: no empty row
  for (const go of ['prognoz', 'hastrotur', 'muzyka', 'liniia']) {
    await page.locator('.mtile[data-go="' + go + '"]').click();
    await expect(page.locator('html')).toHaveAttribute('data-scr', go);
    await page.evaluate(() => { location.hash = 'more'; });
    await expect(page.locator('html')).toHaveAttribute('data-scr', 'more');
  }
  await page.locator('.mtile[data-go="mono"]').click();            // a switch, not a place
  await page.locator('.mtile[data-go="mono"]').click();
  const rec = () => page.evaluate(() => [...document.querySelectorAll('.mgrid .mrec')].filter(x => x.offsetParent).map(x => x.dataset.rec));
  expect(await rec()).toEqual(['liniia', 'muzyka', 'hastrotur']);  // the newest first, one row of three on a phone
  expect(await page.evaluate(() => document.querySelector('.mgrid').firstElementChild.textContent.trim())).toBe('Нещодавні');
  await page.locator('.mrec[data-rec="hastrotur"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-scr', 'hastrotur');
  await page.reload();
  await page.evaluate(() => { location.hash = 'more'; });
  expect(await rec()).toEqual(['hastrotur', 'liniia', 'muzyka']);  // remembered on the device
  await page.locator('.mcats button', { hasText: 'Ігри' }).click();
  expect(await rec()).toEqual([]);                                 // a section shows only its own
});

test('Ще: the section chips speak the chosen language', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'de'); } catch (e) {} });
  await moreOpen(page, 390, 844);
  const r = await moreState(page);
  expect(r.chips).toEqual(['Alles*', 'Sendung', 'Spiele', 'Lesen', 'Nützlich', 'Pult']);
  expect(r.cut).toEqual([]);
});

/* Досягнення: one shared counter script (vendor/dosiah.js) on every page */
const achOn = async (page, url = '/kava.html') => { await page.goto(url); if (!(await page.evaluate(() => !!window.VV_ACH))) await page.addScriptTag({ url: '/vendor/dosiah.js' }); await page.waitForFunction(() => !!window.VV_ACH); };
const ach = (page, id) => page.evaluate(i => { const s = VV_ACH.state(); return i ? s.find(x => x.id === i) : s; }, id);
const achToasts = page => page.evaluate(() => [...document.querySelectorAll('.vvach-toast')].map(x => x.textContent.trim()));

test('Досягнення: лічильник росте, рівень відкривається на порозі, тост показується один раз', async ({ page }) => {
  const errs = watch(page);
  await achOn(page);
  expect((await ach(page)).map(x => x.id)).toEqual(['radio', 'waves', 'gazeta', 'kolonka', 'btn', 'shch', 'disko', 'vog', 'pet', 'vibe']);
  await page.evaluate(() => VV_ACH.bump('btn', 99));
  expect(await ach(page, 'btn')).toMatchObject({ n: 99, level: 0, next: 100, levels: [100, 1000, 10000] });
  expect(await achToasts(page)).toEqual([]);
  await page.evaluate(() => VV_ACH.bump('btn'));
  expect(await ach(page, 'btn')).toMatchObject({ n: 100, level: 1, next: 1000 });
  const t = await achToasts(page);
  expect(t.length).toBe(1); expect(t[0]).toContain('Кнопки'); expect(t[0]).toContain('Довідка');
  await page.evaluate(() => VV_ACH.bump('btn'));
  expect((await achToasts(page)).length).toBe(1);                      // the same level is not announced twice
  await page.evaluate(() => VV_ACH.bump('shch', 100));                 // three levels at once: one toast, for the highest
  expect(await ach(page, 'shch')).toMatchObject({ n: 100, level: 3, next: null });
  const t2 = await achToasts(page);
  expect(t2.filter(x => x.includes('Щедрик')).length).toBe(1); expect(t2.find(x => x.includes('Щедрик'))).toContain('Медаль');
  expect(errs).toEqual([]);
});

/* the iOS app's GameCenter plugin, played by a stand-in: it only writes down what the page reports */
const fakeGameCenter = page => page.addInitScript(() => {
  window.__gc = [];
  const G = { report: a => { window.__gc.push(a.ids); return Promise.resolve({ ok: true, signedIn: true }); },
    show: () => { window.__gcShown = (window.__gcShown || 0) + 1; return Promise.resolve({ shown: true }); }, addListener: () => Promise.resolve({ remove() {} }) };
  window.Capacitor = { isNativePlatform: () => true, PluginHeaders: [{ name: 'GameCenter' }], Plugins: { GameCenter: G } };
});

test('Досягнення → Game Center: в iOS-застосунку здобуте йде в Game Center як vv.<id>.<рівень>, раз за запуск, а нове — одразу', async ({ page }) => {
  const errs = watch(page);
  await fakeGameCenter(page);
  await page.addInitScript(() => { if (!localStorage.getItem('pet-strokes')) localStorage.setItem('pet-strokes', '100'); });
  await page.goto('/dosiahnennia.html');
  await expect(page.locator('#gc')).toBeVisible();
  await page.waitForFunction(() => window.__gc.length > 0, null, { timeout: 8000 });
  expect(await page.evaluate(() => window.__gc)).toEqual([['vv.pet.1', 'vv.pet.2']]);
  await page.evaluate(() => VV_ACH.bump('shch'));                                   // a new level goes at once, and only it
  await page.waitForFunction(() => window.__gc.length > 1);
  expect(await page.evaluate(() => window.__gc[1])).toEqual(['vv.shch.1']);
  await page.evaluate(() => VV_ACH.bump('btn', 5));                                 // no new level: nothing to send
  await page.locator('#gc').click();
  expect(await page.evaluate(() => window.__gcShown)).toBe(1);
  await page.reload();                                                              // the same launch: what was sent is not sent again
  await page.waitForTimeout(3500);
  expect(await page.evaluate(() => window.__gc)).toEqual([]);
  expect(errs).toEqual([]);
});

test('Досягнення → Game Center: на сайті й у застосунку без плагіна (1.0) нічого не відбувається і посилання немає', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { localStorage.setItem('pet-strokes', '100'); window.Capacitor = { isNativePlatform: () => true, PluginHeaders: [{ name: 'Purr' }], Plugins: {} }; });
  await page.goto('/dosiahnennia.html');
  await expect(page.locator('#gc')).toBeHidden();
  expect(await page.evaluate(() => VV_ACH.gameCenter())).toBe(false);
  expect(await page.evaluate(() => VV_ACH.showGameCenter())).toEqual({ shown: false });
  expect(errs).toEqual([]);
});

test('Досягнення: «Диско» й «Вогінг» — дві окремі нагороди: диско міряється часом (5 хв, година, 10 годин), вогінг — позами (10, 100, 1000)', async ({ page }) => {
  const errs = watch(page);
  await achOn(page);
  expect(await ach(page, 'disko')).toMatchObject({ icon: '🪩', n: 0, level: 0, next: 300, levels: [300, 3600, 36000] });
  expect(await ach(page, 'vog')).toMatchObject({ icon: '💃', n: 0, level: 0, next: 10, levels: [10, 100, 1000] });
  await page.evaluate(() => { VV_ACH.bump('disko', 299); VV_ACH.bump('vog', 9); });
  expect(await achToasts(page)).toEqual([]);
  await page.evaluate(() => VV_ACH.bump('disko'));
  expect(await ach(page, 'disko')).toMatchObject({ n: 300, level: 1, next: 3600 });
  await page.evaluate(() => VV_ACH.bump('vog'));
  expect(await ach(page, 'vog')).toMatchObject({ n: 10, level: 1, next: 100 });
  const t = await achToasts(page);
  expect(t.length).toBe(2); expect(t[0]).toContain('Диско'); expect(t[0]).toContain('Довідка'); expect(t[1]).toContain('Вогінг'); expect(t[1]).toContain('Довідка');
  expect((await ach(page, 'radio')).n).toBe(0); expect((await ach(page, 'waves')).n).toBe(0);   // neither is radio time nor a station
  expect(errs).toEqual([]);
});

test('Досягнення: сповіщення про нову нагороду є посиланням на її картку на сторінці досягнень', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await achOn(page);
  await page.evaluate(() => VV_ACH.bump('vog', 10));
  await expect(page.locator('.vvach-toast')).toHaveAttribute('role', 'status');            // still announced as it was
  const link = page.locator('.vvach-toast a');
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute('href', 'dosiahnennia.html#vog-1');
  expect(await achToasts(page)).toEqual([expect.stringContaining('Вогінг')]);
  const box = await link.boundingBox(), whole = await page.locator('.vvach-toast').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44); expect(whole.width - box.width).toBeLessThan(8);   // the whole toast is the target, not a word in it
  await link.click();
  await expect(page).toHaveURL(/\/dosiahnennia\.html#vog-1$/);
  await expect(page.locator('#award')).toBeVisible();                                       // the Довідка it announced is open, ready for a name
  expect(await inkOf(page)).toMatchObject({ w: 1748, h: 2480 });
  const card = page.locator('.ach[data-id="vog"]');
  await expect(card).toHaveClass(/(^| )hit( |$)/);                                          // the card named after the # is marked
  await expect(card).toBeInViewport({ ratio: 0.9 });                                        // and brought into view: it is the eighth of ten
  await expect(page.locator('.ach.hit')).toHaveCount(1);
  await page.locator('#awClose').click();                                                   // closed: the address keeps the card, not the award, so a reload does not reopen it
  await expect(page.locator('#award')).toBeHidden();
  await expect(page).toHaveURL(/\/dosiahnennia\.html#vog$/);
  await page.reload();
  await expect(page.locator('.ach[data-id="vog"]')).toHaveClass(/(^| )hit( |$)/);
  await expect(page.locator('#award')).toBeHidden();
  expect(errs).toEqual([]);
});

test('Досягнення: адреса з назвою нагороди показує її картку, інша назва переводить позначку, а чужа нічого не робить', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await expect(page.locator('.ach')).toHaveCount(10);
  await expect(page.locator('.ach.hit')).toHaveCount(0);                                    // nobody named: nothing marked, nothing moved
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.evaluate(() => { location.hash = 'pet'; });
  await expect(page.locator('.ach[data-id="pet"]')).toHaveClass(/(^| )hit( |$)/);
  await expect(page.locator('.ach[data-id="pet"]')).toBeInViewport({ ratio: 0.9 });
  await page.evaluate(() => { location.hash = 'radio'; });                                  // another is named: the mark moves, it does not multiply
  await expect(page.locator('.ach[data-id="radio"]')).toHaveClass(/(^| )hit( |$)/);
  await expect(page.locator('.ach[data-id="radio"]')).toBeInViewport({ ratio: 0.9 });
  await expect(page.locator('.ach.hit')).toHaveCount(1);
  await openMova(page); await page.locator('#lang button[data-l="de"]').click();                                 // a repaint in another language keeps the mark
  await expect(page.locator('.ach[data-id="radio"]')).toHaveClass(/(^| )hit( |$)/);
  for (const h of ['nope', 'RADIO', '"]<img src=x onerror=alert(1)>', 'pet-0', 'pet-4', 'pet-', '']) {   // a name that is no achievement's marks nothing and breaks nothing
    await page.evaluate(x => { location.hash = x; }, h);
    await expect(page.locator('.ach.hit')).toHaveCount(0);
    await expect(page.locator('#award')).toBeHidden();
  }
  await page.evaluate(() => { location.hash = 'pet-2'; });                                  // a name with an earned level opens that award: 150 pets, the Грамота
  await expect(page.locator('#award')).toBeVisible();
  expect(await inkOf(page)).toMatchObject({ w: 3508, h: 2480 });
  await expect(page.locator('.ach[data-id="pet"]')).toHaveClass(/(^| )hit( |$)/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#award')).toBeHidden();
  await expect(page).toHaveURL(/#pet$/);
  for (const h of ['pet-3', 'vog-1']) {                                                     // a level not yet earned is not issued from an address either; the card is still shown
    await page.evaluate(x => { location.hash = x; }, h);
    await expect(page.locator('.ach[data-id="' + h.split('-')[0] + '"]')).toHaveClass(/(^| )hit( |$)/);
    await expect(page.locator('#award')).toBeHidden();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });                                     // with motion reduced the card is still found and marked
  await page.evaluate(() => { scrollTo(0, 0); location.hash = 'vibe'; });
  await expect(page.locator('.ach[data-id="vibe"]')).toHaveClass(/(^| )hit( |$)/);
  await expect(page.locator('.ach[data-id="vibe"]')).toBeInViewport({ ratio: 0.9 });
  expect(await page.locator('.ach[data-id="vibe"]').evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  expect(errs).toEqual([]);
});

test('Досягнення: уже накопичене зараховується тихо', async ({ page }) => {
  await page.addInitScript(() => { try { if (!localStorage.getItem('pet-strokes')) { localStorage.setItem('pet-strokes', '150'); localStorage.setItem('vibe-total', '12');
    localStorage.setItem('col-seen', JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f'])); localStorage.setItem('vv-listen-881', '4000'); } } catch (e) {} });
  await achOn(page);
  const s = await ach(page), by = id => s.find(x => x.id === id);
  expect(by('pet')).toMatchObject({ n: 150, level: 2 }); expect(by('vibe')).toMatchObject({ n: 12, level: 1 });
  expect(by('kolonka')).toMatchObject({ n: 6, level: 1 }); expect(by('radio')).toMatchObject({ n: 4000, level: 1 }); expect(by('waves').n).toBe(1);
  expect(await achToasts(page)).toEqual([]);                           // nothing to celebrate: it was earned before the page knew how to count
  await page.evaluate(() => { localStorage.setItem('pet-strokes', '1000'); VV_ACH.bump('btn'); });   // a level reached from now on is announced
  expect((await achToasts(page)).some(x => x.includes('Гладити') && x.includes('Медаль'))).toBe(true);
  expect(await page.evaluate(() => [localStorage.getItem('pet-strokes'), localStorage.getItem('vv-listen-881')])).toEqual(['1000', '4000']);   // the old keys are read, never written
});

test('Досягнення: без сховища сторінка живе', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { Storage.prototype.getItem = function () { throw new Error('no storage'); }; Storage.prototype.setItem = function () { throw new Error('no storage'); }; });
  await achOn(page);
  await page.evaluate(() => { VV_ACH.bump('btn', 3); VV_ACH.listen('news', 10); VV_ACH.seen('щось'); });
  expect((await ach(page, 'btn')).n).toBe(3);                          // counted for this visit at least
  expect(errs).toEqual([]);
});

test('Досягнення: дві сторінки рахують разом', async ({ context }) => {
  const A = await context.newPage(), B = await context.newPage();
  await achOn(A); await achOn(B);
  for (let i = 0; i < 4; i++) { await A.evaluate(() => VV_ACH.bump('btn', 5)); await B.evaluate(() => VV_ACH.bump('btn', 5)); }
  await expect.poll(async () => (await ach(A, 'btn')).n).toBe(40);     // no increment is lost between the radio frame and a page frame,
  await expect.poll(async () => (await ach(B, 'btn')).n).toBe(40);     // and each page learns of the other's within a moment
});

test('Досягнення: зіпсований запис не ламає й не відкриває рівнів', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('vv-ach:w0', '{"c":{"btn":"x","shch":-5,"disko":"x","vog":1e15},"st":{"a":1e15,"b":null,"<i>":5},"read":7,"got":"all"}'); localStorage.setItem('vv-ach:w1', '{oops'); localStorage.setItem('vv-ach-peers', '[1,2]'); localStorage.setItem('col-seen', '{oops'); localStorage.setItem('pet-strokes', 'NaN'); } catch (e) {} });
  await achOn(page);
  const s = await ach(page);
  expect(s.every(x => Number.isInteger(x.n) && x.n >= 0 && x.n <= 1e9 && x.level >= 0 && x.level <= 3)).toBe(true);
  expect(s.find(x => x.id === 'btn').n).toBe(0); expect(s.find(x => x.id === 'shch').n).toBe(0); expect(s.find(x => x.id === 'pet').n).toBe(0);
  expect(s.find(x => x.id === 'disko').n).toBe(0); expect(s.find(x => x.id === 'vog').n).toBe(0);
  expect(s.find(x => x.id === 'radio').n).toBe(0);                     // an absurd number is rubbish, not thirty years of radio
  expect(s.every(x => x.level === 0)).toBe(true);
  await page.evaluate(() => VV_ACH.bump('btn'));
  expect((await ach(page, 'btn')).n).toBe(1);
  expect(errs).toEqual([]);
});

/* a real press: a button with a child at the top-left corner, a plain block under it; inside an open modal dialog if the page shows one */
const pressProbe = page => page.evaluate(() => { const host = document.querySelector('dialog[open]') || document.body, d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:60px;z-index:2147483647';
  d.innerHTML = '<button type="button" id="vvt-b" style="display:block;width:60px;height:60px;padding:0"><span style="display:block;width:60px;height:60px">т</span></button><div id="vvt-n" style="width:60px;height:60px;background:#888"></div>';
  host.appendChild(d); });
const btnN = page => page.evaluate(() => VV_ACH.state().find(x => x.id === 'btn').n);

test('дотик: жодна сторінка не лишає подвійному дотику масштабування — на «Столі» другий дотик до клітинки редагує її, а не збільшує сторінку', async ({ page }) => {
  test.setTimeout(240000);
  const fs = require('fs'), path = require('path');
  const pages = fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.html')).sort();
  expect(pages.length).toBeGreaterThanOrEqual(39);
  const seen = {};
  for (const pg of pages) { await page.goto('/' + pg, { waitUntil: 'domcontentloaded' }); seen[pg] = await page.evaluate(() => getComputedStyle(document.documentElement).touchAction); }
  // iPhone and iPad read two quick taps as «zoom in here» unless the page says a tap is a tap; a full-screen instrument may take every gesture for itself
  expect(Object.keys(seen).filter(k => seen[k] !== 'manipulation' && seen[k] !== 'none')).toEqual([]);
  expect(seen['stil.html']).toBe('manipulation'); expect(seen['office.html']).toBe('manipulation'); expect(seen['index.html']).toBe('manipulation');
  expect(seen['polit.html']).toBe('none'); expect(seen['sova.html']).toBe('none');           // these two keep their own rule
  // and the gesture itself on «Стіл»: tap a cell, tap it again — the formula bar takes the cursor
  await page.evaluate(() => localStorage.setItem('vvs-cfg', JSON.stringify({ mode: 'office', widgets: [], m1: 1 })));   // past the first-run question
  await page.goto('/stil.html');
  await page.locator('#nav [data-a="sheets"]').click();
  const cell = page.locator('#grid td[data-k="B2"]');
  await cell.click(); await cell.click();
  expect(await page.evaluate(() => document.activeElement && document.activeElement.id)).toBe('sfx');
});

test('Досягнення: натискання рахується на кожній сторінці', async ({ page }) => {
  test.setTimeout(240000);
  const errs = watch(page), fs = require('fs'), path = require('path');
  const pages = fs.readdirSync(path.join(__dirname, '..')).filter(f => f.endsWith('.html')).sort();
  expect(pages.length).toBeGreaterThanOrEqual(39);
  const bad = [];
  for (const pg of pages) {
    await page.goto('/' + pg);
    if (!(await page.evaluate(() => !!window.VV_ACH))) { bad.push(pg + ': no script'); continue; }
    await pressProbe(page);
    const before = await btnN(page);
    await page.mouse.click(30, 30);                                    // lands on the button's child: a press
    await page.mouse.click(30, 90);                                    // lands on a plain block: not a press
    await page.evaluate(() => document.getElementById("vvt-b").click());  // a click made by a script is nobody's finger
    await page.waitForTimeout(550);
    const n = (await btnN(page)) - before;
    if (n !== 1) bad.push(pg + ': counted ' + n);
  }
  expect(bad).toEqual([]);
  expect(errs).toEqual([]);
});

test('Досягнення: швидкі натискання не губляться, коли сторінку закривають', async ({ page }) => {
  await page.goto('/kava.html');
  await pressProbe(page);
  const before = await btnN(page);
  for (let i = 0; i < 25; i++) await page.mouse.click(30, 30);
  await page.goto('/merch.html');                                      // left at once, before the counter had its pause to write
  expect((await btnN(page)) - before).toBe(25);
});

test('Досягнення: сторінка, з якої пішли, звільняє своє місце й забирає його, коли до неї повертаються', async ({ context }) => {
  const A = await context.newPage(); await achOn(A);
  const held = async () => (await A.evaluate(async () => (await navigator.locks.query()).held.map(l => l.name))).filter(n => n.indexOf('vv-ach-w') === 0);
  await expect.poll(held).toEqual(['vv-ach-w0']);
  await A.evaluate(() => { VV_ACH.bump('btn', 2); window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); });   // off to the back-forward cache: a held lock would keep the page out of it
  await expect.poll(held).toEqual([]);
  await A.evaluate(() => { VV_ACH.bump('btn', 3); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });   // and back again
  await expect.poll(held).toEqual(['vv-ach-w0']);
  await expect.poll(async () => (await ach(A, 'btn')).n).toBe(5);
  expect(await A.evaluate(() => JSON.parse(localStorage.getItem('vv-ach:w0')).c.btn)).toBe(5);
});

const soundOn = async page => { if ((await page.locator('#sound').getAttribute('aria-pressed')) !== 'true') await page.locator('#sound').click(); await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true'); };

test('Досягнення: радіо рахується на будь-якій станції й мовчить без звуку', async ({ page }) => {
  const errs = watch(page);
  await page.clock.install();
  await page.goto('/index.html');
  await page.clock.runFor(1500);
  await page.locator('.preset[data-s="news"]').click();
  await soundOn(page);
  await page.clock.runFor(71000);
  const r = await ach(page, 'radio');
  expect(r.n).toBeGreaterThanOrEqual(60); expect(r.n).toBeLessThanOrEqual(80);      // 89.3 for seventy seconds
  expect((await ach(page, 'waves')).n).toBe(1);                                    // one station heard for a minute
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await page.clock.runFor(60000);
  expect((await ach(page, 'radio')).n).toBe(r.n);                                  // silence is not listening
  expect(await page.evaluate(() => localStorage.getItem('vv-listen-881'))).toBe(null);   // 88.1 keeps its own count to itself
  expect(errs).toEqual([]);
});

test('Досягнення: 88.1 далі дає свою довідку на обійми', async ({ page }) => {
  await page.addInitScript(() => { try { if (!localStorage.getItem('vv-listen-881')) localStorage.setItem('vv-listen-881', '3585'); } catch (e) {} });
  await page.clock.install();
  await page.goto('/index.html');
  await page.clock.runFor(1500);
  await page.locator('.preset[data-s="sumishi"]').click();
  await soundOn(page);
  await page.clock.runFor(21000);
  expect(+(await page.evaluate(() => localStorage.getItem('vv-listen-881')))).toBeGreaterThanOrEqual(3600);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('kotobank-merch') || '{}').own || [])).toContain('a_obiimy');
  expect((await ach(page, 'radio')).n).toBeGreaterThanOrEqual(3600);               // and the hour counts towards the radio achievement as well, once
  expect((await ach(page, 'radio')).n).toBeLessThan(3640);
});

test('Досягнення: новина, що побула на екрані, зарахована; прогорнута повз — ні', async ({ page }) => {
  await page.clock.install();
  await page.goto('/index.html');
  await page.clock.runFor(3000);
  const n0 = (await ach(page, 'gazeta')).n;
  const far = page.locator('.news article').nth(8);
  await far.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);              // let the browser notice what is on screen
  await page.clock.runFor(1000);                                                   // a glance, then away
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.clock.runFor(4000);
  expect((await ach(page, 'gazeta')).n).toBe(n0);
  await far.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await page.clock.runFor(2300);                                                   // two seconds on screen: read
  expect((await ach(page, 'gazeta')).n).toBeGreaterThan(n0);
});

test('Досягнення: «Щедрик» чути в трьох місцях', async ({ page }) => {
  const errs = watch(page);
  const shch = async () => (await ach(page, 'shch')).n;
  await page.clock.install();
  await page.goto('/index.html');
  await page.evaluate(() => { const make = VV_SOUL.make; window.__sec = 'Емі';                     // the engine as it is, only its section is ours to set
    VV_SOUL.make = function () { const e = make.apply(this, arguments); e.info = () => ({ section: window.__sec, key: '', bar: 1 }); return e; }; });
  await page.clock.runFor(1500);
  await page.locator('.preset[data-s="soul"]').click();
  await soundOn(page);
  await page.clock.runFor(5000);
  expect(await shch()).toBe(0);
  await page.evaluate(() => { window.__sec = 'Щедрик'; }); await page.clock.runFor(9000);
  expect(await shch()).toBe(1);                                                    // the section came round once, however long it lasts
  await page.evaluate(() => { window.__sec = 'RAYE'; }); await page.clock.runFor(5000);
  await page.locator('#sound').click();                                            // with the sound off the section comes and goes unheard
  await page.evaluate(() => { window.__sec = 'Щедрик'; }); await page.clock.runFor(9000);
  expect(await shch()).toBe(1);

  await page.goto('/biblioteka.html');
  const work = page.locator('#line .it', { hasText: '«Щедрик»' }), motif = work.locator('button', { hasText: 'Мотив' });
  await work.locator('b').click(); await page.clock.runFor(600);                   // open the work: the motif button is inside
  await motif.click(); await motif.click(); await motif.click();                   // three impatient taps, one motif
  await page.clock.runFor(2000);
  expect(await shch()).toBe(1);                                                    // not until it has played through
  await page.clock.runFor(4000);
  expect(await shch()).toBe(2);

  await page.goto('/shkola.html');
  await page.locator('#go').click();
  const box = await page.locator('#cv').boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.75);       // a tap on the monument in the hall: the pupil walks up and the Берегиня sings
  await page.clock.runFor(8000);
  expect(await shch()).toBe(3);
  expect(errs).toEqual([]);
});

test('Досягнення: «Диско» й «Вогінг» рахуються на 105.5, лише поки станція справді звучить', async ({ page }) => {
  const errs = watch(page);
  const got = async () => [(await ach(page, 'disko')).n, (await ach(page, 'vog')).n];
  await page.clock.install();
  await page.goto('/index.html');
  await page.evaluate(() => { const make = VV_PODIUM.make; window.__pd = { disco: 40, poses: 3 };   // the engine as it is, only its two counts are ours to set
    VV_PODIUM.make = function () { const e = make.apply(this, arguments); e.info = () => ({ section: 'Майлі', key: '', bar: 1, disco: window.__pd.disco, poses: window.__pd.poses }); return e; }; });
  await page.clock.runFor(1500);
  await page.locator('.preset[data-s="podium"]').click();
  await soundOn(page);
  await page.clock.runFor(5000);
  expect(await got()).toEqual([0, 0]);                                             // what the engine counted before anyone listened is nobody's
  await page.evaluate(() => { __pd.disco += 31.2; }); await page.clock.runFor(4500);
  expect(await got()).toEqual([31, 0]);                                            // whole seconds of disco
  await page.evaluate(() => { __pd.poses += 2; }); await page.clock.runFor(4500);
  expect(await got()).toEqual([31, 2]);                                            // and every pose
  await page.locator('#sound').click();                                            // with the sound off the engine walks on unheard
  await page.evaluate(() => { __pd.disco += 100; __pd.poses += 6; }); await page.clock.runFor(6000);
  await soundOn(page); await page.clock.runFor(5000);
  expect(await got()).toEqual([31, 2]);
  await page.locator('.preset[data-s="soul"]').click(); await page.clock.runFor(5000);   // away to another station: a new engine starts its count from nothing
  await page.evaluate(() => { __pd.disco = 0; __pd.poses = 0; });
  await page.locator('.preset[data-s="podium"]').click(); await page.clock.runFor(5000);
  expect(await got()).toEqual([31, 2]);                                            // a count that fell back is a new beginning, not a debt
  await page.evaluate(() => { __pd.disco += 15.6; __pd.poses += 1; }); await page.clock.runFor(4500);
  expect(await got()).toEqual([46, 3]);
  expect(errs).toEqual([]);
});

const achSeed = page => page.addInitScript(() => { try { if (!localStorage.getItem('vv-ach-seeded')) { localStorage.setItem('pet-strokes', '150'); localStorage.setItem('vv-listen-881', '4000');
  localStorage.setItem('vv-ach:w5', JSON.stringify({ c: { btn: 250, shch: 12, disko: 3900, vog: 7 }, st: { news: 120 }, read: ['a1', 'b2', 'c3'], got: {} })); } } catch (e) {} });

test('Досягнення: сторінка показує всі десять із числами й прогресом', async ({ page }) => {
  const errs = watch(page);
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await expect(page.locator('h1')).toHaveText('Досягнення');
  await expect(page.locator('.ach')).toHaveCount(10);
  expect(await page.evaluate(() => [...document.querySelectorAll('.ach')].map(c => c.dataset.id))).toEqual(['radio', 'waves', 'gazeta', 'kolonka', 'btn', 'shch', 'disko', 'vog', 'pet', 'vibe']);
  const card = id => page.locator('.ach[data-id="' + id + '"]');
  await expect(card('btn').locator('.n')).toHaveText('250');
  await expect(card('btn').locator('.lv[data-l="1"]')).toHaveAttribute('aria-disabled', 'false');
  await expect(card('btn').locator('.lv[data-l="2"]')).toHaveAttribute('aria-disabled', 'true');
  await expect(card('btn').locator('.bar')).toHaveAttribute('data-p', '17');          // 250 is a sixth of the way from 100 to 1000
  await expect(card('btn').locator('.nx')).toContainText('750');                      // and 750 short of the Грамота
  await expect(card('radio').locator('.n')).toHaveText('1 год 8 хв');                 // 4000 s on 88.1 and 120 s on 89.3
  await expect(card('waves').locator('.n')).toHaveText('2');
  await expect(card('shch').locator('.lv[data-l="2"]')).toHaveAttribute('aria-disabled', 'false');
  await expect(card('pet').locator('.n')).toHaveText('150');
  await expect(card('disko').locator('.n')).toHaveText('1 год 5 хв');                 // disco is time, like the radio: 3900 s of it
  await expect(card('disko').locator('.lv[data-l="2"]')).toHaveAttribute('aria-disabled', 'false');
  await expect(card('disko').locator('.nx')).toContainText('8 год 55 хв');            // and that much short of the Медаль
  await expect(card('vog').locator('.n')).toHaveText('7');                            // voguing is poses: seven so far, three short of the Довідка
  await expect(card('vog').locator('.nx')).toContainText('3');
  await expect(card('vog').locator('.lv[data-l="1"]')).toHaveAttribute('aria-disabled', 'true');
  await expect(card('radio').locator('.n')).toHaveText('1 год 8 хв');                 // disco seconds are not radio seconds twice over
  await expect(card('waves').locator('.n')).toHaveText('2');                          // nor a station of their own
  await expect(card('vibe').locator('.bar')).toHaveAttribute('data-p', '0');
  await page.evaluate(() => VV_ACH.bump('btn', 750));                                 // the page follows the counter while it is open
  await expect(card('btn').locator('.n')).toHaveText('1000');
  await expect(card('btn').locator('.lv[data-l="2"]')).toHaveAttribute('aria-disabled', 'false');
  expect(errs).toEqual([]);
});

test('Досягнення: вісім мов, жодного порожнього рядка й жодної кирилиці там, де її не має бути', async ({ page }) => {
  const errs = watch(page);
  await achSeed(page);
  for (const l of ['uk', 'en', 'nl', 'de', 'pl', 'ar', 'zh', 'ru']) {
    await page.evaluate(x => { try { localStorage.setItem('lang', x); } catch (e) {} }, l).catch(() => {});
    await page.addInitScript(x => { try { localStorage.setItem('lang', x); } catch (e) {} }, l);
    await page.goto('/dosiahnennia.html');
    await expect(page.locator('html')).toHaveAttribute('lang', l);
    await expect(page.locator('html')).toHaveAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    await expect(page.locator('#lang button')).toHaveCount(8);
    await expect(page.locator('#lang button[aria-pressed="true"]')).toHaveAttribute('data-l', l);
    const r = await page.evaluate(() => { const T = VV_ACH.TX, keys = Object.keys(T.uk), l = document.documentElement.lang;
      const texts = [...document.querySelectorAll('main *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())).map(e => e.textContent.trim());
      return { missing: keys.filter(k => !T[l] || !String(T[l][k] || '').trim()), extra: Object.keys(T[l] || {}).filter(k => !(k in T.uk)), n: keys.length,
        cyr: texts.filter(t => /[А-Яа-яЇїІіЄєҐґ]/.test(t)), braces: texts.filter(t => /[{}]/.test(t)), empty: [...document.querySelectorAll('.ach b, .ach p, .ach .n, .lv')].filter(e => !e.textContent.trim()).length }; });
    expect(r.n, l).toBeGreaterThan(40);
    expect(r.missing, l).toEqual([]); expect(r.extra, l).toEqual([]); expect(r.braces, l).toEqual([]); expect(r.empty, l).toBe(0);
    if (l !== 'uk' && l !== 'ru') expect(r.cyr, l).toEqual([]);
  }
  expect(errs).toEqual([]);
});

test('Досягнення: плитка в «Ще» відкриває сторінку, «назад» повертає', async ({ page }) => {
  await page.goto('/index.html?app');
  await page.evaluate(() => { location.hash = 'more'; });
  const tile = page.locator('.mtile[data-go="dosiahnennia"]');
  await expect(tile.locator('b')).toHaveText('Досягнення');
  expect(await page.evaluate(() => window.VV_TILES.find(x => x.go === 'dosiahnennia'))).toMatchObject({ kind: 'page', g: 'koryst' });
  await tile.click();
  await expect(page).toHaveURL(/dosiahnennia\.html$/);
  await page.locator('#back').click();
  await expect(page).toHaveURL(/index\.html/);
  await expect(page.locator('html')).toHaveAttribute('data-scr', 'more');
});

test('Досягнення: на 320 px нічого не обрізано й сторінка не ширша за екран', async ({ page }) => {
  await achSeed(page);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const l of ['uk', 'de', 'ar']) {
    await page.addInitScript(x => { try { localStorage.setItem('lang', x); } catch (e) {} }, l);
    await page.goto('/dosiahnennia.html');
    await expect(page.locator('.ach')).toHaveCount(10);
    const r = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth,
      cut: [...document.querySelectorAll('main *, .top *')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible').map(e => e.className + ':' + e.textContent.trim().slice(0, 20)),
      off: [...document.querySelectorAll('main *, .top *')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1); }).map(e => e.className + ':' + e.textContent.trim().slice(0, 20)) }));
    expect(r.wide, l).toBeLessThanOrEqual(0); expect(r.cut, l).toEqual([]); expect(r.off, l).toEqual([]);
  }
});

/* Нагороди: every level earned can be issued in one's own name — a ЦНАП form, a framed diploma, a medal on a ribbon */
const awardOpen = async (page, id, l) => { await page.locator('.ach[data-id="' + id + '"] .lv[data-l="' + l + '"]').click(); await expect(page.locator('#award')).toBeVisible(); };
const inkOf = page => page.evaluate(() => { const cv = document.getElementById('cv'), s = document.createElement('canvas'); s.width = s.height = 48; const g = s.getContext('2d'); g.drawImage(cv, 0, 0, 48, 48);
  const d = g.getImageData(0, 0, 48, 48).data, seen = new Set(); let h = 0; for (let i = 0; i < d.length; i += 4) { const c = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; seen.add(c); h = (h * 31 + c) >>> 0; }
  return { w: cv.width, h: cv.height, colours: seen.size, hash: h }; });

test('Нагороди: здобутий рівень можна виписати, нездобутий — ні', async ({ page }) => {
  const errs = watch(page);
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await expect(page.locator('#award')).toBeHidden();
  await page.locator('.ach[data-id="btn"] .lv[data-l="2"]').click({ force: true });   // 250 presses: the Грамота is not earned (the button says so to assistive tools, so the click is forced)
  await expect(page.locator('#award')).toBeHidden();
  await awardOpen(page, 'btn', 1);
  expect(await inkOf(page)).toMatchObject({ w: 1748, h: 2480 });
  await page.locator('#awClose').click();
  await expect(page.locator('#award')).toBeHidden();
  await page.keyboard.press('Tab');
  await awardOpen(page, 'shch', 2);
  await page.keyboard.press('Escape');                                               // Esc closes it as well
  await expect(page.locator('#award')).toBeHidden();
  expect(errs).toEqual([]);
});

test('Нагороди: довідка, грамота й медаль — три різні малюнки', async ({ page }) => {
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await page.evaluate(() => VV_ACH.bump('shch', 88));                                // 100 «Щедриків»: all three levels
  const ink = {};
  for (const [l, kind, w, h] of [[1, 'dovidka', 1748, 2480], [2, 'hramota', 3508, 2480], [3, 'medal', 2000, 2000]]) {
    await awardOpen(page, 'shch', l);
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    ink[kind] = await inkOf(page);
    expect(ink[kind]).toMatchObject({ w, h });
    expect(ink[kind].colours, kind).toBeGreaterThan(12);                             // a drawing, not a blank sheet
    await page.locator('#awClose').click();
  }
  expect(new Set([ink.dovidka.hash, ink.hramota.hash, ink.medal.hash]).size).toBe(3);
});

test('Нагороди: довге ім’я й інші письма лишаються на аркуші', async ({ page }) => {
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await page.waitForFunction(() => window.VV_NAHORODY && document.fonts.status === 'loaded');
  const r = await page.evaluate(() => {
    const out = {}, band = (cv, kind) => { const g = cv.getContext('2d'), w = cv.width, h = cv.height, m = kind === 'medal' ? 40 : 100;   // the strip along the left and right edges, inside which no name may reach
      return [...g.getImageData(0, 0, m, h).data, ...g.getImageData(w - m, 0, m, h).data].reduce((a, v, i) => (a * 33 + v + i) >>> 0, 7); };
    for (const kind of ['dovidka', 'hramota', 'medal']) { const cv = document.createElement('canvas'), o = { kind, title: 'Кнопки', line: 'натиснутих кнопок: 250', date: new Date(2026, 11, 8), lang: 'uk', icon: '🔘', id: 'btn' };
      const short = VV_NAHORODY.draw(cv, Object.assign({ name: 'Оля' }, o)), b0 = band(cv, kind);
      const long = VV_NAHORODY.draw(cv, Object.assign({ name: 'Ж'.repeat(40) }, o)), b1 = band(cv, kind);
      const ar = VV_NAHORODY.draw(cv, Object.assign({}, o, { name: 'عبد الرحمن بن عبد العزيز', lang: 'ar' })), zh = VV_NAHORODY.draw(cv, Object.assign({}, o, { name: '王小明', lang: 'zh' }));
      const none = VV_NAHORODY.draw(cv, Object.assign({ name: '   ' }, o));
      out[kind] = { same: b0 === b1, shrunk: long.fs < short.fs, fits: long.width <= long.max && ar.width <= ar.max && zh.width <= zh.max, anon: none.name }; }
    return out; });
  for (const kind of ['dovidka', 'hramota', 'medal']) expect(r[kind], kind).toEqual({ same: true, shrunk: true, fits: true, anon: 'Хтось хороший' });
});

test('Нагороди: ім’я пам’ятається, файл має назву виду й досягнення', async ({ page }) => {
  await achSeed(page);
  await page.goto('/dosiahnennia.html');
  await awardOpen(page, 'btn', 1);
  await expect(page.locator('#nm')).toHaveValue('');
  await page.locator('#nm').fill('Андрійко');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#dl').click()]);
  expect(dl.suggestedFilename()).toBe('dovidka-minvaibvet-btn.png');
  await page.reload();
  await awardOpen(page, 'shch', 2);
  await expect(page.locator('#nm')).toHaveValue('Андрійко');
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.locator('#dl').click()]);
  expect(dl2.suggestedFilename()).toBe('hramota-minvaibvet-shch.png');
  expect(await page.locator('#nm').getAttribute('maxlength')).toBe('40');
});

/* Досягнення на спарених пристроях: the same pairing as Котобанк, the counters ride in its sealed snapshot */
const achPut = (page, slot, legacy) => page.evaluate(([s, l]) => { localStorage.removeItem('vv-ach-seeded'); localStorage.setItem('vv-ach:w5', JSON.stringify(s)); /* as if counted before: the next page notes the levels quietly */ for (const k in l) localStorage.setItem(k, l[k]); }, [slot, legacy || {}]);
const pairBanks = async (A, B) => {
  await A.goto('/kotobank.html'); await B.goto('/kotobank.html');
  await A.locator('#syShow').click();
  const code = await A.locator('#syncBox .code').textContent();
  await B.locator('#syEnter').click(); await B.locator('#syIn').fill(code); await B.locator('#syGo').click();
  await expect.poll(() => B.evaluate(() => VV_KOTOSYNC.status().devices)).toBe(2);
  await expect.poll(() => A.evaluate(() => VV_KOTOSYNC.status().devices)).toBe(2);
};

test('Досягнення: два спарені пристрої бачать суму, повторний обмін нічого не додає', async ({ browser }) => {
  const ctxA = await browser.newContext(), ctxB = await browser.newContext(), A = await ctxA.newPage(), B = await ctxB.newPage();
  const errs = []; for (const p of [A, B]) p.on('pageerror', e => errs.push(String(e)));
  await standInBroker([A, B]);
  await A.goto('/privacy.html'); await B.goto('/privacy.html');
  await achPut(A, { c: { btn: 60, shch: 2, disko: 400, vog: 4 }, st: { news: 1800 }, read: ['a1', 'b2'], got: {} });
  await achPut(B, { c: { btn: 70, shch: 3, disko: 200, vog: 9 }, st: {}, read: ['b2', 'c3'], got: {} }, { 'vv-listen-881': '2400', 'pet-strokes': '8', 'col-seen': '["k1","k2"]' });
  await pairBanks(A, B);
  const sum = p => p.evaluate(() => { const s = VV_ACH.state(), o = {}; s.forEach(x => { o[x.id] = x.n; }); return o; });
  const both = { radio: 4200, waves: 2, gazeta: 3, kolonka: 2, btn: 130, shch: 5, disko: 600, vog: 13, pet: 8, vibe: 0 };
  await expect.poll(() => sum(A).then(o => ({ ...o, btn: o.btn >= 130 ? 130 : o.btn }))).toEqual(both);     // A's own presses in the bank keep adding to btn; the rest is exact
  await expect.poll(() => sum(B).then(o => ({ ...o, btn: o.btn >= 130 ? 130 : o.btn }))).toEqual(both);
  expect(await achToasts(A)).toEqual([]); expect(await achToasts(B)).toEqual([]);                           // a level reached through the other device's share comes quietly
  expect(await A.evaluate(() => VV_ACH.state().find(x => x.id === 'btn').got)).toBe(1);                    // …but it is reached
  const before = [await sum(A), await sum(B)];
  await A.evaluate(() => VV_KOTOSYNC.touch()); await B.evaluate(() => VV_KOTOSYNC.touch());                // a second exchange
  await A.reload(); await B.reload();                                                                      // and a third, from scratch: the retained snapshots arrive again
  await expect.poll(() => A.evaluate(() => VV_KOTOSYNC.status().online)).toBe(true);
  await A.waitForTimeout(1500);
  expect(await sum(A)).toEqual(before[0]); expect(await sum(B)).toEqual(before[1]);
  await A.goto('/dosiahnennia.html');                                                                      // the achievements page says so, and exchanges too
  await expect(A.locator('#sync')).toContainText('Спарено пристроїв: 2');
  await B.evaluate(() => VV_ACH.bump('shch', 7));
  await expect(A.locator('.ach[data-id="shch"] .n')).toHaveText('12');
  expect(errs).toEqual([]);
  await ctxA.close(); await ctxB.close();
});

test('Досягнення: пристрій зі старою версією, що не знає про досягнення, спарюється як раніше', async ({ browser }) => {
  const ctxA = await browser.newContext(), ctxB = await browser.newContext(), A = await ctxA.newPage(), B = await ctxB.newPage();
  const errs = []; for (const p of [A, B]) p.on('pageerror', e => errs.push(String(e)));
  await standInBroker([A, B]);
  await B.route('**/vendor/dosiah.js', r => r.fulfill({ contentType: 'application/javascript', body: '/* an older app: no achievements here */' }));
  await A.goto('/privacy.html'); await achPut(A, { c: { btn: 60, shch: 2 }, st: {}, read: [], got: {} });
  await pairBanks(A, B);
  expect(await B.evaluate(() => typeof window.VV_ACH)).toBe('undefined');
  expect((await ach(A, 'shch')).n).toBe(2);                                                                // nothing arrives from a device that counts nothing
  expect(await A.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('vv-ach-peers') || '{}')).length)).toBe(0);
  expect(errs).toEqual([]);
  await ctxA.close(); await ctxB.close();
});

test('Досягнення: чужий знімок зливається, а сміття в ньому нічого не дає', async ({ page }) => {
  const errs = watch(page);
  await achOn(page);
  const r = await page.evaluate(() => { const n = () => { const o = {}; VV_ACH.state().forEach(x => { o[x.id] = x.n; }); return o; }, out = [];
    out.push(VV_ACH.absorb({ c: { btn: 1e15, shch: -3, disko: 'x', vog: 1e15 }, st: { x: 'y' }, read: 'z', col: 7, pet: 'NaN', vibe: {} }, 'aaaaaaaa'), n().btn);   // rubbish: nothing
    out.push(VV_ACH.absorb({ c: { btn: 5 } }, 'not a device'), VV_ACH.absorb({ c: { btn: 5 } }, VV_ACH.device()), VV_ACH.absorb(null, 'aaaaaaaa'), n().btn);   // no such device; myself; nothing at all
    out.push(VV_ACH.absorb({ c: { btn: 5, shch: 1, disko: 30, vog: 2 }, st: { news: 90 }, read: ['a1'], col: ['k1'], pet: 4, vibe: 2 }, 'bbbbbbbb'), JSON.stringify(n()));
    out.push(VV_ACH.absorb({ c: { btn: 5, shch: 1, disko: 30, vog: 2 }, st: { news: 90 }, read: ['a1'], col: ['k1'], pet: 4, vibe: 2 }, 'bbbbbbbb'), VV_ACH.absorb({ c: { btn: 3 } }, 'bbbbbbbb'), n().btn);   // the same again, then an older one: no change
    out.push(VV_ACH.absorb({ c: { btn: 9 } }, 'bbbbbbbb'), n().btn, JSON.stringify(VV_ACH.snapshot()));                                       // a newer one: the difference only; my own snapshot carries none of it
    return out; });
  expect(r).toEqual([false, 0, false, false, false, 0, true, '{"radio":90,"waves":1,"gazeta":1,"kolonka":1,"btn":5,"shch":1,"disko":30,"vog":2,"pet":4,"vibe":2}', false, false, 5, true, 9,
    '{"v":1,"c":{"btn":0,"shch":0,"disko":0,"vog":0},"st":{},"read":[],"col":[],"pet":0,"vibe":0}']);
  expect(await achToasts(page)).toEqual([]);
  expect(errs).toEqual([]);
});

test('Досягнення: кожна з тринадцяти станцій рахується, а медаль «Усі хвилі» дають за дванадцять, як обіцяє Game Center', async ({ page }) => {
  test.setTimeout(120000);
  await page.clock.install();
  await page.goto('/index.html');
  await page.clock.runFor(1500);
  const stations = await page.evaluate(() => [...document.querySelectorAll('.preset')].map(b => b.dataset.s));
  expect(stations.length).toBe(13);
  expect(await page.evaluate(() => VV_ACH.state().find(x => x.id === 'waves').levels)).toEqual([3, 7, 12]);   // the medal stays at twelve: vv.waves.3 in Game Center already promises «all 12 stations», and 107.7 is a thirteenth to spare
  for (const s of stations) { await page.locator('.preset[data-s="' + s + '"]').click(); await soundOn(page); await page.clock.runFor(12000); }   // one ten-second tick each is proof enough
  expect(await page.evaluate(() => Object.keys(VV_ACH.snapshot().st).sort())).toEqual(stations.slice().sort());
});

test('Досягнення: є в бічному меню широкого сайту', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/index.html');
  await expect(page.locator('.desknav a[href="dosiahnennia.html"]')).toHaveCount(1);
});

test('застосунок: кожна сторінка, яку відкриває плитка «Ще», потрапляє у вебзбірку для телефона й планшета', async ({ page }) => {
  const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'app', 'scripts', 'web.js'), 'utf8');
  const list = src.match(/if \(\/\^\((.+?)\)\\\.html\$\/\.test\(f\)\)/);                       // the pages app/scripts/web.js copies by name
  expect(list, 'the page list in app/scripts/web.js').not.toBeNull();
  const rule = new RegExp('^(' + list[1] + ')\\.html$'), single = [...src.matchAll(/path\.join\(site, "([\w-]+\.html)"\)/g)].map(m => m[1]);
  await page.goto('/index.html?app');
  const pages = await page.evaluate(() => window.VV_TILES.filter(x => x.kind === 'page').map(x => x.go + '.html'));
  expect(pages.length).toBeGreaterThan(25);
  expect(pages.filter(f => !rule.test(f) && !single.includes(f))).toEqual([]);                  // a tile whose page is not in the bundle opens nothing in the app
});

/* ---------- Вигляд: некромантські теми ---------- */
const NEKRO = [['nekro', 'Некро-ніч'], ['nekro-s', 'Некро-день'], ['nekro-m', 'Некро-мікс']];
const lumOf = c => { const m = /^#([0-9a-f]{6})$/i.exec(c) ? [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)) : (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
const contrast = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const paletteOf = (page, sel = 'html') => page.evaluate(s => { const st = getComputedStyle(document.querySelector(s)), o = {}; ['bakelite', 'panel', 'ivory', 'ivory-dim', 'amber', 'neon', 'mint', 'ink'].forEach(k => { o[k] = st.getPropertyValue('--' + k).trim(); }); return o; }, sel);
const withSkin = async (page, skin, url = '/index.html?app') => { await page.addInitScript(s => { try { localStorage.setItem('vv-ui', JSON.stringify(s ? { skin: s } : {})); } catch (e) {} }, skin); await page.goto(url);
  if (/^nekro-[sm]$/.test(skin)) await page.waitForFunction(() => [...document.styleSheets].some(x => { try { return /svitla-tema/.test(x.href || '') && x.cssRules.length > 100; } catch (e) { return false; } })); };   // the light half is a sheet of its own
/* Text whose colour is too close to what is actually painted behind it. The page is photographed with the text hidden, so gradients and pictures count too. */
const WEAK_HIDE = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}';
const weakCollect = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const vw = innerWidth, vh = innerHeight, out = [], bar = document.querySelector('.tbar'), barOn = !!bar && getComputedStyle(bar).display !== 'none' && bar.getBoundingClientRect().height > 0;
  const top = 70, bottom = barOn ? vh - 150 : vh - 2;                                                             // the bars float over the page and shade what passes under them
  const path = e => { const a = []; for (let n = e; n && n.nodeType === 1 && a.length < 4; n = n.parentElement) a.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList.length ? '.' + [...n.classList].slice(0, 2).join('.') : '')); return a.join('>'); };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const s = n.nodeValue.replace(/\s+/g, ' ').trim(); if (s.length < 2 || !/[\p{L}\p{N}]/u.test(s)) continue;
    const e = n.parentElement; if (!e || e.closest('script,style,noscript,svg')) continue;
    const st = getComputedStyle(e); if (st.visibility !== 'visible' || st.display === 'none') continue;
    let op = 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity; if (op < .35) continue;
    const fill = st.webkitTextFillColor, col = rgba(fill && fill !== 'currentcolor' ? fill : st.color); if (col[3] < .05) continue;   // headings painted with a clipped gradient
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) { if (b.width < 6 || b.height < 6 || b.top < top || b.bottom > bottom || b.left < 0 || b.right > vw) continue;                                 // only lines that are wholly on screen
      const at = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || h.contains(e)); };
      if (!at(b.left + b.width / 2, b.top + b.height / 2) || !at(b.left + 2, b.top + 2) || !at(b.right - 2, b.bottom - 2)) continue;   // something else lies on top
      out.push({ t: s.slice(0, 40), p: path(e), c: col, o: op, x: b.left, y: b.top, w: b.width, h: b.height }); break; }
  }
  return out;
};
const weakJudge = async ({ items, png, min }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode(); const k = img.width / innerWidth;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const bad = [];
  for (const it of items) { const x = Math.max(0, Math.round(it.x * k)), y = Math.max(0, Math.round(it.y * k)), w = Math.min(img.width - x, Math.round(it.w * k)), h = Math.min(img.height - y, Math.round(it.h * k)); if (w < 2 || h < 2) continue;
    const d = cx.getImageData(x, y, w, h).data, R = [], G = [], B = [], step = Math.max(1, Math.floor(w * h / 400));
    for (let i = 0; i < w * h; i += step) { R.push(d[i * 4]); G.push(d[i * 4 + 1]); B.push(d[i * 4 + 2]); }
    const med = a => a.sort((p, q) => p - q)[a.length >> 1], bg = [med(R), med(G), med(B)], a = it.c[3] * Math.min(1, it.o), fg = [0, 1, 2].map(i => it.c[i] * a + bg[i] * (1 - a));
    const l1 = lum(fg), l2 = lum(bg), r = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
    if (r < min) bad.push(r.toFixed(2) + ' ' + it.p + ' «' + it.t + '» ' + fg.map(Math.round).join(',') + ' on ' + bg.join(',')); }
  return bad;
};
/* walks the open screen top to bottom, a screenful at a time */
const weakText = async (page, min = 3, screens = 6) => { const seen = new Set();
  await page.evaluate(() => scrollTo(0, 0));
  for (let i = 0; i < screens; i++) {
    const items = await page.evaluate(weakCollect), tag = await page.addStyleTag({ content: WEAK_HIDE }), png = (await page.screenshot()).toString('base64'); await tag.evaluate(n => n.remove());
    (await page.evaluate(weakJudge, { items, png, min })).forEach(x => seen.add(x.replace(/^[\d.]+ /, '')));
    if (!(await page.evaluate(() => { const y = scrollY; scrollBy(0, innerHeight - 300); return scrollY > y + 4; }))) break; await page.waitForTimeout(250); }
  return [...seen]; };

test('Конструктор: три некромантські теми стоять серед кольорів ефіру, вмикаються й запам\'ятовуються', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await openConstructor(page);
  const sw = page.locator('#s-nalashtuvannia .grp', { hasText: 'Колір ефіру' }).locator('.sw button');
  await expect(sw).toHaveCount(14);
  for (const [id, name] of NEKRO) {
    await sw.filter({ hasText: name }).click();
    await expect(page.locator('html')).toHaveAttribute('data-skin', id);
    await expect(sw.filter({ hasText: name })).toHaveAttribute('aria-pressed', 'true');
  }
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'nekro-m');
  expect(errs).toEqual([]);
});

test('теми: у кожній основний і приглушений текст та акценти читаються на своєму тлі', async ({ page }) => {
  await page.goto('/index.html');
  for (const skin of ['', 'zona', 'nich', 'burshtyn', 'okop', 'pudra', 'pisok', 'fag', 'nekro', 'nekro-s', 'nekro-m', 'sh']) {
    await page.evaluate(s => { if (s) document.documentElement.dataset.skin = s; else delete document.documentElement.dataset.skin; }, skin);
    const p = await paletteOf(page), at = (a, b) => +contrast(p[a], p[b]).toFixed(2);
    expect.soft(at('ivory', 'bakelite'), skin + ': текст на тлі').toBeGreaterThanOrEqual(7);
    expect.soft(at('ivory', 'panel'), skin + ': текст на панелі').toBeGreaterThanOrEqual(7);
    expect.soft(at('ivory-dim', 'panel'), skin + ': приглушений текст').toBeGreaterThanOrEqual(4.5);
    expect.soft(at('amber', 'panel'), skin + ': акцент як текст').toBeGreaterThanOrEqual(4.5);
    expect.soft(at('ink', 'amber'), skin + ': напис на кнопці').toBeGreaterThanOrEqual(4.5);
    expect.soft(at('ink', 'ivory'), skin + ': напис на світлій плашці').toBeGreaterThanOrEqual(7);
    expect.soft(at('mint', 'panel'), skin + ': посилання').toBeGreaterThanOrEqual(4.5);
    expect.soft(at('neon', 'panel'), skin + ': сигнальний колір').toBeGreaterThanOrEqual(3);
  }
  // the three new ones really are what their names say
  const pal = async s => { await page.evaluate(x => { document.documentElement.dataset.skin = x; }, s); return paletteOf(page); };
  expect(lumOf((await pal('nekro')).bakelite)).toBeLessThan(.02);
  expect(lumOf((await pal('nekro-s')).bakelite)).toBeGreaterThan(.6);
  expect(lumOf((await pal('nekro-s')).ivory)).toBeLessThan(.05);
  expect((await pal('nekro')).bakelite).not.toBe('#1a100b');
});

test('Некро-мікс: радіо й шапка темні, газета — світлий аркуш; у «ночі» газета темна', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await withSkin(page, 'nekro-m');
  expect(lumOf((await paletteOf(page)).bakelite)).toBeLessThan(.02);                      // the page itself stays dark
  const inPaper = await paletteOf(page, '#novyny');
  expect(lumOf(inPaper.bakelite)).toBeGreaterThan(.6); expect(lumOf(inPaper.ivory)).toBeLessThan(.05);   // inside the paper the roles are flipped
  await page.locator('[data-tab="gazeta"]').click();
  const sheet = await page.evaluate(() => { const st = getComputedStyle(document.getElementById('novyny')); return { bg: st.backgroundColor, fg: st.color }; });
  expect(lumOf(sheet.bg)).toBeGreaterThan(.6); expect(lumOf(sheet.fg)).toBeLessThan(.05);               // and it is painted, not only declared
  await page.evaluate(() => { document.documentElement.dataset.skin = 'nekro'; });
  expect(lumOf((await paletteOf(page, '#novyny')).bakelite)).toBeLessThan(.02);
  expect(errs).toEqual([]);
});

/* Some text is weak in every skin on purpose or by chance (a red bar, a random sticky note); what matters is that a light skin adds none. */
const weakWhere = x => x.split(' «')[0];
const phoneWalk = async (page, skin) => { const out = [], add = async name => (await weakText(page)).forEach(x => out.push(x));
  await withSkin(page, skin); await page.waitForTimeout(900); await add('ефір');
  for (const tab of ['gazeta', 'kolonka', 'pet', 'more']) { await page.evaluate(() => scrollTo(0, 0)); await page.locator('[data-tab="' + tab + '"]').click(); await page.waitForTimeout(700); await add(tab); }
  await page.evaluate(() => scrollTo(0, 0)); await page.locator('.mtile[data-go="nalashtuvannia"]').first().click(); await page.waitForTimeout(700); await add('конструктор');
  for (const scr of ['prognoz', 'prohramy', 'liniia', 'hastrotur', 'dodomu', 'muzyka', 'nederland', 'holostiak', 'kalendar']) {
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('[data-tab="more"]').click(); await page.waitForTimeout(600);
    await page.locator('.mtile[data-go="' + scr + '"]').first().click(); await expect(page.locator('#s-' + scr)).toHaveClass(/\bon\b/); await page.waitForTimeout(600); await add(scr); }
  return out; };

test('світлі теми: на екранах телефона нема тексту, що зливається з тлом', async ({ page }) => {
  test.setTimeout(480000);
  await page.setViewportSize({ width: 390, height: 844 });
  const usual = new Set((await phoneWalk(page, '')).map(weakWhere));
  for (const skin of ['nekro-s', 'nekro-m']) {
    const bad = (await phoneWalk(page, skin)).filter(x => !usual.has(weakWhere(x)));
    await expect(page.locator('html')).toHaveAttribute('data-skin', skin);
    expect(bad, skin).toEqual([]);
  }
});

test('Некро-день: на широкому екрані теж нема тексту, що зливається з тлом', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await withSkin(page, '', '/index.html'); await page.waitForTimeout(900);
  const usual = new Set((await weakText(page, 3, 8)).map(weakWhere));
  await withSkin(page, 'nekro-s', '/index.html'); await page.waitForTimeout(900);
  expect((await weakText(page, 3, 8)).filter(x => !usual.has(weakWhere(x)))).toEqual([]);
  // the radio set is an object, not paper: it looks the same in every skin
  const radio = await paletteOf(page, '.radio');
  expect(lumOf(radio.ivory)).toBeGreaterThan(.6); expect(lumOf(radio.ink)).toBeLessThan(.02);
});

test('світла тема: файл vendor/svitla-tema.css відповідає стилям головної', async ({ page, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'аркуш будується в Chromium: інші рушії записують ті самі правила іншими словами');
  const { generate, OUT } = require('../tools/svitla-tema.js');
  const fresh = await generate(page, baseURL);
  expect(fresh.length).toBeGreaterThan(20000);
  expect(fresh === require('fs').readFileSync(OUT, 'utf8'), 'стилі головної змінилися: запусти node tools/svitla-tema.js').toBe(true);
});

/* ---------- Вигляд: кружечки під «Вайбкет» ---------- */
test('кружечки: під вивіскою сімнадцять, нові ведуть до досягнень, Котобанку, школи, бібліотеки й календаря', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  const st = page.locator('.stories .story');
  await expect(st).toHaveCount(17);
  expect(await st.evaluateAll(a => a.map(b => b.dataset.k))).toEqual(['новини', 'мамі', 'котик', 'медалі', 'Котобанк', 'прогноз', 'меню', 'хіт-парад', 'музика', 'Нідерландщина', 'Холостяк', 'Колонка', 'школа', 'бібліотека', 'календар', 'стрім', 'покликати']);
  for (const [k, url] of [['медалі', /dosiahnennia\.html$/], ['Котобанк', /kotobank\.html$/], ['школа', /shkola\.html$/], ['бібліотека', /biblioteka\.html$/]]) {
    await page.goto('/index.html?app');
    await page.locator('.story[data-k="' + k + '"]').click();
    // pages that can live over the radio open in the overlay, so the music goes on; the rest are plain navigation
    await expect.poll(async () => url.test(page.url().split('?')[0]) || await page.evaluate(() => { const f = document.querySelector('.vv-ovl iframe, .ovl iframe'); return f ? f.src.split('?')[0] : ''; }).then(u => url.test(u))).toBe(true);
  }
  await page.goto('/index.html?app');
  await page.locator('.story[data-k="календар"]').click();
  await expect(page.locator('#s-kalendar')).toHaveClass(/\bon\b/);
  await expect(page.locator('.story[data-k="календар"]')).toHaveClass(/seen/);     // an opened circle dims like the old ones do
  expect(errs).toEqual([]);
});

test('кружечки: нові підписи перекладені всіма мовами й не обрізані', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const want = { uk: ['медалі', 'Котобанк', 'школа', 'бібліотека', 'календар'], en: ['medals', 'Catbank', 'school', 'library', 'calendar'], de: ['Medaillen', 'Katzenbank', 'Schule', 'Bibliothek', 'Kalender'], ar: ['ميداليات', 'بنك القطط', 'مدرسة', 'مكتبة', 'تقويم'] };
  for (const l of ['uk', 'en', 'nl', 'pl', 'ar', 'zh', 'ru', 'de']) {
    await lang(page, l); await page.goto('/index.html?app');
    const got = await page.evaluate(() => ['медалі', 'Котобанк', 'школа', 'бібліотека', 'календар'].map(k => { const b = document.querySelector('.story[data-k="' + k + '"]'), lb = b && b.querySelector('.lb'); return lb ? { t: lb.textContent.trim(), cut: lb.getBoundingClientRect().width > 84 } : null; }));
    expect(got.every(x => x && x.t.length > 1), l).toBe(true);
    if (want[l]) expect(got.map(x => x.t), l).toEqual(want[l]);
    if (l !== 'uk' && l !== 'ru') expect(got.map(x => x.t).filter(t => /[а-яіїєґ]/i.test(t)), l).toEqual([]);   // nothing left in Ukrainian
    expect(got.filter(x => x.cut).map(x => x.t), l + ': підпис лізе на сусідній кружечок').toEqual([]);   // a circle is 70 wide with 14 between
  }
});

/* ---------- Вигляд: світломузика ---------- */
const lightShow = page => page.evaluate(() => { const e = document.getElementById('svitlo'); if (!e) return null; const st = getComputedStyle(e);
  let ink = 0, hue = [0, 0, 0]; try { const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; for (let i = 0; i < d.length; i += 4) { ink += d[i + 3]; hue[0] += d[i] * d[i + 3]; hue[1] += d[i + 1] * d[i + 3]; hue[2] += d[i + 2] * d[i + 3]; } hue = hue.map(v => Math.round(v / (ink || 1))); } catch (x) {}
  return { on: document.documentElement.classList.contains('svitlo'), shown: st.display !== 'none', opacity: +st.opacity, behind: +st.zIndex < 0, fixed: st.position, ptr: st.pointerEvents, ink, hue, sig: hue.join(',') + '/' + ink, body: getComputedStyle(document.body).backgroundColor }; });

test('світломузика: мовчить без звуку, світиться й плаває зі звуком, гасне з вимкненням', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  let s = await lightShow(page);
  expect(s).toMatchObject({ on: false, opacity: 0, fixed: 'fixed', ptr: 'none', behind: true, ink: 0 });   // a layer behind the page that takes no taps and paints nothing yet
  await soundOn(page);
  await expect.poll(async () => (await lightShow(page)).opacity, { timeout: 8000 }).toBeGreaterThan(.2);   // as strong as the skin allows, see «не з'їдає текст»
  s = await lightShow(page);
  expect(s.on).toBe(true); expect(s.ink).toBeGreaterThan(50000);                                         // there is light on it
  expect(s.body).toMatch(/rgba\(.*,\s*0\)|transparent/);                                                  // and the page background lets it through
  await page.waitForTimeout(1500);
  expect((await lightShow(page)).sig).not.toBe(s.sig);                                                    // it drifts
  await page.locator('#sound').click();
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await lightShow(page)).opacity, { timeout: 8000 }).toBe(0);
  expect((await lightShow(page)).on).toBe(false);
  await expect.poll(async () => (await lightShow(page)).body).not.toMatch(/rgba\(.*,\s*0\)|transparent/);   // the page is solid again
  const idle = await page.evaluate(() => window.VV_SVITLO.frames()); await page.waitForTimeout(2600);
  expect(await page.evaluate(() => window.VV_SVITLO.frames()) - idle).toBeLessThanOrEqual(1);              // and it stops drawing: no work while the radio is silent
  expect(errs).toEqual([]);
});

test('світломузика: бере колір станції й дихає в такт ефіру', async ({ page }) => {
  await page.goto('/index.html?app');
  await soundOn(page);
  await expect.poll(async () => (await lightShow(page)).opacity, { timeout: 8000 }).toBeGreaterThan(.2);   // as strong as the skin allows, see «не з'їдає текст»
  const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const main = (await lightShow(page)).hue;
  await page.locator('.preset[data-s="akva"]').click();                                                   // 97.7: a green lamp
  await expect.poll(async () => far((await lightShow(page)).hue, main), { timeout: 8000 }).toBeGreaterThan(60);
  await expect.poll(async () => { const h = (await lightShow(page)).hue; return h[1] - h[0]; }, { timeout: 8000 }).toBeGreaterThan(30);   // and settles greener than red
  await expect.poll(() => page.evaluate(() => window.VV_SVITLO.level()), { timeout: 20000 }).toBeGreaterThan(.03);   // it hears the station
  expect(await page.evaluate(() => window.VV_SVITLO.level())).toBeLessThanOrEqual(1);
});

test('світломузика: її нема в «Спокійно», у чорно-білій версії та коли система просить менше руху', async ({ browser }) => {
  for (const [name, init, media] of [['calm', () => localStorage.setItem('vv-ui', JSON.stringify({ calm: true })), null], ['mono', () => localStorage.setItem('mono', '1'), null], ['reduce', () => {}, { reducedMotion: 'reduce' }]]) {
    const ctx = await browser.newContext(media || {}), page = await ctx.newPage();
    await page.addInitScript(() => { try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} }); await page.addInitScript(init);
    await page.goto('/index.html?app'); await soundOn(page); await page.waitForTimeout(1200);
    const s = await lightShow(page);
    expect(s.on, name).toBe(false); expect(s.shown, name).toBe(false); expect(s.body, name).not.toMatch(/rgba\(.*,\s*0\)|transparent/);
    await ctx.close();
  }
});

test('світломузика: «Спокійно», увімкнене посеред ефіру, гасить її одразу, а «Повний вайб» повертає', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openConstructor(page);
  await page.evaluate(() => document.getElementById('sound').click());
  await expect.poll(async () => (await lightShow(page)).on).toBe(true);
  const dopa = page.locator('#s-nalashtuvannia .seg button');
  await dopa.filter({ hasText: 'Спокійно' }).click();
  await expect.poll(async () => { const s = await lightShow(page); return s.on || s.shown; }).toBe(false);
  await dopa.filter({ hasText: 'Повний вайб' }).click();
  await expect.poll(async () => (await lightShow(page)).on).toBe(true);
});

/* ---------- Новини про оновлення, колонка про сліпу пляму, картка авторки ---------- */
test('газета: першою стоїть новина про ШІ-помічника з новорічною випискою, за нею колонка про Telegram у Європі з джерелами, новина про київську прописку, відповідь Папі, новина про хейтспіч і казка про короля вайбу, і все перекладено', async ({ page }) => {
  for (const l of ['uk', 'en', 'de', 'ar', 'zh']) {
    await lang(page, l); await page.goto('/index.html');
    const top = await page.evaluate(() => [...document.querySelectorAll('#breaking article')].slice(0, 6).map(a => ({ h: a.querySelector('h3').textContent, body: a.textContent, link: (a.querySelector('a') || {}).href || '' })));
    if (l === 'uk') { expect(top[0].h).toContain('Ваш ШІ-помічник щойно привітав'); expect(top[0].body).toContain('вчасно й без вкладень'); expect(top[1].h).toContain('Вокзал без контролерів'); expect(top[1].body).toContain('Джерела:'); expect(top[1].link).toMatch(/therecord\.media/); expect(top[2].h).toContain('Вершина піраміди Маслоу'); expect(top[3].h).toContain('Кисень спершу собі'); expect(top[3].body).toContain('sorry babe the pope says i cant do situationships anymore'); expect(top[4].h).toContain('перевірив хейтспіч'); expect(top[4].link).toMatch(/kolonka-hejtspich\.html$/); expect(top[5].h).toContain('Король вайбу'); }
    else expect(top.map(x => x.body).join(' ').split('(не)Сам_по_собі').join('').match(/[а-яіїєґ]{3,}/gi) || [], l).toEqual([]);   // nothing left in Ukrainian but the quoted account's own name
  }
});

test('Колонка: запис про сліпу пляму чекає першим на того, хто решту вже читав, і він перекладений', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const q = page.locator('#colq'), next = page.locator('#colnext');
  await lang(page, 'uk'); await page.goto('/index.html');
  const ids = new Set([await q.getAttribute('data-b')]);
  for (let i = 1; i < 44; i++) { await next.click(); ids.add(await q.getAttribute('data-b')); }
  expect(ids.has('oko')).toBe(true);
  await page.evaluate(a => localStorage.setItem('col-seen', JSON.stringify(a)), [...ids].filter(x => x !== 'oko'));   // read everything but the new one
  await page.reload();
  await expect(q).toHaveAttribute('data-b', 'oko'); await expect(q).toHaveAttribute('data-ed', '2');
  await expect(q).toContainText('сліпу пляму');
  await lang(page, 'nl'); await page.reload();
  await expect(q).toHaveAttribute('data-b', 'oko');
  expect(await q.textContent()).toMatch(/blinde vlek/);
});

test('Бібліотека: серед авторок є Тетяна Калитенко з «Агонією»', async ({ page }) => {
  const errs = watch(page);
  await lang(page, 'uk'); await page.goto('/biblioteka.html');
  await page.getByRole('button', { name: '🃏 Авторки' }).click();
  const card = page.locator('.card', { hasText: 'Тетяна Калитенко' });
  await expect(card).toBeVisible(); await expect(card.locator('.wk')).toHaveText('«Агонія» · 2024');
  expect(await page.evaluate(() => { const c = window.VV_AVTORKY.find(x => x.id === 'kalytenko'); return [/^https:\/\//.test(c.src), c.text.uk.length > 60, c.text.en.length > 60, c.name.en]; })).toEqual([true, true, true, 'Tania Kalytenko']);
  expect(errs).toEqual([]);
});

/* ---------- Дві дороги: другий сервер обміну ---------- */
const twoBanks = async (browser, down) => {
  const ctxA = await browser.newContext(), ctxB = await browser.newContext(), A = await ctxA.newPage(), B = await ctxB.newPage();
  const errs = []; for (const p of [A, B]) p.on('pageerror', e => errs.push(String(e)));
  await standInBroker([A, B]);
  if (down) for (const p of [A, B]) await p.addInitScript(d => { window.__brokerDown = new RegExp(d); }, down);
  await A.goto('/kotobank.html'); await B.goto('/kotobank.html');
  await A.evaluate(() => VV_KOTO.earn(7, 'перше', true)); await B.evaluate(() => VV_KOTO.earn(4, 'друге', true));
  const both = (await A.evaluate(() => VV_KOTO.balance())) + 4;                     // what the two hold together: the welcome fish is one and the same on both
  expect(await B.evaluate(() => VV_KOTO.balance())).toBe(both - 7);
  return { A, B, errs, both, ctxA, ctxB };
};

test('парування: мережа не пускає до першого сервера обміну — Котобанки сходяться через другий', async ({ browser }) => {
  const { A, B, errs, both, ctxA, ctxB } = await twoBanks(browser, 'emqx');
  await pairBanks(A, B);
  await expect.poll(() => A.evaluate(() => VV_KOTO.balance())).toBe(both);
  await expect.poll(() => B.evaluate(() => VV_KOTO.balance())).toBe(both);
  const dialled = await B.evaluate(() => window.__dialled);
  expect(dialled.some(u => /broker\.emqx\.io:8084/.test(u))).toBe(true);
  expect(dialled.some(u => /^wss:\/\/broker\.hivemq\.com:8884\//.test(u))).toBe(true);    // the second road: a server seen answering, on another port
  expect(dialled.some(u => /^wss:\/\/public\.cloud\.shiftr\.io:443\//.test(u))).toBe(true);  // the third: port 443, the one ordinary sites use
  expect(await B.evaluate(() => VV_KOTOSYNC.status().online)).toBe(true);
  await expect(B.locator('#sync')).not.toContainText('немає зв');
  expect(errs).toEqual([]); await ctxA.close(); await ctxB.close();
});

test('парування: мережа пускає лише на порт 443 — Котобанки сходяться третьою дорогою, мовою MQTT 3.1.1 і з публічним логіном', async ({ browser }) => {
  const { A, B, errs, both, ctxA, ctxB } = await twoBanks(browser, 'emqx|hivemq');
  await pairBanks(A, B);
  await expect.poll(() => A.evaluate(() => VV_KOTO.balance())).toBe(both);
  await expect.poll(() => B.evaluate(() => VV_KOTO.balance())).toBe(both);
  await expect(B.locator('#sync .roads')).toHaveText('дороги обміну: 8084 ✗ · 8884 ✗ · 443 ✓');
  const [, o] = (await B.evaluate(() => window.__dialOpts)).find(([u]) => /shiftr/.test(u));
  expect([o.protocolVersion, o.username, o.password]).toEqual([4, 'public', 'public']);           // shiftr.io stays silent to MQTT 5 and to strangers without the public login
  const props = await B.evaluate(() => window.__pubProps);
  expect(props.filter(([u]) => /shiftr/.test(u)).length).toBeGreaterThan(0);
  expect(props.filter(([u, p]) => /shiftr/.test(u) && p)).toEqual([]);                            // MQTT 3.1.1 has no properties: the expiry is left out on that road
  expect(errs).toEqual([]); await ctxA.close(); await ctxB.close();
});

test('парування: коли живі всі сервери, ніщо не рахується двічі', async ({ browser }) => {
  const { A, B, errs, both, ctxA, ctxB } = await twoBanks(browser, '');
  await pairBanks(A, B);
  await expect.poll(() => A.evaluate(() => VV_KOTO.balance())).toBe(both);
  await A.evaluate(() => { VV_KOTO.earn(5, 'третє', true); VV_KOTOSYNC.touch(); });
  await expect.poll(() => B.evaluate(() => VV_KOTO.balance())).toBe(both + 5);
  await A.waitForTimeout(1500);
  expect(await A.evaluate(() => VV_KOTO.balance())).toBe(both + 5);
  expect(await B.evaluate(() => VV_KOTO.balance())).toBe(both + 5);
  expect(errs).toEqual([]); await ctxA.close(); await ctxB.close();
});

test('парування: усі сервери мовчать — так і сказано', async ({ browser }) => {
  const { A, B, ctxA, ctxB } = await twoBanks(browser, '.');
  await A.locator('#syShow').click();
  await expect(A.locator('#sync')).toContainText('немає зв');
  expect(await A.evaluate(() => VV_KOTOSYNC.status().online)).toBe(false);
  await ctxA.close(); await ctxB.close();
});

/* ---------- Рація: прийом у фоні, кнопкою у верхній панелі ---------- */
test('Рація: кнопка у верхній панелі вмикає прийом у фоні, пам\'ятає вибір і вимикає його', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await standInBroker([page]);
  await page.goto('/index.html?app');
  const b = page.locator('.abar .arac');
  await expect(b).toBeVisible(); await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#racia-bg')).toHaveCount(0);                                   // off until asked: nothing is loaded, nobody is dialled
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#racia-bg')).toHaveCount(1);
  const fr = page.frame({ url: /racia\.html#bg$/ });
  await expect.poll(() => fr.evaluate(() => document.getElementById('net').classList.contains('on'))).toBe(true);   // the walkie-talkie itself, on the air, out of sight
  await expect(page.locator('#racia-bg')).toBeHidden();
  await page.reload();
  await expect(b).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#racia-bg')).toHaveCount(1);
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('#racia-bg')).toHaveCount(0);
  expect(errs).toEqual([]);
});

test('Рація: нове повідомлення у фоні ставить цифру на кнопку, і тоді кнопка веде в Рацію', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await standInBroker([page]);
  await page.goto('/index.html?app');
  const b = page.locator('.abar .arac'), n = b.locator('i');
  await b.click();
  await expect(n).toBeHidden();
  const fr = page.frame({ url: /racia\.html#bg$/ });
  await fr.evaluate(() => localStorage.setItem('vv-racia-unread', JSON.stringify({ ABCD: 2 })));   // what the walkie-talkie writes when a friend calls
  await expect(n).toBeVisible(); await expect(n).toHaveText('2');
  await b.click();
  await expect(page).toHaveURL(/racia\.html$/);                                               // someone is calling: the button answers instead of switching off
  await page.goBack();
  await expect(page.locator('.abar .arac')).toHaveAttribute('aria-pressed', 'true');
});

test('Рація у фоні мовчить сама: дзенькає й стукає головна сторінка, а не схована', async ({ page }) => {
  await standInBroker([page]);
  const taps = () => page.evaluate(() => { let n = 0; try { navigator.vibrate = () => { n++; return true; }; } catch (e) {} if (window.VV_TAPTIC) VV_TAPTIC('message'); return [window.VV_RACIA_BG, n]; });
  await page.goto('/racia.html');
  expect((await taps())[0]).toBe(false);                                                      // opened as a page, it is its own master
  await page.goto('/racia.html#bg'); await page.reload();
  expect(await taps()).toEqual([true, 0]);
});

/* ---------- Світломузика не з'їдає текст ---------- */
/* the worst the page background gets under the light at full loudness: the brightest spot on a dark skin, the darkest on a light one */
const underLight = page => page.evaluate(() => { const cv = document.getElementById('svitlo'), st = getComputedStyle(cv), op = +st.opacity, root = getComputedStyle(document.documentElement);
  const px = document.createElement('canvas'); px.width = px.height = 1; const g = px.getContext('2d');
  const rgb = c => { g.clearRect(0, 0, 1, 1); g.fillStyle = '#000'; g.fillStyle = c.trim(); g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const b = rgb(root.getPropertyValue('--bakelite')), dark = lum(b) < .3, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let worst = lum(b);
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255 * op, L = lum([0, 1, 2].map(k => b[k] + (d[i + k] - b[k]) * a)); worst = dark ? Math.max(worst, L) : Math.min(worst, L); }
  const vs = (name) => { const L = lum(rgb(root.getPropertyValue(name))); return +((Math.max(L, worst) + .05) / (Math.min(L, worst) + .05)).toFixed(2); };
  return { op, dark, dim: vs('--ivory-dim'), text: vs('--ivory'), amber: vs('--amber'), mint: vs('--mint'), lit: Math.abs(worst - lum(b)) > .004 }; });

test('світломузика не з\'їдає текст: на повній гучності текст і акценти на тлі сторінки читаються в кожній темі', async ({ page }) => {
  test.setTimeout(180000);
  for (const skin of ['', 'zona', 'nich', 'burshtyn', 'okop', 'pudra', 'pisok', 'fag', 'nekro', 'nekro-s', 'nekro-m']) {
    await withSkin(page, skin);
    await soundOn(page);
    for (const st of ['main', 'soul', 'sumishi']) {                                              // a red, a pink and a yellow lamp
      if (st !== 'main') await page.locator('.preset[data-s="' + st + '"]').click();
      await page.evaluate(() => window.VV_SVITLO.level(1));
      await expect.poll(async () => (await underLight(page)).op, { timeout: 8000 }).toBeGreaterThan(.05);
      await page.waitForTimeout(1500);                                                           // let the lamp colour settle
      const u = await underLight(page), tag = (skin || 'ефір') + ' / ' + st;
      expect.soft(u.lit, tag + ': світло видно').toBe(true);
      expect.soft(u.text, tag + ': текст').toBeGreaterThanOrEqual(5.5);
      expect.soft(u.dim, tag + ': приглушений текст').toBeGreaterThanOrEqual(4.5);
      expect.soft(u.amber, tag + ': акцент').toBeGreaterThanOrEqual(3);
      expect.soft(u.mint, tag + ': посилання').toBeGreaterThanOrEqual(3);
    }
  }
});

test('світломузика на планшеті: у «Некро-ніч» на «Прогнозі відпусток» зі звуком нічого не зливається з тлом', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1180, height: 820 });
  const walk = async sound => { await withSkin(page, 'nekro'); if (sound) { await page.evaluate(() => { document.getElementById('sound').click(); document.querySelector('.preset[data-s="soul"]').click(); window.VV_SVITLO.level(1); }); await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true'); }
    await page.locator('[data-tab="more"]').click(); await page.waitForTimeout(500); await page.locator('.mtile[data-go="prognoz"]').first().click();
    await expect(page.locator('#s-prognoz')).toHaveClass(/\bon\b/); await page.waitForTimeout(sound ? 3000 : 700); return weakText(page, 4.5, 2); };
  const usual = new Set((await walk(false)).map(weakWhere));
  expect((await walk(true)).filter(x => !usual.has(weakWhere(x)))).toEqual([]);
  await expect(page.locator('html')).toHaveClass(/svitlo/);
});

/* ---------- Вавилон, хвиля 2: польська ---------- */
test('мови, хвиля 2: Котобанк, Чарівна школа, Верф, Легіон і Рація говорять польською, а вісім кнопок не розширюють телефон', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await standInBroker([page]);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'pl'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const whole = (name) => page.evaluate(n => { const T = window[n], c = o => typeof o === 'string' ? 1 : Object.keys(o).reduce((a, k) => a + c(o[k]), 0); return [c(T.uk), c(T.pl)]; }, name);
  await page.goto('/kotobank.html');
  await expect(page.locator('.logo')).toHaveText('Kotobank');
  await expect(page.locator('#langs button[aria-pressed="true"]')).toHaveText('PL');
  await expect(page.locator('#cur')).toHaveText('kotobaksów');
  const bank = await page.locator('body').innerText();
  for (const s of ['Przelewy kodem QR i kreskowym', 'Jeden Kotobank na wszystkich urządzeniach', 'Kotocentrobank', 'Skarbonki', 'Wirtualny merch']) expect(bank).toContain(s);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('/shkola.html');
  await expect(page.locator('#card h1')).toHaveText('Zaczarowana Szkoła: drzwi');
  const sh = await whole('SHKOLA_TEXT'); expect(sh[1]).toBe(sh[0]);                              // every line of the game, not a part of it
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('/korabel.html');
  await expect(page.locator('body')).toContainText('Stocznia: żelazny statek');
  await expect(page.locator('button[data-l="pl"]')).toHaveAttribute('aria-pressed', 'true');
  const ko = await whole('KORABEL_TEXT'); expect(ko[1]).toBe(ko[0]);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('/legion.html');
  await expect(page.locator('#card h1')).toHaveText('Legion: obrona domu');
  await expect(page.locator('#card .lang button[data-l="pl"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.goto('/racia.html');
  await expect(page.locator('#langs button[aria-pressed="true"]')).toHaveText('PL');
  const rac = await page.locator('body').innerText();
  for (const s of ['krótkofalówka', 'jesteś na antenie jako', 'twój kod-kryptonim dla przyjaciół']) expect(rac.toLowerCase()).toContain(s);
  expect(await wide()).toBeLessThanOrEqual(0);
  expect(errs).toEqual([]);
});

/* ---------- Слово дня: ще шість слів; рядок, що біжить, на всю ширину ---------- */
test('Слово дня: слів двадцять два, шість нових ідуть у черзі одразу після старих', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await lang(page, 'uk'); await page.goto('/index.html');
  const box = page.locator('#wod'), seen = [];
  for (let i = 0; i < 22; i++) { seen.push(await box.locator('.wod-list li[lang="uk"] b').textContent()); await box.locator('.wod-next').click(); }
  expect(new Set(seen).size).toBe(22);
  const at = seen.indexOf('ШІ-культурна революція'), after = n => seen[(at + n) % 22];
  expect([1, 2, 3, 4, 5, 6].map(after)).toEqual(['рація', 'медаль', 'сліпа пляма', 'некромант', 'вислуга', "зв'язок"]);
  expect(after(7)).toBe('довідка');                                                            // and then the round starts again
  // each new word has its line of meaning in the reader's language
  await lang(page, 'nl'); await page.goto('/index.html');
  for (let i = 0; i < 22; i++) { if ((await box.locator('.wod-list li[lang="nl"] b').textContent()) === 'blinde vlek') break; await box.locator('.wod-next').click(); }
  await expect(box.locator('.wod-def')).toContainText('Het brein tekent het erbij');
});

test('рядок, що біжить: тягнеться від краю до краю вікна на телефоні, планшеті й широкому екрані', async ({ page }) => {
  for (const [w, h, url] of [[390, 844, '/index.html?app'], [1180, 820, '/index.html?app'], [1280, 800, '/index.html']]) {
    await page.setViewportSize({ width: w, height: h }); await page.goto(url);
    const edges = () => page.evaluate(() => { const b = document.querySelector('.marq').getBoundingClientRect(), cw = document.documentElement.clientWidth; return { left: Math.round(b.left), gap: Math.round(cw - b.right), over: Math.max(0, document.documentElement.scrollWidth - innerWidth) }; });
    await expect.poll(async () => (await edges()).left, { message: w + ': лівий край' }).toBeLessThanOrEqual(0);   // the screen slides in for a moment after loading
    const m = await edges(); expect(m.gap, w + ': правий край').toBeLessThanOrEqual(0); expect(m.over, w + ': сторінка не ширшає').toBe(0);
    const air = await page.evaluate(() => { const q = document.querySelector('.marq'), r = e => e.getBoundingClientRect(), vis = e => e && !e.classList.contains('ui-hide') && r(e).height > 0; let up = q.previousElementSibling, dn = q.nextElementSibling; while (up && !vis(up)) up = up.previousElementSibling; while (dn && !vis(dn)) dn = dn.nextElementSibling;
      return { above: up ? Math.round(r(q).top - r(up).bottom) : 99, below: dn ? Math.round(r(dn).top - r(q).bottom) : 99 }; });
    expect(air.above, w + ': повітря над рядком').toBeGreaterThanOrEqual(16); expect(air.below, w + ': повітря під рядком').toBeGreaterThanOrEqual(16);   // a strip from edge to edge must not sit on the card below it
  }
});

test('мови, хвиля 2: Аудіотека, Діджей, Фоторедакція, Тестовий політ, Рада безпеки вайбу, Сцени Променя і Справи говорять польською', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await standInBroker([page]);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'pl'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [file, words] of [['audioteka', ['Słuchaj czytań i przyśpiewek']], ['dj', ['Nieskończony didżej', 'Auto-didżej']], ['fotored', ['Fotoredakcja', 'Redaktor Wiadomości czeka na zdjęcia']], ['polit', ['Lot testowy', 'Startujemy']],
    ['radbez', ['Rada Bezpieczeństwa Vibe’u', 'Przerwa na kawę']], ['sceny', ['Sceny Promienia']], ['spravy', ['Mądra dopamina', 'Dodaj sprawę']]]) {
    await page.goto('/' + file + '.html'); await page.waitForTimeout(300);
    const body = await page.locator('body').innerText();
    for (const w of words) expect(body, file).toContain(w);
    expect(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim().toUpperCase() === 'PL' && b.getAttribute('aria-pressed') === 'true').length), file + ': кнопка PL').toBe(1);
    expect(await page.evaluate(() => { const T = window.TX; if (!T) return true; const c = o => typeof o === 'string' ? 1 : Object.keys(o).reduce((a, k) => a + c(o[k]), 0); return c(T.uk) === c(T.pl); }), file + ': усі рядки').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), file + ': не ширшає').toBeLessThanOrEqual(0);
  }
  expect(errs).toEqual([]);
});

/* ---------- Дві дороги й політика приватності: названо кожен сервер, яким іде обмін ---------- */
test('дороги обміну: політика приватності називає кожен сервер, яким вони йдуть, і жодного, яким не йдуть', async ({ page }) => {
  await page.goto('/kotobank.html');
  const hosts = await page.evaluate(() => window.VV_ROADS.map(u => new URL(u).hostname));
  expect(hosts.length).toBeGreaterThan(1);
  await page.goto('/privacy.html');
  const named = await page.evaluate(() => [...document.querySelectorAll('li > b')].map(b => b.textContent).filter(t => /MQTT/.test(t)).map(t => (t.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/) || [''])[0]));   // each relay is an entry of its own, headed by its host
  for (const h of hosts) expect(named.filter(n => n === h).length, h).toBe(2);                         // once in Ukrainian, once in English
  for (const n of named) expect(hosts, 'названо сервер, яким дороги не йдуть').toContain(n);
});

/* ---------- Дві дороги видно: яка з них жива ---------- */
test('парування: Котобанк показує, яка дорога обміну жива, а яку мережа не пускає', async ({ browser }) => {
  const { A, B, ctxA, ctxB } = await twoBanks(browser, 'emqx');
  await pairBanks(A, B);
  await expect(B.locator('#sync .roads')).toHaveText('дороги обміну: 8084 ✗ · 8884 ✓ · 443 ✓');
  expect(await B.evaluate(() => VV_KOTOSYNC.status().roads)).toEqual([false, true, true]);
  await ctxA.close(); await ctxB.close();
  const two = await twoBanks(browser, '');
  await pairBanks(two.A, two.B);
  await expect(two.A.locator('#sync .roads')).toHaveText('дороги обміну: 8084 ✓ · 8884 ✓ · 443 ✓');
  await two.ctxA.close(); await two.ctxB.close();
  const none = await twoBanks(browser, '.');
  await none.A.locator('#syShow').click();
  await expect(none.A.locator('#sync .roads')).toHaveText('дороги обміну: 8084 ✗ · 8884 ✗ · 443 ✗');
  await none.ctxA.close(); await none.ctxB.close();
});

/* ---------- Вавилон, хвиля 2: Бібліотека польською ---------- */
test('мови, хвиля 2: Бібліотека говорить польською — інтерфейс і всі твори, а кнопки мов не розширюють телефон', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'pl'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  const CYR = /[А-Яа-яЇїІіЄєҐґ]/, wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const grab = () => page.evaluate(() => [...document.querySelectorAll('#line .it')].map(d => ({ b: d.querySelector('b').textContent, p: d.querySelector('.more p').textContent, a: d.querySelector('a').href })));
  const chrome = () => page.evaluate(() => ['#h1', '#sub', '#note', '#tabs', '#flt', '#kN'].map(s => document.querySelector(s).textContent).concat([...document.querySelectorAll('.era, .it a, .it button, .card .btns')].map(e => e.textContent)).join(' | '));
  await page.goto('/biblioteka.html');
  await expect(page.locator('#h1')).toHaveText('Biblioteka kultury ludzkości');
  expect(await page.locator('#lang button').allTextContents()).toEqual(['UA', 'EN', 'NL', 'DE', 'PL', 'RU', 'ع', '中']);
  await expect(page.locator('#lang button[aria-pressed="true"]')).toHaveText('PL');
  expect(await page.locator('#tabs button').allTextContents()).toEqual(['🎵 Muzyka', '📚 Literatura', '🃏 Autorki']);
  expect(await page.locator('#flt button').allTextContents()).toEqual(['wszystko', '🇺🇦 ukraińska', '🌍 światowa', 'rosyjska']);
  await expect(page.locator('#kN')).toHaveText(/^otwarto \d+ z 61$/);
  const music = await grab(); expect(await chrome()).not.toMatch(CYR); expect(await wide()).toBeLessThanOrEqual(0);
  await page.locator('#line .it b').first().click();                                // a work opened for the first time pays, and says so in Polish
  await expect(page.locator('#toast')).toHaveText('+1 🐾 za nową wiedzę');
  await page.locator('#tabs button').nth(1).click();
  const lit = await grab(); expect(await chrome()).not.toMatch(CYR); expect(await wide()).toBeLessThanOrEqual(0);
  expect(await page.locator('.era').allTextContents()).toEqual(expect.arrayContaining(['Starożytność', 'Średniowiecze', 'Renesans', 'XIX wiek', 'XX wiek', 'XXI wiek']));
  const all = music.concat(lit);
  expect(all.length).toBe(61);
  expect(all.filter(x => CYR.test(x.b + x.p)).map(x => x.b)).toEqual([]);            // every title and description has its Polish
  expect(all.map(x => x.b)).toEqual(expect.arrayContaining(['Jezioro łabędzie', 'Szczedryk (Carol of the Bells)', 'Symfonia nr 9 („Oda do radości”)', 'Pieśń lasu', 'Kobziarz', 'Internat']));
  expect(all.every(x => x.a.startsWith('https://pl.wikipedia.org/'))).toBe(true);
  expect(all.map(x => decodeURIComponent(x.a)).filter(a => /[А-Яа-яЇїІіЄєҐґ«»„“”]/.test(a))).toEqual([]);   // the search carries neither the Ukrainian author nor any quotation marks into the Polish wiki
  await page.locator('#tabs button').nth(2).click();                                // the author cards: their buttons are Polish too
  await expect(page.locator('.card .btns button').first()).toHaveText('Otwórz za 3 🐾');
  expect(await chrome()).not.toMatch(CYR); expect(await wide()).toBeLessThanOrEqual(0);
  await openMova(page);
  await page.locator('#lang button', { hasText: 'EN' }).click();                     // against the English: no Polish description is the English one shown for want of a translation
  await page.locator('#tabs button').nth(0).click(); const enM = await grab();
  await page.locator('#tabs button').nth(1).click(); const en = enM.concat(await grab());
  expect(en.length).toBe(61);
  expect(all.filter((x, i) => x.p === en[i].p).map(x => x.b)).toEqual([]);
  expect(errs).toEqual([]);
});

/* ---------- Чарівна школа: після тренування персонаж слухається ---------- */
test('Чарівна школа: зайвий пробіл після десятого стрибка не запускає тренування вдруге — персонаж ходить, мат зараховано раз', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'uk'); } catch (e) {} });
  await page.goto('/shkola.html');
  await page.locator('#go').click();
  await page.evaluate(() => { const H = window.__shkola, S = H.S(), m = H.ITEMS.find(i => i.k === 'mat' && i.tr === 'jump'); H.NPC.find(n => n.id === 'trener').met = true; S.room = 'zal';
    H.ITEMS.forEach(i => { if (i.room === 'zal' && i.k !== 'mat') i.taken = true; });   // beans land at random: one next to the mat would be picked up by the first press instead of the training opening
    S.x = m.x * 40 + 20; S.y = m.y * 40 + 46; S.tgt = null; });
  const st = () => page.evaluate(() => { const H = window.__shkola, S = H.S(); return { x: Math.round(S.x), trains: S.trains, card: getComputedStyle(document.getElementById('train')).display }; });
  await page.keyboard.press(' ');                                                   // space is "act": on the mat it opens the training
  await expect(page.locator('#train')).toBeVisible();
  for (let i = 0; i < 11; i++) { await page.keyboard.press(' '); await page.waitForTimeout(40); }   // ten jumps, and one more press while the card is still closing: space is also the jump key, so mashing it is the natural thing
  await expect(page.locator('#train')).toBeHidden();
  await page.waitForTimeout(500);
  const a = await st(); expect(a.trains).toBe(1);
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await page.keyboard.up('ArrowRight');
  const z = await st(); expect(z.x, 'персонаж іде праворуч').toBeGreaterThan(a.x + 20);
  expect(z.card).toBe('none');
  await page.evaluate(() => { const H = window.__shkola, S = H.S(), m = H.ITEMS.find(i => i.k === 'mat' && i.tr === 'jump'); S.x = m.x * 40 + 20; S.y = m.y * 40 + 46; });
  for (let i = 0; i < 12; i++) { await page.keyboard.press(' '); await page.waitForTimeout(30); }   // back on the finished mat: it says so and counts nothing more
  expect((await st()).trains).toBe(1);
  await expect(page.locator('#train')).toBeHidden();
  expect(errs).toEqual([]);
});

/* ---------- Вавилон, хвиля 3: російська на восьми сторінках ---------- */
test('мови, хвиля 3: Аудіотека, Діджей, Фоторедакція, Тестовий політ, Рада безпеки вайбу, Сцени Променя і Справи говорять російською', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await standInBroker([page]);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'ru'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [file, words] of [['audioteka', ['Слушай чтения и напевы']], ['dj', ['Бесконечный диджей', 'Авто-диджей']], ['fotored', ['Фоторедакция', 'Редактор Вестника ждёт снимки']], ['polit', ['Тестовый полёт', 'Взлетаем']],
    ['radbez', ['Совет безопасности вайба', 'Перерыв на кофе']], ['sceny', ['Сцены Проминя']], ['spravy', ['Умный дофамин', 'Добавить дело']]]) {
    await page.goto('/' + file + '.html'); await page.waitForTimeout(300);
    const body = await page.locator('body').innerText();
    for (const w of words) expect(body, file).toContain(w);
    expect(await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim().toUpperCase() === 'RU' && b.getAttribute('aria-pressed') === 'true').length), file + ': кнопка RU').toBe(1);
    expect(await page.evaluate(() => { const T = window.TX; if (!T) return true; const c = o => typeof o === 'string' ? 1 : Object.keys(o).reduce((a, k) => a + c(o[k]), 0); return c(T.uk) === c(T.ru); }), file + ': усі рядки').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), file + ': не ширшає').toBeLessThanOrEqual(0);
  }
  expect(errs).toEqual([]);
});

test('мови, хвиля 3: Бібліотека говорить російською — інтерфейс і всі твори, а п’ять кнопок мов не розширюють телефон', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'ru'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  const UKR = /[ІіЇїЄєҐґ]/, wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);                 // letters only Ukrainian has: a line left untranslated shows them
  const grab = () => page.evaluate(() => [...document.querySelectorAll('#line .it')].map(d => ({ b: d.querySelector('b').textContent, p: d.querySelector('.more p').textContent, a: d.querySelector('a').href })));
  const chrome = () => page.evaluate(() => ['#h1', '#sub', '#note', '#tabs', '#flt', '#kN'].map(s => document.querySelector(s).textContent).concat([...document.querySelectorAll('.era, .it a, .it button, .card .btns')].map(e => e.textContent)).join(' | '));
  const tab = async i => { await page.locator('#tabs button').nth(i).click(); return grab(); };
  await page.goto('/biblioteka.html');
  await expect(page.locator('#h1')).toHaveText('Библиотека культуры человечества');
  expect(await page.locator('#lang button').allTextContents()).toEqual(['UA', 'EN', 'NL', 'DE', 'PL', 'RU', 'ع', '中']);
  await expect(page.locator('#lang button[aria-pressed="true"]')).toHaveText('RU');
  expect(await page.locator('#tabs button').allTextContents()).toEqual(['🎵 Музыка', '📚 Литература', '🃏 Авторки']);
  expect(await page.locator('#flt button').allTextContents()).toEqual(['всё', '🇺🇦 украинская', '🌍 мировая', 'русская']);
  await expect(page.locator('#kN')).toHaveText(/^открыто \d+ из 61$/);
  expect(await page.locator('#kN').evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).fontSize)), 'лічильник в один рядок').toBeLessThan(1.7);   // five buttons leave it no room beside them: it moves down whole, not broken in two
  const music = await grab(); expect(await chrome()).not.toMatch(UKR); expect(await wide()).toBeLessThanOrEqual(0);
  await page.locator('#line .it b').first().click();
  await expect(page.locator('#toast')).toHaveText('+1 🐾 за новое знание');
  const lit = await tab(1); expect(await chrome()).not.toMatch(UKR); expect(await wide()).toBeLessThanOrEqual(0);
  expect(await page.locator('.era').allTextContents()).toEqual(expect.arrayContaining(['Древность', 'Средневековье', 'Возрождение', 'XIX век', 'XX век', 'XXI век']));
  const all = music.concat(lit);
  expect(all.length).toBe(61);
  expect(all.filter(x => UKR.test(x.b + x.p)).map(x => x.b)).toEqual([]);            // every title and description has its Russian
  expect(all.map(x => x.b)).toEqual(expect.arrayContaining(['«Лебединое озеро»', '«Щедрик»', 'Симфония № 9 («Ода к радости»)', '«Лесная песня»', '«Кобзарь»', '«Интернат»']));
  expect(all.every(x => x.a.startsWith('https://ru.wikipedia.org/'))).toBe(true);
  expect(all.map(x => decodeURIComponent(x.a)).filter(a => /[«»„“”]/.test(a))).toEqual([]);
  await page.locator('#tabs button').nth(2).click();
  await expect(page.locator('.card .btns button').first()).toHaveText('Открыть за 3 🐾');
  expect(await chrome()).not.toMatch(UKR); expect(await wide()).toBeLessThanOrEqual(0);
  for (const other of ['EN', 'UA']) {                                               // neither the English shown for want of a Russian, nor the Ukrainian copied over
    await openMova(page);
    await page.locator('#lang button', { hasText: other }).click();
    const o = (await tab(0)).concat(await tab(1)); expect(o.length).toBe(61);
    expect(all.filter((x, i) => x.p === o[i].p).map(x => x.b), other).toEqual([]);
  }
  expect(errs).toEqual([]);
});

/* ---------- Безкінечний діджей: більше джерел і більше керування ---------- */
const djState = page => page.evaluate(() => VV_DJ.state());
const djLang = async (page, l) => { await page.evaluate(x => { try { localStorage.setItem('lang', x); } catch (e) {} }, l); await page.reload(); };

test('Безкінечний діджей: на кожній деці вісім станцій і свій файл, і кожна з п’яти нових справді звучить', async ({ page }) => {
  test.setTimeout(120000);
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'uk'); } catch (e) {} });
  await page.goto('/dj.html');
  for (const k of ['A', 'B']) expect(await page.locator('#s' + k + ' option').evaluateAll(o => o.map(x => x.value))).toEqual(['sumishi', 'vals', 'son', 'sherbur', 'mertva', 'akvavita', 'zghasannia', 'ledi', 'drazhe', 'soul', 'blysk', 'divy', 'trasa', 'perehavorka', 'file']);
  const names = await page.locator('#sA option').allTextContents();
  for (const [i, re] of [[2, /^92\.3 · Відбій/], [3, /^93\.3 · Шербур/], [4, /^96\.66 · Мертва вода/], [5, /^97\.7 · Аква віта/], [6, /^98\.6 · Згасання/], [7, /^99\.3 · Леді/], [8, /^100\.7 · Драже/], [9, /^101\.1 · Соул/], [10, /^103\.1 · Блиск/], [11, /^104\.5 · Діви/], [12, /^107\.7 · Траса/]]) expect(names[i]).toMatch(re);
  await page.locator('#play').click();
  await page.locator('#xf').evaluate(e => { e.value = '1000'; e.dispatchEvent(new Event('input', { bubbles: true })); });   // the fader fully on deck B: only B reaches its meter
  for (const s of ['son', 'sherbur', 'mertva', 'akvavita', 'zghasannia', 'ledi', 'drazhe', 'soul', 'blysk', 'divy', 'trasa']) {
    await page.locator('#sB').selectOption(s);
    expect((await djState(page)).src.B).toBe(s);
    await expect(page.locator('#iB'), s).toContainText(' · ');                       // the engine reports its section and key: it is writing music
    await expect.poll(() => page.evaluate(() => parseFloat(document.getElementById('mB').style.width) || 0), { timeout: 20000, message: s + ' мовчить' }).toBeGreaterThan(1);
  }
  expect(errs).toEqual([]);
});

test('Безкінечний діджей: еквалайзер кнопками — дотик зрізає смугу деки, другий повертає, і зрізане до старту лишається зрізаним', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'uk'); } catch (e) {} });
  await page.goto('/dj.html');
  const eq = k => page.locator('#d' + k + ' .eq button'), gain = async (k, i) => (await djState(page)).gain[k][i];
  await expect(eq('A')).toHaveCount(3); await expect(eq('B')).toHaveCount(3);
  expect(await eq('A').allTextContents()).toEqual(['низ', 'сер.', 'верх']);
  await eq('A').nth(0).click();                                                     // before Start there is no sound yet: the choice is kept
  await expect(eq('A').nth(0)).toHaveAttribute('aria-pressed', 'true');
  expect((await djState(page)).eq).toEqual({ A: [true, false, false], B: [false, false, false] });
  await page.locator('#play').click();
  await expect.poll(() => gain('A', 0)).toBeLessThan(-20);                           // decibels on the real filter of deck A's lows
  expect(Math.abs(await gain('A', 1)) + Math.abs(await gain('A', 2))).toBeLessThan(.5);
  expect((await djState(page)).gain.B.map(Math.abs).reduce((a, b) => a + b)).toBeLessThan(.5);
  await eq('B').nth(2).click();
  await expect.poll(() => gain('B', 2)).toBeLessThan(-20);
  await eq('A').nth(0).click();
  await expect(eq('A').nth(0)).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => gain('A', 0)).toBeGreaterThan(-1);
  await page.locator('#sB').selectOption('soul');                                    // another station on the deck: the deck's equaliser stays as set
  await expect(eq('B').nth(2)).toHaveAttribute('aria-pressed', 'true');
  expect(await gain('B', 2)).toBeLessThan(-20);
  expect(errs).toEqual([]);
});

test('Безкінечний діджей: автодіджей міняє деки рідко, звично чи часто і так, як обрано — фільтром, обміном басом чи ехом', async ({ page }) => {
  test.setTimeout(90000);
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'uk'); } catch (e) {} });
  await page.goto('/dj.html');
  const pace = page.locator('#pace'), style = page.locator('#style');
  expect(await pace.locator('option').evaluateAll(o => o.map(x => x.value))).toEqual(['rare', 'norm', 'often']);
  expect(await style.locator('option').evaluateAll(o => o.map(x => x.value))).toEqual(['mix', 'filter', 'bass', 'echo']);
  expect([await pace.inputValue(), await style.inputValue()]).toEqual(['norm', 'mix']);
  await page.locator('#play').click();
  let s = await djState(page); expect(s.left).toBeGreaterThan(37); expect(s.left).toBeLessThan(81);
  await pace.selectOption('often'); s = await djState(page); expect(s.left).toBeGreaterThan(13); expect(s.left).toBeLessThan(31);
  await pace.selectOption('rare'); s = await djState(page); expect(s.left).toBeGreaterThan(87); expect(s.left).toBeLessThan(151);
  await pace.selectOption('often'); await style.selectOption('bass');
  await page.locator('#next').click();                                              // not waiting for the hold to run out
  await expect.poll(async () => (await djState(page)).phase).toBe('mix');
  s = await djState(page); expect(s.styleNow).toBe('bass'); expect(s.mixLen).toBeGreaterThanOrEqual(6); expect(s.mixLen).toBeLessThanOrEqual(9);
  await expect(page.locator('#now')).toContainText('обмін басом');
  await expect.poll(async () => { const q = await djState(page); return q.hp.B > 150 && q.hp.A < 40; }, { timeout: 2500 }).toBe(true);   // the deck coming in starts without its lows, the one going out still has them
  await expect.poll(async () => { const q = await djState(page); return q.hp.A > 150 && q.hp.B < 40; }, { timeout: 9000 }).toBe(true);   // past the middle they have traded
  await expect.poll(async () => (await djState(page)).phase, { timeout: 12000 }).toBe('hold');
  expect((await djState(page)).xf).toBeGreaterThan(.95);
  await expect.poll(async () => (await djState(page)).hp.A, { timeout: 4000 }).toBeLessThan(40);   // and the deck that went out has its lows back for next time
  await style.selectOption('echo'); await page.locator('#next').click();
  await expect.poll(async () => (await djState(page)).phase).toBe('mix');
  expect((await djState(page)).styleNow).toBe('echo'); await expect(page.locator('#now')).toContainText('ехо');
  await expect.poll(async () => (await djState(page)).phase, { timeout: 12000 }).toBe('hold');
  await style.selectOption('filter'); await page.locator('#next').click();
  await expect.poll(async () => (await djState(page)).phase).toBe('mix');
  expect((await djState(page)).styleNow).toBe('filter'); await expect(page.locator('#now')).toContainText('фільтр');
  await style.selectOption('mix');
  await expect.poll(async () => (await djState(page)).phase, { timeout: 12000 }).toBe('hold');
  await page.locator('#next').click();
  await expect.poll(async () => (await djState(page)).phase).toBe('mix');
  expect(['filter', 'bass', 'echo']).toContain((await djState(page)).styleNow);     // "all mixed" draws one of the three
  expect(errs).toEqual([]);
});

test('Безкінечний діджей: темп є лише у свого треку, від −8 до +8 %', async ({ page }) => {
  const errs = watch(page);
  await page.addInitScript(() => { try { localStorage.setItem('lang', 'uk'); } catch (e) {} });
  await page.goto('/dj.html');
  await expect(page.locator('#tA')).toBeHidden(); await expect(page.locator('#tB')).toBeHidden();
  const sr = 8000, n = sr, wav = Buffer.alloc(44 + n * 2);                           // one second of a plain tone, made here: no file in the repository
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin(i / sr * 2 * Math.PI * 440) * 12000), 44 + i * 2);
  await page.locator('#fA').setInputFiles({ name: 'мій трек.wav', mimeType: 'audio/wav', buffer: wav });
  await expect(page.locator('#tA')).toBeVisible(); await expect(page.locator('#tB')).toBeHidden();
  await page.setViewportSize({ width: 320, height: 640 });                           // the slider and its label must not push the decks apart on a narrow phone
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'з власним треком сторінка не ширшає').toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => [...document.querySelectorAll('.eq button')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent)), 'підписи смуг уміщаються').toEqual([]);
  const sl = page.locator('#tA input'), set = v => sl.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));
  expect([await sl.getAttribute('min'), await sl.getAttribute('max')]).toEqual(['-8', '8']);
  await set(8);
  expect((await djState(page)).rate.A).toBeCloseTo(1.08, 5);                         // the rate of the real audio element
  await expect(page.locator('#tA')).toContainText('+8 %');
  await page.locator('#play').click();
  expect((await djState(page)).rate.A).toBeCloseTo(1.08, 5);
  await set(-8);
  expect((await djState(page)).rate.A).toBeCloseTo(.92, 5);
  await expect(page.locator('#tA')).toContainText('−8 %');
  await page.locator('#sA').selectOption('vals');                                    // a station plays at its own tempo: no slider for it
  await expect(page.locator('#tA')).toBeHidden();
  expect(errs).toEqual([]);
});

test('Безкінечний діджей: нові станції, еквалайзер і перемикачі підписані всіма шістьма мовами, і на вузькому телефоні сторінка не ширшає', async ({ page }) => {
  const errs = watch(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/dj.html');
  const own = {};
  for (const l of ['uk', 'en', 'nl', 'de', 'pl', 'ru']) {
    await djLang(page, l);
    const t = await page.evaluate(() => ({ src: [...document.querySelectorAll('#sA option')].map(o => o.textContent), eq: [...document.querySelectorAll('#dA .eq button')].map(b => b.textContent),
      opts: [...document.querySelectorAll('#pace option, #style option, label[for=pace], label[for=style], #next')].map(e => e.textContent), aria: document.querySelector('#dA .eq').getAttribute('aria-label') || '', wide: document.documentElement.scrollWidth - innerWidth }));
    const all = [...t.src, ...t.eq, ...t.opts, t.aria];
    expect(t.src.length, l).toBe(10); expect(t.eq.length, l).toBe(3); expect(t.opts.length, l).toBe(10);
    expect(all.filter(x => !x.trim()), l).toEqual([]);
    if (l !== 'uk' && l !== 'ru') expect(all.filter(x => /[а-яіїєґ]/i.test(x)), l).toEqual([]);            // nothing left in Ukrainian
    if (l === 'ru') expect(all.filter(x => /[іїєґ]/i.test(x)), l).toEqual([]);
    expect(t.wide, l + ': не ширшає').toBeLessThanOrEqual(0);
    own[l] = JSON.stringify(t.opts);
  }
  expect(new Set(Object.values(own)).size).toBe(6);                                  // each language has its own words for the switches
  expect(errs).toEqual([]);
});

/* ---------- Рядок, що біжить: більше фраз, і «вайбкет» із «вайбкотом» не поруч ---------- */
test('рядок, що біжить: шістнадцять фраз, «вайбкет» і «вайбкіт» стоять по різні боки кола, і біжить він не швидше, ніж досі', async ({ page }) => {
  const errs = watch(page);
  await lang(page, 'uk'); await page.goto('/index.html');
  const r = await page.evaluate(() => { const box = document.querySelector('.marq > div'), sp = [...box.querySelectorAll('span')].map(s => s.textContent.trim()), half = sp.length / 2;
    return { n: sp.length, seam: sp.slice(0, half).join('|') === sp.slice(half).join('|'), one: sp.slice(0, half), birds: box.querySelectorAll('svg').length, speed: box.scrollWidth / 2 / parseFloat(getComputedStyle(box).animationDuration) }; });
  expect(r.n).toBe(32); expect(r.birds).toBe(32);
  expect(r.seam, 'друга половина повторює першу: шов кола не видно').toBe(true);
  expect(new Set(r.one).size).toBe(16);
  const at = w => r.one.findIndex(t => t.startsWith(w)), around = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 16 - d); };   // how many phrases apart, going round the loop
  const ket = at('вайбкет '), kit = at('вайбкіт '), min = at('мінвайбвет ');
  expect([ket, kit, min].every(i => i >= 0)).toBe(true);
  expect(around(ket, kit), 'назва станції й девіз із котом').toBe(8);                 // a loop of sixteen allows no more
  expect(around(min, ket)).toBeGreaterThanOrEqual(4); expect(around(min, kit)).toBeGreaterThanOrEqual(4);
  for (const t of ['кава три в одному', 'вікно №4', 'кіт ліг на рапорт', 'відпустка обіцяна законом', 'новини тільки хороші', 'шикування скасовано', 'мівіна є', 'трактор мовчить']) expect(r.one.some(x => x.startsWith(t)), t).toBe(true);
  expect(r.speed, 'пікселів за секунду: було 77').toBeGreaterThan(70); expect(r.speed).toBeLessThan(80);
  expect(errs).toEqual([]);
});

test('рядок, що біжить: кожна з шістнадцяти фраз перекладена всіма мовами головної', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/index.html');
  const read = () => page.evaluate(() => { const sp = [...document.querySelectorAll('.marq > div span')].map(s => s.textContent.trim()); return sp.slice(0, sp.length / 2); });
  const speak = async l => { await page.evaluate(x => { localStorage.setItem('lang', x); }, l); await page.reload(); };   // not an init script: that one would put its language back on every reload
  await speak('uk');
  const uk = await read(); expect(uk.length).toBe(16); expect(uk[0]).toBe('вайбкет літо, осінь, зима і ще раз зима');
  for (const l of ['en', 'nl', 'pl', 'ar', 'zh', 'ru', 'de']) {
    await speak(l);
    await expect.poll(async () => (await read())[0], { message: l }).not.toBe(uk[0]);
    const got = await read(); expect(got.length, l).toBe(16);
    expect(got.filter((t, i) => t === uk[i]), l + ': лишились українською').toEqual([]);
    if (l !== 'ru') expect(got.filter(t => /[а-яіїєґ]/i.test(t)), l).toEqual([]);
    else expect(got.filter(t => /[іїєґ]/i.test(t)), l).toEqual([]);
  }
});

/* ---------- Вавилон, хвиля 4: арабська й китайська на восьми сторінках, нідерландська в Бібліотеці ---------- */
test('мови, хвиля 4: сім сторінок говорять арабською й китайською, і арабська йде справа наліво', async ({ page }) => {
  test.setTimeout(150000);
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await standInBroker([page]);
  await page.setViewportSize({ width: 320, height: 640 });
  const WANT = { ar: ['ع', 'rtl', { audioteka: ['المكتبة الصوتية', 'استمع'], dj: ['الدي جي اللانهائي', 'دي جي تلقائي'], fotored: ['قسم الصور', 'محرّر النشرة ينتظر الصور'], polit: ['رحلة تجريبية', 'نقلع'], radbez: ['مجلس أمن الفايب', 'استراحة قهوة'], sceny: ['مشاهد برومين'], spravy: ['دوبامين ذكي', 'أضف مهمة'] }],
    zh: ['中', 'ltr', { audioteka: ['有声库', '收听'], dj: ['无尽的 DJ', '自动 DJ'], fotored: ['图片编辑部', '公报编辑在等照片'], polit: ['试飞', '起飞'], radbez: ['氛围安全理事会', '咖啡休息'], sceny: ['Promin 场景'], spravy: ['聪明的多巴胺', '添加家务'] }] };
  await page.goto('/spravy.html');
  for (const [l, [label, dir, pages]] of Object.entries(WANT)) {
    await page.evaluate(x => { localStorage.setItem('lang', x); }, l);
    for (const [file, words] of Object.entries(pages)) {
      await page.goto('/' + file + '.html'); await page.waitForTimeout(300);
      const at = file + ' ' + l, body = await page.locator('body').innerText();
      for (const w of words) expect(body, at).toContain(w);
      expect(await page.evaluate(x => [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === x && b.getAttribute('aria-pressed') === 'true').length, label), at + ': кнопка мови').toBe(1);
      expect(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir || 'ltr']), at + ': мова й напрям').toEqual([l, dir]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at + ': не ширшає').toBeLessThanOrEqual(0);
    }
  }
  await page.evaluate(() => { localStorage.setItem('lang', 'uk'); }); await page.goto('/dj.html');           // back to a left-to-right language: the direction goes back too
  expect(await page.evaluate(() => document.documentElement.dir || 'ltr')).toBe('ltr');
  expect(errs).toEqual([]);
});

test('мови, хвиля 4: Бібліотека говорить нідерландською, арабською й китайською — інтерфейс і всі твори, вісім кнопок мов не розширюють телефон', async ({ page }) => {
  test.setTimeout(150000);
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.setViewportSize({ width: 320, height: 640 });
  const CYR = /[А-Яа-яЇїІіЄєҐґ]/, wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const grab = () => page.evaluate(() => [...document.querySelectorAll('#line .it')].map(d => ({ b: d.querySelector('b').textContent, p: d.querySelector('.more p').textContent, a: d.querySelector('a').href })));
  const chrome = () => page.evaluate(() => ['#h1', '#sub', '#note', '#tabs', '#flt', '#kN'].map(s => document.querySelector(s).textContent).concat([...document.querySelectorAll('.era, .it a, .it button, .card .btns')].map(e => e.textContent)).join(' | '));
  const tab = async i => { await page.locator('#tabs button').nth(i).click(); return grab(); };
  const WANT = {
    nl: { btn: 'NL', dir: 'ltr', h1: 'Bibliotheek van de menselijke cultuur', tabs: ['🎵 Muziek', '📚 Literatuur', '🃏 Schrijfsters'], flt: ['alles', '🇺🇦 Oekraïens', '🌍 wereld', 'Russisch'], k: /^\d+ van 61 geopend$/, toast: '+1 🐾 voor nieuwe kennis', open: 'Openen voor 3 🐾',
      eras: ['Oudheid', 'Middeleeuwen', 'Renaissance', '19e eeuw', '20e eeuw', '21e eeuw'], titles: ['Het Zwanenmeer', 'Kobzar', 'Het boslied', 'Het internaat'] },
    ar: { btn: 'ع', dir: 'rtl', h1: 'مكتبة الثقافة الإنسانية', tabs: ['🎵 الموسيقى', '📚 الأدب', '🃏 الكاتبات'], flt: ['الكل', '🇺🇦 الأوكرانية', '🌍 العالمية', 'الروسية'], k: /^فُتح \d+ من 61$/, toast: '+1 🐾 لمعرفة جديدة', open: 'افتح مقابل 3 🐾',
      eras: ['العصور القديمة', 'العصور الوسطى', 'عصر النهضة', 'القرن 19', 'القرن 20', 'القرن 21'], titles: ['«بحيرة البجع»', '«كوبزار»', '«أغنية الغابة»', '«المدرسة الداخلية»'] },
    zh: { btn: '中', dir: 'ltr', h1: '人类文化图书馆', tabs: ['🎵 音乐', '📚 文学', '🃏 女作家'], flt: ['全部', '🇺🇦 乌克兰', '🌍 世界', '俄罗斯'], k: /^已打开 \d+ \/ 61$/, toast: '+1 🐾 奖励新知识', open: '花 3 🐾 打开',
      eras: ['古代', '中世纪', '文艺复兴', '19 世纪', '20 世纪', '21 世纪'], titles: ['《天鹅湖》', '《科布扎尔》', '《森林之歌》', '《寄宿学校》'] } };
  await page.goto('/biblioteka.html');
  expect(await page.locator('#lang button').allTextContents()).toEqual(['UA', 'EN', 'NL', 'DE', 'PL', 'RU', 'ع', '中']);
  for (const [l, W] of Object.entries(WANT)) {
    await page.evaluate(x => { localStorage.clear(); localStorage.setItem('lang', x); }, l); await page.reload();
    await expect(page.locator('#h1'), l).toHaveText(W.h1);
    await expect(page.locator('#lang button[aria-pressed="true"]')).toHaveText(W.btn);
    expect(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir || 'ltr']), l).toEqual([l, W.dir]);
    expect(await page.locator('#tabs button').allTextContents(), l).toEqual(W.tabs);
    expect(await page.locator('#flt button').allTextContents(), l).toEqual(W.flt);
    await expect(page.locator('#kN'), l).toHaveText(W.k);
    expect(await page.locator('#kN').evaluate(e => e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).fontSize)), l + ': лічильник в один рядок').toBeLessThan(1.7);
    const music = await grab(); expect(await chrome(), l).not.toMatch(CYR); expect(await wide(), l).toBeLessThanOrEqual(0);
    await page.locator('#line .it b').first().click();
    await expect(page.locator('#toast'), l).toHaveText(W.toast);
    const all = music.concat(await tab(1)); expect(await chrome(), l).not.toMatch(CYR); expect(await wide(), l).toBeLessThanOrEqual(0);
    expect(await page.locator('.era').allTextContents(), l).toEqual(expect.arrayContaining(W.eras));
    expect(all.length, l).toBe(61);
    expect(all.filter(x => CYR.test(x.b + x.p)).map(x => x.b), l + ': лишились кирилицею').toEqual([]);
    expect(all.map(x => x.b), l).toEqual(expect.arrayContaining(W.titles));
    expect(all.every(x => x.a.startsWith('https://' + l + '.wikipedia.org/')), l).toBe(true);
    expect(all.map(x => decodeURIComponent(x.a)).filter(a => /[«»„“”‘’《》]/.test(a)), l + ': лапки в пошуку').toEqual([]);
    await page.locator('#tabs button').nth(2).click();
    await expect(page.locator('.card .btns button').first(), l).toHaveText(W.open);
    expect(await chrome(), l).not.toMatch(CYR); expect(await wide(), l).toBeLessThanOrEqual(0);
    await openMova(page);
    await page.locator('#lang button', { hasText: 'EN' }).click();                    // no description is the English one shown for want of a translation
    const en = (await tab(0)).concat(await tab(1)); expect(en.length).toBe(61);
    expect(all.filter((x, i) => x.p === en[i].p).map(x => x.b), l + ': опис англійський').toEqual([]);
  }
  expect(errs).toEqual([]);
});

/* ---------- Вавилон, хвиля 5: сторінки, написані українською просто в розмітці (vendor/vavylon.js) ---------- */
const W5_ALL = ['en', 'nl', 'de', 'pl', 'ru', 'ar', 'zh'];
/* what is still Ukrainian on the page: text nodes, spoken attributes and the title; for Russian, the letters only Ukrainian has */
const w5Left = (page, l, skip) => page.evaluate(([l, skip]) => { const bad = l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яЇїІіЄєҐґ]/, out = [], OUT = '[data-noi18n], script, style, noscript' + (skip ? ', ' + skip : '');
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest(OUT)) continue; if (bad.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 70)); }
  for (const e of document.querySelectorAll('[aria-label],[aria-valuetext],[title],[placeholder],[alt]')) { if (e.closest(OUT)) continue; for (const a of ['aria-label', 'aria-valuetext', 'title', 'placeholder', 'alt']) { const v = e.getAttribute(a); if (v && bad.test(v)) out.push(a + '=' + v.slice(0, 70)); } }
  if (bad.test(document.title)) out.push('title=' + document.title); return [...new Set(out)]; }, [l, skip || '']);
/* per page: a heading to pin, its Ukrainian and English, what to press so the scripts write their texts too, and where the way back points in Arabic (to the right);
   menu: the languages are one drop-down list instead of eight buttons — the kaleidoscope keeps every touch target at 44 px and fits one screen */
const w5Spy = page => page.evaluate(() => { window.__ft = []; window.__sh = null; const f = CanvasRenderingContext2D.prototype.fillText;
  if (!f.__spy) { const g = function (t, x) { window.__ft.push({ t: String(t), x, al: this.textAlign, dir: this.direction, w: this.canvas.width, mw: this.measureText(String(t)).width }); return f.apply(this, arguments); }; g.__spy = 1; CanvasRenderingContext2D.prototype.fillText = g; }
  navigator.canShare = () => true; navigator.share = d => { window.__sh = d; return Promise.resolve(); }; });
const w5NoCam = page => page.addInitScript(() => { try { Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new Error('no camera')) }, configurable: true }); } catch (e) {} });
const W5 = {
  shi: { h: '.logo', uk: '🤝 ШІ-перемовини', en: '🤝 AI talks', skip: '.m .t, .m .x', back: () => getComputedStyle(document.querySelector('.top a')).transform.startsWith('matrix(-1') ? '→' : '←', act: async page => { await page.waitForTimeout(400); } },
  kaleidoskop: { h: 'h1', uk: 'Калейдоскоп', en: 'Kaleidoscope', menu: true, back: () => document.getElementById('back').textContent.trim()[0], act: async page => { for (let i = 0; i < 14; i++) await page.locator('#pads button').nth(i % 8).click(); await page.locator('#disc').click(); await page.locator('#necro').click(); await page.locator('#more').click(); await page.waitForTimeout(150); } },
  dudka: { h: '#ih', uk: 'Курити цифрову дудку', en: 'Smoking the digital pipe', back: () => document.getElementById('back').textContent.trim()[0], act: async page => { if (await page.locator('#intro').isVisible()) { await page.locator('#go').click(); await page.waitForTimeout(400); if (await page.locator('#intro').isVisible()) await page.locator('#nomic').click(); }
      await page.locator('#blow').dispatchEvent('pointerdown'); await page.waitForTimeout(250); await page.locator('#blow').dispatchEvent('pointerup'); await page.waitForTimeout(150); } },
  /* the coupon: every drink, the barista's screen, and what leaves the page — the saved picture and the shared text */
  kava: { h: 'h1', uk: 'Талон на безкоштовну каву', en: 'A coupon for a free coffee', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { await page.fill('#who', 'Олена'); for (const v of ['ESP', 'AMR', 'LAT', 'FLW', '3V1', 'TEA', 'CAP']) { await page.selectOption('#what', v); await page.locator('#showb').click(); await page.locator('#close').click(); }
      await page.fill('#who', ''); await page.locator('#showb').click(); await page.locator('#close').click(); await page.locator('#new').click(); },
    more: async (page, l) => { const UA = /МІНВАЙБВЕТ|Мінвайбвет|світі|українц|Пригостиш|безкоштовну/;      // words only Ukrainian has: «Талон» is Russian too
      await page.evaluate(() => { window.__ft = []; window.__sh = null; const f = CanvasRenderingContext2D.prototype.fillText; if (!f.__spy) { const g = function (t, x) { window.__ft.push({ t: String(t), x, dir: this.direction, w: this.canvas.width, mw: this.measureText(String(t)).width }); return f.apply(this, arguments); }; g.__spy = 1; CanvasRenderingContext2D.prototype.fillText = g; }
        navigator.canShare = () => false; navigator.share = d => { window.__sh = d; return Promise.resolve(); }; });
      await page.locator('#share').click(); await page.waitForFunction(() => window.__sh && window.__ft.length > 5);
      const r = await page.evaluate(() => ({ ft: window.__ft.filter(x => x.w === 900), sh: window.__sh })), out = [];
      for (const x of r.ft) { if (UA.test(x.t)) out.push('на картинці: ' + x.t.slice(0, 40)); if (x.mw > 722) out.push('рядок ширший за талон: ' + Math.round(x.mw) + ' ' + x.t.slice(0, 24)); if (l === 'ar' && /[\u0600-\u06FF]/.test(x.t) && !(x.dir === 'rtl' && x.x > 450)) out.push('арабський рядок не від правого краю: ' + x.t.slice(0, 30) + ' ' + x.dir + ' ' + x.x); }
      if (UA.test(r.sh.title + ' ' + r.sh.text)) out.push('поділитися: ' + r.sh.title + ' | ' + r.sh.text);
      const g = await page.evaluate(() => { const q = document.querySelector('.stamp').getBoundingClientRect(); return { stamp: (q.left + q.right) / 2 > innerWidth / 2 ? 'right' : 'left', barista: getComputedStyle(document.getElementById('tbarista')).direction }; });
      if (g.stamp !== (l === 'ar' ? 'left' : 'right')) out.push('печатка з того боку, звідки починається текст'); if (g.barista !== 'ltr') out.push('рядок для баристи не зліва направо'); return out; } },
  /* the two conductors: no camera in the test, so both fall back to the pointer and say so */
  dyryhent: { h: '#intro h1', uk: 'Безкінечний диригент', en: 'Endless Conductor', fresh: true, back: () => document.getElementById('back').textContent.trim()[0], init: w5NoCam,
    act: async page => { await page.locator('#start').click(); await page.waitForTimeout(250); for (const id of ['#key', '#mode', '#arp', '#auto']) await page.locator(id).click(); },
    more: async (page, l) => { const out = await page.evaluate(() => [...document.querySelectorAll('#forms button')].filter(b => { b.scrollIntoView({ inline: 'center', block: 'nearest' }); const q = b.getBoundingClientRect(); return !(q.width && q.left >= 0 && q.right <= innerWidth); }).map(b => 'кнопка форми руки за краєм: ' + b.textContent));
      if (l !== 'en') return out; await page.waitForTimeout(3600); return out.concat((await page.locator('#msg').isVisible()) ? ['повідомлення про камеру не сховалося: ' + await page.locator('#msg').textContent()] : []); } },
  maestro: { h: '#intro h1', uk: 'Маестро', en: 'Maestro', fresh: true, back: () => document.getElementById('back').textContent.trim()[0], init: w5NoCam,
    act: async (page, l) => { await page.evaluate(() => { window.__ft = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t) { if (window.__ft.length < 400) window.__ft.push(String(t)); return f.apply(this, arguments); }; });
      await page.locator('#startc').click(); await page.waitForTimeout(250);
      for (let i = 0; i < (l === 'en' ? 66 : 6); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(25); }      // the whole Ode once, in English: the applause screen has texts of its own
      if (l === 'en') await page.locator('#bravo').waitFor({ state: 'visible', timeout: 9000 }).catch(() => {}); else await page.waitForTimeout(200); },
    more: async (page, l) => { const want = { en: 'Violas', nl: 'Altviolen', de: 'Bratschen', pl: 'Altówki', ru: 'Альты', ar: 'الفيولات', zh: '中提琴' }[l], ft = await page.evaluate(() => window.__ft), out = [];
      if (!ft.includes(want)) out.push('оркестр на полотні без «' + want + '»: ' + [...new Set(ft)].slice(0, 9).join(', ')); if (ft.includes('Альти')) out.push('на полотні лишилися «Альти»');
      if (l === 'en' && !(await page.locator('#bravo').isVisible())) out.push('твір не дограно'); return out; } },
  /* the certificate: the paper itself is drawn in the reader's language, fits its frame, is laid out from the right in Arabic, and is drawn anew when the language changes */
  dovidka: { h: 'h1', uk: 'Довідка з першого разу', en: 'A certificate on the first try', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { await page.fill('#who', 'Олена'); await page.selectOption('#what', { index: 3 }); await page.selectOption('#where', { index: 1 }); await w5Spy(page);
      await page.locator('#go').click(); await page.locator('#out.on').waitFor(); await page.waitForTimeout(100); },
    more: async (page, l) => { const UA = /ДОВІДКА|Видана|вікна|ВІКНО|Мінвайбвет|МІНІСТЕРСТВО|ПЕРШОГО|довідк|Отримав/, out = [];
      await page.locator('#share').click(); await page.waitForFunction(() => window.__sh);
      const r = await page.evaluate(() => ({ ft: window.__ft.filter(x => x.w === 1200), sh: window.__sh }));
      if (r.ft.length < 12) out.push('довідку не намальовано');
      for (const x of r.ft) { if (UA.test(x.t)) out.push('на довідці: ' + x.t.slice(0, 40)); if (x.mw > 1101) out.push('рядок ширший за довідку: ' + Math.round(x.mw) + ' ' + x.t.slice(0, 24));
        if (l === 'ar' && /[\u0600-\u06FF]/.test(x.t) && x.al !== 'center' && !(x.al === 'right' && x.x > 600)) out.push('арабський рядок не від правого краю: ' + x.t.slice(0, 30)); }
      if (UA.test(r.sh.title + ' ' + r.sh.text)) out.push('поділитися: ' + r.sh.title + ' | ' + r.sh.text); return out; },
    after: page => page.evaluate(() => { const t = window.__ft.filter(x => x.w === 1200).map(x => x.t); return t.lastIndexOf('CERTIFICATE') > t.lastIndexOf('证明') ? [] : ['після перемикання на англійську довідка лишилась попередньою мовою']; }) },
  /* the award: both styles of the A4 sheet in the reader's language, the default name too; the lines of the nomination fit their box */
  merch: { h: 'h1', uk: 'Грамота в рамці', en: 'A framed certificate', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { await w5Spy(page); await page.locator('#sty button').nth(1).click(); await page.locator('#sty button').nth(0).click(); await page.locator('#noms button').nth(1).click(); await page.locator('#noms button').nth(9).click();
      await page.locator('#dl').click(); await page.locator('.toast').waitFor(); },
    more: async (page, l) => { const UA = /НАГОРОДЖУЄТЬСЯ|нагороджується|Мінвайбвет|МІНВАЙБВЕТ|МІНІСТЕРСТВО|ЗАСВІДЧЕНО|Хтось|Київ|вайбу|січня|лютого|березня|квітня|травня|червня|липня|серпня|вересня|жовтня|листопада|грудня|Андрійко|^[ІЇЄҐ]$/, out = [];
      await page.locator('#share').click(); await page.waitForFunction(() => window.__sh);
      const r = await page.evaluate(() => ({ ft: window.__ft.filter(x => x.w === 3508), sh: window.__sh, nm: document.getElementById('nm').value }));
      if (r.ft.length < 60) out.push('грамоту не намальовано');
      for (const x of r.ft) { if (UA.test(x.t)) out.push('на грамоті: ' + x.t.slice(0, 40)); if (x.mw > 3160) out.push('рядок ширший за грамоту: ' + Math.round(x.mw) + ' ' + x.t.slice(0, 24)); }
      if (l !== 'ru' && /[А-Яа-яІіЇїЄєҐґ]/.test(r.nm)) out.push('ім’я за замовчуванням лишилось кирилицею: ' + r.nm);
      if (UA.test(r.sh.title + ' ' + r.sh.text)) out.push('поділитися: ' + r.sh.title + ' | ' + r.sh.text); return out; },
    after: page => page.evaluate(() => { const t = window.__ft.filter(x => x.w === 3508).map(x => x.t); return t.lastIndexOf('CERTIFICATE') > t.lastIndexOf('奖状') ? [] : ['після перемикання на англійську грамота лишилась попередньою мовою']; }) },
  /* the quiet room: every tool is pressed — the counter in each of its plural forms, the wave, the four states, the lists — and the question before erasing is asked in the reader's language too */
  vidnovlennia: { h: 'h1', uk: 'Відновлення від залежності', en: 'Recovery from addiction', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { await page.fill('#what', 'alcohol'); await page.fill('#perday', '200'); await page.fill('#hrs', '3');
      for (const n of [1, 3, 400]) { await page.fill('#since', await page.evaluate(n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), n)); await page.waitForTimeout(30); }
      await page.locator('#restart').click(); await page.locator('#surf').click(); await page.waitForTimeout(1100); await page.locator('#surfStop').click();
      for (const b of await page.locator('#halt button').all()) await b.click();
      if (!(await page.locator('#pplL li').count())) { await page.fill('#planI', 'tea'); await page.locator('#planA').click(); await page.fill('#pplN', 'Friend'); await page.fill('#pplT', '+380501112233'); await page.locator('#pplA').click(); } },
    more: async (page, l) => { await page.evaluate(() => { window.__cf = ''; window.confirm = m => { window.__cf = m; return false; }; }); await page.locator('#wipe').click();
      const cf = await page.evaluate(() => window.__cf), out = !cf || /Стерти|розділу|пристрої/.test(cf) ? ['питання перед стиранням: ' + cf] : [];
      const tel = await page.evaluate(() => [...document.querySelectorAll('.call b')].map(b => { const st = getComputedStyle(b), q = b.getBoundingClientRect(); return st.direction + ' ' + Math.round(q.height / parseFloat(st.lineHeight || 22)); }));
      if (tel.some(t => !t.startsWith('ltr'))) out.push('телефонний номер не зліва направо: ' + tel.join(', ')); return out; } },
  /* a wish for one of ours: the example cards, the ages in the right grammatical form (Ukrainian included), the note that the mailbox is not open yet */
  mriya: { h: 'h1', uk: 'Мрія для свого', en: 'A wish for one of ours', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { await page.locator('.card .go').first().click(); await page.locator('.toast').waitFor(); await page.locator('#mine').click(); },
    more: async (page, l) => { const want = { en: ['34 years old', '27 years old', '41 years old'], pl: ['34 lata', '27 lat', '41 lat'], ru: ['34 года', '27 лет', '41 год'] }[l], got = await page.locator('.age').allTextContents();
      return want && String(got) !== String(want) ? ['вік на картках: ' + got.join(', ')] : []; },
    ukAfter: async page => { const got = await page.locator('.age').allTextContents(); return String(got) === String(['34 роки', '27 років', '41 рік']) ? [] : ['вік українською: ' + got.join(', ')]; } },
  /* the lost-child trainer: the whole path, a boy in one language and a girl in the next; what Hedgehog says aloud is in the reader's language and is handed to a voice of that language */
  zahubyvsia: { h: '#s0 h1', uk: 'Ой, а де мама?', en: 'Oh, where is Mum?', back: () => document.getElementById('back').textContent.trim()[0],
    init: page => page.addInitScript(() => { window.__sp = []; try { speechSynthesis.speak = u => { window.__sp.push([u.lang, u.text]); }; speechSynthesis.cancel = () => {}; } catch (e) {} }),
    act: async (page, l) => { await page.locator(`[data-g="${'en,de,ru,zh'.includes(l) ? 'm' : 'f'}"]`).click();
      for (let q = 0; q < 3; q++) { const sec = page.locator('.scene.on'); await sec.locator('.ch[data-ok="0"]').first().click(); await sec.locator('.ch[data-ok="1"]').first().click(); await sec.locator('.next').click(); }
      await page.fill('#nm', 'Lina'); for (const b of await page.locator('.scene.on [data-say]').all()) await b.click(); await page.fill('#nm', ''); await page.locator('.scene.on [data-say]').last().click(); await page.locator('#n4').click();
      if (await page.locator('#pset').isVisible()) { await page.fill('#pnum', '0501112233'); await page.locator('#psave').click(); }
      await page.locator('#pad button', { hasText: '1' }).click(); await page.locator('#pad button', { hasText: '✓' }).click(); await page.locator('#pad button', { hasText: '⌫' }).click();
      for (const d of '0501112233') await page.locator('#pad button', { hasText: d }).first().click(); await page.locator('#pad button', { hasText: '✓' }).click(); await page.locator('#n5').click();
      const sec = page.locator('.scene.on'); await sec.locator('.ch[data-ok="0"]').first().click(); await sec.locator('.ch[data-ok="1"]').first().click(); await sec.locator('.next').click(); await page.waitForTimeout(150); },
    more: async (page, l) => { const sp = await page.evaluate(() => window.__sp), out = [], bad = l === 'ru' ? /[ІіЇїЄєҐґ]/ : /[А-Яа-яІіЇїЄєҐґ]/;
      if (sp.length < 12) out.push('Їжачок майже нічого не сказав: ' + sp.length);
      for (const [lang, text] of sp) { if (!lang.toLowerCase().startsWith(l)) out.push('голос не тієї мови: ' + lang); if (bad.test(text.replace(/Lina/g, ''))) out.push('сказано українською: ' + text.slice(0, 50)); }
      return [...new Set(out)].slice(0, 6); },
    /* the language changed on the spot: the very next phrase Hedgehog says is in it, and back in Ukrainian it is the Ukrainian phrase with a Ukrainian voice */
    after: async page => { const sp = await page.evaluate(() => { window.__sp = []; document.querySelector('[data-say="w1"]').click(); return window.__sp; });
      return JSON.stringify(sp) === JSON.stringify([['en-GB', "Excuse me, please, I'm lost."]]) ? [] : ['після перемикання на англійську Їжачок каже: ' + JSON.stringify(sp)]; },
    ukAfter: async page => { const sp = await page.evaluate(() => { window.__sp = []; document.querySelector('[data-say="w3"]').click(); return window.__sp; });
      return JSON.stringify(sp) === JSON.stringify([['uk-UA', "Мене звати… (скажи своє ім'я) Я загубився."]]) ? [] : ['українською Їжачок каже: ' + JSON.stringify(sp)]; } },
  /* money without panic: every situation chip, each verdict of the month's map, the cushion and the loan; the question before erasing too */
  finansy: { h: 'h1', uk: 'Базова фінграмотність для своїх', en: 'Money basics for our own', back: () => document.getElementById('back').textContent.trim()[0],
    act: async page => { const off = page.locator('#sit button[aria-pressed="false"]'); while (await off.count()) await off.first().click();
      const set = async o => { for (const id in o) await page.fill('#' + id, String(o[id])); };
      await set({ inc: '', must: '', dpay: '', fun: '', sav: '' }); await set({ inc: 20000, must: 15000, dpay: 5000, fun: 5000, sav: 0 }); await set({ must: 5000, dpay: 9000, fun: 1000, sav: 1000 });
      await set({ must: 14000, dpay: 2000, fun: 3500, sav: 0 }); await set({ must: 9000, fun: 3000, sav: 3000, cush: 1000, cm: 6 }); await set({ cush: 900000 }); await set({ cush: 0, lAmt: 10000, lPay: 1200, lN: 12 }); },
    more: async (page, l) => { await page.evaluate(() => { window.__cf = ''; window.confirm = m => { window.__cf = m; return false; }; }); await page.locator('#wipe').click();
      const cf = await page.evaluate(() => window.__cf), out = !cf || /Стерти|розділу|пристрої/.test(cf) ? ['питання перед стиранням: ' + cf] : [];
      const sum = await page.locator('#cTarget').textContent(), want = { en: '54,000', nl: '54.000', de: '54.000', ar: '54,000', zh: '54,000' }[l];   // six months of 9000: thousands are grouped the way this language groups them
      if (want && sum !== want) out.push('число не за мовою: ' + sum); return out; },
    after: async page => { const t = await page.locator('#lTot').textContent(); return t === '14,400' ? [] : ['після перемикання на англійську сума лишилась як була: ' + t]; },
    ukAfter: async page => { const t = await page.locator('#lTot').textContent(); return /^14\s400$/.test(t) ? [] : ['українською сума: ' + t]; } },
};
for (const [file, P] of Object.entries(W5)) test('Вавилон, хвиля 5: ' + file + ' говорить усіма вісьмома мовами, і мова міняється на місці', async ({ page }) => {
  test.setTimeout(150000);
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await standInBroker([page]);
  await page.setViewportSize({ width: 320, height: 640 });
  if (P.init) await P.init(page);
  const LAB = c => ({ ar: 'ع', zh: '中' }[c] || c.toUpperCase());
  const mova = P.menu ? { labels: () => page.locator('select.vv-mova option').allTextContents(), now: () => page.locator('select.vv-mova').evaluate(s => s.options[s.selectedIndex].textContent), pick: c => page.selectOption('select.vv-mova', c),
      shape: () => page.locator('select.vv-mova').evaluate(s => { const q = s.getBoundingClientRect(); return q.width >= 44 && q.height >= 44 ? 0 : 1; }) }
    : { labels: () => page.locator('.vv-mova button').allTextContents(), now: () => page.locator('.vv-mova button[aria-pressed="true"]').textContent(), pick: async c => { await openMova(page); await page.locator('.vv-mova button', { hasText: LAB(c) }).click(); },
      shape: async () => { await openMova(page); const r = await page.evaluate(() => { const b = [...document.querySelectorAll('.vv-mova button')].map(x => x.getBoundingClientRect()), s = document.querySelector('.vvl-s').getBoundingClientRect();
        return new Set(b.map(q => Math.round(q.top))).size <= 2 && b.every(q => q.height >= 40) && s.left >= 0 && s.right <= innerWidth ? 0 : 1; }); await page.keyboard.press('Escape'); return r; } };
  await page.goto('/' + file + '.html');
  for (const l of W5_ALL) {
    await page.evaluate(x => { localStorage.setItem('lang', x); }, l); await page.reload();
    await P.act(page, l);
    expect(await w5Left(page, l, P.skip), file + ' ' + l + ': лишилось українською').toEqual([]);
    if (P.more) expect(await P.more(page, l), file + ' ' + l).toEqual([]);
    expect(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir]), file + ' ' + l).toEqual([l, l === 'ar' ? 'rtl' : 'ltr']);
    expect(await mova.labels(), file).toEqual(['UA', 'EN', 'NL', 'DE', 'PL', 'RU', 'ع', '中']);
    expect(await mova.now(), file + ' ' + l + ': позначено обрану мову').toBe(LAB(l));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), file + ' ' + l + ': не ширшає').toBeLessThanOrEqual(0);
    expect(await mova.shape(), file + ' ' + l + (P.menu ? ': список мов не менший за 44 px' : ': кнопки мов в аркуші за глобусом, два рядки по 40 px')).toBe(0);
    expect(await page.evaluate(P.back), file + ' ' + l + ': куди показує «назад»').toBe(l === 'ar' ? '→' : '←');
    if (l === 'ar') expect(await page.evaluate(() => { const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const p = n.parentElement; if (!p || !/[\u0600-\u06FF]/.test(n.nodeValue)) continue; const s = getComputedStyle(p).letterSpacing; if (s !== 'normal' && parseFloat(s) !== 0) out.push(n.nodeValue.trim().slice(0, 30) + ' ' + s); } return out; }), file + ': арабські літери не розсунуто').toEqual([]);
  }
  if (P.fresh) await page.reload();                                                  // a full-screen instrument keeps its language buttons on the intro card
  await mova.pick('en');                                                             // on the spot, no reload: English, back to Ukrainian exactly as written, then German
  await expect(page.locator(P.h)).toHaveText(P.en);
  if (P.after) expect(await P.after(page), file + ': після перемикання мови').toEqual([]);
  await mova.pick('uk');
  await expect(page.locator(P.h)).toHaveText(P.uk);
  expect(await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir, localStorage.getItem('lang')])).toEqual(['uk', 'ltr', 'uk']);
  if (P.ukAfter) expect(await P.ukAfter(page), file + ': українською').toEqual([]);
  await mova.pick('de');
  await expect(page.locator(P.h)).not.toHaveText(P.uk); expect(await w5Left(page, 'de', P.skip)).toEqual([]);
  expect(await page.evaluate(() => { const D = JSON.parse(document.getElementById('i18n').textContent), k = l => Object.keys(D[l]).sort().join('\n'); return Object.keys(D).every(l => k(l) === k('en')) ? Object.keys(D).sort().join() : 'ключі різняться'; })).toBe('ar,de,en,nl,pl,ru,zh');
  expect(errs).toEqual([]);
});

/* On a phone the app shell takes the big top margin off every section; the two cards under the running line are sections too, and lost the gap of their own. */
test('головна на телефоні: «Медфакт дня» стоїть окремо від «Слова дня», з тим самим відступом, що й на широкому екрані', async ({ page }) => {
  const gaps = () => page.evaluate(() => { const r = e => e.getBoundingClientRect(), w = document.getElementById('wod'), m = document.getElementById('mfd');
    return { between: Math.round(r(m).top - r(w).bottom), above: Math.round(r(w).top - r(w.previousElementSibling).bottom) }; });
  for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/index.html');
    await page.locator('#mfd .mfd-f').waitFor();
    expect(await gaps(), w + ' px').toEqual({ between: 22, above: 22 });
  }
});

test('мови однією кнопкою: глобус на сторінці відкриває аркуш, мова міняється, а поверх застосунку немає другої «назад»', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(() => { window.VV_APP = true; try { localStorage.setItem('vv-welcome', '1'); } catch (e) {} });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const f of ['kotobank', 'dovidka', 'racia']) {                       // an own row (#langs), vavylon's row (.vv-mova), a row under the header
    await page.goto('/' + f + '.html');
    await expect(page.locator('.vvl-b')).toBeVisible();
    await expect(page.locator('.vvl-s')).toBeHidden();                     // no row of eight buttons on the page any more
    await page.locator('.vvl-b').click();
    await expect(page.locator('.vvl-s')).toBeVisible();
    await page.locator('.vvl-s button', { hasText: 'EN' }).click();
    await expect(page.locator('.vvl-s')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.vvl-b i')).toHaveText('EN');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), f).toBeLessThanOrEqual(0);
    await page.evaluate(() => localStorage.setItem('lang', 'uk'));
  }
  await page.goto('/index.html?app');
  for (const f of ['kotobank', 'shi', 'radbez', 'kurs']) {
    await page.evaluate(u => VV_OPEN(u), f + '.html');
    await expect(page.locator('.ovl-x')).toBeVisible();                     // the one «← до ефіру»
    const fr = () => page.frames().find(x => x.url().includes(f + '.html'));
    await expect.poll(async () => fr() && await fr().evaluate(() => document.documentElement.classList.contains('in-ovl'))).toBe(true);
    expect(await fr().evaluate(() => [...document.querySelectorAll('body > .top a[href^="index.html"], body > .back a[href^="index.html"], #back')].filter(a => a.offsetParent).map(a => a.textContent.trim())), f).toEqual([]);
    await page.locator('.ovl-x').click();
    await expect(page.locator('.ovl')).toHaveCount(0);
  }
  expect(errs).toEqual([]);
});

test('«Новинарня»: усі довгі тексти на одній сторінці, колонка про Telegram читається повністю вісьмома мовами, полиця Лонгрідів веде сюди', async ({ page }) => {
  const errs = watch(page);
  await page.goto('/novynarnia.html');
  await expect(page.locator('h1')).toHaveText('Новинарня');
  await expect(page.locator('.sub')).toHaveText('Відділ новин МінВайбВету');
  await expect(page.locator('#telegram-vokzal h2')).toContainText('Вокзал без контролерів');
  await page.locator('#telegram-vokzal summary').click();
  await expect(page.locator('#telegram-vokzal .src a')).toHaveCount(9);
  for (const k of ['hejtspich', 'heohrafiia', 'vidpovidalnist', 'vidaty', 'arendt']) await expect(page.locator(`a[href="kolonka-${k}.html"]`).first()).toBeVisible();
  for (const l of ['en', 'nl', 'pl', 'de', 'ru', 'ar', 'zh']) {
    await page.evaluate(x => localStorage.setItem('lang', x), l); await page.reload();
    await expect(page.locator('h1')).not.toHaveText('Новинарня');
    expect(await page.locator('#telegram-vokzal').innerText()).not.toMatch(/[іїєґ]/i);
  }
  await page.evaluate(() => localStorage.setItem('lang', 'uk'));
  await page.goto('/index.html');
  await expect(page.locator('#longridy a.lr-all')).toHaveAttribute('href', 'novynarnia.html');
  expect(errs).toEqual([]);
});

test('Банка і «Встановити застосунок» на телефоні живуть у «Ще», а не на Ефірі', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/index.html?app');
  await expect(page.locator('#s-home #jarHero')).toHaveCount(0);
  await expect(page.locator('#s-home #install')).toHaveCount(0);
  await expect(page.locator('#s-more .mjar #jarHero')).toHaveCount(1);
  await expect(page.locator('#s-more .mjar #install')).toHaveCount(1);
  await expect(page.locator('#jarHero')).toHaveAttribute('href', /send\.monobank\.ua\/jar\//);
  // in a plain phone browser «Встановити» is offered, now from «Ще»
  expect(await page.evaluate(() => document.getElementById('install').hidden)).toBe(false);
  // inside the app it stays hidden, as before
  await page.addInitScript(() => { window.VV_APP = true; });
  await page.goto('/index.html?app');
  await expect(page.locator('#s-more .mjar #install')).toHaveCount(1);
  expect(await page.evaluate(() => document.getElementById('install').hidden)).toBe(true);
});
