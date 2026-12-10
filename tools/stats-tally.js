// Tallies the anonymous daily counts (see vendor/stats.js) into stats/daily.json.
// Runs in GitHub Actions (.github/workflows/stats.yml): subscribes to every stats road for a short while, receives the
// retained "alive" and "install" messages, counts distinct random ids per day and platform, and writes only those counts.
// The ids live in memory for the length of the run and are never written anywhere.
//
//   node tools/stats-tally.js [--window 25] [--out stats/daily.json] [--dry]
//
// A day's count only grows: the broker may drop a message, so each run keeps the larger of what it saw and what is stored.
// Messages older than three days are cleared from brokers that do not expire them on their own.
const fs = require("fs");
const path = require("path");
const mqtt = require("mqtt");

const root = path.join(__dirname, "..");
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1]; };
const WINDOW = Number(arg("window", 25)) * 1000;
const OUT = path.join(root, arg("out", "stats/daily.json"));
const DRY = process.argv.includes("--dry");

const src = fs.readFileSync(path.join(root, "vendor/stats.js"), "utf8");
const ROADS = JSON.parse(/STATS_ROADS=(\[[^\]]*\])/.exec(src)[1]);
const TP = "minvaibvet/stats/v1/";
const KINDS = ["alive", "install"], PLATFORMS = ["web", "ios", "android", "desktop"];
const DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[0-9a-f]{24}$/, VER = /^\d+\.\d+\.\d+$/;
const today = new Date().toISOString().slice(0, 10);
const daysAgo = (d) => Math.round((Date.parse(today) - Date.parse(d)) / 864e5);

// only a message shaped exactly like the app's counts; anything else on the topic is ignored
function parse(topic, buf) {
  const t = topic.slice(TP.length).split("/");
  if (t.length !== 3 || !KINDS.includes(t[0]) || !DAY.test(t[1]) || !ID.test(t[2])) return null;
  if (t[1] > today || daysAgo(t[1]) > 30) return null;
  let b; try { b = JSON.parse(buf.toString()); } catch (e) { return null; }
  if (!b || typeof b !== "object" || Object.keys(b).sort().join() !== "date,platform,version") return null;
  if (b.date !== t[1] || !PLATFORMS.includes(b.platform) || !VER.test(b.version)) return null;
  return { kind: t[0], day: t[1], id: t[2], platform: b.platform };
}

function listen(url) {
  return new Promise((done) => {
    const seen = [], old = [];
    const c = mqtt.connect(url, { protocolVersion: 5, clientId: "tally_" + Math.random().toString(36).slice(2, 10), clean: true, reconnectPeriod: 0, connectTimeout: 15000 });
    let ok = false;
    const finish = () => {
      // clear what has been counted for good, so a broker without expiry does not keep it forever
      const clear = DRY ? [] : old;
      let left = clear.length;
      const close = () => c.end(false, {}, () => done({ url, ok, seen, cleared: clear.length }));
      if (!left || !ok) return close();
      clear.forEach((t) => c.publish(t, "", { qos: 1, retain: true }, () => { if (--left === 0) close(); }));
      setTimeout(close, 10000);
    };
    c.on("connect", () => { ok = true; c.subscribe(TP + "#", { qos: 1 }); });
    c.on("message", (topic, buf) => {
      if (!buf.length) return;
      const m = parse(topic, buf);
      if (m) { seen.push(m); if (daysAgo(m.day) > 3) old.push(topic); }
    });
    c.on("error", (e) => console.error(url, e.message));
    setTimeout(finish, WINDOW);
  });
}

(async () => {
  const roads = await Promise.all(ROADS.map(listen));
  roads.forEach((r) => console.log(r.url, r.ok ? `${r.seen.length} messages, ${r.cleared} cleared` : "no connection"));
  if (!roads.some((r) => r.ok)) { console.error("no road answered"); process.exit(1); }

  // distinct ids across all roads: every device sends the same message to each of them
  const ids = new Map();
  roads.forEach((r) => r.seen.forEach((m) => ids.set(m.kind + "/" + m.day + "/" + m.id, m)));
  const fresh = {};
  for (const m of ids.values()) {
    const d = (fresh[m.day] = fresh[m.day] || {});
    const k = (d[m.kind] = d[m.kind] || {});
    k[m.platform] = (k[m.platform] || 0) + 1;
  }

  let data = { days: {} };
  try { data = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (e) {}
  let changed = false;
  for (const [day, kinds] of Object.entries(fresh)) {
    const d = (data.days[day] = data.days[day] || {});
    for (const [kind, plats] of Object.entries(kinds)) {
      const k = (d[kind] = d[kind] || {});
      for (const [p, n] of Object.entries(plats)) if (n > (k[p] || 0)) { k[p] = n; changed = true; }
    }
  }
  const days = {};
  Object.keys(data.days).sort().forEach((d) => (days[d] = data.days[d]));
  const out = {
    about: "Anonymous daily counts for Вайбкет FM: distinct devices that opened the app (alive) and first launches (install), per UTC day and platform. See vendor/stats.js.",
    days,
  };
  console.log(JSON.stringify(fresh));
  if (DRY) return console.log("dry run: nothing written");
  if (!changed && fs.existsSync(OUT)) return console.log("no change");
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
  console.log("written", path.relative(root, OUT));
})();
