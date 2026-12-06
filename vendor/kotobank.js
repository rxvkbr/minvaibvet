/* Котобанк: котобакси на блокчейні, як заповідали.
   VV_KOTO.earn(amount, reason) — нараховує котобакси новим блоком у ланцюжку (SHA-256 від попереднього блока);
   VV_KOTO.spend(amount, reason) — списує (якщо вистачає); VV_KOTO.balance(); VV_KOTO.chain(); VV_KOTO.verify() → Promise<bool>.
   Котобакси не мають жодної цінності: їх не можна купити, продати чи вивести. Ланцюжок живе тільки на цьому пристрої —
   і на тих, які власник сам спарував (vendor/kotosync.js): тоді ланцюжки зливаються в один.
   Для злиття кожен блок має власний номер u (пристрій-час-випадкове), а разова справа — ключ k (щоденний бонус: один на кота, не на пристрій).
   VV_KOTO.txs() → усі операції; VV_KOTO.merge(txs) → Promise<{added}>: об'єднує чужі операції зі своїми, впорядковує за часом і перебудовує ланцюжок. */
(function(){
  "use strict";
  if(window.VV_KOTO)return;
  var KEY="kotobank-chain",GEN="Генезис-блок: кіт ліг на клавіатуру";
  function device(){var d=null;try{d=localStorage.getItem("koto-dev");}catch(e){}
    if(!/^[a-z0-9]{8}$/.test(d||"")){d="";while(d.length<8)d+=Math.random().toString(36).slice(2);d=d.slice(0,8);try{localStorage.setItem("koto-dev",d);}catch(e){}}return d;}
  function uid(){return device()+"-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);}
  function uOf(b){return b.u||"L"+String(b.h).slice(0,12)+"-"+b.i;}       /* blocks written before pairing existed get a stable number from their own hash */
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||"[]");}catch(e){return [];}}
  function save(c){try{localStorage.setItem(KEY,JSON.stringify(c));}catch(e){}}
  function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return ("0"+b.toString(16)).slice(-2);}).join("");}
  function sha(s){
    if(window.crypto&&crypto.subtle)return crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)).then(hex);
    var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return Promise.resolve(("00000000"+(h>>>0).toString(16)).slice(-8).repeat(8));
  }
  function body(b){return [b.i,b.t,b.a,b.r,b.p].join("|");}
  var queue=Promise.resolve();
  function add(a,r,k){
    queue=queue.catch(function(){}).then(function(){
      var c=load();
      if(!c.length){c.push({i:0,t:Date.now(),a:0,r:GEN,p:"0".repeat(64),u:"G-"+device()});return sha(body(c[0])).then(function(h){c[0].h=h;save(c);return c;});}
      return c;
    }).then(function(c){
      var b={i:c.length,t:Date.now(),a:a,r:r,p:c[c.length-1].h,u:uid()};if(k)b.k=k;
      return sha(body(b)).then(function(h){b.h=h;c.push(b);save(c);
        try{window.dispatchEvent(new CustomEvent("kotobank",{detail:b}));}catch(e){}return b;});
    });
    return queue;
  }
  function balance(){return load().reduce(function(s,b){return s+(b.a||0);},0);}
  function txs(c){return (c||load()).map(function(b){var x={u:uOf(b),t:b.t,a:b.a||0,r:b.r||""};if(b.k)x.k=b.k;if(b.i===0)x.g=1;return x;});}
  /* Two devices, one cat: the ledgers are united (every operation once, by its number), put in order of time and chained again.
     A deed with a key (k) counts once however many devices recorded it. If the cat spent the same fish twice on two devices, the bank forgives. */
  function merge(list){
    queue=queue.catch(function(){}).then(function(){
      var c=load(),map={},gen=null,added=0;
      function put(x,own){
        if(!x||typeof x.u!=="string"||x.u.length>60||!isFinite(x.t)||!Number.isInteger(x.a)||Math.abs(x.a)>1e6)return;
        if(x.g){if(!gen||x.t<gen.t||(x.t===gen.t&&x.u<gen.u))gen={u:x.u,t:x.t};return;}
        if(map[x.u])return;
        map[x.u]={u:x.u,t:x.t,a:x.a,r:String(x.r||"").slice(0,200)};if(typeof x.k==="string"&&x.k.length<=40)map[x.u].k=x.k;if(!own)added++;
      }
      txs(c).forEach(function(x){put(x,true);});(Array.isArray(list)?list.slice(0,20000):[]).forEach(function(x){put(x,false);});
      var seen={},out=[];
      Object.keys(map).map(function(u){return map[u];}).sort(function(a,b){return a.t-b.t||(a.u<b.u?-1:a.u>b.u?1:0);}).forEach(function(x){if(x.k){if(seen[x.k])return;seen[x.k]=1;}out.push(x);});
      var sum=out.reduce(function(s2,x){return s2+x.a;},0);
      if(sum<0)out.push({u:"OD-"+out.length+"-"+(-sum),t:out[out.length-1].t+1,a:-sum,r:"🏛 Котоцентробанк пробачив овердрафт"});
      if(!gen)gen={u:"G-"+device(),t:out.length?out[0].t-1:Date.now()};
      if(c.length===out.length+1&&c[0].t===gen.t&&out.every(function(x,i){return uOf(c[i+1])===x.u;})&&c.every(function(b){return !!b.u;}))return {added:0};
      var chain=[],p=Promise.resolve("0".repeat(64));
      [{u:gen.u,t:gen.t,a:0,r:GEN}].concat(out).forEach(function(x,i){p=p.then(function(prev){var b={i:i,t:x.t,a:x.a,r:x.r,p:prev,u:x.u};if(x.k)b.k=x.k;
        return sha(body(b)).then(function(h){b.h=h;chain.push(b);return h;});});});
      return p.then(function(){save(chain);try{window.dispatchEvent(new CustomEvent("kotobank",{detail:{sync:true,added:added}}));}catch(e){}return {added:added};});
    });
    return queue;
  }
  function cue(a){
    try{if(window.VV_TAPTIC)VV_TAPTIC(a>=25?"success":"light");}catch(e){}
    try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var x=cue.ctx||(cue.ctx=new C());if(x.state!=="running")x.resume();
      var t=x.currentTime;[1318.5,1760,2637].forEach(function(f,i){var o=x.createOscillator(),g=x.createGain();o.type="sine";o.frequency.value=f;
        g.gain.setValueAtTime(.0001,t+i*.06);g.gain.exponentialRampToValueAtTime(.08,t+i*.06+.005);g.gain.exponentialRampToValueAtTime(.0001,t+i*.06+.35);o.connect(g);g.connect(x.destination);o.start(t+i*.06);o.stop(t+i*.06+.4);});}catch(e){}
  }
  window.VV_KOTO={
    earn:function(a,r,quiet,k){a=Math.round(a);if(!(a>0))return Promise.resolve(null);if(!quiet)cue(a);return add(a,r||"",k);},
    spend:function(a,r){a=Math.round(a);if(!(a>0)||balance()<a)return Promise.resolve(null);return add(-a,r||"");},
    balance:balance,chain:load,txs:function(){return txs();},merge:merge,device:device,
    verify:function(){var c=load(),p=Promise.resolve(true);
      c.forEach(function(b,i){p=p.then(function(ok){if(!ok)return false;if(i>0&&b.p!==c[i-1].h)return false;return sha(body(b)).then(function(h){return h===b.h;});});});return p;},
    daily:function(){var d=new Date().toISOString().slice(0,10),k="daily:"+d;try{if(localStorage.getItem("kotobank-day")===d)return;localStorage.setItem("kotobank-day",d);}catch(e){return;}
      if(load().some(function(b){return b.k===k;}))return;                 /* a paired device has already collected today's */
      return add(5,"Щоденний вайб: ти зайшов, кіт помітив",k);}
  };
})();
