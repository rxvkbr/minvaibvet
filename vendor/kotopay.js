/* Котоперекази: твоя QR- і штрихкод-система як платіжна мережа для котобаксів.
   Кожен гаманець має код із восьми знаків. Отримати: показуєш QR або штрихкод (Code128). Надіслати: скануєш камерою чи вводиш код.

   Переказ v2 (грудень 2026): кожен переказ підписаний ключем, який є лише в гаманці відправника.
     · Ключ: ECDSA P-256, створюється на пристрої; закрита частина неекспортована й лежить в IndexedDB, тож її не витягне навіть сама сторінка.
     · Код гаманця виводиться з відкритого ключа (PBKDF2, 40 біт → 8 знаків). Код і ключ нерозлучні: підробити переказ «від» чужого коду
       можна, лише підібравши ключ із таким самим кодом, а це місяці роботи відеокарти заради котобаксів, які нічого не варті.
     · Переказ запечатаний AES-GCM ключем, виведеним із коду отримувача, і лежить у кімнаті, назва якої теж виведена з коду:
       vaibvet/koto/v2/<кімната>/<id>, retained, доки отримувач не забере. Брокер і сторонні бачать шум: ні хто, ні кому, ні скільки.
       Прочитати можна, лише знаючи код отримувача (його знає той, кому ти його показав).
     · Отримувач приймає переказ, тільки якщо: розпечатався; адресований йому; код відправника збігається з ключем; підпис правильний
       (підписано від, кому, скільки, id, час, картку); час не старший за 8 днів; цей id ще не приходив. Решту стирає з брокера.
   Старі перекази v1 (відкритий JSON без підпису, коди з 6 знаків) більше не приймаються: старий код гаманця вийшов з ужитку.
   Спарені пристрої (vendor/kotosync.js) мають кожен свій гаманець і свій ключ, як і раніше; котобакси сходяться через спільний ланцюжок.

   Котобакси — гра без цінності; переказ — лише блок у ланцюжку обох гаманців. Підпис доводить, хто надіслав, але не те, що в нього були
   ці котобакси: баланси живуть на пристроях, спільної книги немає. Потрібні vendor/kotobank.js, mqtt, jsQR, qrcode-generator, JsBarcode.

   VV_KOTOPAY: ready() → Promise<код|null> · me() → код або null, поки ключ не готовий · oldCode() · isOld(text) · connect()
               send(to, a, card?) → Promise<{ok,id} | {ok:false, why:"bad"|"money"|"na"}> · qrSvg · barcode · parse · scan · valid · onIncoming(fn) */
