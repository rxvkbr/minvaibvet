/* «← назад» on separate pages goes one level up: back to the page the reader came from
   (Новинарня, «Ще», Газета, the previous column), not to the front page.
   How: when this page was opened from another page of the same site, the back link steps back in history,
   so that page comes back as it was, scrolled where it was. Opened straight from a link, a bookmark or a widget,
   the link keeps its own href, which names the page's parent (usually index.html#more).
   Inside the app's overlay frame the page is left alone: the overlay bar has its own «← назад».
   A page can put data-nazad="off" on a back link that must always follow its href. */
(function(){
  "use strict";
  if(window.__vvNazad)return;window.__vvNazad=true;
  var framed=false;try{framed=window.top!==window;}catch(e){framed=true;}
  if(framed)return;
  function isBack(a){
    if(!a||a.getAttribute("data-nazad")==="off")return false;
    if(a.id==="back"||a.id==="bk")return true;
    if(/^назад$/i.test(a.getAttribute("aria-label")||""))return true;
    var p=a.parentElement;
    if(p&&p.parentElement===document.body&&/(^|\s)(top|back)(\s|$)/.test(p.className||"")&&/^←/.test((a.textContent||"").trim()))return true;
    return false;
  }
  function cameFromHere(){
    try{
      if(history.length<2||!document.referrer)return false;
      var r=new URL(document.referrer);
      if(r.origin!==location.origin)return false;
      return r.pathname!==location.pathname;   /* a reload of this very page is not «where I came from» */
    }catch(e){return false;}
  }
  document.addEventListener("click",function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;
    if(!isBack(a)||a.target==="_blank")return;
    if(!cameFromHere())return;                 /* no page to return to: follow the parent link */
    e.preventDefault();
    var here=location.href;
    history.back();
    /* some shells ignore a step back that leaves nothing behind: then use the parent link after all */
    var t=setTimeout(function(){if(location.href===here&&!document.hidden)location.href=a.href;},600);
    addEventListener("pagehide",function(){clearTimeout(t);},{once:true});
  });
})();
