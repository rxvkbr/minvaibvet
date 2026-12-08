#!/usr/bin/env node
/* Builds vendor/svitla-tema.css: the light half of «Некро-день» and of the newspaper in «Некро-мікс».

   The front page was drawn dark, with hundreds of colours written straight into its styles. A light skin cannot
   be made from the nine theme variables alone, so this script reads every style rule of index.html in a real
   browser, flips the colours that were chosen for a dark page (dark fills become light, light text becomes dark,
   hue kept) and writes the result as overrides that apply only under the two light scopes.

   Run it again after changing styles in index.html:
       node tools/svitla-tema.js            (serves the folder itself; needs Playwright, as the tests do)
   The test «світла тема: файл відповідає стилям головної» fails when the file is stale. */
const fs = require('fs'), path = require('path'), http = require('http');
const site = path.resolve(__dirname, '..');
const OUT = path.join(site, 'vendor', 'svitla-tema.css');

/* Things that are objects rather than page: they look the same in every skin, so nothing inside them is flipped.
   DARK ones are lit from within (the radio set, the laptop on its desk); PAPERS are sheets that were light already. */
const DARK = ['.radio', '.room'], PAPERS = ['.paper', '.letter', '.hcard.wide'], OBJECTS = DARK.concat(PAPERS);
const LIGHT = ':is(html[data-skin="nekro-s"],html[data-skin="nekro-m"] #novyny)', NIGHT = '--bakelite:#0b0812;--panel:#181026;--panel-edge:#3d2c5c;--ivory:#e8e2d0;--ivory-dim:#9f95b3;--amber:#9be564;--neon:#c77dff;--mint:#7fd4ff;--ink:#0b0812';
/* Written by hand: what flipping colours cannot know. Appended after the generated rules. */
const MANUAL = `
/* --- by hand --- */
/* inside an object the words of the theme mean what they mean at night */
${LIGHT} :is(${OBJECTS.join(',')}){${NIGHT}}
${LIGHT} :is(${DARK.join(',')}){color:var(--ivory)}
/* the lamp is light itself, not ink: on the main station it keeps the night's violet */
html[data-skin="nekro-s"] body[data-st="main"]{--lamp:#c77dff}
`;

