/* Дві дороги. Обмін між пристроями (парування Котобанку, Рація) ходить через публічний MQTT-ретранслятор, а той слухає
   на порту 8084. Готельний, лікарняний чи службовий Wi-Fi часто цей порт закриває, і тоді зв'язку нема взагалі.
   Тому з'єднань два, до двох різних ретрансляторів, і другий стоїть на іншому порту. Усе, що надсилається, іде обома
   дорогами; усе, що приходить, приймається з обох. Двом пристроям досить мати хоч одну спільну дорогу.

   Другий сервер обрано за перевіркою, а не за описом: 8 грудня 2026 з мережі, яка закриває 8084, test.mosquitto.org:8081
   відповів і проніс знімок на 30 КБ із терміном придатності. Попередній (mqtt.eclipseprojects.io:443) у списках стоїть,
   але не відповідав ні з тієї мережі, ні з мобільного інтернету. Публічний сервер може зникнути так само: перш ніж
   міняти адресу, перевір її з браузера справжнім з'єднанням. Рядок «дороги обміну» в Котобанку показує, яка жива.

   Те, що ходить цими дорогами, витримує повтор: знімок Котобанку зливається об'єднанням, фраза Рації впізнається за часом.
   Чого повтор зіпсував би (котоперекази), сюди не переведено.

   VV_DIAL(opts) повертає те саме, чим користуються сторінки від mqtt.connect: on, once, subscribe, publish, end, connected. */
(function(){
  var ROADS=["wss://broker.emqx.io:8084/mqtt","wss://test.mosquitto.org:8081/mqtt"];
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
      publish:function(t,p,o){links.forEach(function(l){if(l.c.connected)l.c.publish(t,p,o);});return api;},
      end:function(){links.forEach(function(l){try{l.c.end();}catch(e){}});return api;}
    };
    Object.defineProperty(api,"connected",{get:any});
    /* which roads are up, in the order of ROADS, and the port each one goes by: shown to the user, so a closed network explains itself */
    Object.defineProperty(api,"roads",{get:function(){return links.map(function(l){return !!l.c.connected;});}});
    api.ports=ROADS.map(function(u){var m=/:(\d+)\//.exec(u);return m?m[1]:"";});
    ROADS.forEach(function(u,i){
      var o={},k,c;for(k in opts)o[k]=opts[k];if(i&&o.clientId)o.clientId+="_"+i;
      try{c=mqtt.connect(u,o);}catch(e){return;}
      var l={c:c,subs:{}};links.push(l);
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
