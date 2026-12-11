/* Годинник: what the Apple Watch shows of the day, and what it may change.
   index.html loads this file. It reads what the app already keeps on this phone, the same way its own pages read it
   (Справи: "spravy", Котобанк: VV_KOTO and "kotobank-day", Вайбометр: "vibe-total", Рація: "vv-racia-unread"),
   and hands one snapshot to the watch through Purr.watchDay (App/WatchLink.swift). Every label in it is already
   in the phone's language (Вавилон), so the watch speaks the same 8 languages without a dictionary of its own.
   The watch may ask for four things, which arrive as Purr "watchday" events:
     done {id, part}  mark one of today's chores done (part 1) or its two-minute version (part .5), as spravy.html does;
     bonus            collect Котобанк's daily bonus, as kotobank.html does when it opens;
     tune {s}         set a station and play it, the way «Мій пульт» does (index.html#tune=…);
     sync             send the snapshot again.
   Nothing here leaves the phone–watch pair. Private sections (Тиха кімната, Гроші без паніки) are never read. */
(function(){
  "use strict";
  function start(){
    var V=window.VV;if(!V||!V.plugin)return false;
    var P=V.plugin("Purr");if(!P||!P.watchDay||!P.addListener)return true;   /* the web, Android, or an older iPhone app */
    var t=V.t,tf=V.tf;

    /* ---- Справи's own words, copied from spravy.html (its TX.pre, TX.reward), so a chore reads the same on the wrist ---- */
    var PRE_E=["🍽","🗑","🧺","🛏","🪴","🧹","🛒","📚"],REW=[5,10,20];
    var PRE={
      uk:["Помити посуд","Винести сміття","Прання","Застелити ліжко","Полити квіти","Прибрати 10 хвилин","Купити продукти","Навчання 25 хвилин"],
      en:["Wash the dishes","Take out the trash","Laundry","Make the bed","Water the plants","Tidy up for 10 min","Buy groceries","Study for 25 min"],
      nl:["Afwassen","Afval buiten zetten","Was draaien","Bed opmaken","Planten water geven","10 minuten opruimen","Boodschappen doen","25 minuten studeren"],
      de:["Abwaschen","Müll rausbringen","Wäsche","Bett machen","Pflanzen gießen","10 Minuten aufräumen","Einkaufen","25 Minuten lernen"],
      pl:["Pozmywać naczynia","Wynieść śmieci","Pranie","Pościelić łóżko","Podlać kwiaty","Sprzątać 10 minut","Kupić jedzenie","Nauka 25 minut"],
      ru:["Помыть посуду","Вынести мусор","Стирка","Застелить кровать","Полить цветы","Убраться 10 минут","Купить продукты","Учёба 25 минут"],
      ar:["غسل الصحون","إخراج القمامة","الغسيل","ترتيب السرير","سقي الزهور","تنظيف 10 دقائق","شراء البقالة","دراسة 25 دقيقة"],
      zh:["洗碗","倒垃圾","洗衣服","铺床","浇花","打扫 10 分钟","买菜","学习 25 分钟"]};
    var REWARD={uk:"Справа",en:"Chore",nl:"Klusje",de:"Aufgabe",pl:"Sprawa",ru:"Дело",ar:"مهمة",zh:"家务"};
    function ln(){var l="uk";try{l=localStorage.getItem("lang")||"uk";}catch(e){}return PRE[l]?l:"en";}
    function choreName(c){return c.k!=null?(PRE[ln()][c.k]||PRE.uk[c.k]||""):String(c.n||"");}

    /* ---- the stations «Мій пульт» suggests for each part of the day (pult.html STATIONS) ---- */
    var ST={morning:"sumishi",day:"vals",evening:"ledi",night:"son"};
    function stName(s){var b=document.querySelector('.preset[data-s="'+s+'"]');if(!b)return "";
      var f=b.querySelector("b"),n=b.lastChild;return ((f?f.textContent:"")+" · "+t(String(n&&n.textContent||"").trim())).trim();}

    function js(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}}
    function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
    function sday(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}   /* the way Справи writes a day */

    function snap(){
      var K=window.VV_KOTO,D=js("spravy",null),s={v:1,ln:ln()};
      s.L={today:t("Сьогодні"),chores:t("Справи на сьогодні"),left:t("Лишилося справ: {1} з {2}"),allDone:t("Усе зроблено на сьогодні 🎉"),
        none:t("На сьогодні справ немає"),notYet:t("Список ще не починали"),addOnPhone:t("Нові справи додаються на телефоні, у «Справах»"),
        done:t("✓ Зроблено"),mini:t("⏱ 2 хвилини"),miniHint:t("Двохвилинна версія дає половину котобаксів"),streak:t("🔥 серія: {1} дн."),
        bank:t("Котобанк"),bal:t("На рахунку: {1} 🐾"),bonus:t("Забрати бонус +5 🐾"),bonusWaits:t("бонус чекає"),bonusTaken:t("бонус забрано"),
        station:t("Станція під настрій"),play:t("Увімкнути на телефоні"),vibes:t("Вайбометр: {1}"),racia:t("Нових слів у Рації: {1}"),
        wake:t("Відкрий Вайбкет FM на телефоні, і тут з'являться твої справи й Котобанк."),away:t("Телефон не на зв'язку"),
        doneShort:t("Справи"),bankShort:t("Котобанк: {1} 🐾")};
      if(D&&Array.isArray(D.list)){
        s.sp={streak:+D.streak||0,lastDay:String(D.lastDay||""),list:D.list.filter(function(c){return c&&!c.gone;}).map(function(c){
          return {id:+c.id||0,e:c.k!=null?(PRE_E[c.k]||"✨"):String(c.e||"✨"),n:choreName(c),rep:+c.rep||0,
            last:c.last?String(c.last):null,lastT:c.lastT?Math.round(+c.lastT):null,rw:REW[c.sz]||REW[1],mini:c.k!=null};})};
      }
      if(K){var ch=K.chain()||[];
        s.kb={bal:Math.round(K.balance()||0),day:String(get("kotobank-day")||""),
          ops:ch.slice(1).slice(-3).reverse().map(function(b){return {a:Math.round(+b.a||0),r:t(String(b.r||"")),t:Math.round(+b.t||0)};})};
      }
      s.st={};Object.keys(ST).forEach(function(p){s.st[p]={s:ST[p],n:stName(ST[p])};});
      s.vibes=parseInt(get("vibe-total"),10)||0;
      var u=js("vv-racia-unread",{})||{},n=0;Object.keys(u).forEach(function(k){n+=+u[k]||0;});s.rac=n;
      return s;
    }

    var wt=null;
    function push(){clearTimeout(wt);wt=setTimeout(function(){try{P.watchDay({snap:JSON.stringify(snap())}).catch(function(){});}catch(e){}},300);}
    window.VV_WATCH_DAY={push:push,snap:snap};

    /* ---- the watch's taps ---- */
    function done(id,part){
      var D=js("spravy",null);if(!D||!Array.isArray(D.list))return;
      var c=D.list.filter(function(x){return x&&+x.id===id&&!x.gone;})[0],td=sday(new Date());if(!c||c.last===td)return;
      if(c.k==null)part=1;   /* only Справи's own chores have a two-minute version */
      c.last=td;c.lastT=Date.now();D.days=D.days||{};D.days[td]=(D.days[td]||0)+1;
      if(D.lastDay!==td){var y=new Date(Date.now()-864e5),yd=sday(y);D.streak=D.lastDay===yd?(D.streak||0)+1:1;D.lastDay=td;}
      try{localStorage.setItem("spravy",JSON.stringify(D));}catch(e){}
      var amt=Math.max(1,Math.round((REW[c.sz]||REW[1])*part)),K=window.VV_KOTO;
      var p=K?K.earn(amt,"✅ "+(REWARD[ln()]||REWARD.uk)+": "+choreName(c),true):null;
      if(p&&p.then)p.then(push,push);else push();
    }
    function bonus(){var K=window.VV_KOTO;if(!K||!K.daily){push();return;}var p=K.daily();if(p&&p.then)p.then(push,push);else push();}
    function tune(s){if(!/^[a-z0-9]+$/.test(s)||!document.querySelector('.preset[data-s="'+s+'"]'))return;location.hash="#tune="+s;}
    P.addListener("watchday",function(e){if(!e||!e.cmd)return;
      if(e.cmd==="done")done(parseInt(e.id,10),+e.part===.5?.5:1);
      else if(e.cmd==="bonus")bonus();
      else if(e.cmd==="tune")tune(String(e.s||""));
      else push();});

    /* ---- when to send it again: anything it is made of changes here or in a page open over the radio ---- */
    var KEYS={spravy:1,"kotobank-chain":1,"kotobank-day":1,"vibe-total":1,"vv-racia-unread":1,lang:1};
    addEventListener("storage",function(e){if(!e.key||KEYS[e.key])push();});
    addEventListener("kotobank",push);
    document.addEventListener("visibilitychange",function(){if(!document.hidden)push();});
    try{V.onLang(push);}catch(e){}
    setInterval(function(){if(!document.hidden)push();},60000);   /* the Вайбометр counts on this page, without an event */
    push();
    return true;
  }
  if(!start())addEventListener("DOMContentLoaded",start);
})();
