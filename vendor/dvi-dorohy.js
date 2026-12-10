/* Дороги обміну. Обмін між пристроями (парування Котобанку, Рація) ходить через публічні MQTT-ретранслятори. Перший слухає
   на порту 8084, а готельний, лікарняний чи службовий Wi-Fi часто такий порт закриває, і тоді зв'язку нема взагалі.
   Тому з'єднань кілька, до різних ретрансляторів на різних портах, і одна з доріг іде портом 443, тим самим, що й
   звичайні сайти: його пускає майже будь-яка мережа. Усе, що надсилається, іде всіма дорогами; усе, що приходить,
   приймається з усіх. Двом пристроям досить мати хоч одну спільну дорогу.

   Сервери обрано за перевіркою, а не за описом. 10 грудня 2026 з GitHub Actions кожен кандидат пройшов справжнє коло:
   з'єднання, знімок на 30 КБ «на зберігання», друге з'єднання, яке цей знімок отримує. Пройшли:
     broker.hivemq.com:8884 — MQTT 5, як і перший;
     public.cloud.shiftr.io:443 — лише MQTT 3.1.1 і з логіном public/public (на MQTT 5 мовчить), тож строку придатності
       знімок тут не має: його знімає «Розпарувати», як і на інших дорогах.
   Не пройшли: test.mosquitto.org:8081 (обриває з'єднання; до 10 грудня був другою дорогою, і коли він замовк, Mac і iPad
   власника лишились без жодної), mqtt.eclipseprojects.io:443, broker.emqx.io:443. Сам broker.emqx.io:8084 того дня
   то відповідав, то ні, тому й лишається лише однією з доріг. Публічний сервер може зникнути так само: перш ніж міняти
   адресу, перевір її справжнім з'єднанням. Рядок «дороги обміну» в Котобанку показує, яка жива.

   Те, що ходить цими дорогами, витримує повтор: знімок Котобанку зливається об'єднанням, фраза Рації впізнається за часом.
   Чого повтор зіпсував би (котоперекази), сюди не переведено.

   VV_DIAL(opts) повертає те саме, чим користуються сторінки від mqtt.connect: on, once, subscribe, publish, end, connected. */
(function(){
  var ROADS=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt","wss://public.cloud.shiftr.io:443/"];
  /* what a road needs beyond the page's own options: shiftr.io speaks only MQTT 3.1.1 and wants its public login */
  var OWN={2:{protocolVersion:4,username:"public",password:"public"}};
  window.VV_ROADS=ROADS;
  window.VV_DIAL=function(opts){
    if(!window.mqtt)throw new Error("no mqtt");
    var h={},links=[];
    function emit(e,a,b){(h[e]||[]).slice().forEach(function(f){try{f(a,b);}catch(x){}});}
    function any(){return links.some(function(l){return l.c.connected;});}
    var api={
      on:function(e,f){(h[e]=h[e]||[]).push(f);return api;},
      once:function(e,f){function g(a,b){h[e]=(h[e]||[]).filter(function(x){return x!==g;});f(a,b);}return api.on(e,g);},
      /* a road is asked for a topic once per connection: asking again would make it send every stored message again */
      subscribe:function(t,cb){var first=true;links.forEach(function(l){if(!l.c.connected||l.subs[t])return;l.subs[t]=1;l.c.subscribe(t,first?cb:undefined);first=false;});if(first&&cb)setTimeout(cb,0);return api;},
      publish:function(t,p,o){links.forEach(function(l){if(!l.c.connected)return;var q=o;
        if(o&&o.properties&&l.v!==5){q={};for(var k in o)if(k!=="properties")q[k]=o[k];}   /* MQTT 3.1.1 has no properties (expiry): leave them out there */
        l.c.publish(t,p,q);});return api;},
      end:function(){links.forEach(function(l){try{l.c.end();}catch(e){}});return api;}
    };
    Object.defineProperty(api,"connected",{get:any});
    /* which roads are up, in the order of ROADS, and the port each one goes by: shown to the user, so a closed network explains itself */
    Object.defineProperty(api,"roads",{get:function(){return links.map(function(l){return !!l.c.connected;});}});
    api.ports=ROADS.map(function(u){var m=/:(\d+)\//.exec(u);return m?m[1]:"";});
    ROADS.forEach(function(u,i){
      var o={},k,c;for(k in opts)o[k]=opts[k];for(k in OWN[i])o[k]=OWN[i][k];if(i&&o.clientId)o.clientId+="_"+i;
      try{c=mqtt.connect(u,o);}catch(e){return;}
      var l={c:c,subs:{},v:o.protocolVersion||4};links.push(l);
      c.on("connect",function(){l.subs={};emit("connect");});
      /* the page is told the link is gone only when the last road is */
      c.on("close",function(){emit("road");if(!any())emit("close");});   /* "road": one road changed, whatever the other does */
      c.on("offline",function(){if(!any())emit("offline");});
      c.on("reconnect",function(){if(!any())emit("reconnect");});
      c.on("error",function(e){emit("error",e);});
      c.on("message",function(t,b){emit("message",t,b);});
    });
    if(!links.length)throw new Error("no road");
    return api;
  };
})();
