/* Тактильний відгук для всього Вайбкет FM.
   Every tap on something tappable is felt: buttons and tabs, links, tiles, switches, sliders, game canvases.
   Pages and games add their own moments with VV_TAPTIC(kind):
     "tick" selection · "light" · "click" · "soft" · "rigid" · "heavy" · "success" · "warning" · "error" · "hammer" · "message"
   The rule of the house, so a pocket can be read without looking:
     three taps — only a new message in a Рація chat ("message", nothing else may use it);
     two taps at most — everything else that matters (success, warning, error, hammer);
     one tap — anything unimportant (buttons, coins, beans).
   In the apps it goes to the native Purr plugin (Taptic Engine on iPhone, the vibrator on Android);
   in a browser it falls back to navigator.vibrate where there is one. Off with localStorage "haptics" = "0". */
(function(){
  "use strict";
  if(window.VV_TAPTIC)return;
  var WEB={tick:6,light:6,soft:6,click:10,rigid:12,heavy:22,success:[14,60,24],warning:[22,80,22],error:[30,70,40],hammer:[24,120,44],message:[16,110,16,110,16]};
  var last=0,lastKind="";
  function on(){try{return localStorage.getItem("haptics")!=="0";}catch(e){return true;}}
  function purr(){try{var C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return null;
    if(C.Plugins&&C.Plugins.Purr)return C.Plugins.Purr;if(C.registerPlugin)return C.registerPlugin("Purr");}catch(e){}return null;}
  var TWO={success:1,warning:1,error:1,hammer:1};
  function feel(kind){
    kind=kind||"tick";if(!on())return;
    if(kind==="message"&&!/racia\.html$/.test(location.pathname))kind="success";   /* three taps belong to Рація alone */
    var now=Date.now();if(now-last<35&&(kind===lastKind||kind==="tick"))return;   /* never a buzzing mess */
    last=now;lastKind=kind;
    var P=purr();
    if(P&&P.tick){P.tick({kind:kind}).catch(function(){});return;}
    try{if(navigator.vibrate)navigator.vibrate(WEB[kind]||6);}catch(e){}
  }
  window.VV_TAPTIC=feel;
  window.VV_TAPTIC.on=on;
  window.VV_TAPTIC.set=function(v){try{localStorage.setItem("haptics",v?"1":"0");}catch(e){}if(v)feel("success");};

  /* the global layer: what kind of touch each kind of control gets */
  var SEL="button,a[href],[role=button],[role=tab],summary,label,.tile,.preset,select,input[type=checkbox],input[type=radio],input[type=range],canvas,.pt,.ab";
  document.addEventListener("pointerdown",function(e){
    var el=e.target&&e.target.closest&&e.target.closest(SEL);if(!el||el.closest("[data-taptic-off]"))return;
    if(el.classList.contains("vibe"))return;                                  /* «+ вайб» already answers on its own */
    var k="tick";
    if(el.tagName==="CANVAS")k="light";
    else if(el.matches("input[type=checkbox],input[type=radio],[aria-pressed]"))k="rigid";
    else if(el.matches(".preset,[role=tab],.tab,nav a,nav button"))k="tick";
    else if(el.matches("button,.tile,[role=button]"))k="soft";
    feel(k);
  },{capture:true,passive:true});
  /* a switch that changes state: a firmer click */
  document.addEventListener("change",function(e){var t=e.target;if(t&&t.matches&&t.matches("input[type=checkbox],input[type=radio]"))feel(t.checked?"click":"soft");},true);
  /* sliders tick as they move, like a dial with notches */
  var lastVal=new WeakMap();
  document.addEventListener("input",function(e){var t=e.target;if(!t||t.type!=="range")return;
    var step=(+t.max-+t.min)/20||1,v=Math.round(+t.value/step);if(lastVal.get(t)!==v){lastVal.set(t,v);feel("tick");}},true);
  /* other scripts can just dispatch an event: document.dispatchEvent(new CustomEvent("vv-haptic",{detail:"success"})) */
  document.addEventListener("vv-haptic",function(e){feel(e.detail);});
})();

/* A tap is a tap, on every page. Without this an iPhone or iPad reads two quick taps as «zoom in here»: on «Вайбкет Стіл»
   the second tap on a cell, which is how a cell is edited, zoomed the page instead, and on a zoomed page the fixed bars
   no longer sit under the finger. Scrolling and pinch-zoom stay as they are. The rule goes in first, ahead of the page's
   own styles, so a page that takes the gestures for itself (a game canvas, a full-screen instrument) keeps its own rule. */
(function(){
  try{var s=document.createElement("style"),h=document.head||document.documentElement;s.textContent="html{touch-action:manipulation}";h.insertBefore(s,h.firstChild);}catch(e){}
})();

/* The iPad app in a Mac-sized window: everything came out tiny, because the page was laid out as wide as the window.
   There the page is laid out 1280 wide and the system scales it up. iPads and phones never get that wide: untouched. */
(function(){
  var C=window.Capacitor;
  if(!(window.VV_APP||(C&&C.isNativePlatform&&C.isNativePlatform())))return;
  var vp=null,WIDE="width=1280, user-scalable=no, viewport-fit=cover",normal="";
  function fit(){try{
    vp=vp||document.querySelector('meta[name="viewport"]');if(!vp)return;   /* this script may run before the tag is parsed */
    if(vp.content!==WIDE)normal=vp.content;
    var vv=window.visualViewport,real=vv?vv.width*vv.scale:innerWidth,want=real>1500?WIDE:normal;
    if(vp.content!==want)vp.content=want;
  }catch(e){}}
  fit();addEventListener("resize",fit);addEventListener("DOMContentLoaded",fit);
  if(window.visualViewport)window.visualViewport.addEventListener("resize",fit);
})();


/* Спільний лад окремих сторінок: те, що має бути однаковим усюди, де торкаються пальцем чи клавіатурою.
   Every separate page loads this file (the generated columns and Новинарня too), so the few rules every page needs live here
   instead of being copied into fifty stylesheets:
     - an element with the hidden attribute stays hidden even when the page gives its class a display (empty bars and dead links showed);
     - keyboard focus is always visible, in the page's accent colour;
     - the «← назад» link is at least 40×40, like the globe button next to it, so a thumb finds it.
   The front page (index.html) has its own rules and is left alone. */
(function(){
  "use strict";
  if(window.__vvLad)return;window.__vvLad=true;
  if(/(^|\/)(index\.html)?$/.test(location.pathname))return;
  var css="[hidden]{display:none!important}"+
    ":focus-visible{outline:2px solid var(--amber,var(--gold,currentColor));outline-offset:2px}"+
    "a#back,a#bk,a.vv-back{min-height:40px;min-width:40px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px}";
  var s=document.createElement("style");s.id="vv-lad";s.textContent=css;
  (document.head||document.documentElement).appendChild(s);
})();
