// Creates the Game Center achievements of achievements.json in App Store Connect, with their Ukrainian and English texts and images.
// Safe to run again: whatever already exists (achievement, localization, image) is left as it is, only what is missing is added.
// Needs the App Store Connect API key the iOS workflow uses: ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 (or ASC_KEY_P8_BASE64).
// Run by .github/workflows/gamecenter.yml; locally: ASC_KEY_ID=… ASC_ISSUER_ID=… ASC_KEY_P8="$(cat AuthKey_….p8)" node app/gamecenter/asc-upload.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const BUNDLE = 'ua.pp.minvaibvet', API = 'https://api.appstoreconnect.apple.com';
const LOCALES = { uk: 'uk', en: 'en-US' };
const data = require('./achievements.json');

const { ASC_KEY_ID: KID, ASC_ISSUER_ID: ISS } = process.env;
let pem = process.env.ASC_KEY_P8 || (process.env.ASC_KEY_P8_BASE64 ? Buffer.from(process.env.ASC_KEY_P8_BASE64, 'base64').toString('utf8') : '');
pem = pem.replace(/\\n/g, '\n').trim();
if (!KID || !ISS || !pem) { console.error('::error::Missing ASC_KEY_ID, ASC_ISSUER_ID or ASC_KEY_P8'); process.exit(1); }
const key = crypto.createPrivateKey(pem);

const b64u = (b) => Buffer.from(b).toString('base64url');
let tok = null, tokAt = 0;
function token() {
  const now = Math.floor(Date.now() / 1000);
  if (tok && now - tokAt < 600) return tok;
  const head = b64u(JSON.stringify({ alg: 'ES256', kid: KID, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss: ISS, iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key, dsaEncoding: 'ieee-p1363' });
  tok = head + '.' + body + '.' + b64u(sig); tokAt = now; return tok;
}
async function call(method, p, body, okMissing) {
  for (let i = 0; ; i++) {
    const r = await fetch(API + p, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 429 && i < 5) { await new Promise((ok) => setTimeout(ok, 5000 * (i + 1))); continue; }
    const text = await r.text();
    if (okMissing && r.status === 404) return null;
    if (!r.ok) throw new Error(`${method} ${p} → ${r.status}\n${text}`);
    return text ? JSON.parse(text) : {};
  }
}
const rel = (type, id) => ({ data: { type, id } });

function rows() {
  const out = [];
  for (const f of data.families) for (let l = 0; l < 3; l++) {
    const t = (lang) => ({ name: `${f.name[lang]} · ${data.levels[lang][l]}`,
      beforeEarnedDescription: f.pre[lang].replace('{n}', f.n[lang][l]), afterEarnedDescription: f.earned[lang].replace('{N}', f.N[lang][l]) });
    out.push({ id: `vv.${f.id}.${l + 1}`, ref: `${f.name.uk} ${l + 1} (${data.levels.uk[l]})`, points: data.points[l], text: { uk: t('uk'), en: t('en') } });
  }
  return out;
}

async function image(locId, file) {
  const have = await call('GET', `/v1/gameCenterAchievementLocalizations/${locId}/gameCenterAchievementImage`, null, true);
  if (have && have.data) return 'kept';
  const bytes = fs.readFileSync(file);
  const res = await call('POST', '/v1/gameCenterAchievementImages', { data: { type: 'gameCenterAchievementImages',
    attributes: { fileName: path.basename(file), fileSize: bytes.length },
    relationships: { gameCenterAchievementLocalization: rel('gameCenterAchievementLocalizations', locId) } } });
  for (const op of res.data.attributes.uploadOperations || []) {
    const headers = {}; (op.requestHeaders || []).forEach((h) => { headers[h.name] = h.value; });
    const r = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length) });
    if (!r.ok) throw new Error(`image upload ${file} → ${r.status} ${await r.text()}`);
  }
  await call('PATCH', `/v1/gameCenterAchievementImages/${res.data.id}`, { data: { type: 'gameCenterAchievementImages', id: res.data.id, attributes: { uploaded: true } } });
  return 'uploaded';
}

(async () => {
  const apps = await call('GET', `/v1/apps?filter[bundleId]=${BUNDLE}&limit=1`);
  if (!apps.data.length) throw new Error('No app with bundle ID ' + BUNDLE + ' is visible to this key');
  const appId = apps.data[0].id;
  console.log('app', appId, apps.data[0].attributes.name);

  let gc = await call('GET', `/v1/apps/${appId}/gameCenterDetail`, null, true);
  let gcId = gc && gc.data && gc.data.id;
  if (!gcId) {
    gc = await call('POST', '/v1/gameCenterDetails', { data: { type: 'gameCenterDetails', relationships: { app: rel('apps', appId) } } });
    gcId = gc.data.id; console.log('Game Center switched on for the app');
  }
  console.log('gameCenterDetail', gcId);

  const existing = {};
  let next = `/v1/gameCenterDetails/${gcId}/gameCenterAchievements?limit=200`;
  while (next) { const r = await call('GET', next); r.data.forEach((a) => { existing[a.attributes.vendorIdentifier] = a.id; }); next = r.links && r.links.next ? r.links.next.replace(API, '') : null; }

  for (const row of rows()) {
    let id = existing[row.id], made = 'kept';
    if (!id) {
      const r = await call('POST', '/v1/gameCenterAchievements', { data: { type: 'gameCenterAchievements',
        attributes: { referenceName: row.ref, vendorIdentifier: row.id, points: row.points, showBeforeEarned: true, repeatable: false },
        relationships: { gameCenterDetail: rel('gameCenterDetails', gcId) } } });
      id = r.data.id; made = 'created';
    }
    const locs = await call('GET', `/v1/gameCenterAchievements/${id}/localizations?limit=50`);
    const byLocale = {}; locs.data.forEach((x) => { byLocale[x.attributes.locale] = x.id; });
    const notes = [];
    for (const [lang, locale] of Object.entries(LOCALES)) {
      let loc = byLocale[locale];
      if (!loc) {
        const r = await call('POST', '/v1/gameCenterAchievementLocalizations', { data: { type: 'gameCenterAchievementLocalizations',
          attributes: { locale, ...row.text[lang] }, relationships: { gameCenterAchievement: rel('gameCenterAchievements', id) } } });
        loc = r.data.id; notes.push(locale + ' added');
      }
      notes.push(locale + ' image ' + await image(loc, path.join(__dirname, 'images', row.id + '.png')));
    }
    console.log(`${row.id}: ${made}; ${notes.join(', ')}`);
  }
  console.log('done');
})().catch((e) => { console.error('::error::' + String(e.message || e).split('\n')[0]); console.error(e.message || e); process.exit(1); });
