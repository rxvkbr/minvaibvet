#!/usr/bin/env node
/* Котоперекази v2 у симуляції: два гаманці (і нападник) у Node, без браузера й без мережі.
   Справжні vendor/kotobank.js і vendor/kotopay.js вантажаться кожен у свій «пристрій» зі своїм сховищем;
   брокер MQTT, IndexedDB і localStorage тут підставні й живуть у пам'яті.
   Запуск: node tools/kotopay-sim.js   (Node 20+, бо потрібен WebCrypto). Нічого не встановлює. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const { webcrypto } = require("crypto");
const subtle = webcrypto.subtle, te = new TextEncoder();
const ROOT = path.join(__dirname, "..");
const SRC = ["vendor/kotobank.js", "vendor/kotopay.js"].map(f => fs.readFileSync(path.join(ROOT, f), "utf8"));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---- a stand-in broker: retained messages, '+' wildcards, every publish seen ---- */
const broker = { retained: new Map(), clients: [], log: [] };
const match = (p, t) => { const a = p.split("/"), b = t.split("/"); return a.length === b.length && a.every((x, i) => x === "+" || x === b[i]); };
function deliver(c, t, p) { if (c.dead) return; setTimeout(() => (c.h.message || []).forEach(f => f(t, Buffer.from(p))), 0); }
function brokerPublish(t, p, retain) {
  broker.log.push([t, p]);
  if (retain) { if (p === "") broker.retained.delete(t); else broker.retained.set(t, p); }
  broker.clients.forEach(c => { if (c.subs.some(s => match(s, t))) deliver(c, t, p); });
}
function fakeMqtt() {
  return { connect() { const h = {}, c = { connected: false, subs: [], h,
    on(e, f) { (h[e] = h[e] || []).push(f); return c; }, once(e, f) { return c.on(e, f); },
    subscribe(t) { c.subs.push(t); [...broker.retained].filter(([k]) => match(t, k)).forEach(([k, v]) => deliver(c, k, v)); },
    publish(t, p, o) { brokerPublish(t, String(p), !!(o && o.retain)); }, end() { c.dead = true; } };
    broker.clients.push(c); setTimeout(() => { c.connected = true; (h.connect || []).forEach(f => f()); }, 5); return c; } };
}

/* ---- a stand-in IndexedDB: enough of it for one object store, values kept as they are (CryptoKey included) ---- */
function fakeIDB(disk) {
  const later = f => setTimeout(f, 0);
  return { open(name) { const req = {}; later(() => {
    const fresh = !disk[name]; if (fresh) disk[name] = {};
    const db = { createObjectStore(s) { disk[name][s] = disk[name][s] || new Map(); },
      transaction(s) { const tx = {}, store = disk[name][s]; let failed = 0;
        const op = f => { const q = {}; later(() => { try { q.result = f(); q.onsuccess && q.onsuccess({}); } catch (e) { failed = 1; q.error = e; q.onerror && q.onerror({ preventDefault() { failed = 0; } }); } later(() => failed ? tx.onabort && tx.onabort() : tx.oncomplete && tx.oncomplete()); }); return q; };
        tx.objectStore = () => ({ get: k => op(() => store.get(k)), put: (v, k) => op(() => { store.set(k, v); }),
          add: (v, k) => op(() => { if (store.has(k)) throw new Error("ConstraintError"); store.set(k, v); }) });
        return tx; } };
    req.result = db; if (fresh) req.onupgradeneeded && req.onupgradeneeded(); req.onsuccess && req.onsuccess(); }); return req; } };
}

