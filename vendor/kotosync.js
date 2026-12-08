/* Котосинк: один Котобанк на кількох пристроях власника.
   Спарювання кодом із 16 знаків (або QR «VVSYNC:<код>»). З коду на пристрої виводяться ключ шифрування й назва «кімнати»
   (PBKDF2 → AES-256-GCM); сам код нікуди не надсилається. Кожен спарений пристрій кладе на публічний MQTT-брокер Рації
   зашифрований знімок свого Котобанку: vaibvet/kotosync/v1/<кімната>/<пристрій>, retained, термін придатності 7 днів.
   Брокер і сторонні бачать лише шум; без коду знімок не прочитати й не підробити.

   Знімки зливаються, а не перезаписуються, тому порядок і повтори не важать:
     ланцюжок    — об'єднання операцій за їхніми номерами (VV_KOTO.merge);
     скарбнички  — у кожного пристрою свій внесок, що лише росте; сума внесків і є скарбничка;
     мерч        — куплене об'єднується; вигляд картки й кота бере той, хто змінив останнім;
     тиждень відсотків — пізніший.
   Котобакси — гра без цінності. Потрібні vendor/kotobank.js і mqtt.

   Разом із Котобанком у тому самому знімку їдуть «пасажири» (досягнення): див. ride().

   VV_KOTOSYNC: available() · paired() · start(code?) → код · stop() · code() · qr() · status() · ready() → Promise · touch() · ride(name,{snap,absorb}) · onChange(fn) · parse(text) */
