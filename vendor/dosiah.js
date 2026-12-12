/* Досягнення: один спільний лічильник на всі сторінки Вайбкет FM.
   Рахує години радіо, прочитане в газеті, натиснуті кнопки, почутого «Щедрика», секунди диско й пози вогінгу на 105.5; старі лічильники (погладжування, вайби,
   колонка, секунди на 88.1) читає, як вони є, і нічого в них не пише. На кожне досягнення три рівні: Довідка → Грамота → Медаль.
   Усе живе в localStorage цього пристрою (ключі vv-ach:w0…w7, vv-ach-peers, vv-ach-seeded). На спарених у Котобанку пристроях внески складаються (див. snapshot/absorb):
   у кожного пристрою свій внесок, що тільки росте; спільне число — сума внесків, прочитане й станції об'єднуються.
   Скрипт стоїть на кожній сторінці, тож не має права ні кинути виняток, ні піти в мережу.

   VV_ACH: bump(kind,n) · listen(station,sec) · seen(key) · state() · on(fn) · tx(key,vars) · lang() · device() · snapshot() · absorb(obj,device) · gameCenter() · showGameCenter() */
(function(){
  "use strict";
  if(window.VV_ACH)return;
  var LS="vv-ach",CAP=1e9,LANGS=["uk","en","nl","de","pl","ar","zh","ru"];
  var DEFS=[["radio",[3600,36000,360000],"📻"],["waves",[3,7,12],"🎚"],["gazeta",[10,40,120],"🗞"],["kolonka",[5,15,30],"✍️"],
            ["btn",[100,1000,10000],"🔘"],["shch",[1,12,100],"🔔"],["disko",[300,3600,36000],"🪩"],["vog",[10,100,1000],"💃"],["pet",[10,100,1000],"🐾"],["vibe",[10,100,1000],"❤️"]];
  var COUNTS=["btn","shch","disko","vog"];                 /* plain counters a page may add to; disko is seconds of disco on 105.5, vog is poses there */
  /* only what the toast needs; the page brings the rest in vendor/dosiah-text.js */
  var TX={
    uk:{a_radio:"Радіо",a_waves:"Усі хвилі",a_gazeta:"Газета",a_kolonka:"Колонка",a_btn:"Кнопки",a_shch:"Щедрик",a_disko:"Диско",a_vog:"Вогінг",a_pet:"Гладити",a_vibe:"Вайб",lv1:"Довідка",lv2:"Грамота",lv3:"Медаль",toast:"нове досягнення"},
    en:{a_radio:"Radio",a_waves:"All the waves",a_gazeta:"Newspaper",a_kolonka:"Column",a_btn:"Buttons",a_shch:"Shchedryk",a_disko:"Disco",a_vog:"Voguing",a_pet:"Petting",a_vibe:"Vibe",lv1:"Certificate",lv2:"Diploma",lv3:"Medal",toast:"new achievement"},
    nl:{a_radio:"Radio",a_waves:"Alle golven",a_gazeta:"Krant",a_kolonka:"Column",a_btn:"Knoppen",a_shch:"Sjtsjedryk",a_disko:"Disco",a_vog:"Voguing",a_pet:"Aaien",a_vibe:"Vibe",lv1:"Verklaring",lv2:"Oorkonde",lv3:"Medaille",toast:"nieuwe prestatie"},
    de:{a_radio:"Radio",a_waves:"Alle Wellen",a_gazeta:"Zeitung",a_kolonka:"Kolumne",a_btn:"Knöpfe",a_shch:"Schtschedryk",a_disko:"Disco",a_vog:"Voguing",a_pet:"Kraulen",a_vibe:"Vibe",lv1:"Bescheinigung",lv2:"Urkunde",lv3:"Medaille",toast:"neue Errungenschaft"},
    pl:{a_radio:"Radio",a_waves:"Wszystkie fale",a_gazeta:"Gazeta",a_kolonka:"Felieton",a_btn:"Przyciski",a_shch:"Szczedryk",a_disko:"Disco",a_vog:"Voguing",a_pet:"Głaski",a_vibe:"Vibe",lv1:"Zaświadczenie",lv2:"Dyplom",lv3:"Medal",toast:"nowe osiągnięcie"},
    ar:{a_radio:"الراديو",a_waves:"كل الموجات",a_gazeta:"الجريدة",a_kolonka:"العمود",a_btn:"الأزرار",a_shch:"شيدريك",a_disko:"الديسكو",a_vog:"الفوغ",a_pet:"المداعبة",a_vibe:"الفايب",lv1:"إفادة",lv2:"شهادة تقدير",lv3:"ميدالية",toast:"إنجاز جديد"},
    zh:{a_radio:"电台",a_waves:"所有频率",a_gazeta:"报纸",a_kolonka:"专栏",a_btn:"按钮",a_shch:"《谢德里克》",a_disko:"迪斯科",a_vog:"Voguing",a_pet:"撸猫",a_vibe:"氛围",lv1:"证明",lv2:"奖状",lv3:"奖章",toast:"新成就"},
    ru:{a_radio:"Радио",a_waves:"Все волны",a_gazeta:"Газета",a_kolonka:"Колонка",a_btn:"Кнопки",a_shch:"Щедрик",a_disko:"Диско",a_vog:"Вогинг",a_pet:"Гладить",a_vibe:"Вайб",lv1:"Справка",lv2:"Грамота",lv3:"Медаль",toast:"новое достижение"}
  };

  /* ---- storage that may be missing, full or spoiled ----
     Two pages of the app can be open at once (in «Вайбкет Офіс» the radio and a page live side by side), and localStorage gives no
     way to add to a shared number without one page overwriting the other. So every open page takes a slot of its own
     (vv-ach:w0 … w7, held through a Web Lock for as long as the page lives) and writes only there; the device's share is the sum
     of the slots. Without Web Locks everyone shares slot 0, as carefully as that allows. */
  var mem={},SLOTS=8,slot=null,buf=null,free=null;         /* mem: this visit's copy, for when the storage refuses; buf: counted before the slot was known */
  function ls(k){try{var v=localStorage.getItem(k);return v;}catch(e){return mem[k]===undefined?null:mem[k];}}
  function put(k,v){mem[k]=v;try{localStorage.setItem(k,v);}catch(e){}}
  function num(v){v=Math.floor(+v);return v>0&&v<=CAP?v:0;}                /* a whole number from 1 to a billion, anything else is rubbish and counts as nothing */
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function json(k){var o=null;try{o=JSON.parse(ls(k)||"null");}catch(e){}return obj(o);}
  function secs(o){var r={};Object.keys(obj(o)).slice(0,40).forEach(function(k){var v=num(o[k]);if(v&&/^[a-z0-9_-]{1,20}$/.test(k))r[k]=v;});return r;}
  function ids(a,re,max){var seen={},r=[];(Array.isArray(a)?a:[]).slice(0,max).forEach(function(h){if(typeof h==="string"&&re.test(h)&&!seen[h]){seen[h]=1;r.push(h);}});return r;}
  var HASH=/^[a-z0-9]{1,8}$/,COL=/^[^\s]{1,40}$/;
  function levels(g){var r={};g=obj(g);DEFS.forEach(function(d){var l=num(g[d[0]]);if(l)r[d[0]]=Math.min(l,3);});return r;}
  function counts(c){var r={};c=obj(c);COUNTS.forEach(function(k){r[k]=num(c[k]);});return r;}
  function share(o){o=obj(o);return {c:counts(o.c),st:secs(o.st),read:ids(o.read,HASH,5000),col:ids(o.col,COL,500),pet:num(o.pet),vibe:num(o.vibe),got:levels(o.got)};}
  function key(i){return LS+":w"+i;}
  function into(a,b){COUNTS.forEach(function(k){a.c[k]=num(a.c[k]+b.c[k]);});
    Object.keys(b.st).forEach(function(k){a.st[k]=num((a.st[k]||0)+b.st[k]);});
    b.read.forEach(function(h){if(a.read.indexOf(h)<0)a.read.push(h);});
    Object.keys(b.got).forEach(function(k){if(b.got[k]>(a.got[k]||0))a.got[k]=b.got[k];});return a;}
  function peersNow(){var p=json(LS+"-peers"),r={};Object.keys(p).slice(0,20).forEach(function(d){if(/^[a-z0-9]{8}$/.test(d))r[d]=share(p[d]);});return r;}
  function load(){                                 /* everything this device has counted, in every slot, plus what the paired devices brought */
    var s=share(null);for(var i=0;i<SLOTS;i++)into(s,share(json(key(i))));
    if(buf)into(s,buf);
    return {v:1,c:s.c,st:s.st,read:s.read,got:s.got,peers:peersNow(),seeded:ls(LS+"-seeded")?1:0};
  }
  function write(fn){                              /* only this page's own slot is ever written */
    if(slot===null){buf=buf||share(null);fn(buf);return;}
    var s=share(json(key(slot)));if(buf){into(s,buf);buf=null;}
    fn(s);put(key(slot),JSON.stringify({c:s.c,st:s.st,read:s.read,got:s.got}));
  }
  function claim(i){
    if(i>=SLOTS){slot=0;write(function(){});return;}
    navigator.locks.request(LS+"-w"+i,{ifAvailable:true},function(lock){
      if(!lock){claim(i+1);return;}
      slot=i;write(function(){});emit();return new Promise(function(res){free=res;});   /* kept while the page is on screen */
    }).catch(function(){});
  }
  /* a page left for the back-forward cache gives its slot up (a held lock would keep it out of that cache) and takes one again on return */
  function leave(){if(free){var f=free;free=null;slot=null;f();}}
  function back(){if(slot===null&&!free)try{claim(0);}catch(e){slot=0;}}
  function legacy(){var col=[];try{col=JSON.parse(ls("col-seen")||"[]");}catch(e){}
    return {pet:num(ls("pet-strokes")),vibe:num(ls("vibe-total")),col:ids(col,COL,500),s881:num(ls("vv-listen-881"))};}
  /* this device's own share: the new counters plus the old ones as they stand */
  function mine(s){var L=legacy(),st={};Object.keys(s.st).forEach(function(k){st[k]=s.st[k];});
    if(L.s881>(st.sumishi||0))st.sumishi=L.s881;
    return {c:counts(s.c),st:st,read:s.read,col:L.col,pet:L.pet,vibe:L.vibe};}

  /* ---- the totals: own share plus every paired device's ---- */
  function totals(s){
    var all=[mine(s)],st={},read={},col={},t={pet:0,vibe:0};COUNTS.forEach(function(k){t[k]=0;});
    Object.keys(s.peers).forEach(function(d){all.push(s.peers[d]);});
    all.forEach(function(a){COUNTS.forEach(function(k){t[k]+=a.c[k];});t.pet+=a.pet;t.vibe+=a.vibe;
      Object.keys(a.st).forEach(function(k){st[k]=(st[k]||0)+a.st[k];});
      a.read.forEach(function(h){read[h]=1;});a.col.forEach(function(h){col[h]=1;});});
    var radio=0,waves=0;Object.keys(st).forEach(function(k){radio+=st[k];if(st[k]>=60)waves++;});
    return {radio:num(radio),waves:waves,gazeta:Object.keys(read).length,kolonka:Object.keys(col).length,btn:num(t.btn),shch:num(t.shch),disko:num(t.disko),vog:num(t.vog),pet:num(t.pet),vibe:num(t.vibe)};
  }
  function levelOf(n,lv){return n>=lv[2]?3:n>=lv[1]?2:n>=lv[0]?1:0;}
  function state(){var s=load(),t=totals(s);
    return DEFS.map(function(d){var n=t[d[0]],l=levelOf(n,d[1]);return {id:d[0],icon:d[2],n:n,level:l,next:l<3?d[1][l]:null,levels:d[1].slice(),got:s.got[d[0]]||0};});}

  /* ---- a level reached: remembered, and announced unless it came quietly (first run, another device's share) ---- */
  var fns=[];
  function emit(){fns.forEach(function(f){try{f();}catch(e){}});}
  function check(quiet){var s=load(),t=totals(s),news=[];
    DEFS.forEach(function(d){var l=levelOf(t[d[0]],d[1]);if(l>(s.got[d[0]]||0))news.push([d[0],l,d[2]]);});
    if(news.length){write(function(w){news.forEach(function(n){w.got[n[0]]=n[1];});});later(gcSync,50);}
    return quiet?[]:news;}
  function commit(fn,quiet){write(fn);var news=check(quiet);news.forEach(function(n){toast(n[0],n[1],n[2]);});emit();
    try{window.VV_KOTOSYNC&&VV_KOTOSYNC.touch&&VV_KOTOSYNC.touch();}catch(e){}}        /* paired devices hear of it when the sync is running on this page */

  /* ---- paired devices (the pairing is Котобанк's): each sends only its own share, and keeps the largest it has seen of every other ---- */
  function snapshot(){var m=mine(load());return {v:1,c:m.c,st:m.st,read:m.read,col:m.col,pet:m.pet,vibe:m.vibe};}
  function absorb(o,d){
    if(!/^[a-z0-9]{8}$/.test(String(d))||d===device()||!o||typeof o!=="object")return false;
    var inc=share(o),P=peersNow(),cur=P[d],ch=false;
    if(!cur){if(Object.keys(P).length>=20)return false;cur=share(null);}
    COUNTS.forEach(function(k){if(inc.c[k]>cur.c[k]){cur.c[k]=inc.c[k];ch=true;}});
    ["pet","vibe"].forEach(function(k){if(inc[k]>cur[k]){cur[k]=inc[k];ch=true;}});
    Object.keys(inc.st).forEach(function(k){if(inc.st[k]>(cur.st[k]||0)){cur.st[k]=inc.st[k];ch=true;}});
    ["read","col"].forEach(function(k){inc[k].forEach(function(h){if(cur[k].indexOf(h)<0){cur[k].push(h);ch=true;}});});
    if(!ch)return false;
    P[d]={c:cur.c,st:cur.st,read:cur.read,col:cur.col,pet:cur.pet,vibe:cur.vibe};put(LS+"-peers",JSON.stringify(P));
    check(true);emit();return true;                 /* a level reached through another device's share comes without fanfare */
  }
  function ride(){try{if(window.VV_KOTOSYNC&&VV_KOTOSYNC.ride){VV_KOTOSYNC.ride("ach",{snap:snapshot,absorb:absorb});return true;}}catch(e){}return false;}

  /* ---- words ---- */
  function lang(){var l=ls("lang")||"uk";return TX[l]?l:l==="ru"?"uk":"en";}
  function tx(k,vars){var l=lang(),v=(TX[l]&&TX[l][k])||TX.en[k]||TX.uk[k]||"";
    return String(v).replace(/\{(\w+)\}/g,function(m,n){return vars&&vars[n]!==undefined?vars[n]:m;});}

  /* ---- the toast and its chime: self-contained, the page needs nothing ----
     The whole toast is a link to the award it announces: dosiahnennia.html#<id>-<level> opens that card and that award. Every page lies beside that one. */
  function toast(id,lv,icon){
    try{
      if(!document.getElementById("vvach-css")){var c=document.createElement("style");c.id="vvach-css";
        c.textContent=".vvach-toast{position:fixed;left:50%;bottom:calc(86px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:min(92vw,420px);"+
          "border-radius:16px;background:#fbf3dc;color:#3a1f10;border:2px solid #c79a3c;box-shadow:0 10px 30px #000a;"+
          "font:14px/1.3 'PT Mono',ui-monospace,monospace;animation:vvach-in .45s cubic-bezier(.2,1.4,.4,1) both}"+
          ".vvach-toast a{display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:14px;color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}"+
          ".vvach-toast a:focus-visible{outline:3px solid #8a2a1c;outline-offset:3px}"+
          ".vvach-toast i{font-style:normal;font-size:26px}.vvach-toast b{display:block;font:400 18px/1.15 'Yeseva One',Georgia,serif;color:#8a2a1c}"+
          ".vvach-toast small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.75}"+
          "@keyframes vvach-in{from{opacity:0;transform:translate(-50%,24px)}}";
        document.head.appendChild(c);}
      var d=document.createElement("div");d.className="vvach-toast";d.setAttribute("role","status");d.dir=lang()==="ar"?"rtl":"ltr";
      d.innerHTML="<a><i></i><span><small></small><b></b></span></a>";d.firstChild.href="dosiahnennia.html#"+id+"-"+lv;
      d.querySelector("i").textContent=lv===3?"🏅":lv===2?"📜":"📄";
      d.querySelector("small").textContent=tx("toast")+" · "+tx("lv"+lv);
      d.querySelector("b").textContent=icon+" "+tx("a_"+id);
      (document.body||document.documentElement).appendChild(d);
      setTimeout(function(){d.remove();},5200);
      chime(lv);
    }catch(e){}
  }
  function chime(lv){
    try{if(ls("ui-sound")==="0")return;var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      /* while the radio plays, chime through its own audio: on iPhone a second AudioContext, opened and closed over a
         playing station, could leave the station silent */
      var R=window.VV_RADIO_TAP,own=!(R&&R.ctx&&R.ctx.state==="running");
      var a=own?new AC():R.ctx,t=a.currentTime+.02;[0,4,7,12].slice(0,lv+1).forEach(function(st,i){
        var o=a.createOscillator(),g=a.createGain();o.type="triangle";o.frequency.value=523.25*Math.pow(2,st/12);
        g.gain.setValueAtTime(0,t+i*.11);g.gain.linearRampToValueAtTime(.07,t+i*.11+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.5);
        o.connect(g);g.connect(a.destination);o.start(t+i*.11);o.stop(t+i*.11+.55);});
      if(own)setTimeout(function(){try{a.close();}catch(e){}},1600);
    }catch(e){}
  }

  /* ---- Game Center, in the iOS app from 1.1 on: every level earned here is also an achievement there, vv.<id>.<level> (vv.radio.1 …).
     The list itself lives in App Store Connect (app/gamecenter/achievements.json). On the web, and in an app without the native
     GameCenter plugin (1.0, which may still get this script over the air), there is no plugin and none of this does anything.
     Each launch of the app sends what is earned once (Game Center keeps an earned achievement however often it hears of it, and the
     player may have switched accounts since), then only what is newly earned. ---- */
  var gcBusy=false,gcAgain=false;
  function later(f,ms){try{setTimeout(f,ms);}catch(e){}}
  function gc(){try{var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform()||!(C.PluginHeaders||[]).some(function(x){return x.name==="GameCenter";}))return null;
    return (C.Plugins&&C.Plugins.GameCenter)||(C.registerPlugin&&C.registerPlugin("GameCenter"))||null;}catch(e){return null;}}
  /* Game Center's «welcome back» banner, shown when the app first talks to Game Center, takes the sound from the radio and the station
     goes mute. So the app talks to Game Center only while no station plays: the sync waits for the radio to be switched off. */
  var gcWait=false;
  function playing(){try{return !!(window.VV_RADIO_PLAYING&&window.VV_RADIO_PLAYING());}catch(e){return false;}}
  /* Even waiting for silence was not enough: sign-in could start a second before «Увімкнути звук» and its banner still landed on the
     station. So the app talks to Game Center only after the listener has opened it themselves (the Game Center button on
     «Досягнення»), once per launch; from then on, earned levels go there as before. */
  function gcOk(){try{return sessionStorage.getItem(LS+"-gcok")==="1";}catch(e){return false;}}
  function gcSync(){
    if(!gcOk())return;
    if(playing()){if(!gcWait){gcWait=true;later(function(){gcWait=false;gcSync();},10000);}return;}
    try{var G=gc();if(!G)return;if(gcBusy){gcAgain=true;return;}
      var sent={},want=[];try{sent=JSON.parse(sessionStorage.getItem(LS+"-gc")||"{}")||{};}catch(e){}
      state().forEach(function(a){for(var l=1;l<=Math.max(a.level,a.got);l++){var id="vv."+a.id+"."+l;if(!sent[id])want.push(id);}});
      if(!want.length)return;gcBusy=true;try{window.VV_ALOG&&window.VV_ALOG("game center: report "+want.length);}catch(e){}
      G.report({ids:want}).then(function(r){gcBusy=false;
        if(r&&r.ok){var s={};try{s=JSON.parse(sessionStorage.getItem(LS+"-gc")||"{}")||{};}catch(e){}want.forEach(function(id){s[id]=1;});try{sessionStorage.setItem(LS+"-gc",JSON.stringify(s));}catch(e){}}
        if(gcAgain){gcAgain=false;gcSync();}
      },function(){gcBusy=false;gcAgain=false;});
    }catch(e){gcBusy=false;}
  }
  /* Game Center's banner or sheet has been over the page: the app's fixed bars get put back in place (index.html listens) */
  function gcPassed(){[0,1500,4500].forEach(function(ms){later(function(){try{window.dispatchEvent(new Event("vv-native-ui"));}catch(e){}},ms);});}
  function gcShow(){var G=gc();if(!G)return Promise.resolve({shown:false});try{sessionStorage.setItem(LS+"-gcok","1");}catch(e){}return G.show().then(function(r){later(gcSync,0);gcPassed();return r;});}
  try{var G0=gc();if(G0){if(G0.addListener)G0.addListener("signedIn",function(){try{window.VV_ALOG&&window.VV_ALOG("game center: signed in");}catch(e){}try{sessionStorage.removeItem(LS+"-gc");}catch(e){}gcSync();gcPassed();});
    later(gcSync,2500);}}catch(e){}

  /* ---- what the pages call ---- */
  function hash(str){var h=2166136261;str=String(str);for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
  function bump(kind,n){if(COUNTS.indexOf(kind)<0)return;n=n===undefined?1:num(n);if(!n)return;commit(function(s){s.c[kind]=num(s.c[kind]+n);});}
  function listen(station,sec){sec=num(sec);if(!sec||!/^[a-z0-9_-]{1,20}$/.test(String(station)))return;commit(function(s){s.st[station]=num((s.st[station]||0)+sec);});}
  function seen(key){var h=hash(key);commit(function(s){if(s.read.indexOf(h)<0&&s.read.length<5000)s.read.push(h);});}
  function device(){var d=ls("koto-dev");
    if(!/^[a-z0-9]{8}$/.test(d||"")){d="";while(d.length<8)d+=Math.random().toString(36).slice(2);d=d.slice(0,8);try{localStorage.setItem("koto-dev",d);}catch(e){}}return d;}

  /* ---- every press of a button, a tile or a link, on whatever page: a finger's, not a script's ---- */
  var pend=0,ft=0;
  function flush(){clearTimeout(ft);ft=0;if(pend){var n=pend;pend=0;bump("btn",n);}}
  try{
    document.addEventListener("click",function(e){var t=e.target;if(e.isTrusted===false||!t||!t.closest)return;
      if(t.closest('button,a[href],summary,[role="button"],input[type="button"],input[type="submit"]')){pend++;if(!ft)ft=setTimeout(flush,400);}},true);
    window.addEventListener("pagehide",function(){flush();if(navigator.locks&&navigator.locks.request)leave();});
    window.addEventListener("pageshow",function(e){if(e.persisted&&navigator.locks&&navigator.locks.request)back();});
    document.addEventListener("visibilitychange",function(){if(document.hidden)flush();});
  }catch(e){}

  /* the first visit after the counters appeared: what was earned before is noted without fanfare */
  try{if(!ls(LS+"-seeded")){check(true);put(LS+"-seeded","1");}}catch(e){}
  try{if(navigator.locks&&navigator.locks.request)claim(0);else slot=0;}catch(e){slot=0;}
  try{window.addEventListener("storage",function(e){if(!e.key||e.key.indexOf(LS)===0)emit();});}catch(e){}

  if(!ride())try{window.addEventListener("load",ride);}catch(e){}
  window.VV_ACH={bump:bump,listen:listen,seen:seen,state:state,snapshot:snapshot,absorb:absorb,on:function(f){if(typeof f==="function")fns.push(f);},
    tx:tx,lang:lang,device:device,gameCenter:function(){return !!gc();},showGameCenter:gcShow,LANGS:LANGS,NAMES:{uk:"УКР",en:"EN",nl:"NL",de:"DE",pl:"PL",ar:"عربي",zh:"中文",ru:"РУС"},TX:TX,DEFS:DEFS};
})();