/* ---- a device: its own window, storage and IndexedDB; reload() keeps the storage ---- */
function device(name, opts = {}) {
  const store = new Map(), disk = {};
  function boot() {
    const ls = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
    const win = { crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, localStorage: ls, mqtt: fakeMqtt(), console,
      setTimeout, clearTimeout, Promise, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }, dispatchEvent() {} };
    if (!opts.noIDB) win.indexedDB = fakeIDB(disk);
    win.window = win; const ctx = vm.createContext(win);
    SRC.forEach((s, i) => vm.runInContext(s, ctx, { filename: i ? "kotopay.js" : "kotobank.js" }));
    return win;
  }
  const d = { name, store, w: boot() };
  d.reload = () => { d.w = boot(); return d; };
  return d;
}

/* ---- the attacker's own copy of the scheme, written from the spec, not from kotopay.js ---- */
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
async function pbkdf(data, salt, bits) { const k = await subtle.importKey("raw", data, "PBKDF2", false, ["deriveBits"]); return new Uint8Array(await subtle.deriveBits({ name: "PBKDF2", salt: te.encode(salt), iterations: 100000, hash: "SHA-256" }, k, bits)); }
async function codeOf(spki) { const u = await pbkdf(spki, "vaibket-kotopay-v2-id", 40); let n = 0, s = ""; for (const b of u) n = n * 256 + b; for (let j = 0; j < 8; j++) { s = ALPH[n % 32] + s; n = Math.floor(n / 32); } return s; }
async function boxOf(code) { const u = await pbkdf(te.encode(code), "vaibket-kotopay-v2-box", 384); return { key: await subtle.importKey("raw", u.slice(0, 32), "AES-GCM", false, ["encrypt", "decrypt"]), room: Buffer.from(u.slice(32, 48)).toString("hex") }; }
async function seal(code, obj) { const bx = await boxOf(code), iv = webcrypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv }, bx.key, te.encode(JSON.stringify(obj)))); return { room: bx.room, p: Buffer.concat([iv, ct]).toString("base64") }; }
async function unseal(code, p) { const bx = await boxOf(code), u = Buffer.from(p, "base64"); return JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: "AES-GCM", iv: u.subarray(0, 12) }, bx.key, u.subarray(12)))); }
const says = m => te.encode(["vvkoto2", m.f, m.to, m.a, m.id, m.t, m.c || ""].join("|"));
async function attackerWallet() { const p = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]); const spki = new Uint8Array(await subtle.exportKey("spki", p.publicKey)); return { priv: p.privateKey, k: Buffer.from(spki).toString("base64"), code: await codeOf(spki) }; }
async function sign(w, m) { m.k = w.k; m.s = Buffer.from(await subtle.sign({ name: "ECDSA", hash: "SHA-256" }, w.priv, says(m))).toString("base64"); return m; }
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function inject(toCode, m, idOverride) { const s = await seal(toCode, m); const t = "vaibvet/koto/v2/" + s.room + "/" + (idOverride || m.id); brokerPublish(t, s.p, true); return t; }

/* ---- checks ---- */
let fails = 0, n = 0;
function ok(cond, what) { n++; if (cond) console.log("  ✓ " + what); else { fails++; console.log("  ✗ " + what); } }
const bal = d => d.w.VV_KOTO.balance();
async function settle(ms = 900) { await sleep(ms); }

