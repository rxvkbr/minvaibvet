/* «Стежити за комедією»: сповіщення у Вайбкет FM про нову сцену «Божествєнної комедії», без сервера.
   Нова сцена приходить у застосунок «в ефір» разом зі сторінкою komediia.html. Коли застосунок відкривається,
   цей скрипт читає дані книги з тієї сторінки (вона лежить у самому застосунку, мережа не потрібна),
   порівнює з тим, що вже бачено на цьому пристрої, і про нове каже одним локальним сповіщенням.
   Якщо в даних гілки стоїть "next": "РРРР-ММ-ДД", то того дня о 10:00 приходить нагадування про обіцяну сцену.

   Усе живе в localStorage "vv-komediia-stezh": {on, seen:[...]}; на сайті без застосунку скрипт нічого не робить.
   VV_KOMEDIIA_STEZH: native() · on() · enable(book) → Promise · disable() · seen(book) · check() */
(function(){
  "use strict";
  if(window.VV_KOMEDIIA_STEZH)return;
  var KEY="vv-komediia-stezh",NEW_ID=7810,NEXT_ID=7811,PAGE="komediia.html";
  function plug(){
    try{var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return null;
      return C.Plugins&&C.Plugins.LocalNotifications||(C.registerPlugin&&C.registerPlugin("LocalNotifications"))||null;}catch(e){return null;}
  }
  function read(){var o=null;try{o=JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){}o=o||{};o.seen=o.seen||[];return o;}
  function write(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
  function keys(book){var a=[];(book.branches||[]).forEach(function(b){(b.chapters||[]).forEach(function(c){a.push(b.id+"/"+c.id);});});return a;}
  function find(book,k){var p=k.split("/"),r=null;(book.branches||[]).forEach(function(b){if(b.id===p[0])(b.chapters||[]).forEach(function(c){if(c.id===p[1])r={b:b,c:c};});});return r;}
  function nextIds(){var a=[];for(var i=0;i<8;i++)a.push({id:NEXT_ID+i});return a;}

  /* the promised day of the next scene, set by the author in the book's data */
  function planNext(L,book){
    var list=[],now=Date.now();
    (book.branches||[]).forEach(function(b,i){
      var m=String(b.next||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m||book.krapka||i>7)return;
      var at=new Date(+m[1],+m[2]-1,+m[3],10,0,0);if(at.getTime()<=now)return;
      list.push({id:NEXT_ID+i,title:"Божествєнна комедія",body:"Сьогодні обіцяна нова сцена в «"+b.title+"».",schedule:{at:at,allowWhileIdle:true},extra:{komediia:b.id}});
    });
    return L.cancel({notifications:nextIds()}).catch(function(){}).then(function(){if(list.length)return L.schedule({notifications:list});});
  }

  var api={
    native:function(){return !!plug();},
    on:function(){return !!read().on;},
    /* everything in the book now counts as seen, so only what comes later is news */
    seen:function(book){var o=read();if(!o.on)return;var s={};o.seen.forEach(function(k){s[k]=1;});keys(book).forEach(function(k){s[k]=1;});o.seen=Object.keys(s);write(o);},
    enable:function(book){
      var L=plug();if(!L)return Promise.reject(new Error("web"));
      return L.requestPermissions().then(function(r){
        if(r&&r.display!=="granted")throw new Error("denied");
        var o=read();o.on=true;o.seen=keys(book);write(o);
        return planNext(L,book);
      });
    },
    disable:function(){var o=read();o.on=false;write(o);var L=plug();if(L)L.cancel({notifications:[{id:NEW_ID}].concat(nextIds())}).catch(function(){});},
    check:function(book){
      var L=plug(),o=read();if(!L||!o.on)return Promise.resolve([]);
      var got=book?Promise.resolve(book):fetch(PAGE,{cache:"no-store"}).then(function(r){return r.text();}).then(function(t){
        var m=t.match(/<script type="application\/json" id="book">([\s\S]*?)<\/script>/);return JSON.parse(m[1]);});
      return got.then(function(bk){
        var s={};o.seen.forEach(function(k){s[k]=1;});
        var fresh=keys(bk).filter(function(k){return !s[k];});
        o.seen=keys(bk).concat(o.seen.filter(function(k){return keys(bk).indexOf(k)<0;}));write(o);
        var p=planNext(L,bk);
        if(!fresh.length)return p.then(function(){return [];});
        var f=find(bk,fresh[fresh.length-1]),title,body;
        if(fresh.length===1){title="Нова сцена в «"+f.b.title+"»";body=f.c.title;}
        else{title="Нові сцени «Божествєнної комедії»: "+fresh.length;body="Остання: "+f.c.title;}
        return p.then(function(){return L.schedule({notifications:[{id:NEW_ID,title:title,body:body,schedule:{at:new Date(Date.now()+1500)},extra:{komediia:fresh[fresh.length-1]}}]});})
          .then(function(){return fresh;});
      }).catch(function(){return [];});
    }
  };
  window.VV_KOMEDIIA_STEZH=api;

  /* a tap on our notification opens the scene */
  (function(){
    var L=plug();if(!L||!L.addListener)return;
    try{L.addListener("localNotificationActionPerformed",function(e){
      var x=e&&e.notification&&e.notification.extra;if(!x||!x.komediia)return;
      location.href=PAGE+"#"+String(x.komediia).replace(/[^a-z0-9\/_-]/gi,"");
    });}catch(e){}
  })();
})();
/* on every page but the reader itself (the front page first of all): look for new scenes a little after launch */
(function(){
  if(/komediia\.html$/.test(location.pathname||""))return;
  addEventListener("load",function(){setTimeout(function(){try{window.VV_KOMEDIIA_STEZH.check();}catch(e){}},2500);});
})();
