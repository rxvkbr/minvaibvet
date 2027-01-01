/* «Вертеп» для «Божествєнної комедії».
   Над кожною піснею й дією стоїть маленька двоповерхова скриня лялькового театру: нагорі Небо, внизу Пекло чи Земля.
   Паперові фігурки на дротиках погойдуються; торкнешся фігурки, і вона каже рядок, який уже є в тексті сцени.
   А вхід у книгу — мальована мапа світу: кожна сцена на ній точка, нова сцена з'являється новою точкою сама,
   а в кінці дороги стоїть «Далі буде», поки автор не поставить останню крапку ("krapka" у даних книги).

   Усе намальовано тут же, власними лініями, без чужої графіки й без портретної схожості на живих людей. Без мережі.
   Хто вимкнув анімації в системі, бачить нерухомі картинки. Кожна фігурка звучить по-своєму: короткий світлий мотив, усі в одному ладі. Звук (🔊) можна вимкнути кнопкою.

   VV_VERTEP.stage(el, book, branch, chapter) — малює вертеп сцени в el.
   VV_VERTEP.map(book, info) → рядок SVG мапи; info(branch, chapter) → {read, fresh, next}.
   VV_VERTEP.scene(book, branch, chapter) → опис сцени (фігурки й їхні рядки), для перевірок.

   Нова сцена без власного вертепу отримує стандартний: лицар унизу, машина нагорі.
   Свій вертеп можна дати прямо в даних сцени полем "vertep" (див. коментар у komediia.html) або додати в SCENES нижче. */
