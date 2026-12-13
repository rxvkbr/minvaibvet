/* Тема для окремих сторінок Вайбкет FM.
   The main page keeps its skins in index.html (style#skin-css). The separate pages (columns, Довідка, Курс, Дудка,
   Аудіотека…) were written in the old red-brown radio colours, or in a neutral black, and did not follow the theme the
   listener picked. Load this file in <head>, without defer: it reads the same choice from localStorage "vv-ui"
   ({skin}, nothing saved = «Небо»), sets html[data-skin] and gives the page that theme's colours before the first paint.
   «Ефір» (skin "efir") is the old radio palette, so there the page keeps its own colours.

   A page names its colours in one of two ways, and both get the theme:
     radio pages:   --bg --panel --edge --ivory --dim --amber --coral --mint (and --bakelite --panel-edge --ivory-dim --neon)
     neutral pages: --bg --card --card2 --tx --dim
   plus three helpers a page uses with its old colour as the fallback, so «Ефір» looks exactly as before:
     --ink  dark text on --amber · --lead  the brightest text · --glow  the soft light at the top of the page;
   and for neutral pages: --vv-fg  text colour for faint lines (color-mix with it) · --vv-in  fields and wells darker than the page
     · --vv-card / --vv-card2  plain and raised cards.
   The palettes copy index.html's skins; tests/tema.spec.js checks that they still match.
   When the theme changes in another tab, an open page follows it. */
(function(){
  "use strict";
  if(window.__vvTema)return;window.__vvTema=true;
  /*  bakelite, panel, panel-edge, ivory, ivory-dim, amber, neon, mint, ink  */
  var P={
    "nebo":["#0a1a33","#132a52","#2f5a9a","#fdf6e3","#a9bddb","#ffd257","#ff8a3d","#7cc4ff","#0a1a33"],
    "zona":["#10130c","#1b2014","#3a4428","#e4e0c4","#9a9a78","#d9a441","#9fd66a","#6fc3b2","#10130c"],
    "nich":["#070b12","#111b2c","#2a3e5c","#dfeaf7","#8aa0bb","#6fc3ff","#ff6f91","#7af0d0","#070b12"],
    "burshtyn":["#0e0900","#1e1405","#5a3c0c","#ffcf73","#b4893a","#ffb000","#ff7a2f","#ffd590","#0e0900"],
    "okop":["#120812","#261326","#62305e","#ffd9f0","#b483a5","#ff6fb5","#ff5d73","#c7a2ff","#120812"],
    "pudra":["#1b1417","#2a2025","#5a4550","#f3e4e8","#b39ca4","#e0a3b8","#d9908f","#b8c4d9","#1b1417"],
    "pisok":["#1a160d","#342c1c","#6b5b37","#f1e6c8","#b3a37c","#e8b04a","#e0603f","#9fd0c0","#1a160d"],
    "fag":["#070d1a","#0f1a30","#2b3f6e","#dff1ff","#89a3c4","#9ad0ff","#7a6cff","#5fe0c8","#070d1a"],
    "nekro":["#0b0812","#181026","#3d2c5c","#e8e2d0","#9f95b3","#9be564","#c77dff","#7fd4ff","#0b0812"],
    "nekro-s":["#e7e0cf","#f4efe2","#b9ad92","#1b1326","#5a5068","#2e6b22","#8a2fc9","#17697a","#f4efe2"],
    "nsh":["#170a24","#2a1240","#7a2f9e","#ffe6f7","#c9a0dc","#ff5fc8","#b56cff","#6ff0b0","#170a24"],
    "sh":["#03100f","#0a2226","#1e5a63","#d8fff0","#86b7ad","#3dff8f","#2f9bff","#5ce1ff","#03100f"]
  };
  P["nekro-m"]=P.nekro;   /* the necro magazine only lightens the news block on the main page */
  var GLOW={nebo:"#173f7a"};   /* «Небо» glows sky blue at the top, like the main page */
  var de=document.documentElement;
  function pick(){try{var u=JSON.parse(localStorage.getItem("vv-ui")||"{}");return u.skin||"nebo";}catch(e){return "nebo";}}
  function css(k){
    var p=Object.prototype.hasOwnProperty.call(P,k)?P[k]:null;
    if(!p)return "";   /* «Ефір», or a skin this file does not know: the page's own colours */
    var bg=p[0],pa=p[1],ed=p[2],iv=p[3],di=p[4],am=p[5],ne=p[6],mi=p[7],ink=p[8];
    return 'html[data-skin="'+k+'"]{color-scheme:'+(k==="nekro-s"?"light":"dark")+
      ';--bg:'+bg+';--panel:'+pa+';--edge:'+ed+';--ivory:'+iv+';--dim:'+di+';--amber:'+am+';--coral:'+ne+';--mint:'+mi+
      ';--bakelite:'+bg+';--panel-edge:'+ed+';--ivory-dim:'+di+';--neon:'+ne+
      ';--card:'+pa+';--card2:color-mix(in srgb,'+pa+' 65%,'+ed+');--tx:'+iv+
      ';--ink:'+ink+';--lead:'+iv+';--glow:'+(GLOW[k]||pa)+
      ';--vv-fg:'+iv+';--vv-in:color-mix(in srgb,'+bg+' '+(k==="nekro-s"?"90%":"70%")+',#000)'+
      ';--vv-card:'+pa+';--vv-card2:color-mix(in srgb,'+pa+' 65%,'+ed+')}';
  }
  var st=document.createElement("style");st.id="vv-tema";
  function apply(){var k=pick();de.dataset.skin=k;st.textContent=css(k);}
  apply();
  (document.head||de).appendChild(st);
  addEventListener("storage",function(e){if(e.key==="vv-ui"||e.key===null)apply();});
  window.VV_TEMA={skin:pick,apply:apply};
})();
