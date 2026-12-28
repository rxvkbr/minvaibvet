/* «до Андрійка»: почата фраза → продовження його голосом.
   Звідки голос: репліки Лицаря (і Андрійка, і Ксав'є Бріка) зі сторінки «Божествєнна комедія», тобто текст, який автор уже опублікував
   сам. Окремої збірки уривків чи субтитрів у репозиторії немає: сторінка читає komediia.html, коли її просять продовжити, і все складає
   на пристрої. Речення з іменами й делікатними темами не беруться зовсім: ланцюжок слів не має нічого вигадувати про людей.

   ANDRIYKO.complete(фраза, {redo}) → Promise<{text, source, hits, error}>
     source: "offline" ланцюжок слів на пристрої · "online" відповідь моделі · "cache" збережена відповідь моделі
   Мережа потрібна лише тоді, коли у вікні вписано адресу моделі. Ключ лежить у localStorage цього пристрою. */
(function () {
  "use strict";
  var SRC = "komediia.html", MINE = /^(лицар|андрійко|ксав['’ʼ]є)/i;
  var SKIP = /секс|транс-|трансф|гендер|порно|оргазм|хуй|хує|хуя|пизд|їба|бля[дт]|нікотин|наркот|кетамін|марихуан|канабіс|діагноз|біполяр|психіатр|лікарн|дозув|таблет|трав[аиоуі]|самогуб|суїцид|вбив|зґвалт|окуп|росі[їяйює]|москал/i;
  /* suffixes, longest first; a stem keeps at least 4 letters */
  var SUF = "еннями аннями остями істями енням анням істю остю ення ання ість ості ами ями ові еві ому ему ого ими іми ою ею ати яти ути іти ння ття ах ях ів їв ам ям ий ій ов ев ом ем ей ти ся сь а я у ю і и е о є ь".split(" ");
  var STOP = {};
  "і й та але або чи а бо ж би б не ні що шо як це той ця цей ці тих теж вже ще от ну тобто власне просто так там тут мене мені моя мій моє мої ми ви він вона воно вони його її їх вам нас вас себе собі то тім тим яка який які яке щось хто коли де куди якщо щоб чим про для над під при без до від по на в у з я ти є бути був була було були буде".split(" ").forEach(function (w) { STOP[w] = 1; });

  var SYSTEM = [
    "Ти продовжуєш репліку Андрійка, тобто Андрія Аманда, його власним голосом. Це не пародія, не енциклопедія і не чужий літературний стиль.",
    "Не повторюй поданий початок і не починай спочатку. Договори з місця обриву.",
    "Говори живою розмовною українською, з його частками (от, ну, шо, власне), але не зводь текст до самих часток. Нову думку назви, коротко визнач, покрути навколо неї. Можна тепло пожартувати.",
    "Перша особа, чоловічий рід. Якщо початок написано іншою мовою, продовжуй тією мовою.",
    "Не вигадуй фактів про справжніх людей і не називай їхніх імен, якщо їх немає в початку фрази.",
    "Репліки нижче показують ритм. Не копіюй їх дослівно.",
    "Обсяг: 60–120 слів, один абзац, без заголовків і списків. Поверни тільки продовження."
  ].join("\n");

  function stem(w) {
    if (w.length < 5) return w;
    for (var i = 0; i < SUF.length; i++) if (w.length - SUF[i].length >= 4 && w.slice(-SUF[i].length) === SUF[i]) return w.slice(0, -SUF[i].length);
    return w;
  }
  function stems(text) {
    return (String(text || "").toLowerCase().match(/[a-zа-яіїєґ0-9'’ʼ-]+/gi) || [])
      .map(function (w) { return w.replace(/['’ʼ-]/g, ""); })
      .filter(function (w) { return w.length >= 3 && !STOP[w]; }).map(stem);
  }
  function lex(s) { return String(s || "").toLowerCase().replace(/[’ʼ]/g, "'").match(/[a-zа-яіїєґ0-9]+(?:['-][a-zа-яіїєґ0-9]+)*|[.!?…,:;]/gi) || []; }
  function isEnd(t) { return t === "." || t === "!" || t === "?" || t === "…"; }
  function isMark(t) { return isEnd(t) || t === "," || t === ":" || t === ";"; }

  /* ---------- the voice: the knight's lines from the book ---------- */
  function sentences(t) {
    return t.replace(/\([^)]*\)/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]|\(\(+|\)\)+/gu, " ").replace(/\.{2,}/g, "…").replace(/([!?…])[!?.…]+/g, "$1").replace(/\s+/g, " ")
      .split(/(?<=[.!?…])\s+/).map(function (x) { return x.trim(); });
  }
  function clean(s) {
    if (s.length < 12 || SKIP.test(s) || /\d/.test(s) || /[a-z]{2}/i.test(s) || /[«»"„“”/@#=]/.test(s)) return false;
    /* a capital letter inside the sentence is a name (or shouting): the sentence stays out */
    return !/[^\s—–-][^\S\n]+[—–-]?\s*[А-ЯІЇЄҐ][а-яіїєґ'’ʼ]/.test(s) && !/[А-ЯІЇЄҐ]{2}/.test(s) &&
      !/\s[А-ЕЖЗК-ПР-ЮҐЄ](?![а-яіїєґА-ЯІЇЄҐ'’ʼ])/.test(s);   /* «К.», «Д.»: a name cut to one letter */
  }
  /* names met inside sentences, so that a sentence which opens with one can be left out too */
  function names(lines) {
    var set = {};
    lines.forEach(function (l) { sentences(l.text).forEach(function (x) { (x.match(/[а-яіїєґ,] [А-ЯІЇЄҐ][а-яіїєґ'’ʼ]{2,}/g) || []).forEach(function (w) { set[stem(w.slice(2).toLowerCase())] = 1; }); }); });
    return set;
  }
  function build(html) {
    var m = /<script type="application\/json" id="book">([\s\S]*?)<\/script>/.exec(html), docs = [], lines = [];
    if (!m) throw new Error("book");
    JSON.parse(m[1]).branches.forEach(function (b) {
      (b.chapters || []).forEach(function (c) {
        var d = new DOMParser().parseFromString(c.html || "", "text/html"), role = "";
        [].forEach.call(d.querySelectorAll(".role,.line"), function (n) {
          var x = n.cloneNode(true);
          [].forEach.call(x.querySelectorAll(n.classList.contains("role") ? "i" : ".fn,.dir"), function (y) { y.remove(); });
          [].forEach.call(x.querySelectorAll("br"), function (y) { y.replaceWith(" "); });
          var t = x.textContent.replace(/\s+/g, " ").trim();
          if (n.classList.contains("role")) { role = t; return; }
          if (!MINE.test(role)) return;
          lines.push({ id: b.id + "/" + c.id, title: c.title, text: t });
        });
      });
    });
    var known = names(lines);
    lines.forEach(function (l) {
      l.text = sentences(l.text).filter(function (x) { return clean(x) && !own(known, stem((/^[^а-яіїєґ]*([а-яіїєґ'’ʼ]+)/i.exec(x) || ["", ""])[1].toLowerCase())); }).join(" ");
      if (l.text) docs.push(l);
    });
    if (!docs.length) throw new Error("book");
    var inv = {}, one = {}, bi = {}, start = [];
    docs.forEach(function (d, i) {
      var tf = {}; stems(d.text).forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      d.len = 0; Object.keys(tf).forEach(function (t) { d.len += tf[t]; (inv[t] || (inv[t] = [])).push([i, tf[t]]); });
      var w = lex(d.text), j, k;
      for (j = 0; j < w.length; j++) {
        if (!isMark(w[j]) && (!j || isEnd(w[j - 1])) && w[j + 1] && !isMark(w[j + 1])) start.push([w[j], w[j + 1]]);
        if (j + 1 < w.length) (one[w[j]] || (one[w[j]] = [])).push(w[j + 1]);
        if (j + 2 < w.length) { k = w[j] + " " + w[j + 1]; (bi[k] || (bi[k] = [])).push(w[j + 2]); }
      }
    });
    return { docs: docs, inv: inv, one: one, bi: bi, start: start, avg: docs.reduce(function (a, d) { return a + d.len; }, 0) / docs.length || 1 };
  }
  var ready = null;
  function load() {
    if (!ready) ready = fetch(SRC).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(build)
      .catch(function (e) { ready = null; throw e; });
    return ready;
  }

  function retrieve(V, query, k) {   /* BM25 */
    var sc = {}, seen = {};
    stems(query).forEach(function (t) {
      var post = Object.prototype.hasOwnProperty.call(V.inv, t) && !seen[t] && V.inv[t]; if (!post) return; seen[t] = 1;
      var idf = Math.log(1 + (V.docs.length - post.length + .5) / (post.length + .5));
      post.forEach(function (p) { var tf = p[1]; sc[p[0]] = (sc[p[0]] || 0) + idf * tf * 2.2 / (tf + 1.2 * (.25 + .75 * V.docs[p[0]].len / V.avg)); });
    });
    return Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; }).slice(0, k || 3).map(function (i) { return V.docs[i]; });
  }

  /* ---------- no network: a word chain ---------- */
  function any(a) { return a[Math.floor(Math.random() * a.length)]; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }
  function chain(V, seed, hits) {
    var w = lex(seed), ended = !w.length || isMark(w[w.length - 1]), out = [], a = "", b = "", n, s, guard = 0;
    if (!ended) { a = w[w.length - 2] || ""; b = w[w.length - 1]; }
    if (ended || !own(V.one, b)) {
      /* begin a sentence of his, near the topic when a line on it was found */
      var near = [];
      (hits || []).forEach(function (h) { var x = lex(h.text); for (var i = 0; i + 1 < x.length; i++) if (!isMark(x[i]) && !isMark(x[i + 1]) && (!i || isEnd(x[i - 1]))) near.push([x[i], x[i + 1]]); });
      s = any(near.length ? near : V.start); a = s[0]; b = s[1]; out.push(a, b);
      if (!ended) out.unshift("…");
    }
    while (guard++ < 300 && out.length < 80) {
      if (isEnd(b)) {   /* every new sentence begins the way one of his does */
        if (out.length > 32) break;
        s = any(V.start); a = s[0]; b = s[1]; out.push(a, b); continue;
      }
      var next = (own(V.bi, a + " " + b) || own(V.one, b) || ["."]).filter(function (x) { return !isMark(b) || !isMark(x); });
      n = next.length ? any(next) : ".";
      if (isMark(b) && isMark(n)) { out.pop(); a = ""; }
      if (out.length || !isEnd(n)) out.push(n);
      a = b; b = n;
    }
    while (out.length > 1 && isMark(out[out.length - 1]) && !isEnd(out[out.length - 1])) out.pop();
    if (!isEnd(out[out.length - 1])) out.push(".");
    var t = "";
    out.forEach(function (x) { t += isMark(x) && t ? x : (t ? " " : "") + x; });
    t = t.replace(/([.!?…]\s+)([a-zа-яіїєґ])/g, function (m, p, q) { return p + q.toUpperCase(); });
    return ended ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }

  /* ---------- settings and cache, on this device ---------- */
  function get(k) { try { return localStorage.getItem("andriyko-" + k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { if (v) localStorage.setItem("andriyko-" + k, v); else localStorage.removeItem("andriyko-" + k); } catch (e) {} }
  function settings() { return { provider: get("provider") === "anthropic" ? "anthropic" : "openai", endpoint: get("endpoint"), model: get("model"), key: get("key") }; }
  function okUrl(u) {   /* the key never leaves over plain http, except to this very device */
    try { var x = new URL(u); return x.protocol === "https:" || (x.protocol === "http:" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(x.hostname)); } catch (e) { return false; }
  }
  function save(o) {
    if (o.endpoint && !okUrl(o.endpoint)) return false;
    /* a key belongs to the address it was typed for: another address starts without it */
    if (o.key || o.endpoint !== get("endpoint")) set("key", o.key || "");
    set("provider", o.provider); set("endpoint", o.endpoint); set("model", o.model); set("cache", ""); return true;
  }
  function wipe() { ["provider", "endpoint", "model", "key", "cache"].forEach(function (k) { set(k, ""); }); }
  function cache() { try { var a = JSON.parse(get("cache") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }

  function ask(cfg, seed, hits) {
    var system = SYSTEM + "\n\nЙого репліки:\n" + hits.map(function (h) { return "— " + h.text.slice(0, 500); }).join("\n");
    var url = cfg.endpoint.replace(/\/+$/, ""), h = { "Content-Type": "application/json" }, body, claude = cfg.provider === "anthropic";
    if (/\/v1$/i.test(url)) url += claude ? "/messages" : "/chat/completions";
    if (claude) {
      h["anthropic-version"] = "2023-06-01"; h["anthropic-dangerous-direct-browser-access"] = "true"; if (cfg.key) h["x-api-key"] = cfg.key;
      body = { model: cfg.model, max_tokens: 4000, output_config: { effort: "low" }, system: system, messages: [{ role: "user", content: seed }] };
    } else {
      if (cfg.key) h.Authorization = "Bearer " + cfg.key;
      body = { messages: [{ role: "system", content: system }, { role: "user", content: seed }] }; if (cfg.model) body.model = cfg.model;
    }
    var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 45000);
    return fetch(url, { method: "POST", headers: h, body: JSON.stringify(body), referrerPolicy: "no-referrer", signal: ctl.signal }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        var t = d && Array.isArray(d.content) ? d.content.filter(function (p) { return p.type === "text"; }).map(function (p) { return p.text; }).join("")
          : d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        if (typeof t !== "string" || !t.trim() || d.stop_reason === "refusal") throw new Error("∅");
        return t.trim();
      });
    }).finally(function () { clearTimeout(timer); });
  }

  function complete(seed, opts) {
    seed = String(seed || "").trim();
    return load().then(function (V) {
      var hits = retrieve(V, seed, 3), cfg = settings();
      function local(why) { return { text: chain(V, seed, hits), source: "offline", hits: hits, error: why || "" }; }
      if (!cfg.endpoint) return local();
      var key = [cfg.provider, cfg.endpoint, cfg.model, seed].join("\n"), old = cache().filter(function (x) { return x.k === key; })[0];
      if (old && !(opts && opts.redo)) return { text: old.t, source: "cache", hits: hits, error: "" };
      return ask(cfg, seed, hits).then(function (t) {
        set("cache", JSON.stringify([{ k: key, t: t }].concat(cache().filter(function (x) { return x.k !== key; })).slice(0, 20)));
        return { text: t, source: "online", hits: hits, error: "" };
      }, function (e) { return local(e && /^HTTP \d+$/.test(e.message) ? e.message : "—"); });
    });
  }

  window.ANDRIYKO = { load: load, retrieve: function (q, k) { return load().then(function (V) { return retrieve(V, q, k); }); }, complete: complete, settings: settings, save: save, wipe: wipe };
})();
