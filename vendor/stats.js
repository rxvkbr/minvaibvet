/* Анонімний лічильник. Скільки пристроїв відкривали Вайбкет FM за день і скільки нових з'явилося, без акаунтів і без стеження.

   Раз на добу (за UTC) пристрій кладе на публічний MQTT-ретранслятор одне повідомлення «живий»:
     тема     minvaibvet/stats/v1/alive/<РРРР-ММ-ДД>/<випадковий номер>
     вміст    {"date":"<РРРР-ММ-ДД>","platform":"web|ios|android|desktop","version":"<версія>"}
   Номер випадковий і щодня новий, тож два дні одного пристрою між собою не зв'язати. За першого запуску так само
   йде одне «install» з іншим випадковим номером. Більше нічого: ні мови, ні часового поясу, ні браузера, ні сторінок.

   Повідомлення лежать на ретрансляторі «на зберігання» (retained) три доби. Раз на кілька годин GitHub Action
   (.github/workflows/stats.yml, tools/stats-tally.js) їх перелічує й записує в stats/daily.json лише підсумки:
   дата → скільки з кожної платформи. Номери ніде не зберігаються.

   З'єднання окреме, зі своїм випадковим ім'ям клієнта: до парування Котобанку чи Рації воно не має стосунку.
   Сам ретранслятор, як і будь-який сервер, бачить IP-адресу з'єднання; ми її не отримуємо й не записуємо.

   Нічого не надсилається, якщо в «Конструкторі ефіру» вимкнено «Анонімний лічильник», якщо браузер просить
   не відстежувати (Do Not Track або Global Privacy Control) і на локальному сервері розробника.

   VV_STATS: on() · set(bool) · blocked() — чи просить браузер не відстежувати */
(function(){
  "use strict";
  if(window.VV_STATS)return;
  /* the tally reads this list too (tools/stats-tally.js): change both by changing this line */
  var STATS_ROADS=["wss://broker.hivemq.com:8884/mqtt","wss://broker.emqx.io:8084/mqtt"];
  var TP="minvaibvet/stats/v1/",LS="vv-stats",VERSION="1.0.0",KEEP=259200,MQTT="vendor/mqtt-5.16.1.min.js";

  function get(){try{return JSON.parse(localStorage.getItem(LS)||"{}")||{};}catch(e){return {};}}
  function put(s){try{localStorage.setItem(LS,JSON.stringify(s));}catch(e){}}
  function today(){return new Date().toISOString().slice(0,10);}
  function rid(){var a=crypto.getRandomValues(new Uint8Array(12)),s="";for(var i=0;i<a.length;i++)s+=("0"+a[i].toString(16)).slice(-2);return s;}
  function platform(){
    try{var C=window.Capacitor;if(C&&C.isNativePlatform&&C.isNativePlatform()){var p=C.getPlatform();if(p==="ios"||p==="android")return p;}}catch(e){}
    try{if(window.VV_DESKTOP||(window.top!==window&&window.top.VV_DESKTOP))return "desktop";}catch(e){}
    return "web";
  }
  function blocked(){return navigator.doNotTrack==="1"||window.doNotTrack==="1"||navigator.globalPrivacyControl===true;}
  function devServer(){return location.protocol==="http:"&&/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&!window.VV_STATS_DEV;}
  function on(){return !get().off&&!blocked();}

  /* the first time this runs: a device that already went through the welcome screen was installed before the counter existed */
  (function(){var s=get();if(s.inst)return;var old=false;try{old=!!localStorage.getItem("vv-welcome");}catch(e){}s.inst=old?"old":"new";put(s);})();

  function loadMqtt(){
    if(window.mqtt)return Promise.resolve();
    return new Promise(function(ok,no){var sc=document.createElement("script");sc.src=MQTT;sc.async=true;sc.onload=ok;sc.onerror=no;document.head.appendChild(sc);});
  }
  /* one road: connect under a throwaway name, leave the messages, go. Resolves true when the road took them all */
  function deliver(url,msgs){
    return new Promise(function(done){
      var c,left=msgs.length,fin=false;
      function end(r){if(fin)return;fin=true;try{c&&c.end(true);}catch(e){}done(r);}
      setTimeout(function(){end(false);},15000);
      try{c=mqtt.connect(url,{protocolVersion:5,clientId:"s_"+rid(),clean:true,reconnectPeriod:0,connectTimeout:8000});}catch(e){return end(false);}
      c.on("error",function(){end(false);});
      c.on("connect",function(){msgs.forEach(function(m){
        c.publish(m[0],m[1],{qos:1,retain:true,properties:{messageExpiryInterval:KEEP}},function(err){if(err)return end(false);if(--left===0)end(true);});});});
    });
  }
  var busy=false;
  function run(){
    if(busy||!on()||devServer())return;
    var s=get(),d=today(),msgs=[];
    if(s.day!==d){s.day=d;s.sent=false;delete s.id;}
    if(!s.sent&&!s.id)s.id=rid();
    put(s);
    var body={date:d,platform:platform(),version:VERSION};
    if(!s.sent)msgs.push([TP+"alive/"+d+"/"+s.id,JSON.stringify(body)]);
    if(s.inst==="new"){if(!s.iid){s.iid=rid();s.iday=d;put(s);}
      msgs.push([TP+"install/"+s.iday+"/"+s.iid,JSON.stringify({date:s.iday,platform:body.platform,version:VERSION})]);}
    if(!msgs.length)return;
    busy=true;
    loadMqtt().then(function(){return Promise.all(STATS_ROADS.map(function(u){return deliver(u,msgs);}));}).then(function(r){
      busy=false;if(r.indexOf(true)<0)return;   /* no road took them: try again next time the app opens */
      var n=get();if(!on()||n.day!==d)return;
      n.sent=true;delete n.id;if(n.inst==="new"){n.inst="done";delete n.iid;delete n.iday;}put(n);
    },function(){busy=false;});
  }
  function later(){setTimeout(run,2000);}
  if(document.readyState==="complete")later();else addEventListener("load",later);
  /* an app left open overnight counts on the new day when it comes back to the screen */
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")later();});

  window.VV_STATS={
    on:on,blocked:blocked,
    /* switching off forgets today's number; whether today was already counted is kept, so off and on again does not count twice */
    set:function(v){var s=get();if(v){delete s.off;}else{s.off=1;delete s.id;}put(s);if(v)later();}
  };
})();