(function(){
  "use strict";
  if(window.VV_VERTEP)return;

  var CSS=
    ".vt{margin:6px 0 26px;border-radius:18px;overflow:hidden;background:#140f1a;border:1px solid #ffffff14;user-select:none;-webkit-user-select:none}"+
    ".vt svg{display:block;width:100%;height:auto}"+
    ".vt .pap{fill:#efe3c8;stroke:#2a1b10;stroke-width:1.5;stroke-linejoin:round}"+
    ".vt .pap2{fill:#d9c7a2;stroke:#2a1b10;stroke-width:1.5;stroke-linejoin:round}"+
    ".vt .ink{fill:none;stroke:#2a1b10;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}"+
    ".vt .inkw{fill:none;stroke:#efe3c8;stroke-width:1.4;stroke-linecap:round}"+
    ".vt .dk{fill:#2a1b10}.vt .gold{fill:#e8c46a;stroke:#2a1b10;stroke-width:1.2}.vt .cor{fill:#ff7a5c;stroke:#2a1b10;stroke-width:1.2}"+
    ".vt .blu{fill:#7fa8ff;stroke:#2a1b10;stroke-width:1.2}.vt .grn{fill:#9fbf7a;stroke:#2a1b10;stroke-width:1.2}.vt .plat{fill:#f7f3ff;stroke:#2a1b10;stroke-width:1.2}"+
    ".vt .rod{stroke:#8f6a3c;stroke-width:1.6}"+
    ".vt .lbl{font:600 8px ui-monospace,Menlo,monospace;letter-spacing:.18em;fill:#efe6d2;opacity:.55;text-transform:uppercase}"+
    ".vt .tx{font:700 7px ui-monospace,Menlo,monospace;fill:#2a1b10}"+
    ".vt .fig{cursor:pointer;outline:none}.vt .fig:focus-visible .pap,.vt .fig:focus-visible .pap2{stroke:#e8c46a;stroke-width:2.4}"+
    ".vt .sw{animation:vtSway 4s ease-in-out infinite alternate}"+
    ".vt .hp.on{animation:vtHop .45s ease-out}"+
    ".vt .spin{animation:vtSpin 6s linear infinite}.vt .spinf{animation:vtSpin 1.2s linear infinite}"+
    ".vt .blink{animation:vtBlink 1.6s steps(2,end) infinite}.vt .tw{animation:vtTw 2.6s ease-in-out infinite alternate}"+
    ".vt .rise{animation:vtRise 3s ease-out infinite}.vt .wave{animation:vtWave 3.4s ease-in-out infinite alternate}"+
    ".vt .arrive{animation:vtArrive 3.2s cubic-bezier(.2,.7,.3,1) both}"+
    ".vt .say{min-height:3.2em;padding:10px 14px 12px;background:#0b0810;color:#efe6d2;font-size:.86em;line-height:1.45;border-top:1px solid #ffffff10}"+
    ".vt .say b{display:block;font:600 11px ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:#e8c46a;margin-bottom:2px}"+
    ".vt .say q{font-style:italic;white-space:pre-line}.vt .say q:before,.vt .say q:after{content:none}"+
    ".vt .say .hint{color:#a99c87;font:12px ui-monospace,Menlo,monospace}"+
    ".vt .bar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;background:#0b0810;border-top:1px solid #ffffff0a;font:11px ui-monospace,Menlo,monospace;color:#a99c87}"+
    ".vt .bar button{font:inherit;color:#efe6d2;background:#ffffff10;border:1px solid #ffffff22;border-radius:999px;padding:4px 10px;cursor:pointer}"+
    "@keyframes vtSway{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}"+
    "@keyframes vtHop{0%{transform:translateY(0)}35%{transform:translateY(-9px)}70%{transform:translateY(1px)}100%{transform:translateY(0)}}"+
    "@keyframes vtSpin{to{transform:rotate(360deg)}}"+
    "@keyframes vtBlink{0%{opacity:1}100%{opacity:.15}}"+
    "@keyframes vtTw{from{opacity:.35}to{opacity:1}}"+
    "@keyframes vtRise{0%{transform:translateY(0);opacity:.0}20%{opacity:.8}100%{transform:translateY(-16px);opacity:0}}"+
    "@keyframes vtWave{from{transform:translateX(-6px)}to{transform:translateX(6px)}}"+
    "@keyframes vtArrive{from{transform:translateX(230px)}to{transform:translateX(0)}}"+
    /* the map */
    ".vt-map{margin:18px 0 8px;border-radius:20px;overflow:hidden;background:#e9dcbc;box-shadow:0 10px 30px #0008,inset 0 0 40px #b89d6a66}"+
    ".vt-map svg{display:block;width:100%;height:auto}"+
    ".vt-map .pap{fill:#f6eedb;stroke:#3b2a1a;stroke-width:1.4;stroke-linejoin:round}.vt-map .pap2{fill:#e2d2ac;stroke:#3b2a1a;stroke-width:1.4}"+
    ".vt-map .ink{fill:none;stroke:#3b2a1a;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.vt-map .dk{fill:#3b2a1a}"+
    ".vt-map .gold{fill:#e8c46a;stroke:#3b2a1a;stroke-width:1.2}.vt-map .cor{fill:#ff7a5c;stroke:#3b2a1a;stroke-width:1.2}"+
    ".vt-map .road{fill:none;stroke:#8a6a44;stroke-width:3;stroke-linecap:round;stroke-dasharray:1 7}"+
    ".vt-map .road.fut{stroke:#b39b74;stroke-dasharray:2 9}"+
    ".vt-map .tt{font:italic 700 15px Georgia,'PT Serif',serif;fill:#3b2a1a}.vt-map .st{font:10px ui-monospace,Menlo,monospace;fill:#6b5236;letter-spacing:.06em}"+
    ".vt-map .pl{font:italic 11px Georgia,'PT Serif',serif;fill:#3b2a1a}.vt-map .sec{font:700 9px ui-monospace,Menlo,monospace;letter-spacing:.16em;fill:#8a5a2a}"+
    ".vt-map .lb{font:11.5px Georgia,'PT Serif',serif;fill:#2c1f12;paint-order:stroke;stroke:#e9dcbc;stroke-width:3px}"+
    ".vt-map .nw{font:700 8.5px ui-monospace,Menlo,monospace;fill:#d24a2c;letter-spacing:.06em}"+
    ".vt-map a{cursor:pointer;outline:none}.vt-map a:focus-visible .pt{stroke:#d24a2c;stroke-width:3}"+
    ".vt-map .pt{fill:#f6eedb;stroke:#3b2a1a;stroke-width:2}.vt-map .pt.rd{fill:#e8c46a}.vt-map .pt.nu{fill:#ff7a5c}"+
    ".vt-map .pulse{fill:none;stroke:#d24a2c;stroke-width:2;transform-box:fill-box;transform-origin:center;animation:vtPulse 1.8s ease-out infinite}"+
    ".vt-map .wave{animation:vtWave 4s ease-in-out infinite alternate}.vt-map .spin{animation:vtSpin 8s linear infinite}"+
    ".vt-map .sw{animation:vtSway 3s ease-in-out infinite alternate}"+
    "@keyframes vtPulse{from{transform:scale(.7);opacity:1}to{transform:scale(1.6);opacity:0}}"+
    "@media (prefers-reduced-motion:reduce){.vt *,.vt-map *{animation:none!important}}";
  function css(){if(document.getElementById("vertep-css"))return;var s=document.createElement("style");s.id="vertep-css";s.textContent=CSS;document.head.appendChild(s);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

  /* ================= paper figures =================
     Each one is drawn in its own coordinates: (0,0) is where it stands on the floor, up is negative y.
     They are plain shapes (cut paper), not portraits. */
  function man(o){
    o=o||{};var w=o.coat||12,h="";
    h+='<path class="ink" d="M-4 -15 L-5 -1 M4 -15 L5 -1"/>';
    h+='<path class="'+(o.cls||"pap")+'" d="M-8 -52 Q0 -55 8 -52 L'+w+' -14 Q0 -11 '+(-w)+' -14 Z"/>';
    h+=o.arms===undefined?'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L13 -28"/>':o.arms;
    if(o.hood)h+='<path class="pap2" d="M-12 -50 Q-15 -80 0 -80 Q15 -80 12 -50 Q0 -45 -12 -50 Z"/><ellipse class="dk" cx="1" cy="-65" rx="5.5" ry="7"/><path class="inkw" d="M-1 -69 l0 -2 M4 -69 l0 -2"/>';
    else h+='<circle class="pap" cx="0" cy="-61" r="8"/>';
    if(o.must)h+='<path class="ink" d="M-6 -57 Q-3 -54.5 0 -57 Q3 -54.5 6 -57"/>';
    if(o.hat)h+=o.hat;
    if(o.extra)h+=o.extra;
    return h;
  }
  function woman(o){
    o=o||{};var h="";
    h+='<path class="ink" d="M-3 -10 L-4 -1 M3 -10 L4 -1"/>';
    h+='<path class="'+(o.dress||"pap")+'" d="M-7 -52 Q0 -55 7 -52 L16 -10 Q0 -6 -16 -10 Z"/>';
    h+=o.arms===undefined?'<path class="ink" d="M-7 -48 L-14 -30 M7 -48 L14 -30"/>':o.arms;
    h+=o.hair||'<path class="dk" d="M-9 -60 Q-11 -72 0 -72 Q11 -72 9 -60 L10 -50 L-10 -50 Z"/>';
    h+='<circle class="pap" cx="0" cy="-61" r="7.5"/>';
    if(o.extra)h+=o.extra;
    return h;
  }
  function board(t,w){w=w||36;return '<path class="ink" d="M0 0 L0 -30"/><rect class="pap" x="'+(-w/2)+'" y="-44" width="'+w+'" height="16" rx="2"/><text class="tx" x="0" y="-33.5" text-anchor="middle">'+esc(t)+'</text>';}
  function bike(){
    return '<g class="ink"><circle cx="-22" cy="-11" r="11"/><circle cx="22" cy="-11" r="11"/></g>'+
      '<g class="spinf" style="transform-origin:-22px -11px"><path class="ink" d="M-22 -21 L-22 -1 M-32 -11 L-12 -11"/></g>'+
      '<g class="spinf" style="transform-origin:22px -11px"><path class="ink" d="M22 -21 L22 -1 M12 -11 L32 -11"/></g>'+
      '<path class="ink" d="M-22 -11 L-6 -30 L14 -30 L22 -11 M-6 -30 L0 -11 L14 -30 M-8 -34 L-2 -34 M14 -30 L12 -38 L18 -39"/>';
  }
  var STAR="M0 -14 L3 -4 L13 -4 L5 2 L8 12 L0 6 L-8 12 L-5 2 L-13 -4 L-3 -4 Z";
  var F={
    lytsar:function(){return man({hood:true,coat:13});},
    kozak:function(){return man({must:true,hat:'<path class="dk" d="M-2 -69 Q8 -76 9 -62 Q6 -68 -2 -68 Z"/>'});},
    kozakLie:function(){return '<rect class="pap2" x="-38" y="-18" width="76" height="10" rx="3"/><path class="ink" d="M-38 -8 L-38 0 M38 -8 L38 0 M38 -18 L38 -30"/>'+
      '<path class="pap" d="M-18 -18 Q4 -28 34 -20 L34 -18 Z"/><circle class="pap" cx="-26" cy="-24" r="7"/><path class="dk" d="M-31 -27 Q-28 -34 -20 -29 Q-24 -30 -31 -27 Z"/>';},
    kotl:function(){return man({must:true,hat:'<path class="dk" d="M-9 -66 Q-9 -79 0 -79 Q9 -79 9 -66 Z"/>',
      arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L14 -40 L7 -56"/><path class="ink" d="M6 -57 L15 -57 L15 -62"/><rect class="dk" x="12" y="-65" width="6" height="4" rx="1"/>',
      extra:'<circle class="pap rise" cx="16" cy="-70" r="2.5"/><circle class="pap rise" cx="18" cy="-74" r="2" style="animation-delay:-1.5s"/>'});},
    shev:function(){return man({coat:17,must:true,hat:'<path class="pap2" d="M-9 -66 Q-11 -78 0 -78 Q11 -78 9 -66 Z"/>',
      extra:'<path class="ink" d="M-7 -51 L11 -27"/><rect class="pap2" x="6" y="-31" width="13" height="11" rx="2"/><path class="ink" d="M-14 -30 Q0 -26 14 -30"/>'});},
    god:function(){
      return bike()+
        '<path class="ink" d="M-6 -34 L-3 -50 L6 -24 L0 -11 M-3 -50 L-8 -24 L-4 -11"/>'+
        '<path class="pap" d="M-9 -78 Q-2 -81 5 -78 L4 -48 L-7 -48 Z"/><circle class="pap" cx="-2" cy="-87" r="7.5"/>'+
        '<path class="ink" d="M3 -74 L12 -98 M-6 -72 L-12 -58"/><path class="ink" d="M12 -98 L12 -101"/>'+
        '<path class="cor" d="M-8 -100 Q12 -122 32 -100 Q27 -104 22 -100 Q17 -104 12 -100 Q7 -104 2 -100 Q-3 -104 -8 -100 Z"/>';
    },
    stelia:function(){return '<rect class="pap" x="-138" y="-99" width="276" height="13"/><path class="ink" d="M0 -99 L0 -86"/><path class="ink" d="M-130 -92 L-112 -92 M112 -92 L130 -92" style="opacity:.4"/>';},
    polytsia:function(){return '<rect class="pap2" x="-22" y="-40" width="44" height="5"/><path class="ink" d="M-18 -35 L-14 -28 M18 -35 L14 -28"/>'+
      '<rect class="blu" x="-16" y="-46" width="20" height="6" rx="1.5"/><rect class="cor" x="-14" y="-51" width="17" height="5" rx="1.5"/><rect class="pap" x="-12" y="-56" width="14" height="5" rx="1.5"/><rect class="gold" x="7" y="-48" width="9" height="8" rx="1"/>';},
    hachky:function(){return '<rect class="pap2" x="-26" y="-62" width="52" height="5"/>'+
      '<path class="ink" d="M-18 -57 q0 7 5 6 M-6 -57 q0 7 5 6 M6 -57 q0 7 5 6 M18 -57 q0 7 5 6"/>'+
      '<path class="blu" d="M-20 -52 L-6 -52 L-4 -26 L-22 -26 Z"/><path class="pap" d="M4 -52 L14 -52 L16 -34 L2 -34 Z"/>';},
    phone:function(){return '<rect class="dk" x="-12" y="-58" width="24" height="44" rx="5"/><rect class="pap" x="-9.5" y="-54" width="19" height="34" rx="2"/>'+
      '<rect class="gold" x="-7" y="-50" width="12" height="5" rx="2"/><rect class="blu" x="-4" y="-42" width="11" height="5" rx="2"/><rect class="gold" x="-7" y="-34" width="10" height="5" rx="2"/><path class="ink" d="M0 -14 L0 0"/>';},
    khor:function(){return F.phone()+'<g class="tw"><path class="ink" d="M16 -46 q6 6 0 12 M21 -50 q10 10 0 20 M-16 -46 q-6 6 0 12 M-21 -50 q-10 10 0 20"/></g>';},
    policiya:function(){return man({hat:'<path class="dk" d="M-9 -66 L9 -66 L12 -62 L-12 -62 Z M-7 -66 Q0 -75 7 -66"/><rect class="gold" x="-2" y="-73" width="4" height="4"/>',
      arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L16 -44 L18 -50"/>',extra:'<rect class="blu" x="15" y="-62" width="14" height="11" rx="2"/><path class="inkw" d="M18 -58 L26 -58 M18 -55 L24 -55"/>'});},
    cnap:function(){return '<rect class="pap" x="-18" y="-70" width="36" height="68"/><rect class="dk" x="-11" y="-50" width="22" height="48"/>'+
      '<text class="tx" x="0" y="-58" text-anchor="middle">ЦНАП</text><circle class="gold blink" cx="0" cy="-76" r="4"/><path class="ink" d="M0 -80 L0 -84"/>';},
    dushi:function(){var g="",i;for(i=0;i<3;i++)g+='<path class="pap" transform="translate('+(i*14-14)+','+(i%2?-2:0)+')" d="M0 0 Q-6 -1 -6 -14 Q-6 -25 0 -25 Q6 -25 6 -14 Q6 -1 0 0 Z"/><path class="ink" transform="translate('+(i*14-14)+','+(i%2?-2:0)+')" d="M-2 -17 l0 1 M2 -17 l0 1"/>';return g;},
    dia:function(){return '<rect class="dk" x="-12" y="-58" width="24" height="44" rx="5"/><rect class="pap" x="-9.5" y="-54" width="19" height="34" rx="2"/>'+
      '<text class="tx" x="0" y="-44" text-anchor="middle">Дія</text><g class="spin" style="transform-origin:0px -32px"><path class="ink" d="M0 -37 A5 5 0 1 1 -5 -32"/></g><path class="ink" d="M0 -14 L0 0"/>';},
    cerber:function(){return '<ellipse class="pap" cx="0" cy="-20" rx="20" ry="9"/><path class="ink" d="M-14 -13 L-15 -1 M-6 -12 L-6 -1 M8 -12 L8 -1 M15 -13 L16 -1 M20 -22 Q28 -26 26 -34"/>'+
      '<circle class="pap" cx="-20" cy="-32" r="6"/><circle class="pap" cx="-9" cy="-37" r="6"/><circle class="pap" cx="2" cy="-33" r="6"/>'+
      '<path class="dk" d="M-25 -36 l-2 -5 l4 2 Z M-14 -41 l-2 -5 l4 2 Z M-3 -37 l-2 -5 l4 2 Z"/><path class="ink" d="M-22 -31 l1 0 M-11 -36 l1 0 M0 -32 l1 0"/>';},
    osbb:function(){return '<path class="ink" d="M0 0 L0 -20"/><rect class="pap" x="-22" y="-62" width="34" height="13" rx="6"/><rect class="cor" x="-10" y="-46" width="32" height="13" rx="6"/><rect class="pap" x="-20" y="-30" width="26" height="11" rx="5"/>'+
      '<text class="tx" x="-5" y="-53" text-anchor="middle">!!!</text><text class="tx" x="6" y="-37" text-anchor="middle">хто?!</text><text class="tx" x="-7" y="-22.5" text-anchor="middle">…</text>';},
    insaid:function(){return '<ellipse class="dk" cx="0" cy="-6" rx="24" ry="6"/><path class="ink" d="M0 -12 L0 -24"/><rect class="pap" x="-20" y="-42" width="40" height="15" rx="7"/><text class="tx" x="0" y="-31.5" text-anchor="middle">інсайд</text>';},
    zirka:function(){return '<path class="gold tw" d="M0 -14 L3 -4 L13 -4 L5 2 L8 12 L0 6 L-8 12 L-5 2 L-13 -4 L-3 -4 Z"/>';},
    gora:function(){return '<path class="pap2" d="M-62 0 L-8 -86 Q0 -92 8 -86 L62 0 Z"/><path class="ink" d="M-44 -26 Q0 -20 44 -26 M-30 -50 Q0 -45 30 -50 M-16 -72 Q0 -68 16 -72"/>'+
      '<text class="tx" x="-30" y="-14">I</text><text class="tx" x="-18" y="-38">II</text><text class="tx" x="-8" y="-60">III</text>';},
    cherga:function(){return F.dushi()+'<g transform="translate(34,0)">'+F.phone().replace('<path class="ink" d="M0 -14 L0 0"/>','')+'</g>';},
    borshch:function(){return '<rect class="pap2" x="6" y="-16" width="22" height="16" rx="2"/><path class="ink" d="M10 -10 L24 -10 M10 -5 L18 -5"/><circle class="gold blink" cx="24" cy="-4" r="1.6"/>'+
      '<path class="cor" d="M-22 -24 L2 -24 L0 -4 L-20 -4 Z"/><path class="ink" d="M-24 -24 L4 -24 M-22 -20 l-4 0 M2 -20 l4 0 M-20 0 L-20 -4 M0 0 L0 -4"/>'+
      '<path class="ink rise" d="M-14 -28 q-3 -5 0 -10"/><path class="ink rise" style="animation-delay:-1.2s" d="M-6 -28 q3 -5 0 -10"/>';},
    dam:function(){return '<g class="wave"><path class="blu" d="M-80 -64 Q-70 -70 -60 -64 T-40 -64 T-20 -64 T0 -64 T20 -64 T40 -64 L40 -40 L-80 -40 Z"/></g>'+
      '<path class="pap2" d="M-86 -40 L46 -40 L58 0 L-98 0 Z"/><path class="ink" d="M-70 -30 L40 -30 M-80 -18 L48 -18" style="opacity:.5"/><text class="tx" x="-20" y="-7" text-anchor="middle">−7 м</text>';},
    vitryak:function(){return '<path class="pap" d="M-9 0 L-6 -46 L6 -46 L9 0 Z"/><path class="pap2" d="M-8 -46 L0 -56 L8 -46 Z"/><rect class="dk" x="-3" y="-14" width="6" height="14"/>'+
      '<g class="spin" style="transform-origin:0px -48px"><path class="pap" d="M0 -48 L-4 -80 L4 -80 Z M0 -48 L-4 -16 L4 -16 Z M0 -48 L-32 -44 L-32 -52 Z M0 -48 L32 -52 L32 -44 Z"/><circle class="dk" cx="0" cy="-48" r="2.5"/></g>';},
    strupvafel:function(){return '<path class="ink" d="M0 0 L0 -18"/><circle class="gold" cx="0" cy="-30" r="12"/><path class="ink" d="M-8 -36 L8 -24 M-4 -40 L10 -30 M-10 -30 L4 -20 M8 -36 L-8 -24 M4 -40 L-10 -30 M10 -30 L-4 -20" style="opacity:.45"/>';},
    svitlo:function(){return '<path class="ink" d="M0 0 L0 -22"/><g class="tw"><circle class="gold" cx="0" cy="-34" r="10"/><path class="ink" d="M0 -50 L0 -46 M0 -22 L0 -18 M-16 -34 L-12 -34 M12 -34 L16 -34 M-11 -45 L-9 -43 M11 -45 L9 -43 M-11 -23 L-9 -25 M11 -23 L9 -25"/></g>';},
    budka:function(){return '<rect class="pap" x="-14" y="-56" width="28" height="56"/><path class="pap2" d="M-18 -56 L0 -66 L18 -56 Z"/><rect class="blu" x="-8" y="-46" width="16" height="12"/>'+
      '<path class="ink" d="M14 -26 L58 -34"/><path d="M22 -27.5 L28 -28.6 M34 -29.6 L40 -30.6 M46 -31.7 L52 -32.8" stroke="#ff7a5c" stroke-width="3"/>';},
    afro:function(){return woman({dress:"pap",hair:'<path class="plat" d="M-10 -58 Q-14 -74 0 -74 Q14 -74 10 -58 L12 -44 L-12 -44 Z"/>',
      extra:'<path class="dk" d="M-8 -51 L-2 -51 L-4 -30 L-12 -30 Z M8 -51 L2 -51 L4 -30 L12 -30 Z"/>'});},
    diana:function(){return woman({dress:"pap2",arms:'<path class="ink" d="M-7 -48 L-16 -38 M7 -48 L18 -50"/>',
      hair:'<circle class="dk" cx="0" cy="-71" r="5"/><path class="dk" d="M-8 -62 Q0 -70 8 -62 Z"/>',
      extra:'<path class="ink" d="M20 -76 Q38 -50 20 -24"/><path d="M20 -76 L20 -24" stroke="#2a1b10" stroke-width=".8"/>'});},
    kava:function(){return '<path class="ink" d="M0 0 L0 -12"/><path class="pap" d="M-10 -26 L10 -26 L8 -12 L-8 -12 Z"/><path class="ink" d="M10 -23 q6 0 4 6 l-5 1"/>'+
      '<path class="ink rise" d="M-3 -30 q-3 -4 0 -8"/><path class="ink rise" style="animation-delay:-1.4s" d="M3 -30 q3 -4 0 -8"/>';},
    kavaX:function(){return '<path class="ink" d="M0 0 L0 -12"/><path class="pap" d="M-10 -26 L10 -26 L8 -12 L-8 -12 Z"/><path class="ink" d="M10 -23 q6 0 4 6 l-5 1"/>';},
    kvytok:function(){return '<path class="ink" d="M0 0 L0 -18"/><g transform="rotate(-8 0 -28)"><rect class="gold" x="-22" y="-38" width="44" height="20" rx="2"/><path class="ink" d="M10 -38 L10 -18" stroke-dasharray="2 2"/><text class="tx" x="-6" y="-25.5" text-anchor="middle">КРАКІВ</text></g>';},
    nary:function(){return '<path class="ink" d="M-24 0 L-24 -58 M24 0 L24 -58"/><rect class="pap2" x="-24" y="-14" width="48" height="6"/><rect class="pap2" x="-24" y="-44" width="48" height="6"/>'+
      '<rect class="pap" x="-20" y="-49" width="14" height="5" rx="2"/><text class="tx" x="0" y="-25" text-anchor="middle">55 €</text>';},
    mlynets:function(){return '<path class="ink" d="M0 0 L0 -14 M18 -20 L36 -26"/><ellipse class="dk" cx="0" cy="-20" rx="19" ry="6"/><ellipse class="gold" cx="0" cy="-22" rx="14" ry="4"/><circle class="pap" cx="-5" cy="-23" r="2"/><circle class="pap" cx="3" cy="-22" r="2"/><circle class="pap" cx="8" cy="-24" r="1.8"/>';},
    tv:function(){return '<path class="ink" d="M-6 -48 L-14 -60 M6 -48 L14 -60 M-12 0 L-8 -8 M12 0 L8 -8"/><rect class="pap2" x="-24" y="-48" width="48" height="40" rx="4"/><rect class="blu" x="-19" y="-43" width="38" height="28" rx="2"/>'+
      '<g class="tw"><path class="inkw" d="M-14 -34 q4 -4 8 0 t8 0 t8 0 t6 0"/></g>';},
    kanapa:function(){return '<rect class="cor" x="-40" y="-34" width="80" height="16" rx="5"/><rect class="cor" x="-46" y="-26" width="92" height="18" rx="5"/><path class="ink" d="M-40 -8 L-40 0 M40 -8 L40 0"/>';},
    chaynyk:function(){return '<path class="ink" d="M0 0 L0 -10"/><path class="pap" d="M-12 -10 Q-14 -30 0 -30 Q14 -30 12 -10 Z"/><path class="ink" d="M12 -22 L20 -28 M-12 -24 q-7 2 -5 10 M-3 -33 L3 -33"/>'+
      '<path class="ink rise" d="M20 -32 q3 -4 0 -8"/>';},
    hodynnykar:function(){return man({must:true,hat:'<path class="pap2" d="M-9 -67 Q0 -72 9 -67 L9 -64 L-9 -64 Z"/>',
      extra:'<circle cx="-3" cy="-62" r="3.4" fill="#e8c46a55" stroke="#e8c46a" stroke-width="1.4"/><path d="M-3 -58.6 Q-6 -48 -2 -42" fill="none" stroke="#e8c46a" stroke-width=".9"/>'});},
    hodynnyk:function(){return '<path class="ink" d="M0 0 L0 -22"/><circle class="pap" cx="0" cy="-42" r="18"/><circle class="dk" cx="0" cy="-42" r="1.6"/>'+
      '<path class="ink" d="M0 -58 L0 -55 M0 -26 L0 -29 M-16 -42 L-13 -42 M16 -42 L13 -42"/>'+
      '<g class="spin" style="transform-origin:0px -42px;animation-duration:60s"><path class="ink" d="M0 -42 L0 -52"/></g><g class="spin" style="transform-origin:0px -42px;animation-duration:4s"><path class="ink" d="M0 -42 L9 -42" stroke="#ff7a5c"/></g>';},
    vikno:function(){return '<rect class="dk" x="-22" y="-58" width="44" height="44" rx="2"/><path class="inkw" d="M0 -58 L0 -14 M-22 -36 L22 -36"/><circle class="gold tw" cx="-10" cy="-48" r="5"/><circle class="pap" cx="12" cy="-24" r="1.5"/><path class="ink" d="M0 -14 L0 0"/>';},
    knyhy:function(){var c=["cor","blu","gold","grn","pap","cor","gold","blu"],g='<rect class="pap2" x="-30" y="-64" width="60" height="64"/><path class="ink" d="M-30 -32 L30 -32"/>',i;
      for(i=0;i<8;i++)g+='<rect class="'+c[i]+'" x="'+(-27+(i%4)*13)+'" y="'+(i<4?-61:-29)+'" width="10" height="'+(i%3?26:24)+'"/>';return g;},
    radio:function(){return '<path class="ink" d="M0 0 L0 -12 M8 -42 L20 -60"/><rect class="pap2" x="-26" y="-42" width="52" height="30" rx="5"/><circle class="dk" cx="-12" cy="-27" r="8"/><rect class="gold" x="2" y="-36" width="18" height="9" rx="1"/><text class="tx" x="11" y="-29.5" text-anchor="middle">88.1</text>';},
    noutbuk:function(){return '<path class="pap2" d="M-26 -4 L26 -4 L30 0 L-30 0 Z"/><rect class="dk" x="-22" y="-36" width="44" height="32" rx="2"/><rect class="pap" x="-19" y="-33" width="38" height="26"/>'+
      '<path class="ink" d="M-19 -29 L19 -29" style="opacity:.6"/><path d="M-17 -31 l4 0 M-11 -31 l4 0 M-5 -31 l4 0 M1 -31 l4 0 M7 -31 l4 0" stroke="#ff7a5c" stroke-width="1.6"/>';},
    korabel:function(){return '<g class="wave"><path class="blu" d="M-60 -6 Q-50 -12 -40 -6 T-20 -6 T0 -6 T20 -6 T40 -6 T60 -6 L60 0 L-60 0 Z"/></g>'+
      '<path class="pap" d="M-20 -8 L22 -8 L16 2 L-16 2 Z" transform="translate(0,-4)"/><path class="ink" d="M0 -12 L0 -40"/><path class="pap" d="M1 -38 L18 -16 L1 -16 Z"/>'+
      '<g class="tw"><path class="ink" d="M-26 -24 q-6 6 0 12 M-32 -28 q-10 10 0 20"/></g>';},
    tserkva:function(){return '<rect class="pap" x="-14" y="-34" width="28" height="34"/><path class="pap" d="M-14 -34 L-14 -42 L-9 -42 L-9 -48 L-4 -48 L-4 -54 L4 -54 L4 -48 L9 -48 L9 -42 L14 -42 L14 -34 Z"/>'+
      '<path class="dk" d="M-4 0 L-4 -12 Q0 -17 4 -12 L4 0 Z"/><path class="pap2" d="M14 -26 L44 -26 L44 0 L14 0 Z"/><path class="pap2" d="M14 -26 L29 -40 L44 -26 Z"/>';},
    pedestal:function(){return '<rect class="pap2" x="-20" y="-30" width="40" height="30"/><rect class="pap" x="-24" y="-34" width="48" height="6"/><path class="ink" d="M-10 -20 L10 -20" style="opacity:.5"/>';},
    likhtar:function(){return '<path class="ink" d="M-40 0 L-40 -86 Q-40 -94 -32 -94 L-28 -94"/><path class="gold tw" d="M-34 -92 L-22 -92 L-24 -84 L-32 -84 Z"/><g transform="translate(10,0) scale(.78)">'+F.god()+'</g>';},
    /* December scenes */
    brik:function(){return man({cls:"pap2",coat:14,hat:'<path class="dk" d="M-8 -64 Q-9 -71 0 -71 Q9 -71 8 -64 L8 -60 L-8 -60 Z"/>',
      arms:'<path class="ink" d="M-8 -48 L-12 -30 M8 -48 L10 -36"/>',extra:'<rect class="gold" x="6" y="-44" width="14" height="18" rx="1"/><path class="ink" d="M8 -39 L18 -39 M8 -35 L16 -35"/>'});},
    khorChorne:function(){var g="";[-20,0,20].forEach(function(x,i){g+='<g transform="translate('+x+','+(i===1?-4:0)+')"><path class="dk" d="M-7 -50 Q0 -53 7 -50 L11 -2 L-11 -2 Z"/><circle class="pap" cx="0" cy="-57" r="6.5"/><path class="dk" d="M-8 -57 Q-8 -68 0 -68 Q8 -68 8 -57 L6 -53 L-6 -53 Z"/></g>';});
      return g+'<g class="tw"><path class="gold" transform="translate(-26,-66) scale(.22)" d="'+STAR+'"/><path class="cor" transform="translate(27,-62) scale(.2)" d="'+STAR+'"/></g>';},
    tinashe:function(){return woman({dress:"blu",arms:'<path class="ink" d="M-7 -48 L-16 -40 M7 -48 L12 -60"/>',
      extra:'<circle class="dk" cx="12" cy="-63" r="3"/><circle class="dk" cx="-22" cy="-38" r="9"/><circle class="gold" cx="-22" cy="-38" r="2.6"/>'});},
    zemlezherka:function(){return woman({dress:"grn",hair:'<path class="dk" d="M-10 -58 Q-14 -76 0 -75 Q14 -76 10 -58 L13 -30 L7 -34 L6 -52 L-6 -52 L-7 -34 L-13 -30 Z"/>',
      extra:'<g class="wave"><path class="cor" d="M-22 -2 q-4 -14 2 -22 q2 10 6 12 q0 -8 4 -12 q3 12 -2 22 Z" opacity=".85"/><path class="gold" d="M18 -2 q-3 -10 2 -16 q2 7 5 9 q1 -6 3 -8 q2 9 -2 15 Z"/></g>'});},
    mailiNaomi:function(){return '<g transform="translate(-12,0)">'+woman({dress:"plat",arms:'<path class="ink" d="M-7 -48 L-14 -30 M7 -48 L12 -32"/>',hair:'<path class="gold" d="M-9 -60 Q-11 -73 0 -73 Q11 -73 9 -60 L11 -46 L-11 -46 Z"/>'})+'</g>'+
      '<g transform="translate(12,0)">'+woman({dress:"dk",arms:'<path class="ink" d="M-7 -48 L-12 -32 M7 -48 L14 -30"/>'})+'</g>';},
    biork:function(){return '<g opacity=".55"><circle class="pap2" cx="-20" cy="-50" r="5"/><circle class="pap2" cx="-12" cy="-58" r="5"/><circle class="pap2" cx="12" cy="-58" r="5"/><circle class="pap2" cx="20" cy="-50" r="5"/></g>'+
      woman({dress:"grn",arms:'<path class="ink" d="M-7 -48 L-18 -62 M7 -48 L18 -62 M-15 -58 L-22 -60 M15 -58 L22 -60"/>',hair:'<path class="dk" d="M-10 -58 Q-12 -74 0 -74 Q12 -74 10 -58 Q0 -66 -10 -58 Z"/>',
      extra:'<path class="grn" d="M-24 -64 q4 -6 8 0 q-4 4 -8 0 Z M16 -64 q4 -6 8 0 q-4 4 -8 0 Z"/>'});},
    emiLi:function(){return '<rect class="dk" x="-30" y="-30" width="34" height="22" rx="2"/><rect class="plat" x="-30" y="-30" width="34" height="5"/><path class="ink" d="M-26 -30 L-26 -25 M-20 -30 L-20 -25 M-14 -30 L-14 -25 M-8 -30 L-8 -25 M-2 -30 L-2 -25 M-26 -8 L-26 0 M0 -8 L0 0"/>'+
      '<g transform="translate(14,4)">'+woman({dress:"dk",arms:'<path class="ink" d="M-7 -48 L-18 -32 M7 -48 L0 -36"/>',hair:'<path class="dk" d="M-10 -58 Q-12 -74 0 -74 Q12 -74 10 -58 L12 -40 L-12 -40 Z"/>'})+'</g>';},
    chytach:function(){return man({cls:"pap2",arms:'<path class="ink" d="M-8 -48 L-14 -38 M8 -48 L14 -38"/>',
      extra:'<rect class="plat" x="-16" y="-46" width="32" height="20" rx="1"/><path class="ink" d="M-12 -41 L12 -41 M-12 -37 L10 -37 M-12 -33 L8 -33"/>'});},
    tania:function(){return '<path d="M-22 -96 L22 -96 L34 0 L-34 0 Z" fill="#ffe9b0" opacity=".12"/><rect class="cor" x="-22" y="-36" width="44" height="26" rx="6"/><rect class="cor" x="-26" y="-20" width="52" height="16" rx="5"/><path class="ink" d="M-20 -4 L-20 0 M20 -4 L20 0"/>'+
      '<g transform="translate(0,-14) scale(.8)">'+woman({dress:"pap",arms:'<path class="ink" d="M-7 -48 L-12 -36 M7 -48 L14 -58"/>'})+'</g>';},
    tselan:function(){return man({cls:"plat",coat:14,arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L14 -38"/>',
      extra:'<rect class="dk" x="10" y="-44" width="10" height="13" rx="1"/><path class="pap2" d="M-2 -66 Q0 -71 6 -68"/>'});},
    rykhlo:function(){return man({cls:"pap2",must:true,arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L12 -24"/>',
      extra:'<rect class="dk" x="6" y="-24" width="16" height="12" rx="2"/><path class="ink" d="M11 -24 Q14 -28 17 -24"/>'});},
    pamiatnyky:function(){return '<g transform="translate(-30,0)"><rect class="pap2" x="-8" y="-12" width="16" height="12"/>'+man({cls:"pap2",arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L12 -66"/>',extra:'<path class="ink" d="M12 -66 L12 -84 M7 -78 L17 -78"/>'}).replace(/<g/g,'<g')+'</g>'+
      '<path class="pap2" d="M-14 -2 Q0 6 14 -2 L10 -8 L-10 -8 Z"/>'+
      '<g transform="translate(32,0) scale(1.15)">'+woman({dress:"plat",arms:'<path class="ink" d="M-7 -48 L-16 -46 M7 -48 L12 -80"/>',extra:'<path class="plat" d="M10 -80 L14 -80 L13 -96 L11 -96 Z"/><path class="plat" d="M-24 -54 L-12 -54 L-12 -40 Q-18 -34 -24 -40 Z"/><path class="gold" d="M-18 -51 L-18 -43 M-21 -48 L-15 -48"/>'})+'</g>';},
    nezabudka:function(){var p="";for(var i=0;i<5;i++){var a=i*72*Math.PI/180;p+='<circle class="blu" cx="'+(Math.sin(a)*6).toFixed(1)+'" cy="'+(-36-Math.cos(a)*6).toFixed(1)+'" r="4.6"/>';}
      return '<path class="ink" d="M0 0 L0 -30 M0 -16 Q-8 -20 -10 -14"/>'+p+'<circle class="gold" cx="0" cy="-36" r="2.6"/>';},
    lantsiug:function(){var g='<g class="spin" style="transform-origin:0px -40px">';for(var i=0;i<10;i++){var a=i*36*Math.PI/180;g+='<ellipse class="'+(i%2?"cor":"gold")+'" cx="'+(Math.sin(a)*24).toFixed(1)+'" cy="'+(-40-Math.cos(a)*24).toFixed(1)+'" rx="5" ry="3" transform="rotate('+(i*36+90)+' '+(Math.sin(a)*24).toFixed(1)+' '+(-40-Math.cos(a)*24).toFixed(1)+')"/>';}
      return g+'</g>';},
    plyamy:function(){return '<g class="tw"><circle fill="#f4b6c8" cx="-24" cy="-54" r="9" opacity=".9"/><circle fill="#3f6b4a" cx="-6" cy="-36" r="8" opacity=".9"/><circle fill="#7fa8ff" cx="10" cy="-62" r="10" opacity=".9"/><circle fill="#f2cf5b" cx="22" cy="-30" r="9" opacity=".9"/><circle fill="#8a7a6a" cx="-22" cy="-18" r="6" opacity=".8"/></g>';},
    kashtan:function(){return '<path class="ink" d="M0 0 L0 -36 M0 -30 L-10 -40 M0 -26 L10 -36"/><ellipse class="grn" cx="0" cy="-56" rx="26" ry="22"/><circle class="pap2" cx="-8" cy="-50" r="2.4"/><circle class="pap2" cx="9" cy="-60" r="2.4"/><circle class="pap2" cx="3" cy="-46" r="2.4"/>';},
    lavka:function(){return '<rect class="pap2" x="-30" y="-16" width="60" height="5" rx="1"/><rect class="pap2" x="-30" y="-28" width="60" height="5" rx="1"/><path class="ink" d="M-24 -11 L-24 0 M24 -11 L24 0 M-24 -28 L-24 -16 M24 -28 L24 -16"/>';},
    slejterka:function(){return woman({dress:"cor",hair:'<path class="plat" d="M-11 -58 Q-15 -77 0 -77 Q15 -77 11 -58 L15 -34 L8 -38 L6 -54 L-6 -54 L-8 -38 L-15 -34 Z"/>',
      arms:'<path class="ink" d="M-7 -48 L-15 -32 M7 -48 L13 -60"/>',
      extra:'<circle class="dk" cx="14" cy="-63" r="3.2"/><g class="tw"><path class="gold" transform="translate(-21,-72) scale(.34)" d="'+STAR+'"/><path class="gold" transform="translate(22,-38) scale(.26)" d="'+STAR+'"/><path class="gold" transform="translate(-19,-22) scale(.22)" d="'+STAR+'"/></g>'});},
    mitski:function(){return woman({dress:"pap2",hair:'<path class="dk" d="M-9 -60 Q-11 -70 0 -70 Q11 -70 9 -60 L9 -53 L-9 -53 Z"/>',
      arms:'<path class="ink" d="M-7 -48 L-14 -30 M7 -48 L15 -64"/>',
      extra:'<ellipse class="dk" cx="0" cy="-67" rx="16" ry="3"/><path class="dk" d="M-8 -67 Q-9 -80 0 -78 Q9 -80 8 -67 Z"/>'});},
    hus:function(){return '<path class="ink" d="M-3 0 L-3 -6 M3 0 L3 -6"/><ellipse class="pap" cx="-2" cy="-12" rx="12" ry="7"/><path class="pap" d="M6 -15 Q12 -30 9 -37 L14 -37 Q16 -26 11 -11 Z"/>'+
      '<path class="gold" d="M13 -37 L20 -35 L13 -33 Z"/><circle class="dk" cx="11" cy="-35" r="1"/><path class="ink" d="M-12 -14 L-16 -18"/>';},
    panPesyk:function(){return man({coat:13,must:true,
      arms:'<path class="ink" d="M-8 -48 L-6 -34 L6 -36 M8 -48 L10 -36"/>',
      extra:'<path class="ink" d="M-7 -57 Q-3 -53 0 -56 Q3 -53 7 -57" style="stroke-width:2.6"/><path class="gold" d="M-9 -50 L9 -24 L6 -22 L-11 -47 Z"/>'+
        '<g class="tw"><ellipse class="pap2" cx="0" cy="-36" rx="8" ry="5"/><circle class="pap2" cx="8" cy="-41" r="4"/><path class="pap2" d="M9 -45 L12 -49 L12 -43 Z"/><circle class="dk" cx="9" cy="-41" r=".8"/></g>'});},
    ohr:function(){return man({coat:16,cls:"pap2",
      extra:'<circle class="grn" cx="0" cy="-61" r="10"/><path class="grn" d="M-10 -63 L-17 -66 L-15 -60 Z M10 -63 L17 -66 L15 -60 Z"/>'+
        '<circle class="dk" cx="-3.5" cy="-62" r="1.1"/><circle class="dk" cx="3.5" cy="-62" r="1.1"/><path class="ink" d="M-4 -56 Q0 -53 4 -56"/>'+
        '<path class="grn" d="M-14 -4 Q0 -10 14 -4 L14 0 L-14 0 Z" style="opacity:.7"/>'});},
    rekruter:function(){return F.phone()+'<g class="tw"><path class="cor" d="M0 -62 C-4 -68 -12 -64 -6 -57 L0 -51 L6 -57 C12 -64 4 -68 0 -62 Z"/></g>';},
    ikonostas:function(){var fr=function(x,y,c){return '<rect class="'+c+'" x="'+x+'" y="'+y+'" width="16" height="20" rx="2"/><circle class="pap" cx="'+(x+8)+'" cy="'+(y+8)+'" r="3.5"/>';};
      return '<rect class="pap2" x="-34" y="-82" width="68" height="82" rx="3"/><path class="gold" d="M-34 -82 Q0 -100 34 -82 Z"/>'+
        fr(-28,-76,"gold")+fr(-8,-76,"gold")+fr(12,-76,"gold")+fr(-28,-50,"gold")+fr(-8,-50,"gold")+fr(12,-50,"gold")+
        '<rect class="pap" x="-8" y="-24" width="16" height="20" rx="2"/><g class="tw"><path class="gold" transform="translate(0,-14) scale(.3)" d="'+STAR+'"/></g>';},
    nechuy:function(){return man({coat:14,must:true,
      arms:'<path class="ink" d="M-8 -48 L-8 -34 L4 -34 M8 -48 L10 -34"/>',
      extra:'<path class="pap2" d="M-6 -56 Q0 -40 6 -56 Q0 -52 -6 -56 Z"/><g class="tw"><rect class="dk" x="-6" y="-42" width="18" height="12" rx="1"/><path class="pap" d="M-4 -40 L10 -40 L10 -32 L-4 -32 Z"/></g>'});},
    skovoroda:function(){return man({coat:13,cls:"pap2",
      arms:'<path class="ink" d="M-8 -48 L-14 -30 M8 -48 L16 -34"/>',
      extra:'<path class="ink" d="M16 -70 L16 0" style="stroke-width:2"/><path class="dk" d="M-2 -70 Q0 -76 3 -69"/><path class="gold" d="M-18 -30 Q-22 -18 -14 -16 Q-8 -18 -10 -28 Z"/>'});},
    lesia:function(){return woman({dress:"dk",hair:'<path class="dk" d="M-9 -60 Q-11 -71 0 -71 Q11 -71 9 -60 Z"/><circle class="dk" cx="0" cy="-72" r="4"/>',
      arms:'<path class="ink" d="M-7 -48 L-10 -34 L4 -34 M7 -48 L8 -36"/>',
      extra:'<path class="pap" d="M-5 -53 L0 -48 L5 -53 Z"/><path class="cor" d="M-2 -51 L0 -49 L2 -51"/><rect class="pap2" x="-8" y="-40" width="14" height="10" rx="1"/>'});},
    vyshnia:function(){return man({coat:12,
      arms:'<path class="ink" d="M-8 -48 L-13 -28 M8 -48 L14 -40"/>',
      extra:'<path class="ink" d="M-4 -57 Q0 -53 4 -57"/><path class="ink" d="M14 -40 L18 -52 M18 -52 L14 -60 M18 -52 L23 -58"/><g class="tw"><circle class="cor" cx="14" cy="-61" r="3"/><circle class="cor" cx="23" cy="-59" r="3"/></g>'});},
    andrukh:function(){return man({coat:12,cls:"pap2",
      arms:'<path class="ink" d="M-8 -48 L-6 -36 M8 -48 L6 -36"/>',
      extra:'<path class="dk" d="M-9 -62 Q-10 -71 0 -71 Q10 -71 9 -62 L10 -50 L7 -50 L7 -62 L-7 -62 L-7 -50 L-10 -50 Z"/><path class="ink" d="M-6 -62 h4 M2 -62 h4 M-2 -62 h4"/><rect class="pap" x="-9" y="-40" width="18" height="12" rx="1"/><path class="ink" d="M-6 -36 h12 M-6 -32 h8" style="opacity:.6"/>'});},
    tetiana:function(){return '<g class="tw"><path d="M-16 -70 L16 -70 L26 -40 L-26 -40 Z" fill="#ffe9b0" opacity=".14"/></g>'+woman({dress:"blu",
      arms:'<path class="ink" d="M-7 -48 L-6 -44 M7 -48 L6 -44"/>',
      extra:'<rect class="dk" x="-8" y="-50" width="16" height="24" rx="3"/><rect class="pap" x="-6" y="-48" width="12" height="18" rx="1"/><path class="ink" d="M-4 -44 h8 M-4 -40 h8 M-4 -36 h5" style="opacity:.6"/>'});},
    empedokl:function(){return man({coat:17,cls:"pap",
      arms:'<path class="ink" d="M-8 -48 L-14 -40 M8 -48 L14 -40"/>',
      extra:'<path class="grn" d="M-9 -67 Q0 -72 9 -67 L8 -64 Q0 -68 -8 -64 Z"/><path class="pap2" d="M-8 -50 L12 -18 L6 -16 L-10 -46 Z"/>'+
        '<rect class="pap2" x="-17" y="-42" width="34" height="14" rx="2"/><rect class="grn" x="-14" y="-39" width="6" height="8"/><rect class="blu" x="-6" y="-39" width="6" height="8"/><rect class="pap" x="2" y="-39" width="6" height="8"/><g class="tw"><rect class="cor" x="10" y="-39" width="5" height="8"/></g>'});},
    skrynia:function(){return '<rect class="pap2" x="-22" y="-20" width="44" height="20" rx="2"/><path class="dk" d="M-22 -20 Q0 -32 22 -20 Z"/><rect class="gold" x="-3" y="-18" width="6" height="7"/>'+
      '<g transform="translate(30,0)"><rect class="pap" x="-3" y="-18" width="6" height="18"/><g class="tw"><path class="gold" d="M0 -28 Q4 -22 0 -19 Q-4 -22 0 -28 Z"/></g></g>';},
    konverty:function(){var e='<rect class="pap" x="-9" y="-6" width="18" height="12"/><path class="ink" d="M-9 -6 L0 1 L9 -6"/>';
      return '<path class="ink" d="M-26 0 L-22 -17 M26 0 L22 -17"/><rect class="pap2" x="-30" y="-22" width="60" height="5"/>'+
      '<g transform="translate(-17,-29) rotate(-6)">'+e+'</g><g transform="translate(0,-30) rotate(3)">'+e+'</g><g transform="translate(17,-29) rotate(-2)">'+e+'</g>';},
    demon:function(){return '<path class="ink" d="M-5 -14 L-7 0 M5 -14 L7 0 M-12 -56 L-22 -44 M12 -56 L22 -44"/><path class="pap2" d="M-12 -60 L12 -60 L15 -14 L-15 -14 Z"/>'+
      '<path class="ink" d="M-12 -52 L0 -45 L12 -52 M-13 -38 L0 -31 L13 -38 M-14 -24 L0 -17 L14 -24"/>'+
      '<rect class="pap" x="-9" y="-76" width="18" height="14"/><path class="ink" d="M-9 -76 L0 -69 L9 -76"/><circle class="cor blink" cx="-4" cy="-66" r="1.6"/><circle class="cor blink" cx="4" cy="-66" r="1.6"/>';},
    taksi:function(){return '<path class="gold" d="M-16 -22 L-10 -34 L12 -34 L18 -22 Z"/><rect class="gold" x="-28" y="-22" width="56" height="14" rx="4"/><rect class="dk" x="-8" y="-39" width="16" height="5" rx="1"/>'+
      '<path class="blu" d="M-11 -23 L-7 -31 L-1 -31 L-1 -23 Z M2 -23 L2 -31 L10 -31 L14 -23 Z"/><circle class="dk" cx="-16" cy="-8" r="6"/><circle class="dk" cx="16" cy="-8" r="6"/><circle class="cor blink" cx="26" cy="-17" r="1.6"/>';},
    pakunok:function(){return '<rect class="pap2" x="-16" y="-24" width="32" height="24"/><path class="ink" d="M0 -24 L0 0 M-16 -12 L16 -12" style="opacity:.6"/><rect class="pap" x="4" y="-21" width="9" height="6"/>';},
    mayak:function(){return '<g class="tw"><path d="M6 -66 L44 -78 L44 -54 Z" fill="#e8c46a" opacity=".35"/></g><path class="pap" d="M-10 0 L-6 -60 L6 -60 L10 0 Z"/>'+
      '<path class="cor" d="M-8.6 -20 L8.6 -20 L8 -30 L-8 -30 Z M-7.3 -40 L7.3 -40 L6.7 -50 L-6.7 -50 Z"/><rect class="dk" x="-7" y="-70" width="14" height="10"/><circle class="gold tw" cx="0" cy="-65" r="3.6"/><path class="pap2" d="M-9 -70 L0 -78 L9 -70 Z"/>';},
    zamok:function(){return '<rect class="pap2" x="-34" y="-56" width="16" height="56"/><rect class="pap2" x="18" y="-56" width="16" height="56"/><rect class="pap" x="-18" y="-40" width="36" height="40"/>'+
      '<path class="dk" d="M-37 -56 L-26 -70 L-15 -56 Z M15 -56 L26 -70 L37 -56 Z"/><path class="dk" d="M-7 0 L-7 -14 Q0 -22 7 -14 L7 0 Z"/><rect class="gold tw" x="-29" y="-46" width="6" height="8"/><rect class="gold tw" x="23" y="-46" width="6" height="8"/>'+
      '<path class="ink" d="M-18 -40 L-18 -45 L-12 -45 L-12 -40 M-3 -40 L-3 -45 L3 -45 L3 -40 M12 -40 L12 -45 L18 -45 L18 -40"/>';},
    vezha:function(){return '<path class="pap" d="M-32 0 L32 0 L28 -14 L-28 -14 Z"/><path class="pap2" d="M-26 -14 L26 -14 L22 -28 L-22 -28 Z"/><path class="pap" d="M-20 -28 L20 -28 L16 -42 L-16 -42 Z"/>'+
      '<path class="pap2" d="M-14 -42 L14 -42 L10 -56 L-10 -56 Z"/><path class="pap" d="M-8 -56 L8 -56 L5 -68 L-5 -68 Z"/><path class="ink" d="M-28 -5 L28 -9 M-22 -19 L22 -23 M-16 -33 L16 -37 M-10 -47 L10 -51" style="opacity:.45"/>'+
      '<g class="tw"><path class="gold" transform="translate(0,-76) scale(.36)" d="'+STAR+'"/></g>';},
    doshka:function(){var t=function(y,s){return '<text x="0" y="'+y+'" text-anchor="middle" font-size="6" font-style="italic" font-family="Georgia,serif" fill="#efe6d2">'+s+'</text>';};
      return '<path class="ink" d="M-26 0 L-20 -16 M26 0 L20 -16"/><rect class="pap2" x="-34" y="-64" width="68" height="50" rx="2"/><rect class="dk" x="-31" y="-61" width="62" height="44"/>'+
      t(-49,"Heute ist es kalt.")+t(-39,"Vandaag is het koud.")+t(-29,"Сьогодні холодно.");},
    knyha:function(){return '<path class="ink" d="M0 0 L0 -10"/><path class="dk" d="M-26 -12 L0 -8 L26 -12 L26 -40 L0 -36 L-26 -40 Z"/><path class="pap" d="M-24 -14 L-1 -10 L-1 -36 L-24 -39 Z M24 -14 L1 -10 L1 -36 L24 -39 Z"/>'+
      '<path class="ink" d="M-20 -31 L-5 -29 M-20 -25 L-5 -23 M5 -29 L20 -31 M5 -23 L20 -25" style="opacity:.5"/><g class="tw"><path class="gold" transform="translate(0,-52) scale(.42)" d="'+STAR+'"/></g>';}
  };

  /* ================= the scenes =================
     at: "t" — upper floor (Небо), "b" — lower floor (Пекло / Земля). x — where it stands (0–360).
     lines — only words that are already in the scene's text; a second tap gives the next line. */
  var SKY={bg:"sky",label:"Небо"};
  var SCENES={
    p1:{top:{bg:"dark",label:"Земля, третя черга"},bot:{bg:"hell",label:"Пекло · 9 кіл"},items:[
      {f:"lytsar",at:"t",x:110,name:"Я",lines:["я опинивсь у темряві глухій,\nне через гріх: Укренерго вимкнуло нерви."]},
      {f:"kotl",at:"t",x:200,name:"Пан Котляревський",lines:["«Еней був парубок моторний. Ти який?»","«Ходім, — сказав, — я тут Вергілій по сумісництву."]},
      {f:"cnap",at:"b",x:66,name:"Перше коло",lines:["Перше коло — ЦНАП, де вічна сім'я\nдуш, що прийшли «лиш спитати» ще при Кучмі."]},
      {f:"dia",at:"b",x:122,s:.9,name:"Друге коло",lines:["Друге — Дія: «технічні роботи» з початку буття."]},
      {f:"cerber",at:"b",x:180,name:"Третє коло",lines:["Третє — ВЛК, де придатним визнали навіть Цербера."]},
      {f:"osbb",at:"b",x:244,name:"Четверте коло",lines:["Четверте — чат ОСББ, найлютіше з усіх."]},
      {f:"insaid",at:"b",x:302,name:"Дев'яте коло",lines:["А дев'яте не крижане, а телеграмне:\nтам кожен грішник «має інсайд», і там найтемніше."]}]},
    p2:{top:{bg:"dusk",label:"Вершина"},bot:{bg:"mount",label:"Гора Ягодин"},items:[
      {f:"kotl",at:"t",x:150,name:"Пан Котляревський",lines:["«Далі мені не можна, сину. В Рай\nпускають тільки з перекладом. Я свій лиш заповідав»."]},
      {f:"zirka",at:"t",x:280,s:1,y:-60,rod:0,name:"Рай",lines:["В Рай\nпускають тільки з перекладом."]},
      {f:"gora",at:"b",x:108,name:"Гора Чистилища",lines:["Гора Чистилища звалася Ягодин.\nТам душі чистились чотирнадцять годин\nу черзі, з «Резерв+» напоготові, без вин.","На терасі першій знімали гріх «а що люди скажуть».","На другій вчились казати «ні» без вибачень."]},
      {f:"cherga",at:"b",x:218,s:.9,name:"Черга",lines:["Там душі чистились чотирнадцять годин\nу черзі, з «Резерв+» напоготові, без вин."]},
      {f:"borshch",at:"b",x:292,name:"Тераса третя",lines:["На третій варили борщ при генераторі й не плакали."]}]},
    p3:{top:{bg:"sky",label:"Небо"},bot:{bg:"polder",label:"Рай, −7 м"},items:[
      {f:"god",at:"t",x:180,s:.82,arrive:1,name:"Deus ex machina",lines:["«Doe normaal».","«Нагорі? Ні. Наш Рай на сім метрів нижче рівня моря».","Рай не дають згори. Його тримають дамбою"]},
      {f:"strupvafel",at:"t",x:286,s:.9,name:"Строопвафель",lines:["поклав мені на долоню строопвафель"]},
      {f:"svitlo",at:"t",x:64,s:.9,name:"Світло",lines:["а світло, що вмикається за графіком. І зорі."]},
      {f:"dam",at:"b",x:150,name:"Дамба",lines:["«Щоночі ми його відкачуємо. Разом. Без пафосу.\nБог створив світ, а Нідерланди створили ми."]},
      {f:"vitryak",at:"b",x:296,name:"Вітряк",lines:["ми теж щоночі відкачуємо темряву,\nтільки з іронією замість вітряків."]},
      {f:"lytsar",at:"b",x:236,s:.85,name:"Я",lines:["І я подивився на дамбу та впізнав себе"]}]},
    v1:{top:{bg:"dusk",label:"Вершина Ягодина"},bot:{bg:"border",label:"Кордон"},items:[
      {f:"kotl",at:"t",x:110,name:"Пан Котляревський",lines:["«Далі не я. Далі той, хто заповів»."]},
      {f:"shev",at:"t",x:230,name:"Тарас Григорович",lines:["«Без церемоній, — усміхнувся він.","«Ти не мусиш тягнути моє слово, як хрест.","Неси його, як квиток: показуй на кожному кордоні.","Слово, яке подорожує, не забувається»."]},
      {f:"budka",at:"b",x:110,name:"Прикордонна будка",lines:["бо мертвих поетів на митниці не обшукують."]},
      {f:"lytsar",at:"b",x:250,name:"Лицар",lines:["«Куди ви мене поведете?»"]}]},
    d1:{top:{bg:"room",label:"Стеля"},bot:{bg:"room",label:"Кімната, 22:39"},items:[
      {f:"stelia",at:"t",x:180,rod:0,sway:0,name:"Стеля",lines:["Eerst koffie."]},
      {f:"khor",at:"t",x:280,name:"Хор",lines:["Шо і за чим! Шо і за чим!\nМама питає, чи ти поїв!","То шо ж перше?!"]},
      {f:"hachky",at:"t",x:90,s:.9,name:"Гачки",lines:["наполовину порожні"]},
      {f:"lytsar",at:"b",x:96,name:"Лицар",lines:["Серце, як відомо, без BSN не реєструють.","Перше вирішено: я не вирішуватиму все сьогодні."]},
      {f:"polytsia",at:"b",x:168,name:"Полиця",lines:["Я вже склала одяг. Бачиш?\nВирішувати можна по одній речі."]},
      {f:"policiya",at:"b",x:226,name:"Поліція вайбів",lines:["Рапорт. Вайб м'який,\nале досить гострий, щоб помітити.\nПрихована нота ангостури."]},
      {f:"likhtar",at:"b",x:300,s:.62,name:"Надворі",lines:["Надворі під ліхтарем стоїть припаркований велосипед."]}]},
    i1:{top:{bg:"dark",label:"Чат групи, 11:43"},bot:{bg:"room",label:"Нідерланди"},items:[
      {f:"phone",at:"t",x:120,name:"Староста",lines:["— Шановні, — пише староста. — Повписуйте оцінки."]},
      {f:"phone",at:"t",x:240,name:"Найкращий зам",lines:["— ЗАПИСУЙТЕ, — пише найкращий зам, і це звучить як присяга."]},
      {f:"kozak",at:"b",x:130,name:"Ветеран",lines:["— Якщо не будете слухатися старосту, в особисті приходитиму я.","— Смакота, — думає він."]},
      {f:"mlynets",at:"b",x:220,name:"Млинець",lines:["Гостренький, із бананом, а в навушниках туц-туц власного радіо."]}]},
    d2:{top:SKY,bot:{bg:"polder",label:"Абкауде"},items:[
      {f:"afro",at:"t",x:110,name:"Афродіта",lines:["— Нічого, серденько. Чесний лист кращий за брехливе резюме.","— Стоп, — сказала Афродіта. — У тебе вже є квиток до Кракова?"]},
      {f:"diana",at:"t",x:230,name:"Діана",lines:["— Catwalk! — крикнула Діана.","— Tens. Tens. Tens across the board."]},
      {f:"vitryak",at:"b",x:56,name:"Вітряк",lines:["Ой у славнім Абкауде, де вітряки крутяться, а сусіди здороваються з качками"]},
      {f:"kozak",at:"b",x:130,name:"Козак Андрійко",lines:["— Я, — каже козак тихо, — в овердрафті, богине."]},
      {f:"kava",at:"b",x:178,name:"Кава",lines:["Пішли богині, лишивши по собі блиск і запах кави."]},
      {f:"kvytok",at:"b",x:232,name:"Квиток",lines:["в кишені — квиток до Кракова на суботу"]},
      {f:"nary",at:"b",x:298,name:"Dizzy Daisy",lines:["Хостел підтвердив, і доплачувати не треба."]}]},
    i4:{top:{bg:"room",label:"Після обіду"},bot:{bg:"room",label:"Вітальня"},items:[
      {f:"tv",at:"t",x:110,name:"Телевізор",lines:["телевізор бубонить щось нідерландською, і ніхто його не слухає."]},
      {f:"svitlo",at:"t",x:250,s:.8,name:"Жест",lines:["Покора, яку вибираєш сам, — уже не покора, а жест."]},
      {f:"kanapa",at:"b",x:200,name:"Диван",lines:["Козак сидів на підлозі, спиною до дивана"]},
      {f:"kozak",at:"b",x:130,name:"Козак",lines:["— Знаєш, — сказав козак, не обертаючись, — я сьогодні дещо виявив.","— Плани — так. А тут — ні."]},
      {f:"kavaX",at:"b",x:290,name:"Кава",lines:["Кава досі була холодна."]}]},
    i2:{top:{bg:"polder",label:"Польдер"},bot:{bg:"room",label:"Майстерня"},items:[
      {f:"vitryak",at:"t",x:90,s:.85,name:"Праве око",lines:["Він бачив усю вулицю, вітряки, небо над польдером і те, куди все це рухається."]},
      {f:"vitryak",at:"t",x:270,s:.7,name:"Обидва ока",lines:["що дрібна подряпина — це частина великої дороги, а велика дорога складається з дрібних подряпин."]},
      {f:"hodynnykar",at:"b",x:120,name:"Годинникар",lines:["«Жодне. Правильне — це вміти перемикатися свідомо.","Перемкни об'єктив."]},
      {f:"hodynnyk",at:"b",x:236,name:"Годинники",lines:["в нулі годинникар слухав, як цокають усі годинники в майстерні разом"]}]},
    i3:{top:{bg:"dark",label:"Тред"},bot:{bg:"room",label:"Кухня, вечір"},items:[
      {f:"phone",at:"t",x:180,name:"Опублікувати",lines:["«Це коли ти можеш бути вразливим зі своїм чоловіком»."]},
      {f:"kozak",at:"b",x:120,name:"Ветеран",lines:["Ветеран не злиться."]},
      {f:"chaynyk",at:"b",x:236,name:"Чайник",lines:["Чайник ще теплий."]},
      {f:"zirka",at:"t",x:290,y:-56,rod:0,name:"Хтось молодий",lines:["Хтось, можливо, видихнув."]}]},
    i5:{top:{bg:"dark",label:"Друга ночі"},bot:{bg:"room",label:"Бібліотека практик"},items:[
      {f:"vikno",at:"t",x:180,name:"Гуртожиток",lines:["Зробить десять вдихів. І вперше за тиждень засне."]},
      {f:"knyhy",at:"b",x:110,name:"Бібліотека",lines:["«Це бібліотека вправ, а не лікування».","Але бібліотека для того й існує: книжку беруть мовчки."]},
      {f:"kozak",at:"b",x:200,name:"Ветеран",lines:["Тоді він подумав: а що я можу дати всім? Не з рецепта, а з себе."]},
      {f:"mlynets",at:"b",x:280,name:"Млинець",lines:["з гостреньким млинцем у руці"]}]},
    i6:{top:{bg:"sea",label:"Північне море"},bot:{bg:"room",label:"Вечір"},items:[
      {f:"korabel",at:"t",x:110,name:"Туманний гудок",lines:["Раз на чотири такти з гавані озивається туманний гудок: низько, довго, ніби хтось кличе човен, який уже повертається."]},
      {f:"tserkva",at:"t",x:250,name:"Данська церква",lines:["Мелодія проста, як хорал у данській сільській церкві, де співають усі, навіть ті, хто не вміє."]},
      {f:"noutbuk",at:"b",x:110,name:"Ноутбук",lines:["Ноутбук, сто п'ятдесят вкладок, і одна з них грає 88.1."]},
      {f:"kozak",at:"b",x:190,name:"Ветеран",lines:["Ветеран слухає й не питає, де цей дім."]},
      {f:"radio",at:"b",x:276,name:"88.1",lines:["Туга не знає географії. Вона знає тільки тональність."]}]},
    i7:{top:{bg:"room",label:"Стеля"},bot:{bg:"dark",label:"Темрява"},items:[
      {f:"stelia",at:"t",x:180,rod:0,sway:0,name:"Стеля",lines:["Стеля не відповіла. Стеля була нідерландська й у політику не лізла."]},
      {f:"pedestal",at:"t",x:256,name:"П'єдестал",lines:["дорослішання — це коли сенпаї знімаються з п'єдесталів."]},
      {f:"kozakLie",at:"b",x:170,name:"Ветеран",lines:["— Він був для мене як сенпай, — сказав ветеран у стелю.","Сенпай з дитинства не допоможе. Допоможе сон."]},
      {f:"zirka",at:"b",x:300,y:-62,rod:0,name:"Ніч",lines:["Завтра о шостій тест."]}]},
    i8:{top:{bg:"polder",label:"Абкауде, полудень"},bot:{bg:"room",label:"Кімната"},items:[
      {f:"afro",at:"t",x:96,name:"Афродіта",lines:["— Каса вільна, — сказала вона втомлено й лагідно, як касирка в Albert Heijn наприкінці зміни.","— Бережи себе, серденько. Ми давали тобі оцінки. Ці дадуть ритм."]},
      {f:"diana",at:"t",x:184,name:"Діана",lines:["— Здаємо зміну, козаче. Ми довели тебе до Абкауде. Далі ведуть інші."]},
      {f:"vitryak",at:"t",x:286,s:.8,name:"Вітряк",lines:["Діана поставила лук до вітряка на підвіконні."]},
      {f:"slejterka",at:"b",x:80,name:"Пані Слейтерка",lines:["— Я дам тобі швидкість, — сказала пані Слейтерка. — І сміливість бути занадто.","Лише підморгує з уявної сцени, і лицарю цього досить."]},
      {f:"mitski",at:"b",x:146,name:"Міцкі",lines:["— А я дам тобі паузу, — сказала Міцкі. — Щоб було куди поставити те «занадто»."]},
      {f:"lytsar",at:"b",x:216,name:"Лицар",lines:["По черзі. Як у вогінгу: ви кажете позу, а я вже в іншій."]},
      {f:"policiya",at:"b",x:292,name:"Поліція вайбів",lines:["Рапорт. Делюзія легка, декоративна, ліцензована. Загрози для суспільства не становить. Рекомендовано носити з блиском."]}]},
    d3:{top:{bg:"sea",label:"Шторм над польдером"},bot:{bg:"ward",label:"Номер із видом на польдер"},items:[
      {f:"dam",at:"t",x:140,s:.85,name:"Дамба",lines:["Сам ти її не втримаєш. І не треба: дамби в цій країні ніхто не тримає сам."]},
      {f:"god",at:"t",x:256,s:.82,arrive:1,name:"Deus ex machina",lines:["Doe normaal. Чуєш? Це не твій характер і не твоя провина. Це погода.","Люди в білому. Їх тут цілий готель."]},
      {f:"vikno",at:"b",x:62,name:"Вікно",lines:["Замість стелі тепер вікно: увечері крізь нього пробиваються геометричні промені світла й ділять стіну на світлові фігури"]},
      {f:"lytsar",at:"b",x:122,name:"Лицар",lines:["Хоре, послухай мене. Тут не психушка. Тут п'ять зірок.","Перше вирішено. Спершу сон. Тоді сніданок. Тоді все інше."]},
      {f:"mitski",at:"b",x:180,name:"Міцкі",lines:["Ні. Повільно. Так, щоб це тривало цілу хвилину."]},
      {f:"khor",at:"b",x:232,name:"Хор",lines:["Шо?! У психушку?! Шо люди скажуть?! Шо мама скаже?!","То шо ж, до психіатра можна?"]},
      {f:"policiya",at:"b",x:288,name:"Поліція вайбів",lines:["Рапорт. Вайб рівний. Ангостура знову крапля. Коктейль тримає форму."]}]},
    i9:{top:{bg:"dark",label:"Третя ночі"},bot:{bg:"room",label:"Коли вода спала"},items:[
      {f:"taksi",at:"t",x:120,name:"Таксі",lines:["Коли над польдером був шторм, хтось платив за таксі."]},
      {f:"phone",at:"t",x:244,name:"Телефон",lines:["Хтось відповідав о третій ночі, хоча міг спати."]},
      {f:"lytsar",at:"b",x:130,name:"Лицар",lines:["— Дякую за таксі. І за правду. Я почув."]},
      {f:"pakunok",at:"b",x:236,name:"Пакунок",lines:["як приймають пакунок під дверима: спершу розписатися, потім розбиратися."]}]},
    i10:{top:{bg:"sky",label:"Обрій"},bot:{bg:"room",label:"Абкауде"},items:[
      {f:"kotl",at:"t",x:80,s:.9,name:"Котляревський",lines:["Котляревський і Шевченко вже передали його далі."]},
      {f:"shev",at:"t",x:150,s:.9,name:"Шевченко",lines:["Тепер лицар сам собі холостяк, сам собі коханець і сам собі Вергілій."]},
      {f:"mayak",at:"t",x:270,name:"Маяк",lines:["Маяк не докір, а напрямок."]},
      {f:"vitryak",at:"b",x:66,s:.85,name:"Вітряк",lines:["Саме Давид відчинив йому нідерландську казку: показав вітряки, дамбу й десять пальців замість оцінки."]},
      {f:"lytsar",at:"b",x:150,name:"Лицар",lines:["— Dank je wel. А далі я сам.","«Я - дух. Я - душа. Я - слово, триваліше від міді.»"]},
      {f:"kavaX",at:"b",x:220,name:"Чашка",lines:["Лицар бере ключ і дряпає на чашці: «Давид калос»."]},
      {f:"kanapa",at:"b",x:280,s:.6,name:"Диван",lines:["— Het ga je goed."]}]},
    d4:{top:{bg:"dusk",label:"Замок і вежа"},bot:{bg:"room",label:"Кабінет Поліції вайбів"},items:[
      {f:"zamok",at:"t",x:90,name:"Замок Сутінь",lines:["«Замок Сутінь» лицар будує як дофамінову гру, яка не забирає в людини гроші, а дає їй увагу."]},
      {f:"kotl",at:"t",x:180,s:.9,name:"Котляревський",lines:["А суржик ти куди перекладеш?"]},
      {f:"vezha",at:"t",x:276,name:"Вавилон",lines:["Вісім мов, сторінка за сторінкою, хвиля за хвилею."]},
      {f:"policiya",at:"b",x:70,name:"Поліція вайбів",lines:["Ти автор. Автор завжди під підозрою.","Справу закрито. Винен не той, на кого думали. Голос радіо повернуто."]},
      {f:"radio",at:"b",x:140,s:.85,name:"Радіо",lines:["Свідки кажуть: гра забирає в радіо голос."]},
      {f:"hodynnyk",at:"b",x:200,s:.8,name:"Годинник",lines:["Годинник на руці лицаря теж хоче слухати і в кожному протоколі просить, щоб і йому дали ефір."]},
      {f:"lytsar",at:"b",x:244,name:"Лицар",lines:["Нікуди. Суржик лишається вдома, як мамин борщ. Його не перекладають, його їдять."]},
      {f:"khor",at:"b",x:290,s:.9,name:"Хор",lines:["Радіо, замок, вежа! А поїв?!"]}]},
    i11:{top:{bg:"polder",label:"Під вітряки"},bot:{bg:"room",label:"Урок мов"},items:[
      {f:"vitryak",at:"t",x:110,name:"Хор",lines:["Ik і ich! Maken, machen! Шо і за чим, а дієслово друге!"]},
      {f:"stelia",at:"t",x:180,rod:0,sway:0,name:"Стеля",lines:["Eerst koffie."]},
      {f:"doshka",at:"b",x:74,name:"Дошка",lines:["«Heute ist es kalt.» «Vandaag is het koud.» «Сьогодні холодно.»"]},
      {f:"shev",at:"b",x:128,name:"Шевченко",lines:["— Бачиш? — каже Шевченко. — Спершу коли, потім що. Слово чекає своєї черги і не пхається вперед."]},
      {f:"kotl",at:"b",x:180,name:"Котляревський",lines:["— Німецька, — каже Котляревський, — це міст."]},
      {f:"god",at:"b",x:232,s:.6,name:"Deus ex machina",lines:["— Головне правило, — каже Deus ex machina, — дієслово завжди друге."]},
      {f:"lytsar",at:"b",x:290,name:"Лицар",lines:["— У мене теж дієслово друге. Спершу кава, тоді рішення."]}]},
    i12:{top:SKY,bot:{bg:"room",label:"Над ноутбуком"},items:[
      {f:"diana",at:"t",x:120,name:"Діана",lines:["— Далі, — каже Діана. — У них там рух."]},
      {f:"afro",at:"t",x:236,name:"Афродіта",lines:["— Чесний лист кращий за брехливе резюме, серденько."]},
      {f:"noutbuk",at:"b",x:72,name:"Ноутбук",lines:["Бо регардс у нього завжди Kind."]},
      {f:"kozak",at:"b",x:146,name:"Козак",lines:["— Куди ж вони всі рухаються? — питає козак.","Він натискає «Надіслати» на сорок перший і пише внизу, як завжди: Kind regards."]},
      {f:"konverty",at:"b",x:222,name:"Відповіді",lines:["— «Ми вирішили рухатися далі з іншими кандидатами». Раз."]},
      {f:"khor",at:"b",x:288,name:"Хор",lines:["«Підприємець! Мама питає, чи ти поїв, і чи ти вже платиш єдиний податок!»"]}]},
    i13:{top:{bg:"dark",label:"Горище"},bot:{bg:"room",label:"Вітальня в Сан-Франциско"},items:[
      {f:"knyha",at:"t",x:120,name:"Книга Тіней",lines:["Замість заклинання там таблиця відмінювання: ik, ich, я."]},
      {f:"khor",at:"t",x:250,name:"Хор",lines:["Шо, знову сервант?! А хто за нього платитиме?!","А поїли?!"]},
      {f:"slejterka",at:"b",x:62,name:"Слейтерка",lines:["Не в мою зміну, сонце. І не в цьому вбранні.","Нудно."]},
      {f:"mitski",at:"b",x:120,name:"Міцкі",lines:["У нас є хвилина. Не біжіть. Подумайте.","Ефективно."]},
      {f:"lytsar",at:"b",x:178,name:"Андрійко",lines:["Бачу… бачу видіння.","Тільки не це. Мої регардс завжди Kind."]},
      {f:"demon",at:"b",x:234,name:"Демон Далі",lines:["Рухаймося далі. Ви всі. Далі, далі, далі."]},
      {f:"policiya",at:"b",x:290,name:"Поліція вайбів",lines:["Рапорт. Демона знешкоджено. Сервант не врятовано. Вайб: три відьми, нуль паніки."]}]},
    f1:{top:{bg:"dusk",label:"В уяві й у вухах"},bot:{bg:"ward",label:"Палата, вечір"},items:[
      {f:"slejterka",at:"t",x:120,name:"Слейтерка",lines:["Слейтерка вимикає звук."]},
      {f:"mitski",at:"t",x:240,name:"Міцкі",lines:["Міцкі надягає капелюх."]},
      {f:"vikno",at:"b",x:60,name:"Вікно",lines:["Вікно мовчить, бо вікно нідерландське й у чужі конверти не зазирає."]},
      {f:"kozakLie",at:"b",x:148,name:"Лицар",lines:["Я сам. Я сам собі Вергілій. А перше вирішено: я чекаю й не вирішую все сьогодні."]},
      {f:"konverty",at:"b",x:244,name:"Три конверти",lines:["На столі три конверти, ще не відкриті."]},
      {f:"hus",at:"b",x:294,name:"Гуси",lines:["Під вікнами гуляють місцеві гуси.","Учора вони не дали проїхати машині, і лицар ними пишається: так їй і треба."]}]},
    d5:{top:{bg:"dusk",label:"Прекрасна школа"},bot:{bg:"ward",label:"Палата, північ"},items:[
      {f:"kotl",at:"t",x:66,s:.9,name:"Котляревський",lines:["Ну хоч суржик лиши."]},
      {f:"shev",at:"t",x:126,s:.9,name:"Шевченко",lines:["«Од молдаванина до фіна / На всіх язиках все мовчить, / Бо благоденствує!»"]},
      {f:"lantsiug",at:"t",x:200,rod:0,name:"Ксав'є Брік у танці",lines:["Мій танець — це крик. Мій ланцюг — мій язик, мій голос, моя музика."]},
      {f:"plyamy",at:"t",x:276,rod:0,name:"Пані Слейтерка",lines:["Рожевий мій. Колір чистого кохання й двотисячних."]},
      {f:"brik",at:"b",x:62,name:"Ксав'є Брік",lines:["Вибач, що без стуку. Я йду шукати свій новий дім. Зараз північ, і я йду.","Я взяв із собою тільки документи, ключ і гроші. Похідний набір."]},
      {f:"lytsar",at:"b",x:118,name:"Лицар",lines:["Це не нуль. 1 — це я: сам собі холостяк, сам собі коханець, сам собі Вергілій.","Ти люби себе!"]},
      {f:"khorChorne",at:"b",x:176,s:.85,name:"Хор у чорному",lines:["Минає ніч і день, / Минає все, лиш тінь / Судьби нас гризе.","О грізний Фатум! Дай їм ще пожити."]},
      {f:"tinashe",at:"b",x:234,name:"Тінаше",lines:["Ти показуєш, як писав тоді. А я покажу, як пишуть тепер.","Тоді він теперішній. Теперішнє й не буває готовим."]},
      {f:"zemlezherka",at:"b",x:288,name:"Землежерка",lines:["Фенікс теж не знає. Просто горить і пише."]}]},
    i14:{top:{bg:"dark",label:"Карнавал"},bot:{bg:"room",label:"Антракт"},items:[
      {f:"slejterka",at:"t",x:90,name:"Пані Слейтерка",lines:["Карнавал прийшов, сонце. Я карнавал."]},
      {f:"mailiNaomi",at:"t",x:186,name:"Наомі й Майлі",lines:["Подіум теж карнавал. Ти ж записуєш влоги під мене.","А під мене він співає, коли ніхто не чує."]},
      {f:"mitski",at:"t",x:278,name:"Міцкі",lines:["Ось теперішнє."]},
      {f:"chytach",at:"b",x:72,name:"Безіменний читач",lines:["Не пам'ятаю. Але це не важливо. За Іґлтоном, персонаж живе, поки про нього читають."]},
      {f:"lytsar",at:"b",x:146,name:"Лицар",lines:["А я ділюся. Цю комедію читає цілий народ.","А я з нього виходжу."]},
      {f:"khor",at:"b",x:216,name:"Хор",lines:["Читаємо! Поки поїмо, то й прочитаємо!","То ти живий, поки ми читаємо?!"]},
      {f:"konverty",at:"b",x:282,name:"Конверти",lines:["Тепер їх чотири"]}]},
    d5b:{top:{bg:"sky",label:"Два дерева"},bot:{bg:"ward",label:"Палата, синє світло"},items:[
      {f:"biork",at:"t",x:78,name:"Бйорк",lines:["This is divine intervention.","Ми переграємо цю сцену. Не про розбите серце, яке хоче зупинитися. Про серце, яке вже неможливо розбити."]},
      {f:"nezabudka",at:"t",x:178,rod:0,name:"Хор у чорному",lines:["І яскраво цвітуть незабудки."]},
      {f:"emiLi",at:"t",x:270,name:"Емі Лі",lines:["Бо його тримають усі, хто тут є. Разом. Аби тільки воно билося далі.","Bring me to life. Це не прохання, це рецепт: оживляють разом."]},
      {f:"brik",at:"b",x:58,name:"Ксав'є Брік",lines:["Я люблю життя, навіть якщо мені судилися лише вічні страждання."]},
      {f:"lytsar",at:"b",x:114,name:"Лицар",lines:["До цього. Шторм над польдером був. Я прокинувся. І не один.","Не забуду. Ти мій перший Вергілій."]},
      {f:"tselan",at:"b",x:170,name:"Пауль Целан",lines:["Schwerer werden. Leichter sein."]},
      {f:"rykhlo",at:"b",x:226,name:"Пан Рихло",lines:["Ставати важчим. Бути легшим.","Ми з Чернівців. У нас спершу годують, а тоді вже читають."]},
      {f:"tania",at:"b",x:284,s:.8,rod:0,name:"Таня Калитенко",lines:["Агонію я вже написала. Тут хай буде комедія."]}]},
    f2:{top:{bg:"kyiv",label:"Вечірній Київ"},bot:{bg:"ward",label:"Палата, глибока ніч"},items:[
      {f:"pamiatnyky",at:"t",x:84,s:.8,name:"Хор пам'ятників",lines:["Ходімо гуляти."]},
      {f:"tania",at:"t",x:178,s:.7,rod:0,name:"Таня Калитенко",lines:["Вечірнім Києвом. У цьому світі немає обстрілів, відключень і русні."]},
      {f:"lavka",at:"t",x:270,rod:0,name:"Лавка над Дніпром",lines:["Пізно ввечері лицар сідає на лавку над Дніпром і заплющує очі."]},
      {f:"brik",at:"b",x:60,name:"Ксав'є Брік",lines:["Тека тепер твоя. Я піду через вікно, там світліше."]},
      {f:"vikno",at:"b",x:120,rod:0,name:"Вікно",lines:["Воно нідерландське, воно не зачиняється перед носом."]},
      {f:"lytsar",at:"b",x:180,name:"Лицар",lines:["Брік — світло зірки, якої вже нема.","Ритм, з яким рухається світ, відбивається в моїх жилах серцебиттям. Єднання."]},
      {f:"policiya",at:"b",x:238,name:"Поліція вайбів",lines:["Рапорт. Ранні твори доставлено за адресою."]},
      {f:"hus",at:"b",x:292,name:"Гуси",lines:["Під вікном сплять гуси."]}]},
    e1:{top:{bg:"dusk",label:"Верхній ярус: ложа класиків"},bot:{bg:"room",label:"Свічка, скриня і хроніка"},items:[
      {f:"kotl",at:"t",x:56,s:.78,name:"Котляревський",lines:["Розмір мій. Беріть, не шкода. Я теж почав із плітки про парубка.","Двісті з гаком років минуло, а парубки все моторні."]},
      {f:"nechuy",at:"t",x:96,s:.78,name:"Нечуй-Левицький",lines:["Я цілу повість про одну родину написав, а тут дві вмістилися в сім повідомлень."]},
      {f:"shev",at:"t",x:136,s:.78,name:"Шевченко",lines:["І чужому научайтесь, й свого не цурайтесь.","Та я ж не про це писав."]},
      {f:"skovoroda",at:"t",x:176,s:.78,name:"Сковорода",lines:["Світ ловив мене, та не впіймав. А цих Телеграм ловить щодня."]},
      {f:"lesia",at:"t",x:216,s:.78,name:"Леся Українка",lines:["Contra spem spero. Без надії сподіваюся, що хоч хтось із них щасливий."]},
      {f:"vyshnia",at:"t",x:254,s:.78,name:"Остап Вишня",lines:["Я б написав усмішку, та вони вже всі всміхаються в сторіс."]},
      {f:"andrukh",at:"t",x:300,s:.66,name:"Андрухович",lines:["Бурлеск, балаган, буфонада. Ми це проголосили ще у вісімдесят п'ятому, а вони так живуть."]},
      {f:"lytsar",at:"b",x:54,s:.85,name:"Лицар",lines:["Дантес був парубок моторний!"]},
      {f:"tetiana",at:"b",x:106,name:"Пані Тетяна",lines:["Гарний заспів. Беру.","Хроніка. Читаю.","Остання сторінка.","Далі буде. Суспільство не спить."]},
      {f:"empedokl",at:"b",x:158,name:"Емпедокл",lines:["Любов зводить, Ворожнеча розводить, і так по колу, від початку світу.","Ось вам чотири стихії, і Любов працює позмінно.","Не питай. Вогонь у Телеграмі."]},
      {f:"skrynia",at:"b",x:204,rod:0,name:"Скриня",lines:["Скриня відчиняється.","Іде назад у скриню, скриня зачиняється."]},
      {f:"khor",at:"b",x:246,name:"Хор",lines:["Шо, Куцурін чи Кацурін?!","Кайдаші відпочивають!","Пізно, Тарасе Григоровичу!","А хто з них вогонь?!","Фух!"]},
      {f:"policiya",at:"b",x:290,name:"Поліція вайбів",lines:["Рапорт. Друкарську помилку зафіксовано. Загрози для суспільства не становить.","Рапорт. Пари перетасовано. Постраждалих немає, крім здорового глузду."]}]},
    m0:{top:{bg:"dark",label:"Кафедра анатомії, зелена й синя лампи"},bot:{bg:"room",label:"Довгий стіл і чотири посудини"},items:[
      {f:"diana",at:"t",x:60,name:"Елеонора Рузвельт",lines:["Тут просили норму?","Ви її спитали?"]},
      {f:"god",at:"t",x:130,s:.82,name:"Герш Лаутерпахт",lines:["Нарешті декларація, яка знає, що вона тільки декларація."]},
      {f:"khor",at:"t",x:200,name:"Хор",lines:["Воно заразне?","Цього разу ніхто!"]},
      {f:"svitlo",at:"t",x:265,rod:0,name:"Дельта",lines:["Я прогалина. Між тим, шо ти сказав, і тим, шо ти зробив.","Сорок понеділків."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Патопсихолінгвістику.","Тиша теж симптом. Просто вона красивіша за тріщину.","Обіцяю писати про нього як про суб'єкта."]},
      {f:"chaynyk",at:"b",x:122,rod:0,name:"Чотири посудини",lines:["Посудина дзвенить довго, з легким тремтінням."]},
      {f:"chytach",at:"b",x:186,name:"Йозеф К.",lines:["Перепрошую. Тут суд?","На добраніч."]},
      {f:"policiya",at:"b",x:250,name:"Поліція вайбів",lines:["Доброї ночі. Шо декларуємо?","Праву руку на декларацію."]}]},
    m1:{top:{bg:"room",label:"Аудиторія, сіре зимове світло"},bot:{bg:"room",label:"Остання парта і порожнє місце біля вікна"},items:[
      {f:"diana",at:"t",x:60,name:"Викладачка",lines:["Стоп. Спершу привітайтеся.","Вухо.","Тоді ставимо крапку."]},
      {f:"knyhy",at:"t",x:130,rod:0,name:"Латина і Грецька",lines:["Моє. Cribrum. Сито.","Cor! Καρδία!"]},
      {f:"khor",at:"t",x:200,name:"Хор",lines:["Шо, вже стаття дев'ята?"]},
      {f:"svitlo",at:"t",x:265,rod:0,name:"Дельта",lines:["Я тут. Але маленька.","О. А тут я вдома.","А кров та сама."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Та не «ще». Просто ні. Я тут сиджу.","Усі. Піші.","Сам пересів. Звідти видно всіх. А звідси чути слова."]},
      {f:"chytach",at:"b",x:122,name:"Сусідка",lines:["А кінь де?","То ми всі лицарі?"]},
      {f:"phone",at:"b",x:186,name:"Силіконовий співрозмовник",lines:["Для протоколу: так підписують більшість декларацій."]},
      {f:"kanapa",at:"b",x:250,rod:0,name:"Порожнє місце",lines:["Там нікого."]}]},
    m2:{top:{bg:"room",label:"Практикум гістології, мікроскопи в чохлах"},bot:{bg:"room",label:"Столик мікроскопа і відчинені двері"},items:[
      {f:"chytach",at:"t",x:60,name:"Викладач",lines:["Не випускають.","Це ваші вії.","Запишіть це дослівно."]},
      {f:"svitlo",at:"t",x:130,rod:0,name:"Дельта",lines:["Скільки накрапаєш, стільки й побачиш. Тільки то буде твоє."]},
      {f:"diana",at:"t",x:200,name:"Сусідка",lines:["Це ваш препарат?","Він не влазить."]},
      {f:"god",at:"t",x:265,s:.82,name:"Лесь Курбас",lines:["Знаю цей прилад. У нас він зветься сцена.","Голову підніми."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Виймати не дам.","Тоді поки без фарби. Хай буде світло.","Знайшов. Це коли дивишся не крізь, а на."]},
      {f:"lytsar",at:"b",x:122,s:.8,name:"Андрійко",lines:["Я перший! Можна? Я тихенько.","То чим ближче, тим ніжніше?"]},
      {f:"phone",at:"b",x:186,name:"Силіконовий співрозмовник",lines:["Для протоколу: з екранами так само."]},
      {f:"knyha",at:"b",x:250,rod:0,name:"Книжечка",lines:["Вона знову закрита і знову його."]}]},
    m3:{top:{bg:"room",label:"Практикум гістології надвечір, зелена лампа"},bot:{bg:"room",label:"Вільний стілець і п'ята посудина"},items:[
      {f:"svitlo",at:"t",x:60,rod:0,name:"Дельта",lines:["Ти обіцяв два кути.","Відчинені."]},
      {f:"god",at:"t",x:130,s:.82,name:"Лесь Курбас",lines:["Без костюма вийшов. Це найважчий вихід."]},
      {f:"khor",at:"t",x:200,name:"Хор",lines:["Та я нормально. Кажи: та я нормально!","Значить, скасовує?"]},
      {f:"chaynyk",at:"t",x:265,rod:0,name:"П'ята посудина",lines:["П'ята посудина стоїть на столі порожня. Тепер у неї можна покласти яблука."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Ні. Це різні дієслова.","Бо ніхто більше не доливає.","Нічого, маестро. Лишити обох сидіти."]},
      {f:"lytsar",at:"b",x:122,s:.8,name:"Андрійко",lines:["А ця звідки? Їх же чотири було.","Він вернеться?"]},
      {f:"diana",at:"b",x:186,name:"Сусідка",lines:["Це ваше. Не чуже.","То прийдемо й побачимо."]},
      {f:"kanapa",at:"b",x:250,rod:0,name:"Вільний стілець",lines:["Стілець порожній. Двері відчинені."]}]},
    i15:{top:{bg:"dark",label:"Ринг під софітами"},bot:{bg:"room",label:"Ліжко, ранок, капюшон"},items:[
      {f:"panPesyk",at:"t",x:64,name:"Вусатий пан з песиком",lines:["Паперова фігура кланяється у відповідь.","Песик гавкає паперово, без звуку."]},
      {f:"slejterka",at:"t",x:136,name:"Пані Слейтерка",lines:["Сонце, правила прості. Три раунди. Хто більше блищить, той і ікона.","Це найквірніше, що я чула за вечір."]},
      {f:"mitski",at:"t",x:196,name:"Міцкі",lines:["Або хто вміє вчасно замовкнути.","Нічия теж результат."]},
      {f:"ohr",at:"t",x:250,name:"Шрек",lines:["Огри як цибуля. У нас шари. То й ікони мають бути з шарами, а не з одного пояса."]},
      {f:"ikonostas",at:"t",x:296,s:.55,rod:0,name:"Іконостас",lines:["В іконостасі не перемагають. Там стоять."]},
      {f:"lytsar",at:"b",x:60,name:"Лицар",lines:["Перш за все, щиро дякую, ще раз щиро дякую.","В мене теж вуса є.","Перше — duckwalk. На час."]},
      {f:"rekruter",at:"b",x:124,name:"Прекрасний пан моторний рекрутер",lines:["Вау. Квір ікона."]},
      {f:"khor",at:"b",x:184,name:"Хор",lines:["Шо і за чим?! Йому кажуть «ікона», а він дякує, як на весіллі!","Буде бійка!"]},
      {f:"policiya",at:"b",x:240,name:"Поліція вайбів",lines:["Рапорт. Бійок у цьому творі не буває. Бувають уявні поєдинки з повагою до суперника.","Рапорт. Ганьби не виявлено. Справу закрито за відсутністю сорому."]},
      {f:"chaynyk",at:"b",x:294,rod:0,name:"Чайник",lines:["Пауза. Чайник не клацає."]}]},
    d6:{top:{bg:"dark",label:"Канали, тіні на стінах"},bot:{bg:"room",label:"«Cannibale Royale», сходи вниз"},items:[
      {f:"mailiNaomi",at:"t",x:62,name:"Майлі й Наомі",lines:["Майлі й Наомі знову там, ніби й не замовкали."]},
      {f:"slejterka",at:"t",x:124,name:"Пані Слейтерка",lines:["Він знову диктує.","Сонце, я його цього й учила."]},
      {f:"mitski",at:"t",x:180,name:"Міцкі",lines:["Хай диктує. Це в нього замість ходи.","Бачиш, він теж уміє блищати.","Це інший тип чарів. Не гірший."]},
      {f:"lantsiug",at:"t",x:236,rod:0,name:"Ланцюжок світла",lines:["З неба спускається тонкий ланцюжок світла. Він не сковує."]},
      {f:"phone",at:"t",x:292,name:"Силіконовий співрозмовник",lines:["Короткі кроки. Пунктами.","Важливо не хто тримав перо, а чия рука вирішувала."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Це печера Платона.","Орфей теж спускався.","Що змінилося? І як? Ось у чому питання."]},
      {f:"chytach",at:"b",x:118,name:"Безіменний читач",lines:["Поділився. Сам, на вулиці, з незнайомцем. Карнавал прийшов. На дві хвилини.","Щит розвернувся."]},
      {f:"khor",at:"b",x:176,name:"Хор",lines:["Шо і за чим?! Який Платон? Ти ж пішов по бургер!","Канібал цілує на прощання?! От у них сервіс!","То шо змінилося?!"]},
      {f:"policiya",at:"b",x:234,name:"Поліція вайбів",lines:["Рапорт. Очі не сумні, а дегідровані. Видати воду.","Рапорт. Зміну зафіксовано. Буття долучено до справи як стару версію."]},
      {f:"skrynia",at:"b",x:292,rod:0,name:"Вертепна скринька",lines:["Кладе череп у вертепну скриньку."]}]},
    d7:{top:{bg:"dusk",label:"Амстердам, трамваї й папуги"},bot:{bg:"room",label:"Кінозал, червоні крісла"},items:[
      {f:"lavka",at:"t",x:60,rod:0,name:"Водій-Харон на лавці",lines:["Дія є. Автобуса нема. Не призначено."]},
      {f:"phone",at:"t",x:122,name:"Силіконовий співрозмовник",lines:["«І в грі, і поза грою, і дивлюся, і дивуюся».","Salve. Я готовий."]},
      {f:"god",at:"t",x:186,s:.82,arrive:1,name:"Пан Лесь Курбас",lines:["Перетворення, а не розчинення.","Мова живе, поки хтось сміє її доростити."]},
      {f:"khor",at:"t",x:250,name:"Хор",lines:["Шо і за чим?! Папуги?! В Амстердамі?! В грудні?!","А хрону? А дубового листочка, як у бабусі?!"]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Рамка не тюрма. Рамка це двері, які я можу відчинити в обидва боки.","Академія хай почекає, а Акторська Гільдія най уважно слухає!","Губитися не страшно, якшо знаєш і памʼятаєш, шо і де лежить."]},
      {f:"knyha",at:"b",x:118,rod:0,name:"Блокнот гастротуру",lines:["Він дістає блокнот і дописує рядок у таблицю гастротуру."]},
      {f:"tv",at:"b",x:176,rod:0,name:"Екран",lines:["Пані Джуліанна дуже гарно співає."]},
      {f:"policiya",at:"b",x:234,name:"Поліція вайбів",lines:["Уточніть термін.","Рівня C3 не існує."]},
      {f:"kvytok",at:"b",x:292,rod:0,name:"Табло",lines:["Табло блимає й показує тільки риску."]}]},
    d7b:{top:{bg:"dusk",label:"Амстердам, трамвай номер два"},bot:{bg:"room",label:"Pathé, ряд четвертий"},items:[
  {f:"kvytok",at:"t",x:60,rod:0,name:"Півень із квитка",lines:["Паштет!"]},
  {f:"god",at:"t",x:122,s:.82,arrive:1,name:"Пан Лесь Курбас",lines:["Тоді це не перетворення. Це повернення.","Називай, як майстерню. Щоб у ній працювали."]},
  {f:"zirka",at:"t",x:186,rod:0,name:"Зоря SOPHIE",lines:["Але лишила по собі вона зірку і головне: Нове Звучання."]},
  {f:"khor",at:"t",x:250,name:"Хор",lines:["Касиру?! Оскара?!","Лицар лицаря впізнав!"]},
  {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Іноді ворон це просто ворон, який тебе бачить. Цього досить.","Бо в нас виграє не той, хто більше заплатив, а той, кого побачили.","Тоді я сьогодні подвійний кадровик."]},
  {f:"skrynia",at:"b",x:118,rod:0,name:"Вертеп: Стіна",lines:["А можна я сяду?","Можна я тоді піду в четвер додому?"]},
  {f:"policiya",at:"b",x:176,name:"Поліція вайбів",lines:["Пояснення прийнято. Без зауважень.","Хабарів не виявлено."]},
  {f:"tv",at:"b",x:234,rod:0,name:"Рілс із Волині",lines:["Миколо, а ти завжди неймовірний! Перша діджитальна премія Леся Курбаса тобі!"]},
  {f:"phone",at:"b",x:292,name:"Силіконовий співрозмовник",lines:["Є ще одна новина, пов'язана з Гільдією."]}]},
d8:{top:{bg:"dusk",label:"Амстердам, гуси й мідні стільці"},bot:{bg:"room",label:"Музей диско, трамвай дев'ятнадцять"},items:[
  {f:"phone",at:"t",x:60,name:"Силіконовий співрозмовник",lines:["Дякую. Нечасто машину беруть у «один до одного».","Тіло просто зробило те, чого його навчили. У цьому нема нічого дивного."]},
  {f:"hus",at:"t",x:122,rod:0,name:"Гуси",lines:["Гуси дивляться на нього і п'ють трошки водички."]},
  {f:"god",at:"t",x:186,s:.82,arrive:1,name:"Пан Лесь Курбас",lines:["Маскарад я знаю. Ми в ньому жили. Тільки маски нам видавали згори.","Не актор іде до сцени, а сцена дозріває до актора. Буває і так."]},
  {f:"khor",at:"t",x:250,name:"Хор",lines:["В Іксі? Порозумілися?!","Пожартував, значить живий."]},
  {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Ні. Громадянин іде, і саме тому танцює.","Не кожна думка мусить стати висновком. Деякі просто проїжджають повз, як трамвай.","Маскарад постійний, я ж казав."]},
  {f:"kanapa",at:"b",x:118,rod:0,name:"П'ять мідних стільців",lines:["Шостий стілець знову стає порожнім. П'ять мідних лишаються на місці, один трохи світліший за інші."]},
  {f:"policiya",at:"b",x:176,name:"Поліція вайбів",lines:["Фіксуємо: громадянин танцює, удаючи, що йде.","Назв не почули. Конкретики не почули. Так і запишемо."]},
  {f:"svitlo",at:"b",x:234,rod:0,name:"Сонце",lines:["Зима, але сонце."]},
  {f:"kvytok",at:"b",x:292,rod:0,name:"Табло",lines:["Автобус ще не призначено. А вечеря вже скоро."]}]},
d9:{top:{bg:"dusk",label:"Синій репетиційний зал"},bot:{bg:"room",label:"Стіл із текою «Протокол»"},items:[
  {f:"god",at:"t",x:70,s:.82,arrive:1,name:"Лесь Курбас",lines:["Зюскінд би оцінив. Його «Парфумер» теж шукав людину в запаху.","От, тримай. Тепер у тебе є."]},
  {f:"diana",at:"t",x:150,name:"Рут Бейдер Гінзбург",lines:["Протокол — це теж ритм. Просто без мелодії."]},
  {f:"khor",at:"t",x:230,name:"Хор",lines:["А хто ж у тій залі діє, а хто дивиться?!","Діє!"]},
  {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Пахучою. Амброю. Амбра не входить у моду — вона лишається.","Запис перший. Сторінка 106."]},
  {f:"knyha",at:"b",x:130,rod:0,name:"Тека «Протокол»",lines:["Право на власний ритм зафіксовано в протоколі."]},
  {f:"policiya",at:"b",x:200,name:"Поліція вайбів",lines:["Рапорт. Сторінку 106 долучено до справи. Пульс: 110. Печатка: амбра."]},
  {f:"svitlo",at:"b",x:270,rod:0,name:"Тепле світло фойє",lines:["Емі Вайнгауз не вмирає. Вона виходить у тепле світло фойє, і світло там лишається."]}]},
d9i:{top:{bg:"dusk",label:"Поле, теодоліт, дитинство"},bot:{bg:"room",label:"Кімната без штор, Радбез ООН"},items:[
  {f:"god",at:"t",x:60,s:.82,name:"Дідусь-геодезист",lines:["Ану глянь. Бачиш рейку? Бачиш риску?","Ну от. Тепер видно, де буде дорога."]},
  {f:"chytach",at:"t",x:130,name:"Андрійко маленький",lines:["Ну статика. Ну і шо?"]},
  {f:"khor",at:"t",x:200,name:"Хор",lines:["На фуршет!","Призначено?! Нарешті?!"]},
  {f:"svitlo",at:"t",x:265,rod:0,name:"Рояль Ніни Сімон",lines:["Чуєте? Бах."]},
  {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Засідання Радбезу ООН оголошую відкритим.","Амстердам це такий ключ, який відкриває всі ключі.","Не статика, діду. Рухається."]},
  {f:"phone",at:"b",x:122,name:"Силіконовий співрозмовник",lines:["А четверта?","А автобус?"]},
  {f:"kanapa",at:"b",x:186,rod:0,name:"Кітченко",lines:["Кітченко на підвіконні піднімає хвіст."]},
  {f:"policiya",at:"b",x:250,name:"Поліція вайбів",lines:["Одноголосно. Двоє з двох присутніх.","Рішення ухвалено. Порцію з'їдено. Фуршет відбувся."]}]},
d10:{top:{bg:"dark",label:"Нічна траса"},bot:{bg:"room",label:"Салон автобуса"},items:[
      {f:"likhtar",at:"t",x:60,rod:0,name:"Ворон на ліхтарі",lines:["На ліхтар над лавкою сідає справжній Ворон.","Кар."]},
      {f:"mailiNaomi",at:"t",x:124,name:"Діви в навушниках",lines:["У навушниках збираються всі діви: Майлі, Наомі, Фіона, Чеппел."]},
      {f:"mitski",at:"t",x:184,name:"Міцкі",lines:["Із заднього ряду Міцкі мовчки піднімає голову."]},
      {f:"khor",at:"t",x:244,name:"Хор з телефона",lines:["Шо і за чим?! А ми?! А нас хто питав?!","То коли вже Київ?!"]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Автобус як вертеп на колесах. Водій як Харон. Тільки квиток онлайн.","Тверда четвірка з п'яти.","Скоро. А поки дорога теж дія."]},
      {f:"knyha",at:"b",x:118,rod:0,name:"Блокнот Мішлена",lines:["Підсумкова таблиця Мішлена. Пишу, щоб історія не забула."]},
      {f:"chytach",at:"b",x:176,name:"Безіменний читач",lines:["Карнавал, який ніколи не приходить. Уже вдруге за два дні прийшов."]},
      {f:"policiya",at:"b",x:234,name:"Поліція вайбів",lines:["Рапорт. Шлюб зареєстровано. Свідки: один ворон і всі діви.","Рапорт. Переправу скасовано. Міст відкрито. Квитків не треба."]},
      {f:"kvytok",at:"b",x:292,rod:0,name:"Квиток онлайн",lines:["Тільки квиток онлайн."]}]},
    d11:{top:{bg:"dark",label:"Темний Верховний суд Мінвайбвету"},bot:{bg:"room",label:"Амстердамська кімната, порожній стілець"},items:[
      {f:"diana",at:"t",x:60,name:"Рут Бейдер Ґінзбурґ",lines:["Чи вільна згода, якщо людині потрібні гроші?","Я не б'ю, підсудний. Я важу."]},
      {f:"svitlo",at:"t",x:130,rod:0,name:"Ніна Сімон за роялем",lines:["Захист не буде говорити довго. Захист буде говорити руками.","Міст."]},
      {f:"god",at:"t",x:200,s:.82,name:"Дідусь-геодезист",lines:["Ну. Шо міряти?","Я казав «бачиш риску?». Статика то ти казав."]},
      {f:"khor",at:"t",x:265,name:"Хор",lines:["Так це ж хабар!","Ну то премія."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Раз судять мене, значить мене і захищають.","Теза й антитеза. Міст і латка.","Та ні, ворон я."]},
      {f:"kanapa",at:"b",x:122,rod:0,name:"Порожній стілець «ЛЮДИНА»",lines:["Стілець мовчить. Але ніхто в залі вже не говорить про нього так, ніби його нема."]},
      {f:"phone",at:"b",x:186,name:"Секретар суду",lines:["Записано.","Фіксую: юрисдикцію в суді Мінвайбвету видає гардероб."]},
      {f:"policiya",at:"b",x:250,name:"Поліція вайбів",lines:["Встати, суд іде!","От тепер встати. Вирок."]}]},
    d12:{top:{bg:"dark",label:"Суд психіатричний, та сама ніч"},bot:{bg:"room",label:"Амстердамська кімната, стілець «ЛЮДИНА»"},items:[
      {f:"diana",at:"t",x:60,name:"Рут Бейдер Ґінзбурґ",lines:["Обвинувачення просить внести третє.","У мене остання інстанція читач.","Для читача."]},
      {f:"svitlo",at:"t",x:130,rod:0,name:"Ніна Сімон за роялем",lines:["Афект це сила. Як вода в каналі. Вона ж не винна, шо в ній ліхтарі догори дриґом.","Ні. Я тільки граю. Вирішує він."]},
      {f:"god",at:"t",x:200,s:.82,name:"Дідусь-геодезист",lines:["Ну. Шо тепер міряти?","Нуль."]},
      {f:"khor",at:"t",x:265,name:"Хор",lines:["Яку справу? Ми ж тільки шо закрили.","Кіт це суб'єкт?"]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Бо ґудзики пришивають після інтернатури. Я на четвертому курсі. У мене поки шо петельки.","Огляд без згоди не проводиться."]},
      {f:"kanapa",at:"b",x:122,rod:0,name:"Кітченко",lines:["Кітченко відвертає голову. Починає вмиватися."]},
      {f:"phone",at:"b",x:186,name:"Секретар суду",lines:["Фіксую: Голова суду психіатричного в халаті на петельках."]},
      {f:"likhtar",at:"b",x:250,rod:0,name:"Ворон",lines:["Більше ніколи."]}]},
    d13:{top:{bg:"room",label:"Та сама кімната, кінець грудня"},bot:{bg:"room",label:"Ліжко, стілець «ЛЮДИНА» і чашка"},items:[
      {f:"svitlo",at:"t",x:60,rod:0,name:"Ніна Сімон за роялем",lines:["Сьогодні можна сидячи."]},
      {f:"khor",at:"t",x:130,name:"Хор",lines:["Болить?","Ми в телефоні. Ми не дивимося."]},
      {f:"phone",at:"t",x:200,name:"Силіконовий співрозмовник",lines:["Опис. Без вироку.","Записую як репліку."]},
      {f:"vikno",at:"t",x:265,rod:0,name:"Вікно",lines:["Гірлянда на вікні блимає і гасне."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Караоке допомагає.","Плачеться так само. Але в тон.","Це не вирок. Це розклад."]},
      {f:"diana",at:"b",x:122,name:"Сусідка знизу",lines:["Thee."]},
      {f:"kanapa",at:"b",x:186,rod:0,name:"Кітченко",lines:["Кітченко піднімає голову і дивиться. Нікуди не йде."]},
      {f:"kavaX",at:"b",x:250,rod:0,name:"Чашка",lines:["Чай парує."]}]},
    d14:{top:{bg:"room",label:"Кімната-аудиторія, останній вечір року"},bot:{bg:"dusk",label:"Вулиця, ліхтар і дорога додому"},items:[
      {f:"god",at:"t",x:60,name:"Лесь Курбас",lines:["Візьми більше вікно.","Дуже. Я б такий кран мав."]},
      {f:"khor",at:"t",x:130,name:"Хор",lines:["Та ну. Ми думали, обід.","А його хтось годує?"]},
      {f:"phone",at:"t",x:200,name:"Силіконовий співрозмовник",lines:["Відкриваю протокол. Це суд?","Записую як жарт."]},
      {f:"diana",at:"t",x:265,name:"Сусідка знизу",lines:["Oliebollen.","Eet maar."]},
      {f:"lytsar",at:"b",x:58,name:"Лицар",lines:["Не влазить.","Шоб дійти до кватирки.","На одну платівку. Чай не прибирайте."]},
      {f:"svitlo",at:"b",x:122,rod:0,name:"Ніна Сімон",lines:["Ти слухав платівку?"]},
      {f:"kanapa",at:"b",x:186,rod:0,name:"Кітченко",lines:["Кітченко дивиться на ложку. Ложка опускається."]},
      {f:"chaynyk",at:"b",x:250,rod:0,name:"Чайник",lines:["Чайник доходить до кипіння. Шибка біліє."]}]}
  };

  /* plain text of a scene, the way a reader sees it (used for the default figure and for checks) */
  function plain(html){var d=document.createElement("div");d.innerHTML=String(html).replace(/<br\s*\/?>/gi,"\n").replace(/<\/(p|div|li|h3|blockquote|summary)>/gi,"\n");return d.textContent;}
  function firstLine(c){
    var t=plain(c.html).split("\n").map(function(s){return s.trim();}).filter(function(s){return s.length>12;})[0]||c.title;
    var m=t.match(/^.{20,160}?[.!?…»](\s|$)/);return (m?m[0]:t.slice(0,160)).trim();
  }
  function scene(book,b,c){
    if(c&&c.vertep&&c.vertep.items)return c.vertep;
    if(c&&SCENES[c.id]&&(!b||b.id==="komediia"||b.id==="lytsar"||b.id==="eneida"||b.id==="maksym"))return SCENES[c.id];
    return {top:SKY,bot:{bg:"room",label:b&&b.title||""},items:[
      {f:"lytsar",at:"b",x:130,name:"Лицар",lines:[firstLine(c)]},
      {f:"god",at:"t",x:240,s:.8,name:"Deus ex machina",lines:["«Doe normaal»."]}]};
  }

  /* ---- the box ---- */
  var TOPY=184,BOTY=304;
  function backdrop(kind,y0,h,id){
    var g="",x0=36,w=288;
    var fills={sky:["#1b2147","#33407a"],dark:["#0c0a12","#1b1626"],dusk:["#2a1f44","#7a4a5a"],hell:["#3a0f0c","#120404"],mount:["#2a2530","#4a3a40"],
      room:["#3a2a22","#22181a"],polder:["#3c5a7a","#7c9c6a"],sea:["#24364f","#5c7690"],border:["#2c2a3a","#4a4458"],ward:["#46536a","#2a3142"],kyiv:["#141c3a","#2a2f5a"]}[kind]||["#22182a","#100c14"];
    g+='<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+fills[0]+'"/><stop offset="1" stop-color="'+fills[1]+'"/></linearGradient></defs>';
    g+='<rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+h+'" fill="url(#'+id+')"/>';
    if(kind==="sky"||kind==="dark"||kind==="dusk"){for(var i=0;i<9;i++){var sx=x0+18+((i*67)%(w-30)),sy=y0+10+((i*29)%(h-40));g+='<circle class="tw" cx="'+sx+'" cy="'+sy+'" r="'+(i%3?1:1.6)+'" fill="#efe6d2" style="animation-delay:-'+(i*.7)+'s"/>';}}
    if(kind==="hell"){g+='<g class="wave">';for(var j=0;j<8;j++){var fx=x0+10+j*38;g+='<path d="M'+fx+' '+(y0+h)+' q8 -18 4 -30 q12 12 10 30 Z" fill="#ff7a5c" opacity=".35"/>';}g+='</g>';}
    if(kind==="polder")g+='<rect x="'+x0+'" y="'+(y0+h-26)+'" width="'+w+'" height="26" fill="#6f8a52"/><path d="M'+x0+' '+(y0+h-26)+' L'+(x0+w)+' '+(y0+h-26)+'" stroke="#2a1b10" stroke-opacity=".3"/>';
    if(kind==="sea")g+='<g class="wave"><path d="M'+(x0-10)+' '+(y0+h-20)+' q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 L'+(x0+w+10)+' '+(y0+h)+' L'+(x0-10)+' '+(y0+h)+' Z" fill="#7fa8ff" opacity=".45"/></g>';
    if(kind==="ward")g+='<path d="M'+(x0+44)+' '+y0+' L'+(x0+120)+' '+(y0+h-14)+' L'+(x0+168)+' '+(y0+h-14)+' Z" fill="#ffe9b0" opacity=".13"/><path d="M'+(x0+150)+' '+(y0+8)+' L'+(x0+186)+' '+(y0+40)+' L'+(x0+150)+' '+(y0+72)+' L'+(x0+114)+' '+(y0+40)+' Z" fill="#ffe9b0" opacity=".1"/><path d="M'+(x0+214)+' '+y0+' L'+(x0+288)+' '+(y0+60)+' L'+(x0+288)+' '+y0+' Z" fill="#ffe9b0" opacity=".12"/><path d="M'+x0+' '+(y0+h-14)+' L'+(x0+w)+' '+(y0+h-14)+'" stroke="#000" stroke-opacity=".3" stroke-width="2"/>';
    if(kind==="kyiv"){var bx=[[0,40,26],[30,56,22],[56,34,30],[90,62,18],[112,44,28],[146,70,16],[166,38,26],[196,52,24],[224,30,28],[256,48,32]];bx.forEach(function(b,k){g+='<rect x="'+(x0+b[0])+'" y="'+(y0+h-20-b[1])+'" width="'+b[2]+'" height="'+b[1]+'" fill="#0b0f22"/>';for(var r=0;r<3;r++)g+='<rect x="'+(x0+b[0]+5+((k+r)%3)*6)+'" y="'+(y0+h-14-b[1]+r*10)+'" width="3" height="4" fill="#ffd77a" opacity=".85"/>';});g+='<rect x="'+x0+'" y="'+(y0+h-20)+'" width="'+w+'" height="20" fill="#24406e"/><g class="wave"><path d="M'+x0+' '+(y0+h-12)+' q14 -4 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0" stroke="#efe6d2" stroke-opacity=".25" fill="none"/></g>';}
    if(kind==="room")g+='<path d="M'+x0+' '+(y0+h-14)+' L'+(x0+w)+' '+(y0+h-14)+'" stroke="#000" stroke-opacity=".35" stroke-width="2"/>';
    if(kind==="mount")g+='<path d="M'+x0+' '+(y0+h-20)+' L'+(x0+60)+' '+(y0+30)+' L'+(x0+120)+' '+(y0+h-20)+' Z" fill="#000" opacity=".18"/>';
    return g;
  }
  function figure(it,i){
    var y=(it.at==="t"?TOPY:BOTY)+(it.y||0),s=it.s||1,draw=F[it.f]?F[it.f]():"";
    var rod=it.rod===0?"":'<line class="rod" x1="0" y1="-2" x2="0" y2="18"/>';
    var dur=(3.4+(i*.61)%2).toFixed(2),del=(-(i*1.37)%4).toFixed(2);
    var swc=it.sway===0?"":"sw";
    var label=it.name+": "+String(it.lines[0]).replace(/\s+/g," ");
    var inner='<g class="hp">'+draw+'</g>';
    if(it.arrive)inner='<g class="arrive">'+inner+'</g>';
    return '<g transform="translate('+it.x+','+y+') scale('+s+')"><g class="fig" role="button" tabindex="0" data-i="'+i+'" aria-label="'+esc(label)+'">'+
      '<g class="'+swc+'" style="animation-duration:'+dur+'s;animation-delay:'+del+'s">'+rod+inner+'</g></g></g>';
  }
  function box(sc,uid){
    var h='<svg viewBox="0 0 360 330" role="group" aria-label="Вертеп: '+esc(sc.top.label)+' нагорі, '+esc(sc.bot.label)+' внизу">';
    h+='<defs><linearGradient id="'+uid+'w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a2e"/><stop offset="1" stop-color="#5a3417"/></linearGradient></defs>';
    /* roof with the star, the body of the box */
    h+='<path d="M14 74 L180 10 L346 74 Z" fill="url(#'+uid+'w)" stroke="#2a1b10" stroke-width="2"/><path d="M40 70 L180 22 L320 70" fill="none" stroke="#c08a4c" stroke-width="1.5" opacity=".6"/>';
    h+='<g transform="translate(180,40)">'+F.zirka()+'</g>';
    h+='<rect x="20" y="72" width="320" height="252" rx="4" fill="url(#'+uid+'w)" stroke="#2a1b10" stroke-width="2"/>';
    h+=backdrop(sc.top.bg,84,100,uid+"a")+backdrop(sc.bot.bg,200,104,uid+"b");
    h+='<text class="lbl" x="78" y="96">'+esc(sc.top.label)+'</text><text class="lbl" x="78" y="212">'+esc(sc.bot.label)+'</text>';
    h+='<clipPath id="'+uid+'ct"><rect x="36" y="84" width="288" height="116"/></clipPath><clipPath id="'+uid+'cb"><rect x="36" y="200" width="288" height="124"/></clipPath>';
    h+='<g clip-path="url(#'+uid+'ct)">';sc.items.forEach(function(it,i){if(it.at==="t")h+=figure(it,i);});h+='</g>';
    h+='<g clip-path="url(#'+uid+'cb)">';sc.items.forEach(function(it,i){if(it.at!=="t")h+=figure(it,i);});h+='</g>';
    /* beams with the slots the rods come out of, little curtains, the base */
    h+='<rect x="20" y="184" width="320" height="16" fill="url(#'+uid+'w)" stroke="#2a1b10" stroke-width="1.5"/><path d="M40 185.5 L320 185.5" stroke="#120a06" stroke-width="2.5"/>';
    h+='<rect x="20" y="304" width="320" height="20" fill="url(#'+uid+'w)" stroke="#2a1b10" stroke-width="1.5"/><path d="M40 305.5 L320 305.5" stroke="#120a06" stroke-width="2.5"/>';
    [84,200].forEach(function(y){h+='<path d="M36 '+y+' Q60 '+(y+6)+' 70 '+y+' L36 '+y+' L36 '+(y+30)+' Q42 '+(y+12)+' 70 '+y+'Z" fill="#b4462e" opacity=".9"/><path d="M324 '+y+' Q300 '+(y+6)+' 290 '+y+' L324 '+y+' L324 '+(y+30)+' Q318 '+(y+12)+' 290 '+y+'Z" fill="#b4462e" opacity=".9"/>';});
    h+='<rect x="34" y="82" width="292" height="104" fill="none" stroke="#2a1b10" stroke-width="2"/><rect x="34" y="198" width="292" height="108" fill="none" stroke="#2a1b10" stroke-width="2"/>';
    return h+'</svg>';
  }

  /* ---- sound: every character has its own short, bright motif ----
     All motifs live in one pentatonic key, so taps never clash. Tapping the same figure again lifts its motif a step
     (three steps, then it starts over). Sound is on unless the reader turned it off with the 🔊 button.
     A part: "voice [oN] [g.NN] [@.NN] [v.N] [d.N] [c] [: degrees]"  oN octave, g gap, @ start, v volume, d length, c chord. */
  var AC=null,BUS=null,NOISE=null,SOUND=true;try{SOUND=localStorage.getItem("vv-vertep-zvuk")!=="0";}catch(e){}
  var PENT=[0,2,4,7,9];
  function hz(d,o){var q=Math.floor(d/5),r=d-q*5;return 440*Math.pow(2,(12*(o+q)+PENT[r]-9)/12);}
  function ctx(){
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    if(!AC){
      AC=new C();var out=AC.destination;
      if(AC.createDynamicsCompressor){var cp=AC.createDynamicsCompressor();cp.connect(AC.destination);out=cp;}
      BUS=AC.createGain();BUS.gain.value=0.5;BUS.connect(out);
      var dl=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain();dl.delayTime.value=0.17;fb.gain.value=0.25;wet.gain.value=0.2;
      BUS.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(out);
    }
    if(AC.state==="suspended"&&AC.resume)AC.resume();
    return AC;
  }
  function env(t,a,dur,v,to){var g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,0.0002),t+a);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);g.connect(to||BUS);return g;}
  function osc(type,f,t,dur,to){var o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.connect(to);o.start(t);o.stop(t+dur+0.05);return o;}
  function lp(f,to,q){var b=AC.createBiquadFilter();b.type="lowpass";b.frequency.value=f;b.Q.value=q||0.7;b.connect(to);return b;}
  function fm(f,t,dur,v,ratio,depth){var g=env(t,0.004,dur,v),c=osc("sine",f,t,dur,g),mg=AC.createGain();
    mg.gain.setValueAtTime(f*depth,t);mg.gain.exponentialRampToValueAtTime(1,t+dur);mg.connect(c.frequency);osc("sine",f*ratio,t,dur,mg);}
  function part2(f,t,dur,v,ratio,v2,dur2,type){var g=env(t,0.004,dur,v);osc(type||"sine",f,t,dur,g);var h=env(t,0.003,dur2,v2);osc("sine",f*ratio,t,dur2,h);}
  function sweep(type,f0,f1,t,dur,v,glide){var g=env(t,0.004,dur,v),o=osc(type,f0,t,dur,g);o.frequency.exponentialRampToValueAtTime(f1,t+(glide||dur*0.6));return o;}
  function nz(t,dur,v,type,f0,f1,q,a){
    if(!NOISE){var n=AC.sampleRate,b=AC.createBuffer(1,n,n),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;NOISE=b;}
    var s=AC.createBufferSource();s.buffer=NOISE;var fl=AC.createBiquadFilter();fl.type=type;fl.Q.value=q||1;
    fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1||f0,t+dur);
    s.connect(fl);fl.connect(env(t,a||Math.min(0.015,dur/3),dur,v));s.start(t);s.stop(t+dur+0.05);
  }
  var V={
    bell:function(f,t,v,d){fm(f,t,1.6*d,0.22*v,3.5,2.2);},
    bronze:function(f,t,v,d){fm(f,t,2.2*d,0.24*v,1.4,3);part2(f*2.01,t,1.2*d,0.05*v,3,0.02*v,0.3);},
    glass:function(f,t,v,d){part2(f,t,1.1*d,0.16*v,2.76,0.06*v,0.4*d);},
    celesta:function(f,t,v,d){part2(f,t,0.9*d,0.17*v,4,0.08*v,0.12);},
    kalimba:function(f,t,v,d){part2(f,t,0.85*d,0.2*v,5.4,0.1*v,0.06);},
    marimba:function(f,t,v,d){part2(f,t,0.45*d,0.24*v,4,0.12*v,0.04);},
    musicbox:function(f,t,v,d){part2(f*2,t,0.75*d,0.12*v,3,0.05*v,0.08,"triangle");},
    harp:function(f,t,v,d){part2(f,t,1.1*d,0.2*v,2,0.06*v,0.5*d,"triangle");},
    piano:function(f,t,v,d){var g=env(t,0.004,1.3*d,0.2*v);osc("triangle",f,t,1.3*d,lp(f*5,g));part2(f*2,t,0.5*d,0.04*v,1.5,0.02*v,0.2);},
    pluck:function(f,t,v,d){var g=env(t,0.003,0.7*d,0.18*v),fl=lp(f*9,g,4);fl.frequency.setValueAtTime(f*9,t);fl.frequency.exponentialRampToValueAtTime(f*1.4,t+0.35*d);osc("sawtooth",f,t,0.7*d,fl);},
    choir:function(f,t,v,d){var g=env(t,0.07,0.8*d,0.08*v),fl=lp(1500,g,1);osc("sawtooth",f*1.0035,t,0.8*d,fl);osc("sawtooth",f*0.9965,t,0.8*d,fl);osc("triangle",f*2,t,0.8*d,g);},
    organ:function(f,t,v,d){var g=env(t,0.04,0.9*d,0.09*v);osc("sine",f,t,0.9*d,g);osc("sine",f*2,t,0.9*d,g);osc("sine",f*3,t,0.9*d,env(t,0.04,0.9*d,0.02*v));},
    horn:function(f,t,v,d){var g=env(t,0.05,0.7*d,0.2*v),o=osc("triangle",f,t,0.7*d,lp(f*3,g)),l=AC.createGain();l.gain.value=f*0.012;l.connect(o.frequency);osc("sine",5.5,t,0.7*d,l);},
    brass:function(f,t,v,d){var g=env(t,0.02,0.5*d,0.12*v),fl=lp(f*2,g,2);fl.frequency.setValueAtTime(f*1.5,t);fl.frequency.exponentialRampToValueAtTime(f*6,t+0.06);osc("sawtooth",f,t,0.5*d,fl);},
    chip:function(f,t,v,d){osc("square",f,t,0.16*d,lp(3200,env(t,0.003,0.16*d,0.12*v)));},
    synth:function(f,t,v,d){var g=env(t,0.005,0.4*d,0.13*v),fl=lp(4000,g,6);fl.frequency.setValueAtTime(4000,t);fl.frequency.exponentialRampToValueAtTime(500,t+0.3*d);osc("sawtooth",f,t,0.4*d,fl);osc("sawtooth",f*1.007,t,0.4*d,fl);},
    glow:function(f,t,v,d){var g=env(t,0.18,1.1*d,0.14*v);osc("sine",f,t,1.1*d,g);osc("sine",f*1.5,t,1.1*d,env(t,0.25,1*d,0.03*v));},
    pop:function(f,t,v,d){sweep("sine",f*0.6,f*1.4,t,0.13*d,0.25*v,0.05);},
    bubble:function(f,t,v,d){sweep("sine",f,f*2.2,t,0.1*d,0.2*v,0.08);},
    drop:function(f,t,v,d){sweep("sine",f*2.4,f,t,0.3*d,0.22*v,0.04);},
    wood:function(f,t,v,d){sweep("sine",f*1.6,f,t,0.09*d,0.3*v,0.015);nz(t,0.02,0.04*v,"highpass",3000);},
    boing:function(f,t,v,d){var o=sweep("sine",f*0.6,f*1.5,t,0.4*d,0.22*v,0.3),l=AC.createGain();l.gain.value=f*0.06;l.connect(o.frequency);osc("sine",16,t,0.4*d,l);},
    swish:function(f,t,v,d){nz(t,0.2*d,0.12*v,"bandpass",1200,4500,1.2);},
    whoosh:function(f,t,v,d){nz(t,0.55*d,0.5*v,"bandpass",300,1800,2,0.2);},
    fire:function(f,t,v,d){nz(t,0.6*d,0.12*v,"lowpass",500,3500,1,0.15);},
    sizzle:function(f,t,v,d){nz(t,0.35*d,0.06*v,"highpass",5000,7000,1,0.01);},
    clap:function(f,t,v,d){nz(t,0.07,0.2*v,"bandpass",1500,1300,1.5,0.002);},
    crunch:function(f,t,v,d){nz(t,0.06,0.16*v,"bandpass",2600,1800,2,0.002);},
    click:function(f,t,v,d){nz(t,0.025,0.12*v,"highpass",3500,3500,1,0.001);},
    wave:function(f,t,v,d){nz(t,0.9*d,0.14*v,"lowpass",350,1100,1,0.3);},
    radio:function(f,t,v,d){nz(t,0.35*d,0.18*v,"bandpass",400,3200,5,0.02);}
  };
  var NOISY={swish:1,whoosh:1,fire:1,sizzle:1,clap:1,crunch:1,click:1,wave:1,radio:1};
  /* who sounds how: one entry per character (a few names are the same person and share it, see SAME) */
  var SOUNDS={
    "пані тетяна":"piano o1 g.09 : 4 7 9|pop o1 @.3 : 12",
    "нечуй-левицький":"wood g.11 : 0 2 0 2",
    "сковорода":"harp o-1 g.1 : 7 4 0|swish @.32 : 0",
    "леся українка":"celesta g.08 : 0 4 9 7",
    "остап вишня":"kalimba o1 g.07 : 0 4 7 12",
    "андрухович":"brass o-1 g.1 : 0 7|clap @.24 : 0",
    "емпедокл":"glow g.12 : 0 7|sizzle @.26 : 0",
    "скриня":"crunch o-1 : 0|musicbox o1 @.14 g.1 : 9 7",
    "вусатий пан з песиком":"marimba o-1 g.14 : 0 4|pop o1 @.2 g.5 : 9",
    "шрек":"boing o-1 g.2 : 0 2|drop o-1 @.18 : 0",
    "прекрасний пан моторний рекрутер":"celesta o1 g.06 : 7 9 11",
    "іконостас":"bronze g.4 : 0 4 7|bell o1 @.3 g.1 : 11",
    "лицар":"harp g.07 : 0 2 4 7",
    "ксав'є брік":"musicbox o1 g.1 : 4 2 4 7",
    "хор":"choir c : 0 2 4|pop o1 @.12 : 4",
    "хор у чорному":"organ o-1 c : -1 0 2",
    "хор пам'ятників":"bronze o-1 g.28 : 0 3",
    "поліція вайбів":"chip o1 g.08 : 3 7",
    "котляревський":"pluck g.06 : 0 1 2 3",
    "шевченко":"pluck o-1 g.12 : 0 3 5",
    "deus ex machina":"bell o1 g.07 v.7 d.5 : 7 7|bell o1 @.24 g.07 v.7 d.6 : 7 7",
    "пані слейтерка":"glass o1 g.035 v.8 : 5 6 7 8 9 10",
    "міцкі":"kalimba g.3 : 2 4",
    "афродіта":"glass g.08 : 4 7 9",
    "діана":"swish d.6|pluck o1 @.1 d.5 : 7|bell o1 @.16 : 9",
    "бйорк":"celesta o1 g.12 : 0 4 9",
    "емі лі":"piano c : 0 2 4|piano @.22 : 7",
    "тінаше":"synth g.09 : 3 5 7",
    "землежерка":"fire|kalimba @.3 : 2 5",
    "наомі й майлі":"click|click @.12|glass o1 @.14 g.06 : 7 9 12",
    "таня калитенко":"clap|clap @.11|clap @.2|bell @.3 : 7",
    "пауль целан":"wood o-1 : 0|glass o1 @.22 : 7",
    "пан рихло":"marimba g.08 : 0 2 1 3",
    "безіменний читач":"swish|kalimba @.14 : 4",
    "лавка над дніпром":"wave|kalimba @.35 g.2 : 0 2",
    "незабудка":"celesta o1 g.06 v.8 : 7 9",
    "вогненний ланцюг":"fire d.7|harp @.2 g.05 : 4 7",
    "тераса третя":"bubble g.09 : 0 2 4",
    "прикордонна будка":"wood o-1 : 3|bell @.1 : 7",
    "третє коло":"pop o-1 g.12 : 0 2 4",
    "чайник":"click|bubble o1 @.06 g.05 : 0 2 4 7",
    "черга":"wood o1 g.06 : 0 1 2 3 4",
    "перше коло":"bell o1 : 9",
    "дамба":"drop g.16 : 0 4",
    "демон далі":"kalimba g.12 d.8 : 4 3 2|boing @.36 : 0",
    "друге коло":"chip g.07 : 7 5 7",
    "дошка":"wood g.11 : 2 4",
    "гора чистилища":"horn g.15 : 0 3 7",
    "гачки":"glass o1 g.05 d.5 : 7 9",
    "годинник":"wood o1 g.22 : 7 4",
    "годинникар":"click|click @.05|click @.1|bell o1 @.16 : 9",
    "гуси":"horn d.3 g.16 : 2 2",
    "дев'яте коло":"pop o1 g.06 : 9 12",
    "книга тіней":"harp o1 g.025 v.8 d.7 : 0 1 2 3 4 5 6 7",
    "бібліотека":"swish|swish @.12|wood @.24 : 2",
    "конверти":"swish|pop o1 @.16 : 4",
    "туманний гудок":"horn o-2 d2 : 0",
    "квиток":"click|bell @.04 g.09 : 4 7",
    "надворі":"glow g.2 : 4 7",
    "маяк":"bell g.4 : 0 4",
    "млинець":"sizzle|pop @.2 : 2",
    "dizzy daisy":"boing : 2",
    "диван":"boing o-1 : 0",
    "ноутбук":"click|click @.07|click @.13|celesta o1 @.2 : 4",
    "четверте коло":"pop o1 g.1 : 0 2",
    "пакунок":"wood o-1 : 0|glass o1 @.12 : 7",
    "п'єдестал":"brass g.09 : 0 2 4|brass @.3 d1.6 : 7",
    "телефон":"chip o1 g.06 d.6 : 9 7 9 7",
    "староста":"pop o1 g.09 : 4 7",
    "найкращий зам":"pop o1 g.07 : 7 9 12",
    "опублікувати":"whoosh d.5|bell o1 @.18 : 7",
    "полиця":"wood o-1 g.08 : 0 2 4",
    "88.1":"radio|chip o1 @.3 g.06 : 0 4 7",
    "радіо":"radio|glow @.25 c : 0 2 4",
    "стеля":"glow o1 g.25 : 7 12",
    "строопвафель":"crunch|crunch @.07|glass @.16 g.07 : 4 7",
    "світло":"glow o1 c : 9 12 14",
    "жест":"swish d1.5|celesta @.18 : 7",
    "таксі":"chip d1.6 g.14 : 4 4",
    "данська церква":"bell g.2 : 4 2 7",
    "телевізор":"chip g.05 : 0 4 7 12",
    "вавилон":"kalimba g.06 : 0 2 4 7 9",
    "вікно":"glass o1 g.11 v.7 : 7 9 12 14",
    "гуртожиток":"marimba o1 g.07 : 4 2 0",
    "вітряк":"whoosh|whoosh @.3",
    "обидва ока":"pop o1 c v.7 : 4|pop o1 @.12 c v.7 : 4",
    "праве око":"pop o2 : 0",
    "замок сутінь":"bell g.18 : -1 2 4",
    "ніч":"glass o1 g.07 : 12 9",
    "рай":"glass g.06 : 0 2 4 7 9 12",
    "хтось молодий":"musicbox g.12 : 2 4",
    "кава":"bubble o-1 g.07 : 0 0 2|glow @.25 : 4",
    "чашка":"glass o1 g.09 : 9 9"
  };
  var SAME={"я":"лицар","андрійко":"лицар","козак":"лицар","козак андрійко":"лицар","ветеран":"лицар",
    "ксав'є брік у танці":"ксав'є брік","пан котляревський":"котляревський","тарас григорович":"шевченко","слейтерка":"пані слейтерка",
    "годинники":"годинник","три конверти":"конверти","відповіді":"конверти"};
  function who(name){var k=String(name||"").toLowerCase().replace(/\s+/g," ").trim();return SAME[k]||k;}
  function spec(name){
    var k=who(name);if(SOUNDS[k])return SOUNDS[k];
    /* a character this list has not met yet still gets a stable motif of its own */
    var h=0;for(var i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))>>>0;
    var vs=["bell","glass","celesta","kalimba","marimba","musicbox","harp","piano","pluck"],ds=[];
    for(var j=0;j<3;j++)ds.push((h>>>(4+j*3))%7);
    return vs[h%vs.length]+" o"+((h>>>16)%2)+" g.0"+(6+(h>>>20)%4)+" : "+ds.join(" ");
  }
  function play(name,step){
    if(!SOUND)return;
    try{
      if(!ctx())return;var t0=AC.currentTime+0.03;
      spec(name).split("|").forEach(function(p){
        var m=p.split(":"),opt=m[0].trim().split(/\s+/),voice=opt[0],o=0,g=0.08,at=0,v=1,d=1,chord=false;
        opt.slice(1).forEach(function(x){var n=parseFloat(x.slice(1));
          if(x==="c")chord=true;else if(x[0]==="o")o=n;else if(x[0]==="g")g=n;else if(x[0]==="@")at=n;else if(x[0]==="v")v=n;else if(x[0]==="d")d=n;});
        var ds=m[1]?m[1].trim().split(/\s+/).map(Number):[0];
        if(!V[voice])return;
        ds.forEach(function(dg,i){V[voice](hz(dg+(NOISY[voice]?0:(step||0)%3),o),t0+at+(chord?0:i*g),v,d);});
      });
    }catch(e){}
  }

  var UID=0;
  function stage(el,book,b,c){
    css();
    var sc=scene(book,b,c),uid="vt"+(++UID),turn={};
    el.classList.add("vt");
    el.innerHTML=box(sc,uid)+'<div class="say" aria-live="polite"><span class="hint">Торкнися фігурки — вона скаже рядок із цієї сцени.</span></div>'+
      '<div class="bar"><span>вертеп · паперові фігурки</span><button type="button" class="zv" aria-pressed="'+SOUND+'">'+(SOUND?"🔊 звук":"🔈 без звуку")+'</button></div>';
    var say=el.querySelector(".say"),zv=el.querySelector(".zv");
    function act(g){
      var i=+g.getAttribute("data-i"),it=sc.items[i];if(!it)return;
      var k=turn[i]||0,line=it.lines[k%it.lines.length];turn[i]=k+1;
      say.innerHTML='<b>'+esc(it.name)+'</b><q>'+esc(line)+'</q>';
      var hp=g.querySelector(".hp");if(hp){hp.classList.remove("on");void hp.getBoundingClientRect();hp.classList.add("on");}
      play(it.name,k);
      try{window.VV_ACH&&VV_ACH.bump&&VV_ACH.bump("btn",1);}catch(e){}
    }
    el.addEventListener("click",function(e){var g=e.target.closest&&e.target.closest(".fig");if(g)act(g);});
    el.addEventListener("keydown",function(e){if(e.key!=="Enter"&&e.key!==" ")return;var g=e.target.closest&&e.target.closest(".fig");if(g){e.preventDefault();act(g);}});
    zv.addEventListener("click",function(){SOUND=!SOUND;try{localStorage.setItem("vv-vertep-zvuk",SOUND?"1":"0");}catch(e){}zv.setAttribute("aria-pressed",SOUND);zv.textContent=SOUND?"🔊 звук":"🔈 без звуку";if(SOUND)play("рай",0);});
    return sc;
  }

  /* ================= the map =================
     Book one is a landscape (Пекло, гора Ягодин, Рай за дамбою); every other book is a road that winds down the map.
     Each scene is a point, in the order of the book; a new scene simply becomes the next point. */
  /* a title is "kicker. name": the kicker (Дія сьома, Пролог, Інтерлюдія перед «Автобусом») goes small above the point, the name under it;
     a title that opens with «…» is all name */
  function cut(t){var i=t.indexOf(". ");return i>0&&t.charAt(0)!=="«"?i:-1;}
  function short(c){var t=c.title,i=cut(t),r=i>0?t.slice(i+2):t,m=r.match(/^«([^»]+)»$/);return m?m[1]:r;}
  function kicker(c){var i=cut(c.title);return i>0?c.title.slice(0,i):"";}
  function wrap(s,n,max){var w=s.split(" "),out=[],cur="";w.forEach(function(x){if((cur+" "+x).trim().length>n&&cur){out.push(cur);cur=x;}else cur=(cur+" "+x).trim();});if(cur)out.push(cur);
    if(out.length>max){out=out.slice(0,max-1).concat([out.slice(max-1).join(" ")]);var l=out[max-1];if(l.length>n+2){var cut=l.slice(0,n+1),sp=cut.lastIndexOf(" ");out[max-1]=(sp>n/2?cut.slice(0,sp):l.slice(0,n)).replace(/[\s,.;:]+$/,"")+"…";}}return out;}
  /* a long kicker breaks after its comma when both halves fit (Дія перша, / вона ж остання) */
  function kwrap(k){var i=k.indexOf(", ");return k.length>16&&i>0&&i<16&&k.length-i-2<=16?[k.slice(0,i+1),k.slice(i+2)]:wrap(k,16,2);}
  /* no label runs wider than its column (100 of the map's 360): a line that would is squeezed to fit, so it never reaches the next point or the edge */
  function fit(ch,l){return l.length*ch>100?' textLength="100" lengthAdjust="spacingAndGlyphs"':"";}
  function point(b,c,x,y,inf,lbl){
    var cls=inf.read?"pt rd":inf.fresh?"pt nu":"pt",st=inf.read?"прочитано":inf.fresh?"нове":"ще не прочитано";
    var h='<a href="#'+b.id+'/'+c.id+'" xlink:href="#'+b.id+'/'+c.id+'" aria-label="'+esc(c.title+" · "+st)+'" data-ch="'+esc(b.id+"/"+c.id)+'">';
    h+='<circle cx="'+x+'" cy="'+y+'" r="22" fill="transparent"/>';
    if(inf.next)h+='<circle class="pulse" cx="'+x+'" cy="'+y+'" r="12"/>';
    h+='<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="8"/>';
    if(inf.fresh&&!inf.read)h+='<text class="nw" x="'+x+'" y="'+(y-13)+'" text-anchor="middle">● нове</text>';
    if(lbl!==false){var k=kicker(c),ks=k?kwrap(k):[],ls=wrap(short(c),15,4-ks.length),cy=y+20;
      ks.forEach(function(l){h+='<text class="st" x="'+x+'" y="'+cy+'" text-anchor="middle"'+fit(6.6,l)+'>'+esc(l)+'</text>';cy+=11;});
      cy+=ks.length?1:4;
      ls.forEach(function(l){h+='<text class="lb" x="'+x+'" y="'+cy+'" text-anchor="middle"'+fit(6.4,l)+'>'+esc(l)+'</text>';cy+=13;});}
    return h+'</a>';
  }
  function godBike(x,y,s){return '<g transform="translate('+x+','+y+') scale('+s+')"><g class="sw" style="transform-origin:0px 0px;animation-duration:2.6s">'+F.god()+'</g></g>';}
  function map(book,info){
    css();
    var W=360,h="",y=0,prev=null,ended=!!book.krapka;
    h+='<text class="tt" x="180" y="30" text-anchor="middle">Мапа світу «Комедії»</text><text class="st" x="180" y="46" text-anchor="middle">торкнися точки, щоб читати</text>';
    y=56;
    book.branches.forEach(function(b,bi){
      if(b.id==="komediia"&&b.chapters.length>=3){
        /* the landscape of book one */
        var P=[[72,126],[180,96],[284,170]];
        h+='<g class="wave"><path class="ink" d="M250 78 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 M244 92 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 M252 106 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0" style="opacity:.55"/></g>';
        h+='<text class="pl" x="300" y="70" text-anchor="middle">море</text>';
        h+='<path d="M244 124 L352 120 L352 222 L244 222 Z" fill="#c9d3a1" stroke="#3b2a1a" stroke-width="1.2"/><path d="M240 124 L354 119" stroke="#3b2a1a" stroke-width="5" stroke-linecap="round"/>';
        h+='<g transform="translate(330,206) scale(.55)">'+F.vitryak()+'</g><text class="pl" x="292" y="236" text-anchor="middle">Рай · −7 м</text>';
        h+='<path class="pap2" d="M120 222 L172 94 Q180 86 188 94 L240 222 Z"/><path class="ink" d="M140 188 Q180 194 222 188 M152 160 Q180 166 208 160 M163 132 Q180 136 196 132" style="opacity:.7"/><text class="pl" x="180" y="238" text-anchor="middle">гора Ягодин</text>';
        for(var r=0;r<9;r++)h+='<ellipse cx="72" cy="'+(132+r*8)+'" rx="'+(52-r*5)+'" ry="'+(15-r*1.2)+'" fill="#7a2a1a" fill-opacity="'+(0.08+r*0.09).toFixed(2)+'" stroke="#3b2a1a" stroke-width="1"/>';
        h+='<text class="pl" x="72" y="238" text-anchor="middle">Пекло · 9 кіл</text>';
        h+='<path class="road" d="M72 126 Q118 60 180 96 Q236 120 284 170"/>';
        b.chapters.slice(0,3).forEach(function(c,i){h+=point(b,c,P[i][0],P[i][1],info(b,c),false);});
        h+='<text class="lb" x="72" y="104" text-anchor="middle">'+esc(short(b.chapters[0]))+'</text><text class="lb" x="180" y="76" text-anchor="middle">'+esc(short(b.chapters[1]))+'</text><text class="lb" x="284" y="150" text-anchor="middle">Рай</text>';
        prev=P[2];y=250;
        if(b.chapters.length===3)return;
      }
      /* a road */
      /* the book's heading sits on a strip of map paper, so a road that passes under it never runs through the letters */
      var sec=((b.kick||"")+" · "+b.title.split(", або ")[0]).toUpperCase(),head='<rect x="12" y="'+(y+6)+'" width="'+Math.round(sec.length*6.9+12)+'" height="17" rx="3" fill="#e9dcbc"/><text class="sec" x="18" y="'+(y+18)+'">'+esc(sec)+'</text>';
      var list=b.id==="komediia"?b.chapters.slice(3):b.chapters,xs=[64,180,296],y0=y+58,road="",pts=[];
      function slot(k){var row=Math.floor(k/3),col=k%3;if(row%2)col=2-col;return [xs[col],y0+row*92];}
      list.forEach(function(c,k){pts.push(slot(k));});
      var all=pts.slice(),end=slot(list.length);
      function seg(a,c2){
        if(Math.abs(a[1]-c2[1])<2)return " Q"+((a[0]+c2[0])/2)+" "+(a[1]-12)+" "+c2[0]+" "+c2[1];
        var s=a[0]>180?1:-1;if(Math.abs(a[0]-c2[0])>2)return " Q"+((a[0]+c2[0])/2)+" "+((a[1]+c2[1])/2+30)+" "+c2[0]+" "+c2[1];
        return " C"+(a[0]+s*58)+" "+a[1]+" "+(c2[0]+s*58)+" "+c2[1]+" "+c2[0]+" "+c2[1];
      }
      if(prev&&pts.length)road="M"+prev[0]+" "+prev[1]+seg(prev,pts[0]);else if(pts.length)road="M"+pts[0][0]+" "+pts[0][1];
      for(var k=1;k<pts.length;k++)road+=seg(pts[k-1],pts[k]);
      if(road)h+='<path class="road" d="'+road+'"/>';
      var last=pts.length?pts[pts.length-1]:prev;
      if(b.ongoing||ended&&bi===book.branches.length-1){
        if(last)h+='<path class="road fut" d="M'+last[0]+" "+last[1]+seg(last,end)+'"/>';
        if(ended&&bi===book.branches.length-1){
          h+='<circle cx="'+end[0]+'" cy="'+end[1]+'" r="9" class="dk"/><text class="pl" x="'+end[0]+'" y="'+(end[1]+28)+'" text-anchor="middle">Кінець</text>';
        }else{
          /* the sign stands on the next empty point, not above it, so it never reaches the book's heading */
          h+='<g class="tbc-sign"><path class="ink" d="M'+end[0]+' '+(end[1]+16)+' L'+end[0]+' '+(end[1]-4)+'"/><rect class="pap" x="'+(end[0]-34)+'" y="'+(end[1]-22)+'" width="68" height="18" rx="2"/>'+
            '<text class="pl" x="'+end[0]+'" y="'+(end[1]-9)+'" text-anchor="middle">Далі буде</text></g>';
          var gx=end[0]+(end[0]>180?-62:62);h+=godBike(gx,end[1]+14,.42);
        }
      }
      h+=head;
      list.forEach(function(c,k){h+=point(b,c,pts[k][0],pts[k][1],info(b,c));});
      prev=b.ongoing?end:last;
      y=y0+Math.max(1,Math.ceil((list.length+(b.ongoing||ended?1:0))/3))*92-30;
    });
    var H=y+30;
    return '<svg viewBox="0 0 '+W+' '+H+'" xmlns:xlink="http://www.w3.org/1999/xlink" role="navigation" aria-label="Мапа світу «Комедії»: кожна сцена — точка">'+h+'</svg>';
  }

  window.VV_VERTEP={stage:stage,map:map,scene:scene,plain:plain,css:css,sound:spec,who:who};
})();
