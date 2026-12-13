/* Вавилон для сторінок, написаних українською просто в розмітці й у скриптах.

   Словник лежить на самій сторінці:
     <script type="application/json" id="i18n">{"en":{"український рядок":"переклад",…},"nl":{…},…}</script>
   Ключ — український текст, як він стоїть у вузлі: пробіли з країв зрізано, внутрішні зведено до одного.
   Ключ із {1}, {2} — шаблон: на місці {n} може стояти що завгодно, і воно переходить у переклад
   («оновлено {1}» → "updated {1}"); якщо підставлене саме є ключем, воно теж перекладається.

   Скрипти сторінки про мови нічого не знають: вони пишуть у сторінку українською, а цей файл підміняє текст,
   щойно той з'явився, і пам'ятає український оригінал, тож мову можна міняти на місці, без перезавантаження.
   Те, що малюється на canvas чи йде за межі сторінки (поділитися, заголовок файлу), сторінка перекладає сама:
   VV_T("рядок"). Дати й числа форматує за VV_LOCALE(). Вміст, який перекладати не треба, позначається data-noi18n. */
(function(){
  "use strict";
  var LANGS=["uk","en","nl","de","pl","ru","ar","zh"],LAB={uk:"UA",ar:"ع",zh:"中"},
      LOCALE={uk:"uk-UA",en:"en-GB",nl:"nl-NL",de:"de-DE",pl:"pl-PL",ru:"ru-RU",ar:"ar-u-nu-latn",zh:"zh-CN"},
      HAS=/[А-Яа-яЇїІіЄєҐґ]/,ATTRS=["aria-label","aria-valuetext","title","placeholder","alt"],SKIP="script,style,[data-noi18n]";
  var D={};try{D=JSON.parse(document.getElementById("i18n").textContent)||{};}catch(e){}
  var LN="uk";try{LN=localStorage.getItem("lang")||"uk";}catch(e){}
  if(LN!=="uk"&&!D[LN])LN=D.en?"en":"uk";

  /* ---- one string ---- */
  var pats=null;
  function patterns(){
    if(pats)return pats;pats=[];var d=D.en||{};
    Object.keys(d).forEach(function(k){if(!/\{\d\}/.test(k))return;
      var re=new RegExp("^"+k.replace(/[.*+?^$()|[\]\\]/g,"\\$&").replace(/\{(\d)\}/g,"([\\s\\S]+?)")+"$");
      pats.push({k:k,re:re,slots:(k.match(/\{\d\}/g)||[]).map(function(x){return x.charAt(1);})});});
    return pats;}
  function tr(s){
    if(LN==="uk"||s==null)return s;
    var d=D[LN]||{},m=/^(\s*)([\s\S]*?)(\s*)$/.exec(String(s)),k=m[2].replace(/\s+/g," ");
    if(!k||!HAS.test(k))return s;
    if(d[k]!=null)return m[1]+d[k]+m[3];
    var P=patterns(),i,q,out;
    for(i=0;i<P.length;i++){q=P[i].re.exec(k);if(!q||d[P[i].k]==null)continue;
      out=d[P[i].k];P[i].slots.forEach(function(n,j){out=out.split("{"+n+"}").join(tr(q[j+1]));});
      return m[1]+out+m[3];}
    return s;}
  window.VV_T=function(s,o){var r=tr(s),k;if(o)for(k in o)r=r.split("{"+k+"}").join(o[k]);return r;};
  window.VV_LANG=function(){return LN;};
  window.VV_LOCALE=function(){return LOCALE[LN]||"uk-UA";};

  /* ---- the page: every text node and every spoken attribute keeps its Ukrainian original ---- */
  var orig=new WeakMap(),mine=new WeakMap(),aorig=new WeakMap();
  function text(n){
    var p=n.parentNode;if(!p||p.nodeType!==1||p.closest(SKIP))return;
    var v=n.nodeValue;if(mine.get(n)!==v)orig.set(n,v);            /* not what we wrote: the page spoke again */
    var u=orig.get(n);if(u==null||!HAS.test(u)){mine.delete(n);return;}
    var w=tr(u);mine.set(n,w);if(v!==w)n.nodeValue=w;}
  function attrs(el){
    if(el.closest(SKIP))return;var st=aorig.get(el)||{};
    ATTRS.forEach(function(a){if(!el.hasAttribute(a))return;var v=el.getAttribute(a);
      if(!st[a]||st[a].w!==v)st[a]={u:v,w:v};if(!HAS.test(st[a].u))return;
      var w=tr(st[a].u);st[a].w=w;if(v!==w)el.setAttribute(a,w);});
    aorig.set(el,st);}
  function walk(root){
    if(root.nodeType===3){text(root);return;}
    if(root.nodeType!==1||root.closest(SKIP))return;
    attrs(root);[].forEach.call(root.querySelectorAll("[aria-label],[aria-valuetext],[title],[placeholder],[alt]"),attrs);
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),n,list=[];while((n=w.nextNode()))list.push(n);list.forEach(text);}
  var watching=false,title0=document.title;
  function watch(){
    if(watching||!window.MutationObserver)return;watching=true;
    new MutationObserver(function(recs){recs.forEach(function(r){
      if(r.type==="characterData")text(r.target);else if(r.type==="attributes")attrs(r.target);else [].forEach.call(r.addedNodes,walk);});})
      .observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});}

  /* ---- the switch: the same eight as everywhere, in the order of the front page ---- */
  var css=document.createElement("style");
  css.textContent=".vv-mova{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;margin:6px 0;font:700 11px/1 system-ui,-apple-system,sans-serif}"+
    ".vv-mova button{all:unset;box-sizing:border-box;cursor:pointer;padding:6px 7px;border-radius:999px;background:rgba(128,128,128,.2);color:inherit;opacity:.72;font:inherit;touch-action:manipulation}"+
    ".vv-mova button[aria-pressed=true]{background:rgba(128,128,128,.5);opacity:1}.vv-mova button:focus-visible{outline:2px solid currentColor;outline-offset:1px}"+
    /* одним списком — там, де сторінка тримає кожну кнопку не меншою за 44 px і вісім таких не вміщає */
    "select.vv-mova{display:inline-block;-webkit-appearance:none;appearance:none;box-sizing:border-box;min-width:44px;height:44px;margin:0;padding:0 11px;border-radius:999px;border:1px solid rgba(128,128,128,.45);"+
    "background:transparent;color:inherit;font:700 13px/1 system-ui,-apple-system,sans-serif;text-align:center;text-align-last:center;cursor:pointer}select.vv-mova option{color:#111;background:#fff}"+
    "html[lang=ar] body,html[lang=ar] body *{letter-spacing:0!important}";   /* розрядка рве арабські літери, які пишуться разом */
  document.head.appendChild(css);
  var box=null;
  /* слот <… data-mova> каже, де перемикач стоїть; data-mova="select" — що це один список, а не вісім кнопок */
  function pick(l){LN=l;try{localStorage.setItem("lang",l);}catch(e){}apply();}
  function sw(){
    if(!box){var slot=document.querySelector("[data-mova]"),menu=!!slot&&slot.getAttribute("data-mova")==="select",top=document.querySelector(".top,header");
      box=document.createElement(menu?"select":"div");box.className="vv-mova";box.setAttribute("data-noi18n","");box.setAttribute("aria-label","Мова · Language");if(!menu)box.setAttribute("role","group");
      LANGS.forEach(function(l){if(l!=="uk"&&!D[l])return;var b=document.createElement(menu?"option":"button");b.lang=l;b.textContent=LAB[l]||l.toUpperCase();
        if(menu)b.value=l;else{b.type="button";b.dataset.l=l;b.onclick=function(){pick(l);};}box.appendChild(b);});
      if(menu)box.onchange=function(){pick(box.value);};
      if(slot)slot.appendChild(box);else if(top&&top.parentNode)top.parentNode.insertBefore(box,top.nextSibling);else document.body.insertBefore(box,document.body.firstChild);}
    if(box.tagName==="SELECT")box.value=LN;else [].forEach.call(box.children,function(b){b.setAttribute("aria-pressed",String(b.dataset.l===LN));});}
  function apply(){
    var de=document.documentElement;de.lang=LN;de.dir=LN==="ar"?"rtl":"ltr";
    if(LN!=="uk")watch();
    document.title=tr(title0);walk(document.body);sw();
    (window.VV_ON_LANG||[]).forEach(function(f){try{f(LN);}catch(e){}});}
  apply();
})();