(function(){
  "use strict";
  if(window.VV_KOTOPAY)return;
  var BROKER="wss://broker.emqx.io:8084/mqtt",TP="vaibvet/koto/v2/",ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",LEN=8,
      ITER=100000,MAXAGE=8*864e5,SKEW=864e5,EXP=604800,DB="vv-kotopay",ST="k",SEEN="koto-seen2";
  var subtle=window.crypto&&crypto.subtle,te=window.TextEncoder?new TextEncoder():null;
  function valid(c){return typeof c==="string"&&new RegExp("^["+ALPH+"]{"+LEN+"}$").test(c);}
  function validId(s){return typeof s==="string"&&/^[a-z0-9]{6,24}$/.test(s);}
  function validCard(s){return typeof s==="string"&&/^[a-z0-9-]{1,32}$/.test(s);}
  function b64(u){u=new Uint8Array(u);var s="";for(var i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s);}
  function unb64(s){var b=atob(String(s)),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
  function hex(u){return Array.prototype.map.call(u,function(b){return ("0"+b.toString(16)).slice(-2);}).join("");}
  function has(o,k){return Object.prototype.hasOwnProperty.call(o,k);}

  /* ---- the code is the key's fingerprint: 40 bits of a slow hash of the public key, 5 bits a character ---- */
  var idCache={};
  function codeOf(spki){
    var k=b64(spki);if(idCache[k])return idCache[k];
    return idCache[k]=subtle.importKey("raw",spki,"PBKDF2",false,["deriveBits"]).then(function(base){
      return subtle.deriveBits({name:"PBKDF2",salt:te.encode("vaibket-kotopay-v2-id"),iterations:ITER,hash:"SHA-256"},base,40);
    }).then(function(bits){var u=new Uint8Array(bits),n=0,s="";
      for(var i=0;i<5;i++)n=n*256+u[i];                        /* 40 bits fit exactly in a double */
      for(var j=0;j<LEN;j++){s=ALPH[n%32]+s;n=Math.floor(n/32);}return s;});
  }
  /* ---- the recipient's code becomes an envelope key and a room; the code itself never goes on the wire ---- */
  var boxCache={};
  function box(code){
    if(boxCache[code])return boxCache[code];
    return boxCache[code]=subtle.importKey("raw",te.encode(code),"PBKDF2",false,["deriveBits"]).then(function(base){
      return subtle.deriveBits({name:"PBKDF2",salt:te.encode("vaibket-kotopay-v2-box"),iterations:ITER,hash:"SHA-256"},base,384);
    }).then(function(bits){var u=new Uint8Array(bits);
      return subtle.importKey("raw",u.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]).then(function(key){return {key:key,room:hex(u.slice(32,48))};});});
  }
  function seal(bx,obj){var iv=crypto.getRandomValues(new Uint8Array(12));
    return subtle.encrypt({name:"AES-GCM",iv:iv},bx.key,te.encode(JSON.stringify(obj))).then(function(ct){var c=new Uint8Array(ct),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return b64(o);});}
  function unseal(bx,str){var u;try{u=unb64(str);}catch(e){return Promise.resolve(null);}if(u.length<29)return Promise.resolve(null);
    return subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)},bx.key,u.slice(12)).then(function(pt){return JSON.parse(new TextDecoder().decode(pt));}).catch(function(){return null;});}
  function says(m){return te.encode(["vvkoto2",m.f,m.to,m.a,m.id,m.t,m.c||""].join("|"));}   /* every field is checked by a pattern first, so no "|" can hide inside */

  /* ---- my wallet: a key pair kept in IndexedDB, the private half not extractable ---- */
  function idb(){return new Promise(function(res,rej){var r=indexedDB.open(DB,1);
    r.onupgradeneeded=function(){r.result.createObjectStore(ST);};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};r.onblocked=function(){rej(new Error("blocked"));};});}
  function dbGet(db,k){return new Promise(function(res,rej){var q=db.transaction(ST,"readonly").objectStore(ST).get(k);q.onsuccess=function(){res(q.result);};q.onerror=function(){rej(q.error);};});}
  function dbAdd(db,k,v){return new Promise(function(res){var t=db.transaction(ST,"readwrite"),q=t.objectStore(ST).add(v,k);   /* add, not put: if another tab got there first, its wallet wins */
    q.onerror=function(e){if(e&&e.preventDefault)e.preventDefault();};t.oncomplete=function(){res();};t.onerror=function(){res();};t.onabort=function(){res();};});}
  var W=null,readyP=null;      /* W = {code, priv, spki (base64)} */
  function cached(){try{var c=localStorage.getItem("koto-wallet2");return valid(c)?c:null;}catch(e){return null;}}
  function ready(){
    if(readyP)return readyP;
    if(!subtle||!te||!window.indexedDB)return readyP=Promise.resolve(null);
    readyP=idb().then(function(db){
      return dbGet(db,"wallet").then(function(w){
        if(w&&w.priv&&w.pub&&valid(w.code))return w;
        return subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]).then(function(p){
          return subtle.exportKey("spki",p.publicKey).then(function(spki){return codeOf(new Uint8Array(spki)).then(function(code){
            return dbAdd(db,"wallet",{priv:p.privateKey,pub:b64(spki),code:code}).then(function(){return dbGet(db,"wallet");});});});
        });
      });
    }).then(function(w){
      if(!w||!w.priv||!valid(w.code))return null;
      W={code:w.code,priv:w.priv,spki:w.pub};try{localStorage.setItem("koto-wallet2",W.code);}catch(e){}return W.code;
    }).catch(function(){return null;});
    return readyP;
  }
  function me(){return W?W.code:cached();}
  function oldCode(){try{var c=localStorage.getItem("koto-wallet");return /^[A-Z2-9]{6}$/.test(c||"")?c:null;}catch(e){return null;}}

  /* ---- transfers already taken in: id → time, kept a little longer than a transfer may be old ---- */
  function seen(){try{var s=JSON.parse(localStorage.getItem(SEEN)||"{}");return s&&typeof s==="object"&&!Array.isArray(s)?s:{};}catch(e){return {};}}
  function mark(id,t){var s=seen(),now=Date.now();s[id]=t;
    var ks=Object.keys(s).filter(function(k){return s[k]>now-MAXAGE-864e5;}).sort(function(a,b){return s[a]-s[b];}).slice(-5000),o={};
    ks.forEach(function(k){o[k]=s[k];});try{localStorage.setItem(SEEN,JSON.stringify(o));}catch(e){}}

  /* ---- receiving: every check must pass, or the message is wiped from the broker and nothing is credited ---- */
  var busy={};
  function check(m,id){
    var now=Date.now();
    if(!m||m.v!==2||m.to!==me()||!valid(m.f)||m.f===m.to||!Number.isInteger(m.a)||m.a<1||m.a>1000||m.id!==id||!validId(m.id)||
       !Number.isFinite(m.t)||m.t<now-MAXAGE||m.t>now+SKEW||(m.c!==undefined&&!validCard(m.c))||typeof m.k!=="string"||m.k.length>200||typeof m.s!=="string"||m.s.length>200)return Promise.resolve(false);
    if(has(seen(),id))return Promise.resolve(false);
    var spki,sig;try{spki=unb64(m.k);sig=unb64(m.s);}catch(e){return Promise.resolve(false);}
    return codeOf(spki).then(function(code){if(code!==m.f)return false;           /* the sender's code must be this key's own fingerprint */
      return subtle.importKey("spki",spki,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]).then(function(pub){
        return subtle.verify({name:"ECDSA",hash:"SHA-256"},pub,sig,says(m));});
    }).catch(function(){return false;});
  }
  function take(c,topic,buf){
    var id=String(topic).split("/").pop();
    if(!buf||!buf.length)return;                                       /* an empty retained message is a wipe, not a transfer */
    if(busy[id])return;busy[id]=1;
    function wipe(){try{c.publish(topic,"",{retain:true,qos:1});}catch(e){}}
    var fits=buf.length<=4096&&validId(id);
    (fits?box(W.code).then(function(bx){return unseal(bx,buf.toString());}):Promise.resolve(null)).then(function(m){
      return m?check(m,id).then(function(good){return good?m:null;}):null;
    }).then(function(m){
      wipe();                                                          /* taken in or refused: either way it leaves the broker */
      if(!m||has(seen(),id))return;                                    /* has(): a twin delivery that raced this one */
      mark(id,m.t);
      if(m.c){ /* a gifted author card: the card arrives, not the bucks */
        try{var own=JSON.parse(localStorage.getItem("avtorky-own")||"{}");own[m.c]=1;localStorage.setItem("avtorky-own",JSON.stringify(own));}catch(e){}
      }else if(window.VV_KOTO)VV_KOTO.earn(m.a,"📲 Переказ від "+m.f);
      try{window.VV_TAPTIC&&VV_TAPTIC("success");}catch(e){}
      var out={f:m.f,a:m.a,id:m.id,t:m.t};if(m.c)out.c=m.c;
      onIn&&onIn(out);
    }).then(function(){delete busy[id];},function(){delete busy[id];});
  }

  var cl=null,clP=null,onIn=null;
  function link(){
    if(clP)return clP;
    clP=ready().then(function(code){
      if(!code||!window.mqtt)return null;
      return box(code).then(function(bx){
        try{cl=mqtt.connect(BROKER,{protocolVersion:5,clientId:"koto_"+Math.random().toString(36).slice(2,10),clean:true,keepalive:30,reconnectPeriod:5000,connectTimeout:8000});}catch(e){return null;}
        cl.on("connect",function(){cl.subscribe(TP+bx.room+"/+");});
        cl.on("error",function(){});
        cl.on("message",function(topic,buf){take(cl,topic,buf);});
        return cl;
      });
    }).catch(function(){return null;});
    return clP;
  }
  function connect(){link();return cl;}
  function send(to,a,card){
    a=Math.round(a);if(!valid(to)||!(a>=1&&a<=1000)||(card!=null&&!validCard(card)))return Promise.resolve({ok:false,why:"bad"});
    return link().then(function(c){
      if(!c||!W)return {ok:false,why:"na"};
      if(to===W.code)return {ok:false,why:"bad"};
      if(!window.VV_KOTO||VV_KOTO.balance()<a)return {ok:false,why:"money"};
      var id=Date.now().toString(36)+Math.random().toString(36).slice(2,8),m={v:2,f:W.code,to:to,a:a,id:id,t:Date.now(),k:W.spki};if(card)m.c=card;
      /* sign and seal first: if this device cannot, nothing is spent */
      return subtle.sign({name:"ECDSA",hash:"SHA-256"},W.priv,says(m)).then(function(sig){m.s=b64(sig);return box(to);}).then(function(bx){
        return seal(bx,m).then(function(p){
          return VV_KOTO.spend(a,(m.c?"🎁 Картка "+m.c+" → ":"📤 Переказ → ")+to).then(function(r){if(!r)return {ok:false,why:"money"};
            function pub(){c.publish(TP+bx.room+"/"+id,p,{retain:true,qos:1,properties:{messageExpiryInterval:EXP}});}
            if(c.connected)pub();else c.once("connect",pub);
            return {ok:true,id:id};});
        });
      });
    }).catch(function(){return {ok:false,why:"na"};});
  }
  /* ---- drawing my code ---- */
  function qrSvg(text){if(!window.qrcode)return "";var q=qrcode(0,"M");q.addData(text);q.make();return q.createSvgTag({cellSize:6,margin:2,scalable:true});}
  function barcode(svgEl,text){try{if(window.JsBarcode)JsBarcode(svgEl,text,{format:"CODE128",displayValue:true,font:"monospace",fontSize:16,height:56,margin:6,background:"#ffffff",lineColor:"#111111"});}catch(e){}}
  function bare(s){return String(s||"").trim().toUpperCase().replace(/^VVKOTO:/,"").replace(/[\s-]/g,"");}
  function parse(s){if(!s)return null;s=bare(s);return valid(s)?s:null;}
  function isOld(s){return /^[A-Z2-9]{6}$/.test(bare(s));}           /* a six-character code from before signing: no longer takes transfers */
  /* ---- scanning: camera + jsQR (BarcodeDetector where it exists, for barcodes too) ---- */
  function scan(video,canvas,cb,reader){          /* reader: what counts as a code (wallet codes by default; device pairing brings its own) */
    var stop=false,stream=null,det=null,parse2=reader||parse;
    try{if(window.BarcodeDetector)det=new BarcodeDetector({formats:["qr_code","code_128"]});}catch(e){det=null;}
    navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"},audio:false}).then(function(s){stream=s;video.srcObject=s;video.setAttribute("playsinline","");video.muted=true;return video.play();}).then(function(){
      var g=canvas.getContext("2d",{willReadFrequently:true});
      (function tick(){if(stop)return;
        if(video.readyState>=2){
          if(det){det.detect(video).then(function(r){if(r&&r.length&&!stop){var c=parse2(r[0].rawValue);if(c){end();cb(c);}}}).catch(function(){});}
          else if(window.jsQR){var w=video.videoWidth,h=video.videoHeight,k=Math.min(1,480/w);canvas.width=w*k;canvas.height=h*k;g.drawImage(video,0,0,canvas.width,canvas.height);
            var d=g.getImageData(0,0,canvas.width,canvas.height),r=jsQR(d.data,d.width,d.height,{inversionAttempts:"dontInvert"});if(r){var c=parse2(r.data);if(c){end();cb(c);return;}}}
        }
        setTimeout(tick,180);})();
    }).catch(function(e){end();cb(null,e);});
    function end(){stop=true;if(stream)stream.getTracks().forEach(function(t){t.stop();});video.srcObject=null;}
    return end;
  }
  window.VV_KOTOPAY={ready:ready,me:me,oldCode:oldCode,connect:connect,send:send,qrSvg:qrSvg,barcode:barcode,parse:parse,isOld:isOld,scan:scan,valid:valid,onIncoming:function(f){onIn=f;}};
})();