function build() {
  /* runs inside the page */
  const OBJ = window.__OBJ;
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const gam = v => (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055);
  const toLch = c => { const r = lin(c[0]), g = lin(c[1]), b = lin(c[2]);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
    return [L, Math.hypot(A, B), Math.atan2(B, A)]; };
  const rawRgb = (L, C, h) => { const A = C * Math.cos(h), B = C * Math.sin(h);
    const l = Math.pow(L + .3963377774 * A + .2158037573 * B, 3), m = Math.pow(L - .1055613458 * A - .0638541728 * B, 3), s = Math.pow(L - .0894841775 * A - 1.291485548 * B, 3);
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; };
  const fromLch = (L, C, h) => { let v = rawRgb(L, C, h), n = 0; while (v.some(x => x < -.0005 || x > 1.0005) && n++ < 60) { C *= .93; v = rawRgb(L, C, h); }
    return v.map(x => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, x))))) * 255)); };
  /* what a colour becomes on a light page, by the job it does */
  const flip = (c, job) => { const [L, C, h] = toLch(c); let n = L;
    if (job === 'fill') { if (L >= .5 || C > .12) return null; n = Math.min(.975, 1.06 - .85 * L); }                  // a saturated fill is a colour on purpose (a flag, a warning bar)
    else if (job === 'text') { if (L <= .6) return null; n = Math.max(.16, 1.02 - .85 * L); }
    else { n = Math.min(.86, Math.max(.2, 1 - L)); if (Math.abs(n - L) < .08) return null; }
    return fromLch(n, Math.min(C, job === 'fill' ? .09 + .5 * (1 - n) : .16), h); };
  const hex2 = v => ('0' + v.toString(16)).slice(-2);
  const show = (c, a) => a >= .999 ? '#' + c.map(hex2).join('') : 'rgba(' + c.join(',') + ',' + (+a.toFixed(3)) + ')';
  const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|(?<![\w-])(?:white|black)(?![\w-])/gi;
  const parse = t => { t = t.toLowerCase();
    if (t === 'white') return [[255, 255, 255], 1]; if (t === 'black') return [[0, 0, 0], 1];
    if (t[0] === '#') { let x = t.slice(1); if (x.length === 3 || x.length === 4) x = x.split('').map(ch => ch + ch).join(''); if (x.length !== 6 && x.length !== 8) return null;
      return [[0, 2, 4].map(i => parseInt(x.substr(i, 2), 16)), x.length === 8 ? parseInt(x.substr(6, 2), 16) / 255 : 1]; }
    const n = t.match(/[\d.]+%?/g); if (!n || n.length < 3) return null; const num = (s, k) => s.slice(-1) === '%' ? parseFloat(s) * k / 100 : parseFloat(s);
    return [[0, 1, 2].map(i => Math.round(num(n[i], 255))), n.length > 3 ? num(n[3], 1) : 1]; };
  /* swap literal colours in a value, leaving url(...) and var(...) alone */
  const recolour = (value, job) => { let changed = false, depthSkip = [];
    const keep = []; const masked = value.replace(/url\([^)]*\)/gi, m => { keep.push(m); return '\u0001' + (keep.length - 1) + '\u0001'; });
    const out = masked.replace(COLOR, m => { const p = parse(m); if (!p || p[1] === 0) return m; const f = flip(p[0], job); if (!f) return m; changed = true; return show(f, p[1]); });
    return changed ? out.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]) : null; };
  const TEXT = /^(color|caret-color|-webkit-text-fill-color|-webkit-text-stroke-color|fill|stroke)$/, FILL = /^background(-color|-image)?$/, BGREST = /^(-webkit-)?background-/,
    LINE = /^(border(-(top|right|bottom|left|block|inline)(-(start|end))?)?-color|outline-color|text-decoration-color|column-rule-color)$/,
    SHORT = /^(border(-(top|right|bottom|left|block|inline)(-(start|end))?)?|outline|text-decoration|column-rule)$/;
  const splitTop = (s, ch) => { const a = []; let d = 0, cur = '', q = null; for (const c of s) { if (q) { cur += c; if (c === q) q = null; continue; } if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; if (c === ch && d === 0) { a.push(cur); cur = ''; } else cur += c; } if (cur.trim()) a.push(cur); return a; };
  const isColour = t => /^(#[0-9a-f]{3,8}|rgba?\(.*\)|hsla?\(.*\)|color-mix\(.*\)|var\(.*\)|currentcolor|transparent|white|black)$/i.test(t);
  /* Every colour declaration of the page is repeated under the light scope, flipped where it was a literal. The scope sits in :where(), so each copy
     weighs exactly what its original weighs and, coming last in the document, replaces it; the order among the copies is the order of the originals. */
  const DAY = ':where(html[data-skin="nekro-s"],html[data-skin="nekro-m"] #novyny) ', NOT = ':where(:not(:is(' + OBJ.join(',') + '),:is(' + OBJ.join(',') + ') *))';
  const subject = (sel, extra) => { const m = /(::[\w-]+(\([^)]*\))?|:(before|after|first-line|first-letter))$/i.exec(sel); return m ? sel.slice(0, m.index) + extra + m[0] : sel + extra; };
  const scoped = part => { part = part.trim(); if (OBJ.some(o => part.indexOf(o) >= 0)) return null;
    if (/^(html|:root|body)[^ >+~]*$/i.test(part)) return null;                                                   // the page itself is coloured by the theme variables
    const lead = /^(html|:root)(?![\w-])/i.exec(part);
    if (!lead) return subject(DAY + part, NOT);
    const rest = part.slice(lead[0].length);                                                                    // html.app .x: the skin is named on html itself, and in the mix only what lies in the newspaper counts
    return subject(lead[0] + ':where([data-skin="nekro-s"])' + rest, NOT) + ',' + subject(lead[0] + ':where([data-skin="nekro-m"])' + rest, ':where(#novyny *)' + NOT); };
  const rules = []; let seen = 0, flipped = 0;
  const walk = (list, wrap) => { for (const r of list) {
      if (r.cssRules && r.type !== 1) { if (r.type === 4 || r.type === 12) walk(r.cssRules, wrap.concat('@' + (r.type === 4 ? 'media ' : 'supports ') + r.conditionText)); continue; }   // keyframes and the rest stay as they are
      if (r.type !== 1) continue; const sel = r.selectorText; if (/data-skin|\.vvw/.test(sel)) continue; seen++;
      const body = r.cssText.slice(r.cssText.indexOf('{') + 1, r.cssText.lastIndexOf('}')), all = [];
      for (const d of splitTop(body, ';')) { const i = d.indexOf(':'); if (i < 0) continue; let v = d.slice(i + 1).trim(); const imp = /!important$/.test(v); if (imp) v = v.replace(/\s*!important$/, ''); all.push([d.slice(0, i).trim().toLowerCase(), v, imp]); }
      /* what this rule paints itself on, if it says so: decides whether its light label may stay light */
      const own = all.filter(d => d[0] === 'background' || d[0] === 'background-color').map(d => d[1]).join(' '), lit = (own.match(COLOR) || []).map(parse).filter(p => p && p[1] > .5),
        onAccent = /var\(--(amber|ivory|neon|mint)\)/.test(own), staysDark = lit.length > 0 && lit.every(p => { const c = toLch(p[0]); return c[0] < .62 && !flip(p[0], 'fill'); });
      const decls = [];
      for (const [p, v, imp] of all) { let out = null;
        if (TEXT.test(p)) { const c = parse((v.match(COLOR) || [''])[0]);
          if (c && !/var\(/.test(v) && onAccent && toLch(c[0])[0] < .45) out = p + ':var(--ink)';                  // a dark label written straight onto an accent: the accent is dark here
          else out = p + ':' + ((staysDark ? null : recolour(v, 'text')) || v); }
        else if (FILL.test(p)) out = p + ':' + (recolour(v, 'fill') || v);
        else if (BGREST.test(p)) out = p + ':' + v;
        else if (LINE.test(p)) out = p + ':' + (recolour(v, 'line') || v);
        else if (SHORT.test(p)) { const c = splitTop(v, ' ').map(x => x.trim()).filter(isColour)[0]; if (c) out = p + '-color:' + (recolour(c, 'line') || c); }
        if (out) { if (out.slice(out.indexOf(':') + 1) !== v) flipped++; decls.push(out + (imp ? '!important' : '')); } }
      if (!decls.length) continue; const sels = splitTop(sel, ',').map(scoped).filter(Boolean); if (!sels.length) continue;
      rules.push(wrap.join('{') + (wrap.length ? '{' : '') + sels.join(',') + '{' + decls.join(';') + '}' + '}'.repeat(wrap.length)); } };
  for (const sheet of document.styleSheets) { if (sheet.href && /svitla-tema/.test(sheet.href)) continue; let list; try { list = sheet.cssRules; } catch (e) { continue; } walk(list, []); }
  return { rules, seen, flipped };
}