(function(){
  "use strict";
  if(window.VV_KOTOSYNC)return;
  var BROKER="wss://broker.emqx.io:8084/mqtt",TP="vaibvet/kotosync/v1/",ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",LS="koto-sync",EXP=604800;
  var K=window.VV_KOTO,subtle=window.crypto&&crypto.subtle;
  function ok(){return !!(K&&K.merge&&subtle&&window.mqtt&&window.TextEncoder);}
  function get(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
  function set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  function parse(s){s=String(s||"").toUpperCase().replace(/^\s*VVSYNC:/,"").replace(/[^A-Z0-9]/g,"");return new RegExp("^["+ALPH+"]{16}$").test(s)?s:null;}
  function fresh(){var r=crypto.getRandomValues(new Uint8Array(16)),s="";for(var i=0;i<16;i++)s+=ALPH[r[i]%32];return s;}
  function pretty(s){return s.replace(/(.{4})(?=.)/g,"$1-");}
  var st=get(LS,{})||{};      /* {s: the pairing code, at: last exchange, peers: {device: last seen}, look, mt} — stays on this device */

  /* ---- the code becomes a key and a room; nothing else ever leaves the device unencrypted ---- */
  var keys=null;
  function derive(secret){
    if(keys&&keys.s===secret)return Promise.resolve(keys);
    var te=new TextEncoder();
    return subtle.importKey("raw",te.encode(secret),"PBKDF2",false,["deriveBits"]).then(function(base){
      return subtle.deriveBits({name:"PBKDF2",salt:te.encode("vaibket-kotosync-v1"),iterations:120000,hash:"SHA-256"},base,384);
    }).then(function(bits){var u=new Uint8Array(bits);
      return subtle.importKey("raw",u.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]).then(function(key){
        keys={s:secret,key:key,room:Array.prototype.map.call(u.slice(32,48),function(b){return ("0"+b.toString(16)).slice(-2);}).join("")};return keys;});});
  }
  function b64(u){var s="";for(var i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}
  function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
  function seal(k,obj){var iv=crypto.getRandomValues(new Uint8Array(12));
    return subtle.encrypt({name:"AES-GCM",iv:iv},k.key,new TextEncoder().encode(JSON.stringify(obj))).then(function(ct){var c=new Uint8Array(ct),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return b64(o);});}
  function unseal(k,str){var u;try{u=unb64(String(str));}catch(e){return Promise.resolve(null);}if(u.length<29)return Promise.resolve(null);
    return subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)},k.key,u.slice(12)).then(function(pt){return JSON.parse(new TextDecoder().decode(pt));}).catch(function(){return null;});}

  /* ---- what this device knows ---- */
  function three(a){return [0,1,2].map(function(i){var x=Math.round(+(a&&a[i])||0);return x>0&&x<1e7?x:0;});}
  function others(){var o=get("koto-jd",{})||{},me=K.device(),r={};Object.keys(o).forEach(function(d){if(d!==me&&/^[a-z0-9]{8}$/.test(d))r[d]=three(o[d]);});return r;}
  function total(mine,o){return [0,1,2].map(function(i){var s=mine[i];Object.keys(o).forEach(function(d){s+=o[d][i];});return s;});}
  function mineOf(o){var tot=three(get("kotobank-jars",[0,0,0])),none=[0,0,0],sum=total(none,o);return [0,1,2].map(function(i){return Math.max(0,tot[i]-sum[i]);});}   /* my share of the jars: what is there minus what the others put in */
  function merchNow(){var m=get("kotobank-merch",null)||{};return {own:Array.isArray(m.own)?m.own.filter(function(x){return typeof x==="string";}):[],skin:typeof m.skin==="string"?m.skin:"svitanok",wear:m.wear&&typeof m.wear==="object"?m.wear:{}};}
  function look(m){return JSON.stringify([m.skin,Object.keys(m.wear).sort().map(function(k){return [k,m.wear[k]];})]);}
  function stamp(){var l=look(merchNow());if(st.look!==l){st.mt=st.look===undefined&&l==='["svitanok",[]]'?0:Date.now();st.look=l;set(LS,st);}return st.mt||0;}   /* a change of the card or the cat's outfit made here gets the time it was made */
  /* ---- passengers: other small things of the owner's that paired devices should share ride in the same sealed snapshot, under x.<name>.
     ride(name, {snap() → object or null, absorb(object, device) → true if it changed anything}). A device that does not know a passenger ignores it. */
  var riders={};
  function ride(name,h){if(!/^[a-z]{1,12}$/.test(String(name))||!h||typeof h.snap!=="function"||typeof h.absorb!=="function")return;riders[name]=h;push();}
  function snapshot(){
    var o=others(),m=merchNow();o[K.device()]=mineOf(o);stamp();
    var snap={v:1,d:K.device(),tx:K.txs().map(function(x){return [x.u,x.t,x.a,x.r,x.k||0,x.g?1:0];}),j:o,m:{own:m.own.slice().sort(),skin:m.skin,wear:m.wear,mt:st.mt||0},w:+get("cb-week",0)||0},x={},any=false;
    Object.keys(riders).forEach(function(n){try{var v=riders[n].snap();if(v&&typeof v==="object"){x[n]=v;any=true;}}catch(e){}});
    if(any)snap.x=x;
    return snap;
  }
  /* ---- taking in another device's snapshot: union, never overwrite ---- */
  function absorb(msg){
    if(!msg||msg.v!==1||!/^[a-z0-9]{8}$/.test(msg.d||"")||!Array.isArray(msg.tx))return Promise.resolve(0);
    var list=msg.tx.map(function(a){return Array.isArray(a)?{u:a[0],t:a[1],a:a[2],r:a[3],k:a[4]||undefined,g:a[5]?1:0}:null;}).filter(Boolean);
    return K.merge(list).then(function(r){
      var me=K.device(),o=others(),mine=mineOf(o),ch=0,m=merchNow(),rm=msg.m,mch=false,w=+get("cb-week",0)||0;
      if(msg.j&&typeof msg.j==="object")Object.keys(msg.j).slice(0,50).forEach(function(d){
        if(!/^[a-z0-9]{8}$/.test(d))return;var v=three(msg.j[d]),cur=d===me?mine:(o[d]||[0,0,0]),nx=[0,1,2].map(function(i){return Math.max(cur[i],v[i]);});
        if(nx.join()!==cur.join()){ch=1;if(d===me)mine=nx;else o[d]=nx;}});
      if(ch){set("koto-jd",o);set("kotobank-jars",total(mine,o));}
      if(rm&&typeof rm==="object"){
        (Array.isArray(rm.own)?rm.own:[]).slice(0,200).forEach(function(id){if(typeof id==="string"&&id.length<40&&m.own.indexOf(id)<0){m.own.push(id);mch=true;}});
        stamp();
        if(isFinite(rm.mt)&&rm.mt>(st.mt||0)&&typeof rm.skin==="string"&&rm.wear&&typeof rm.wear==="object"){
          m.skin=rm.skin.slice(0,40);m.wear={};Object.keys(rm.wear).slice(0,8).forEach(function(k){if(typeof rm.wear[k]==="string")m.wear[k.slice(0,10)]=rm.wear[k].slice(0,40);});
          st.mt=rm.mt;st.look=look(m);mch=true;}
        if(mch){set("kotobank-merch",m);ch=1;}
      }
      if(isFinite(msg.w)&&msg.w>w&&msg.w<1e5){try{localStorage.setItem("cb-week",String(Math.round(msg.w)));}catch(e){}}
      if(msg.x&&typeof msg.x==="object")Object.keys(riders).forEach(function(n){var v=msg.x[n];if(v&&typeof v==="object"){try{if(riders[n].absorb(v,msg.d))ch=1;}catch(e){}}});
      st.peers=st.peers||{};st.peers[msg.d]=Date.now();st.at=Date.now();set(LS,st);
      return (r&&r.added||0)+ch;
    });
  }

  /* ---- the link ---- */
  var cl=null,online=false,sent="",timer=0,pending=0,subscribed=0,fns=[],readyP=null,readyGo=null;
  function emit(n){fns.forEach(function(f){try{f(n||0);}catch(e){}});}
  function settle(){if(readyGo){var g=readyGo;readyGo=null;g();}}
  function push(force){
    clearTimeout(timer);
    timer=setTimeout(function(){
      if(!cl||!cl.connected||!keys||!st.s)return;
      var snap=snapshot(),str=JSON.stringify(snap);if(!force&&str===sent)return;
      seal(keys,snap).then(function(p){if(!cl||!cl.connected)return;sent=str;cl.publish(TP+keys.room+"/"+K.device(),p,{retain:true,qos:1,properties:{messageExpiryInterval:EXP}});});
    },force?50:700);
  }
  function begin(){
    if(!ok()||!st.s||cl)return;
    readyP=new Promise(function(res){readyGo=res;});setTimeout(settle,6000);
    derive(st.s).then(function(k){
      /* two roads when the page has them (vendor/dvi-dorohy.js): a network that closes port 8084 still lets the second one through */
      var dial=window.VV_DIAL||function(o){return mqtt.connect(BROKER,o);};
      try{cl=dial({protocolVersion:5,clientId:"ksync_"+K.device()+"_"+Math.random().toString(36).slice(2,6),clean:true,keepalive:30,reconnectPeriod:5000,connectTimeout:8000});}catch(e){cl=null;settle();return;}
      cl.on("connect",function(){online=true;emit();
        cl.subscribe(TP+k.room+"/+",function(){subscribed=Date.now();push(true);
          (function wait(){if(Date.now()-subscribed>1200&&!pending)settle();else setTimeout(wait,150);})();});});   /* the others' snapshots arrive right after subscribing */
      cl.on("close",function(){online=false;emit();});cl.on("error",function(){});cl.on("road",function(){emit();});
      cl.on("message",function(topic,buf){
        var d=String(topic).split("/").pop();if(d===K.device()||!buf||!buf.length||buf.length>900000)return;
        pending++;unseal(k,buf.toString()).then(function(msg){if(!msg||msg.d!==d)return 0;return absorb(msg);}).then(function(n){pending--;if(n)emit(n);push();},function(){pending--;});
      });
    }).catch(function(){settle();});
  }
  function start(code){
    if(!ok())return null;var s=code?parse(code):(st.s||fresh());if(!s)return null;
    if(st.s&&st.s!==s){halt();st.peers={};st.at=0;}                       /* a different code is a different household */
    st.s=s;st.peers=st.peers||{};set(LS,st);begin();return pretty(s);
  }
  function halt(){try{if(cl&&cl.connected&&keys)cl.publish(TP+keys.room+"/"+K.device(),"",{retain:true,qos:1});}catch(e){}   /* take my snapshot off the broker */
    try{if(cl)cl.end();}catch(e){}cl=null;online=false;keys=null;sent="";}
  function stop(){halt();delete st.s;st.peers={};st.at=0;set(LS,st);emit();}
  window.addEventListener("kotobank",function(){push();});
  document.addEventListener("visibilitychange",function(){if(!document.hidden)push();});

  window.VV_KOTOSYNC={
    available:ok,parse:parse,
    paired:function(){return !!st.s;},
    start:start,stop:stop,begin:begin,
    code:function(){return st.s?pretty(st.s):null;},
    qr:function(){return st.s?"VVSYNC:"+st.s:null;},
    status:function(){return {paired:!!st.s,online:online,devices:1+Object.keys(st.peers||{}).length,at:st.at||0,roads:cl&&cl.roads||null,ports:cl&&cl.ports||null};},   /* roads: which of the two exchange servers answers */
    ready:function(){return readyP||Promise.resolve();},
    touch:function(){push();},
    ride:ride,
    onChange:function(f){fns.push(f);}
  };
})();