(async () => {
  console.log("Котоперекази v2: симуляція");
  const A = device("A"), B = device("B"), C = device("C");
  const [a, b, c] = await Promise.all([A, B, C].map(d => d.w.VV_KOTOPAY.ready()));
  ok(A.w.VV_KOTOPAY.valid(a) && A.w.VV_KOTOPAY.valid(b) && a !== b && b !== c, "у кожного гаманця свій код із 8 знаків: " + a + ", " + b + ", " + c);
  A.reload(); ok(await A.w.VV_KOTOPAY.ready() === a, "після перезапуску код той самий (ключ лежить в IndexedDB)");
  B.reload(); await B.w.VV_KOTOPAY.ready();
  [A, B, C].forEach(d => d.w.VV_KOTOPAY.connect());
  const gotB = []; B.w.VV_KOTOPAY.onIncoming(m => gotB.push(m));
  await settle(200);

  console.log("1. Справжній переказ");
  await A.w.VV_KOTO.earn(100, "test", true);
  const r = await A.w.VV_KOTOPAY.send(b, 30); await settle();
  ok(r.ok, "A надіслав 30 на " + b);
  ok(bal(A) === 70 && bal(B) === 30 && gotB.length === 1 && gotB[0].f === a, "B отримав 30 від " + a + ", у A лишилось 70");
  ok(await B.w.VV_KOTO.verify(), "ланцюжок B цілий");
  const sent = broker.log.filter(([t, p]) => t.startsWith("vaibvet/koto/") && p);
  ok(sent.length === 1 && /^vaibvet\/koto\/v2\/[0-9a-f]{32}\/[a-z0-9]+$/.test(sent[0][0]), "на брокері тема без коду отримувача");
  const [topic1, payload1] = sent[0];
  ok(/^[A-Za-z0-9+/=]+$/.test(payload1) && ![a, b].some(x => payload1.includes(x)) && !/"a"|"f"|"to"/.test(Buffer.from(payload1, "base64").toString("latin1")) && !topic1.includes(b), "вміст переказу на брокері — шум: ні кодів, ні суми");
  ok(!broker.retained.has(topic1), "забраний переказ стерто з брокера");

  console.log("2. Повтор того самого переказу");
  brokerPublish(topic1, payload1, true); await settle();
  ok(bal(B) === 30 && gotB.length === 1, "повторно надісланий запис не зараховано");
  ok(!broker.retained.has(topic1), "повтор стерто з брокера");
  const inner = await unseal(b, payload1);          // whoever knows B's code can open it…
  await inject(b, inner, newId()); await settle();
  ok(bal(B) === 30, "той самий підписаний переказ під іншим id відкинуто");
  B.reload(); await B.w.VV_KOTOPAY.ready(); B.w.VV_KOTOPAY.connect(); B.w.VV_KOTOPAY.onIncoming(m => gotB.push(m)); await settle(200);
  brokerPublish(topic1, payload1, true); await settle();
  ok(bal(B) === 30, "після перезапуску гаманця повтор теж відкинуто (пам'ять про id зберігається)");

  console.log("3. Підробки");
  const X = await attackerWallet();
  await inject(b, await sign(X, { v: 2, f: a, to: b, a: 1000, id: newId(), t: Date.now() })); await settle(1200);
  ok(bal(B) === 30, "переказ «від A», підписаний чужим ключем: відкинуто (код не збігається з ключем)");
  const forgedK = { v: 2, f: a, to: b, a: 1000, id: newId(), t: Date.now(), k: inner.k, s: inner.s };
  await inject(b, forgedK); await settle();
  ok(bal(B) === 30, "ключ і підпис A, переклеєні на нову суму: відкинуто (підпис не сходиться)");
  const tampered = Object.assign({}, inner, { a: 1000 }); await inject(b, tampered, inner.id); await settle();
  ok(bal(B) === 30, "справжній переказ A зі зміненою сумою: відкинуто");
  const noSig = Object.assign({}, inner, { id: newId() }); delete noSig.s; await inject(b, noSig); await settle();
  ok(bal(B) === 30, "переказ без підпису: відкинуто");
  const mid = Buffer.from((await seal(b, inner)).p, "base64"); mid[20] ^= 1; const roomB = (await boxOf(b)).room;
  brokerPublish("vaibvet/koto/v2/" + roomB + "/" + newId(), mid.toString("base64"), true); await settle();
  ok(bal(B) === 30, "зіпсований у дорозі шифротекст: відкинуто");
  brokerPublish("vaibvet/koto/v2/" + roomB + "/" + newId(), JSON.stringify({ f: a, a: 500, id: "x", t: Date.now() }), true); await settle();
  ok(bal(B) === 30, "відкритий JSON, як раніше у v1: відкинуто");
  brokerPublish("vaibvet/koto/v1/ABCDEF/" + newId(), JSON.stringify({ f: "QWERTY", a: 500, t: Date.now() }), true); await settle();
  ok(bal(B) === 30, "стара тема v1 більше не слухається");

  console.log("4. Чужий переказ, перенаправлений на B");
  await A.w.VV_KOTO.earn(50, "test", true);
  const gotC = []; C.w.VV_KOTOPAY.onIncoming(m => gotC.push(m));
  await A.w.VV_KOTOPAY.send(c, 20); await settle();
  ok(bal(C) === 20, "C отримав 20 від A");
  const roomC = (await boxOf(c)).room, toC = broker.log.filter(([t, p]) => p && t.includes(roomC)).pop();
  const innerC = await unseal(c, toC[1]); await inject(b, innerC); await settle();
  ok(bal(B) === 30, "переказ, підписаний для C, перепакований на B: відкинуто (підписано, кому)");

  console.log("5. Старий за часом переказ");
  const old = { v: 2, f: X.code, to: b, a: 5, id: newId(), t: Date.now() - 9 * 864e5 }; await inject(b, await sign(X, old)); await settle(1200);
  ok(bal(B) === 30, "переказ, підписаний 9 днів тому: відкинуто");
  const future = { v: 2, f: X.code, to: b, a: 5, id: newId(), t: Date.now() + 3 * 864e5 }; await inject(b, await sign(X, future)); await settle();
  ok(bal(B) === 30, "переказ «із майбутнього» (на 3 дні вперед): відкинуто");

  console.log("6. Картка авторки");
  await A.w.VV_KOTOPAY.send(b, 3, "lesia-ukrainka"); await settle();
  ok(JSON.parse(B.store.get("avtorky-own") || "{}")["lesia-ukrainka"] === 1 && bal(B) === 30, "подарована картка прийшла, котобакси за неї не зараховано");

  console.log("7. Межі");
  ok((await A.w.VV_KOTOPAY.send(a, 1)).why === "bad", "собі надіслати не можна");
  ok((await A.w.VV_KOTOPAY.send(b, 1000)).why === "money", "без котобаксів не надішлеш");
  ok((await A.w.VV_KOTOPAY.send("ABCDEF", 1)).why === "bad" && A.w.VV_KOTOPAY.isOld("abc-def"), "старий код із 6 знаків не приймається й упізнається як старий");
  ok(A.w.VV_KOTOPAY.parse("VVKOTO:" + b) === b && A.w.VV_KOTOPAY.parse(b.slice(0, 4) + "-" + b.slice(4)) === b, "QR «VVKOTO:…» і код через дефіс розпізнаються");
  const N = device("N", { noIDB: true });
  ok(await N.w.VV_KOTOPAY.ready() === null && (await N.w.VV_KOTOPAY.send(b, 1)).why === "na", "без IndexedDB гаманець чесно каже «недоступно»");
  const K = device("K"); await K.w.VV_KOTOPAY.ready();
  const priv = await new Promise(r => { const q = K.w.indexedDB.open("vv-kotopay"); q.onsuccess = () => { const g = q.result.transaction("k").objectStore("k").get("wallet"); g.onsuccess = () => r(g.result.priv); }; });
  let exported = true; try { await subtle.exportKey("pkcs8", priv); } catch (e) { exported = false; }
  ok(!exported, "закритий ключ не експортується навіть із самого пристрою");

  console.log("8. Чесна межа: власний гаманець нападника");
  const own = { v: 2, f: X.code, to: b, a: 7, id: newId(), t: Date.now() }; await inject(b, await sign(X, own)); await settle(1200);
  ok(bal(B) === 37, "переказ із власного, правильно підписаного гаманця приймається (баланси не спільні: це вже питання блокчейну)");

  console.log((fails ? "✗ " + fails + " з " + n + " перевірок не пройшли" : "✓ усі " + n + " перевірок пройшли"));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
