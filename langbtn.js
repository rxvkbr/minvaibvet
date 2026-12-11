/* Мова однією кнопкою. Сторінка тримає свій рядок мов (#langs, #lang, .langs або .lang) і свої обробники, а цей скрипт ховає рядок
   в аркуш: на його місці лишається глобус із кодом поточної мови, тап відкриває аркуш із тими самими кнопками. Кнопки не копіюються,
   тож усе, що сторінка робить при перемиканні (і перемальовуванні рядка), працює як раніше. */
(function(){
  function run(){
    var box=document.querySelector("#langs,#lang,.langs,.lang,div.vv-mova");
    if(!box||box.closest(".vvl-s"))return;
    var css=document.createElement("style");
    css.textContent=
      ".vvl-w{display:inline-flex!important;flex:none!important;align-items:center;justify-content:flex-end;gap:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;width:auto!important;min-width:0!important}"+
      ".vvl-w .vvl-b{all:unset;box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:999px;cursor:pointer;color:inherit;"+
        "border:1px solid color-mix(in srgb,currentColor 30%,transparent);background:color-mix(in srgb,currentColor 9%,transparent);-webkit-tap-highlight-color:transparent}"+
      ".vvl-w .vvl-b:focus-visible{outline:2px solid currentColor;outline-offset:2px}"+
      ".vvl-w .vvl-b svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"+
      ".vvl-w .vvl-b i{position:absolute;bottom:-5px;inset-inline-end:-6px;min-width:17px;height:15px;padding:0 3px;border-radius:999px;background:#58c9b9;color:#05140f;"+
        "font:700 9px/15px ui-monospace,Menlo,monospace;font-style:normal;letter-spacing:.02em;text-align:center}"+
      ".vvl-w .vvl-b[aria-expanded=true]{background:currentColor}.vvl-w .vvl-b[aria-expanded=true] svg{stroke:var(--vvl-bg,#111)}"+
      ".vvl-s{position:fixed;z-index:2147483000;inset-inline:12px;margin-inline:auto;max-width:400px;padding:12px;border-radius:18px;box-sizing:border-box;"+
        "border:1px solid color-mix(in srgb,currentColor 22%,transparent);box-shadow:0 14px 34px #0009;animation:vvlIn .2s cubic-bezier(.2,.9,.3,1.15)}"+
      ".vvl-s[hidden]{display:none}"+
      ".vvl-s>.vvl-box{all:unset;display:grid!important;grid-template-columns:repeat(4,1fr);gap:8px;position:static!important;margin:0!important}"+
      ".vvl-s>.vvl-box button{min-height:42px;margin:0!important;width:100%;box-sizing:border-box;font-size:13px!important;display:flex!important;align-items:center;justify-content:center;border-radius:12px!important}"+
      "@keyframes vvlIn{from{opacity:0;transform:translateY(-6px)}}"+
      "@media (prefers-reduced-motion:reduce){.vvl-s{animation:none}}";
    document.head.appendChild(css);

    var wrap=document.createElement("span");wrap.className=box.className+" vvl-w";wrap.removeAttribute("id");wrap.setAttribute("data-noi18n","");
    var b=document.createElement("button");b.type="button";b.className="vvl-b";
    b.setAttribute("aria-haspopup","true");b.setAttribute("aria-expanded","false");b.setAttribute("aria-label","Мова · Language");
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5M12 3.5C9.6 5.8 8.4 8.6 8.4 12s1.2 6.2 3.6 8.5"/></svg><i></i>';
    wrap.appendChild(b);
    var sheet=document.createElement("div");sheet.className="vvl-s";sheet.hidden=true;sheet.setAttribute("role","group");sheet.setAttribute("aria-label","Мова · Language");sheet.setAttribute("data-noi18n","");
    /* a switch that sits as a row of its own right under the header (vavylon's .vv-mova, Рація) moves its globe up into the header, to the far end */
    var prev=box.previousElementSibling,slot=box.parentNode,
        head=prev&&prev.matches(".top,header")?prev:box.classList.contains("vv-mova")?document.querySelector("body > .top, body > header, body > .back"):null;
    if(head&&!head.contains(box)){
      wrap.className="vvl-w";wrap.style.marginInlineStart="auto";head.appendChild(wrap);if(getComputedStyle(head).display.indexOf("flex")>=0)head.style.flexWrap="wrap";   /* a long title in a long language: the globe goes to the next line, the page stays as wide */
      box.classList.add("vvl-box");sheet.appendChild(box);
    }else{box.parentNode.insertBefore(wrap,box);box.classList.add("vvl-box");sheet.appendChild(box);}
    document.body.appendChild(sheet);
    var badge=b.querySelector("i");

    var CODE={"УКР":"UA","УК":"UA","UA":"UA","UK":"UA","РУС":"RU","РУ":"RU","RU":"RU","ع":"AR","عربي":"AR","العربية":"AR","中":"ZH","中文":"ZH"};
    function code(){
      var on=box.querySelector('button[aria-pressed="true"]');if(!on)return document.documentElement.lang?document.documentElement.lang.slice(0,2).toUpperCase():"";
      var l=on.getAttribute("data-l")||on.getAttribute("lang")||"";
      var tx=(on.textContent||"").replace(/\s+/g,"");
      if(CODE[tx])return CODE[tx];
      if(l)return l==="uk"?"UA":l.slice(0,2).toUpperCase();
      return tx.slice(0,2).toUpperCase();
    }
    function paint(){badge.textContent=code();}
    function solid(c){var m=/rgba?\(([^)]+)\)/.exec(c||"");if(!m)return null;var v=m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if(v.length>3&&v[3]<0.05)return null;return "rgb("+v[0]+","+v[1]+","+v[2]+")";}
    function colors(){   /* the page's own background, made opaque; a page with no colour of its own gets dark or light by its text */
      var fg=getComputedStyle(document.body).color,c=solid(getComputedStyle(document.body).backgroundColor)||solid(getComputedStyle(document.documentElement).backgroundColor);
      if(!c){var t=/rgba?\(([^)]+)\)/.exec(fg),v=t?t[1].split(/[\s,\/]+/).map(parseFloat):[255,255,255];c=(v[0]+v[1]+v[2])/3>128?"#16161a":"#fbfaf7";}
      sheet.style.background=c;sheet.style.color=fg;wrap.style.setProperty("--vvl-bg",c);
    }
    function place(){var r=b.getBoundingClientRect();sheet.style.top=Math.round(r.bottom+10)+"px";}
    function shut(){if(sheet.hidden)return;sheet.hidden=true;b.setAttribute("aria-expanded","false");}
    function open(){colors();place();sheet.hidden=false;b.setAttribute("aria-expanded","true");
      var on=box.querySelector('button[aria-pressed="true"]')||box.querySelector("button");if(on)try{on.focus({preventScroll:true});}catch(e){}}
    b.addEventListener("click",function(e){e.stopPropagation();if(sheet.hidden)open();else shut();});
    sheet.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("button")){shut();paint();}});   /* bubbling: the page's own handler on the button has already run */
    document.addEventListener("click",function(e){if(!sheet.hidden&&!sheet.contains(e.target)&&!wrap.contains(e.target))shut();},true);
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!sheet.hidden){shut();b.focus();}});
    addEventListener("resize",function(){if(!sheet.hidden)place();});
    addEventListener("scroll",function(){if(!sheet.hidden)place();},{passive:true});
    new MutationObserver(paint).observe(box,{subtree:true,childList:true,attributes:true,attributeFilter:["aria-pressed"]});
    paint();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
