/* Віджети на головному екрані iPhone: «Газета» (стрічка свіжих новин) і «Лонгріди» (Новинарня й колонки).
   index.html loads this file. It reads what the page already shows, in the language the reader picked in the app (Вавилон),
   and hands one snapshot to the widgets through Purr.widgetFeed (App/PurrPlugin.swift keeps it in the App Group,
   VaibvetWidgets/Novyny.swift draws it). So the widgets speak the same 8 languages and follow every over-the-air
   update of the paper without a feed of their own: whatever the app shows, the widgets show.
     Газета:   the articles of #novyny, newest first, the way the page orders them; the newest gets «Терміново».
     Лонгріди: the long texts of novynarnia.html (article.nw[id] with a .tag and an h2, translated with that page's own
               dictionary), then the columns on the paper's «Лонгріди» shelf (#longridy) that Новинарня does not list yet.
               If Новинарня moves (its own repository is pulled into the app at build time), only that page's address
               and markup matter here: NOVYNARNIA below.
   A tap on a widget opens "vaibvet://read?u=…" (App/SceneDelegate.swift): the paper's article (index.html#w=<key>),
   a Новинарня text (novynarnia.html#<id>) or a column page. Nothing here leaves the phone. */
(function(){
  "use strict";
  var MAX=8,NOVYNARNIA="novynarnia.html";

  function txt(el){return el?String(el.textContent||"").replace(/\s+/g," ").trim():"";}
  function lang(){var V=window.VV;if(V&&V.lang)return V.lang();try{return localStorage.getItem("lang")||"uk";}catch(e){return "uk";}}
  function tema(){try{return localStorage.getItem("novynarnia-tema")==="yanhol"?"yanhol":"okop";}catch(e){return "okop";}}

  /* ---- the paper: one list for the snapshot and for the tap, so a key always finds the same article ---- */
  function articles(){
    var box=document.getElementById("novyny");if(!box)return [];
    return [].filter.call(box.querySelectorAll("article"),function(a){
      return !a.closest("#longridy")&&!a.classList.contains("webonly")&&!!a.querySelector("h3");});
  }
  /* an article's own id, or its place counted from the oldest one: new articles go on top, so old keys stay put */
  function key(list,i){return list[i].id||("n"+(list.length-i));}
  function news(){
    var L=articles(),out=[];
    for(var i=0;i<L.length&&out.length<MAX;i++){var a=L[i];if(a.hidden)continue;
      var o={k:key(L,i),g:txt(a.querySelector(".tag")),h:txt(a.querySelector("h3")),u:"index.html#w="+key(L,i)};
      /* «Терміново · щойно»: the newest article of the stream gets the red dot */
      var bk=document.querySelector("#breaking article");if(a===bk)o.b=1;
      if(o.h)out.push(o);}
    return out;
  }

  /* ---- the long texts ---- */
  function longreads(done){
    var out=[],seen={};
    function add(o){if(!o.h||seen[o.u])return;seen[o.u]=1;out.push(o);}
    function shelf(){
      [].forEach.call(document.querySelectorAll("#longridy article"),function(a){
        var ln=a.querySelector("h3 a[href]")||a.querySelector("a[href]"),href=ln&&ln.getAttribute("href");
        if(!href||!/^[a-z0-9-]+\.html$/.test(href))return;
        add({k:href.replace(/\.html$/,""),g:txt(a.querySelector(".tag")),h:txt(a.querySelector("h3")),u:href});});
      done(out.slice(0,MAX));
    }
    if(!window.fetch||!window.DOMParser){shelf();return;}
    fetch(NOVYNARNIA).then(function(r){return r.ok?r.text():"";}).catch(function(){return "";}).then(function(html){
      try{
        var doc=new DOMParser().parseFromString(html||"","text/html"),D={},l=lang();
        if(l!=="uk")try{D=(JSON.parse(txt(doc.getElementById("i18n"))||"{}")||{})[l]||{};}catch(e){D={};}
        var tr=function(s){if(!s||D[s]==null){return s&&s.indexOf(" · ")>0?s.split(" · ").map(function(p){return D[p]!=null?D[p]:p;}).join(" · "):s;}return D[s];};
        [].forEach.call(doc.querySelectorAll("article.nw[id]"),function(a){
          if(!/^[A-Za-z0-9_-]+$/.test(a.id))return;
          add({k:a.id,g:tr(txt(a.querySelector(".tag"))),h:tr(txt(a.querySelector("h2"))),u:NOVYNARNIA+"#"+a.id});});
      }catch(e){}
      shelf();
    });
  }

  /* ---- the snapshot ---- */
  function plugin(){
    var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform()||!C.getPlatform||C.getPlatform()!=="ios")return null;
    /* an older iPhone app has no widgetFeed: its native side lists Purr's methods, and this one is not among them */
    var has=(C.PluginHeaders||[]).some(function(x){return x.name==="Purr"&&(x.methods||[]).some(function(m){return m.name==="widgetFeed";});});
    if(!has)return null;
    var V=window.VV,P=V&&V.plugin?V.plugin("Purr"):(C.Plugins&&C.Plugins.Purr);
    return P&&P.widgetFeed?P:null;
  }
  function snap(done){
    longreads(function(l){done({v:1,ln:lang(),tema:tema(),n:news(),l:l});});
  }
  var wt=null,last="";
  function push(){
    var P=plugin();if(!P)return;
    clearTimeout(wt);wt=setTimeout(function(){snap(function(s){
      var j=JSON.stringify(s);if(j===last)return;last=j;
      try{P.widgetFeed({snap:j}).catch(function(){last="";});}catch(e){last="";}
    });},900);
  }

  /* ---- a tap on the widget: open the paper and go to the article ---- */
  var css=document.createElement("style");
  css.textContent=".vv-w-hit{outline:2px solid #ffd257;outline-offset:6px;border-radius:14px;transition:outline-color 1.2s}.vv-w-hit.vv-w-off{outline-color:transparent}";
  document.head.appendChild(css);
  function go(k){
    var L=articles(),el=null;for(var i=0;i<L.length;i++)if(key(L,i)===k){el=L[i];break;}
    if(location.hash==="#novyny")location.hash="";
    location.hash="novyny";   /* the app opens the paper (index.html hashNav), the wide-screen menu too */
    if(!el)return;
    setTimeout(function(){
      try{el.scrollIntoView({behavior:"smooth",block:"start"});}catch(e){el.scrollIntoView();}
      el.classList.remove("vv-w-off");el.classList.add("vv-w-hit");
      setTimeout(function(){el.classList.add("vv-w-off");},1600);
      setTimeout(function(){el.classList.remove("vv-w-hit","vv-w-off");},3000);
    },450);
  }
  function fromHash(){
    var m=/^#w=([A-Za-z0-9_-]+)$/.exec(location.hash);if(!m)return;
    try{history.replaceState(history.state,"",location.pathname+location.search);}catch(e){}
    go(m[1]);
  }
  window.addEventListener("hashchange",fromHash);
  window.VV_WIDGET={go:go,push:push,snap:snap};

  function start(){
    setTimeout(fromHash,300);
    push();
    if(window.VV&&window.VV.onLang)window.VV.onLang(push);
    /* back from Новинарня with another theme, or a new paper after an update */
    document.addEventListener("visibilitychange",function(){if(!document.hidden)push();});
  }
  if(document.readyState==="complete")start();else window.addEventListener("load",start);
})();
