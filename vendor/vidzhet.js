/* Віджети на головному екрані iPhone: «Газета» (стрічка свіжих новин), «Лонгріди» (Новинарня й колонки),
   «Читалка» «Божествєнної комедії» (нові сцени, непрочитані з позначкою) і «Календар Мінвайбвету» (проголошені дні).
   index.html and komediia.html load this file. It reads what the page already shows, in the language the reader picked in the app (Вавилон),
   and hands one snapshot to the widgets through Purr.widgetFeed (App/PurrPlugin.swift keeps it in the App Group,
   VaibvetWidgets/Novyny.swift draws it). So the widgets speak the same 8 languages and follow every over-the-air
   update of the paper without a feed of their own: whatever the app shows, the widgets show.
     Газета:   the articles of #novyny, newest first, the way the page orders them; the newest gets «Терміново».
     Лонгріди: the long texts of novynarnia.html (article.nw[id] with a .tag and an h2, translated with that page's own
               dictionary), then the columns on the paper's «Лонгріди» shelf (#longridy) that Новинарня does not list yet.
               If Новинарня moves (its own repository is pulled into the app at build time), only that page's address
               and markup matter here: NOVYNARNIA below.
     Читалка:  the dated scenes of the book in komediia.html (its #book data, the same the RSS feed is built from),
               newest first; what the reader has finished there ("vv-komediia" read marks) shows as read.
               On komediia.html only this part is sent, so the marks follow the reading at once.
     Календар: the entries of the paper's calendar (#kalendar li[data-k], translated): the proclaimed days
               (data-k "y<MMDD>", written by app/scripts/kalendar.py) and the regular ones ("d" daily, "w<1-7>" weekly,
               "m<day>" monthly, "n<month>-<nth>-<weekday>"), with Kyiv time in data-t. The widget works out the dates itself.
   A tap on a widget opens "vaibvet://read?u=…" (App/SceneDelegate.swift): the paper's article (index.html#w=<key>),
   a Новинарня text (novynarnia.html#<id>), a column page, a scene (komediia.html#<branch>/<scene>)
   or a calendar entry (index.html#kal=<key>).
   The native side keeps the parts it gets and merges them. Nothing here leaves the phone. */