async function generate(page, base) {
  await page.addInitScript(o => { window.__OBJ = o; try { localStorage.setItem('vv-welcome', '1'); localStorage.removeItem('vv-ui'); } catch (e) {} }, OBJECTS);
  await page.goto(base + '/index.html'); await page.waitForTimeout(800);
  const { rules, seen, flipped } = await page.evaluate(build); if (process.env.VERBOSE) console.log('rules read', seen, 'copied', rules.length, 'declarations changed', flipped);
  return '/* GENERATED by tools/svitla-tema.js from the styles of index.html. Do not edit by hand: change the tool and run it again. */\n' + rules.join('\n') + '\n' + MANUAL.trim() + '\n';
}
module.exports = { generate, OUT };

if (require.main === module) (async () => {
  let pw; try { pw = require('@playwright/test'); } catch (e) { pw = require(process.env.PW_MODULE || 'playwright'); }
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, s) => { const f = path.join(site, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(site)) { s.writeHead(403); return s.end(); }
    fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), page = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const css = await generate(page, 'http://127.0.0.1:' + srv.address().port);
  fs.writeFileSync(OUT, css); console.log('wrote', path.relative(site, OUT), css.split('\n').length, 'lines,', Math.round(css.length / 1024), 'KB');
  await b.close(); srv.close();
})();