(function(){
  "use strict";
  var MAX=8,NOVYNARNIA="novynarnia.html",KOMEDIIA="komediia.html";
  var PAGE=(location.pathname.split("/").pop()||"index.html");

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

  /* ---- the book: «Божествєнна комедія» ---- */
  /* ---- the calendar ---- */
  function calendar(){
    var out=[];
    [].forEach.call(document.querySelectorAll("#kalendar li[data-k]"),function(li){
      var k=li.getAttribute("data-k"),h=txt(li.querySelector("b"));
      if(!/^(y\d{4}|d|w[1-7]|m\d{1,2}|n\d{1,2}-[1-5]-[1-7])$/.test(k)||!h)return;
      var o={k:k,h:h,u:"index.html#kal="+k},t=li.getAttribute("data-t");
      if(t&&/^\d{4}$/.test(t))o.t=t;
      out.push(o);
    });
    return out;
  }
  function clean(s){return String(s||"").replace(/\s+/g," ").trim();}
  function bookOf(doc){try{return JSON.parse(txt(doc.getElementById("book"))||"null");}catch(e){return null;}}
  function scenes(book){
    var read={};try{read=(JSON.parse(localStorage.getItem("vv-komediia")||"null")||{}).read||{};}catch(e){}
    var out=[];if(!book||!book.branches)return out;
    book.branches.forEach(function(b){(b.chapters||[]).forEach(function(c){
      if(!c.date||!b.id||!c.id||!/^[A-Za-z0-9_-]+$/.test(b.id)||!/^[A-Za-z0-9_-]+$/.test(c.id)||isNaN(Date.parse(c.date)))return;
      var o={k:b.id+"/"+c.id,g:clean(b.title),h:clean(c.title),u:KOMEDIIA+"#"+b.id+"/"+c.id,d:new Date(c.date).toISOString(),o:out.length};
      if(read[o.k])o.r=1;
      out.push(o);});});
    out.sort(function(a,z){return (Date.parse(z.d)-Date.parse(a.d))||(z.o-a.o);});
    return out.slice(0,MAX).map(function(o){delete o.o;return o;});
  }
  function comedy(done){
    if(PAGE===KOMEDIIA){done(scenes(bookOf(document)));return;}
    if(!window.fetch||!window.DOMParser){done(null);return;}
    fetch(KOMEDIIA).then(function(r){return r.ok?r.text():"";}).catch(function(){return "";}).then(function(html){
      var b=null;try{b=bookOf(new DOMParser().parseFromString(html||"","text/html"));}catch(e){}
      done(b?scenes(b):null);
    });
  }

  /* ---- the snapshot ---- */
  function plugin(){
    var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform()||!C.getPlatform||C.getPlatform()!=="ios")return null;
    /* an older iPhone app has no widgetFeed: its native side lists Purr's methods, and this one is not among them */
    var has=(C.PluginHeaders||[]).some(function(x){return x.name==="Purr"&&(x.methods||[]).some(function(m){return m.name==="widgetFeed";});});
    if(!has)return null;
    var V=window.VV,P=V&&V.plugin?V.plugin("Purr"):((C.Plugins&&C.Plugins.Purr)||(C.registerPlugin&&C.registerPlugin("Purr")));
    return P&&P.widgetFeed?P:null;
  }
  /* index.html sends all three parts, komediia.html only the book; a part that could not be read is left out */
  function snap(done){
    comedy(function(c){
      if(PAGE===KOMEDIIA){done(c?{v:1,ln:lang(),c:c}:null);return;}
      longreads(function(l){var s={v:1,ln:lang(),tema:tema(),n:news(),l:l,k:calendar()};if(c)s.c=c;done(s);});
    });
  }
  var wt=null,last="";
  function push(now){
    var P=plugin();if(!P)return;
    clearTimeout(wt);wt=setTimeout(function(){snap(function(s){
      if(!s)return;
      var j=JSON.stringify(s);if(j===last)return;last=j;
      try{P.widgetFeed({snap:j}).catch(function(){last="";});}catch(e){last="";}
    });},now===true?0:900);
  }

  /* ---- a tap on the widget: open the paper and go to the article ---- */
  var css=document.createElement("style");
  css.textContent=".vv-w-hit{outline:2px solid #ffd257;outline-offset:6px;border-radius:14px;transition:outline-color 1.2s}.vv-w-hit.vv-w-off{outline-color:transparent}";
  document.head.appendChild(css);
  function go(k,cal){
    var el=null,sec=cal?"kalendar":"novyny";
    if(cal)el=document.querySelector('#kalendar li[data-k="'+k+'"]');
    else{var L=articles();for(var i=0;i<L.length;i++)if(key(L,i)===k){el=L[i];break;}}
    if(location.hash==="#"+sec)location.hash="";
    location.hash=sec;   /* the app opens that section (index.html hashNav), the wide-screen menu too */
    if(!el)return;
    setTimeout(function(){
      try{el.scrollIntoView({behavior:"smooth",block:"start"});}catch(e){el.scrollIntoView();}
      el.classList.remove("vv-w-off");el.classList.add("vv-w-hit");
      setTimeout(function(){el.classList.add("vv-w-off");},1600);
      setTimeout(function(){el.classList.remove("vv-w-hit","vv-w-off");},3000);
    },450);
  }
  function fromHash(){
    var m=/^#(w|kal)=([A-Za-z0-9_-]+)$/.exec(location.hash);if(!m)return;
    try{history.replaceState(history.state,"",location.pathname+location.search);}catch(e){}
    go(m[2],m[1]==="kal");
  }
  if(PAGE!==KOMEDIIA)window.addEventListener("hashchange",fromHash);
  window.VV_WIDGET={go:go,push:push,snap:snap};

  function start(){
    if(PAGE===KOMEDIIA){
      /* the reader marks a scene as read while scrolling; send the marks when the reader moves on or leaves */
      push();window.addEventListener("hashchange",function(){push();});
      window.addEventListener("pagehide",function(){push(true);});
      document.addEventListener("visibilitychange",function(){if(document.hidden)push(true);});
      return;
    }
    setTimeout(fromHash,300);
    push();
    if(window.VV&&window.VV.onLang)window.VV.onLang(function(){push();});
    /* back from Новинарня with another theme, or a new paper after an update */
    document.addEventListener("visibilitychange",function(){if(!document.hidden)push();});
  }
  if(document.readyState==="complete")start();else window.addEventListener("load",start);
})();
