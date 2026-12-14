/* «Драже» — 100.7 FM: Чайковський і Бах, яких пропустили через мозок SOPHIE, а енергію позичили в Charli xcx.
   Ідея станції — хлопець, що грає мелодію з «Лускунчика» на флейті під гіперпоп. А друга половина — «мій мозок, тільки замість Чайка Бах»:
   пісні чергуються, одна на Чайковського, наступна на Баха.
   Нескінченна музика, яку браузер пише наживо. Це стилізація манер, а не переспів: жодної мелодії, слова, семпла чи голосу
   Charli xcx і SOPHIE тут немає — їхні пісні слухайте в них самих. Мелодії тут лише класичні, давно вільні: Чайковського і Баха.
   100.7 — сто відсотків цукру і ще сім нот гами зверху.

   Сітка одна на всю пісню: такт на шістнадцять кроків, 126–134 удари на хвилину. Кожна пісня бере одну тему й проводить її
   крізь три манери. Розділ — тема двічі або вісім тактів, «Лебедине озеро» має шість тактів, тож його розділ дванадцять.
     «Флейта» — момент з інстаграму: флейта грає тему сама, у другій половині до неї приєднується челеста на октаву вище.
                Барабанів немає. В останньому такті тема обривається на половині, а сирена піднімається вгору, у дроп;
     «Софі»   — серце станції, лабораторія продюсерки. Звук пластиковий і металевий: тему веде пружний пластиковий синтезатор,
                перші два такти чисто, щоб її впізнати, а далі мозок починає гратися — заїкає ноту тридцять другими, кидає її
                на октаву, вириває одну ноту з фрази. Під цим гупає настроєна 808-ма з довгим хвостом (нова глушить стару, як у справжньої),
                латексний бас стрибає між ударами й наприкінці такту з'їжджає на октаву вниз, метал клацає на третій долі,
                бульбашки лопаються між долями. Останні чотири кроки розділу — повна тиша, а тоді знову удар;
     «Чарлі»  — поп-енергія навколо того самого мозку: бочка на кожну долю, оплески на два й чотири, хай-гет вісімками,
                суперпила б'є акорди між нотами теми, флейта грає тему чисто, а челеста подвоює її у другій половині.
                Кожен четвертий такт закінчується ревом мотора, що набирає оберти, — vroom.
   Форма: пісня з трьох-чотирьох розділів, найчастіше Флейта → Софі → Чарлі → Софі. Мозок SOPHIE звучить у кожній пісні двічі.
   Режим «мій мозок»: пісні чергуються — Чайковський («Танець Феї Драже», «Лебедине озеро»), тоді Бах (Прелюдія до мажор, Інвенція № 1,
   Токата ре мінор, Маленька фуга соль мінор, «Бадінері»). Ноти тем не змінюються, змінюється тільки те, як їх грають.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою. Ноти класиків лишаються як є, а все, що додаємо ми, —
   акорди, бас — перевіряє їх і поступається.

   VV_DRAZHE.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать:
   drums, bass, keys, lead, cel), who (0 — почати з Чайковського, 1 — з Баха). */
(function(){
  "use strict";
  if(window.VV_DRAZHE)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Флейта","Софі","Чарлі"],WHO=["Чайковський","Бах"];
  var Q={M:[0,4,7],m:[0,3,7],D:[0,4,7,10]};
  /* the themes, note for note: a bar is {n: [step, midi, length in steps], b: [step, bass], c: [step, root pitch class, chord]}.
     The chords are only what our own parts may build on; the notes of the theme are never touched */
  function prelude(){            /* Bach's Prelude in C: each bar one chord, broken the same way twice */
    var A=[[60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],[60,64,67,72,76],[60,64,69,76,81],[60,62,66,69,74],[59,62,67,74,79],[59,60,64,67,72]],
        C=[[0,"M"],[2,"m"],[7,"D"],[0,"M"],[9,"m"],[2,"D"],[7,"M"],[0,"M"]],B=[36,36,35,36,36,36,35,40],I=[0,1,2,3,4,2,3,4];
    return A.map(function(a,k){var n=[],i;for(i=0;i<16;i++)n.push([i,a[I[i%8]],1]);return {n:n,b:[[0,B[k]]],c:[[0,C[k][0],C[k][1]]]};});
  }
  function shift(bars,d){return bars.map(function(x){return {n:x.n.map(function(e){return [e[0],e[1]+d,e[2]];}),b:x.b,c:x.c};});}
  var FUGA=[{n:[[0,79,4],[4,86,4],[8,82,6],[14,81,2]],b:[[0,43]],c:[[0,7,"m"]]},
            {n:[[0,79,2],[2,82,2],[4,81,2],[6,79,2],[8,78,2],[10,81,2],[12,74,4]],b:[[0,43],[8,38]],c:[[0,7,"m"],[8,2,"D"]]}];
  var FUGA2=shift(FUGA,-5);FUGA2[0].b=[[0,38]];FUGA2[0].c=[[0,2,"m"]];FUGA2[1].b=[[0,38],[8,33]];FUGA2[1].c=[[0,2,"m"],[8,9,"D"]];   /* the answer, a fifth up and an octave down */
  var TOCC=[{n:[[0,81,1],[1,79,1],[2,81,6],[8,79,1],[9,77,1],[10,76,1],[11,74,1],[12,73,4]],b:[[0,38],[12,33]],c:[[0,2,"m"],[12,9,"D"]]},
            {n:[[0,74,12]],b:[[0,38]],c:[[0,2,"m"]]}];
  var THEMES=[
    {who:0,name:"«Танець Феї Драже»",ton:64,key:"мі мінор",bars:[
      {n:[[0,79,2],[2,76,2],[4,79,2],[6,78,2],[8,75,2],[10,76,2],[12,77,1],[13,77,1],[14,77,2]],b:[[0,40],[8,35]],c:[[0,4,"m"],[8,11,"D"]]},
      {n:[[0,76,1],[1,76,1],[2,76,2],[4,75,1],[5,75,1],[6,75,2],[8,71,1],[9,76,1],[10,72,1],[11,76,1],[12,71,1],[13,64,1],[14,62,1],[15,60,1]],b:[[0,35],[8,40]],c:[[0,11,"D"],[8,4,"m"]]},
      {n:[[0,79,2],[2,76,2],[4,79,2],[6,78,2],[8,84,2],[10,83,2],[12,79,1],[13,79,1],[14,79,2]],b:[[0,40],[8,33]],c:[[0,4,"m"],[8,9,"m"]]},
      {n:[[0,78,1],[1,78,1],[2,78,2],[4,76,1],[5,76,1],[6,76,2],[8,75,1],[9,78,1],[10,76,1],[11,78,1],[12,75,1],[13,71,1],[14,69,1],[15,67,1]],b:[[0,35],[8,35]],c:[[0,11,"D"]]}]},
    {who:0,name:"«Лебедине озеро»",ton:71,key:"сі мінор",bars:[
      {n:[[0,78,8],[8,71,2],[10,73,2],[12,74,2],[14,76,2]],b:[[0,35]],c:[[0,11,"m"]]},
      {n:[[0,78,12],[12,74,4]],b:[[0,35]],c:[[0,11,"m"]]},
      {n:[[0,78,12],[12,74,4]],b:[[0,35]],c:[[0,11,"m"]]},
      {n:[[0,78,12],[12,71,4]],b:[[0,35]],c:[[0,11,"m"]]},
      {n:[[0,74,4],[4,71,4],[8,67,4],[12,74,4]],b:[[0,31]],c:[[0,7,"M"]]},
      {n:[[0,71,16]],b:[[0,35]],c:[[0,11,"m"]]}]},
    {who:1,name:"Прелюдія до мажор",ton:60,key:"до мажор",bars:shift(prelude(),12)},
    {who:1,name:"Інвенція № 1",ton:60,key:"до мажор",bars:shift([
      {n:[[1,60,1],[2,62,1],[3,64,1],[4,65,1],[5,62,1],[6,64,1],[7,60,1],[8,67,2],[10,72,2],[12,71,2],[14,72,2]],b:[[0,36],[8,43]],c:[[0,0,"M"]]},
      {n:[[0,74,1],[1,67,1],[2,69,1],[3,71,1],[4,72,1],[5,69,1],[6,71,1],[7,67,1],[8,74,2],[10,79,2],[12,77,2],[14,79,2]],b:[[0,43]],c:[[0,7,"M"],[8,7,"D"]]}],12)},
    {who:1,name:"Токата ре мінор",ton:62,key:"ре мінор",bars:TOCC.concat(shift(TOCC,-12))},
    {who:1,name:"Маленька фуга соль мінор",ton:67,key:"соль мінор",bars:FUGA.concat(FUGA2)},
    {who:1,name:"«Бадінері»",ton:71,key:"сі мінор",bars:[
      {n:[[0,83,2],[2,86,1],[3,83,1],[4,78,2],[6,83,1],[7,78,1],[8,74,2],[10,78,1],[11,74,1],[12,71,4]],b:[[0,47],[8,42],[12,47]],c:[[0,11,"m"]]},
      {n:[[0,66,1],[1,71,1],[2,74,1],[3,71,1],[4,73,1],[5,71,1],[6,73,1],[7,71,1],[8,70,1],[9,73,1],[10,76,1],[11,73,1],[12,74,2],[14,71,2]],b:[[0,47],[8,42],[12,47]],c:[[0,11,"m"],[8,6,"D"],[12,11,"m"]]}]}
  ];
  var FORMS=[[0,1,2,1],[0,1,2,1],[0,1,2],[0,2,1,2],[1,0,2,1]];
  var STABS=[[2,6,10,14],[3,6,11,14],[2,7,10,15]],KICK8=[[0,6,10],[0,3,8,11],[0,7,10]],LATEX=[[2,4,12,14],[3,5,13,14],[2,6,12,15]];

  window.VV_DRAZHE={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a hard glossy compressor and a short bright plate ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain();
    comp.threshold.value=-15;comp.knee.value=10;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.16;
    var len=Math.floor(ctx.sampleRate*1.5),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3.2)*(i<ctx.sampleRate*.005?i/(ctx.sampleRate*.005):1);}
    rev.buffer=ir;bus.gain.value=.3;dry.gain.value=.88;wet.gain.value=.17;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    pump.connect(bus);
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024);for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*3)/Math.tanh(3);}
    var live=[];
    /* every node a note makes is written down with the moment its last sound ends, and unplugged after that.
       Safari keeps a played note's filters and gains in the graph until someone unplugs them: half an hour of
       notes left plugged in made the station stutter and then fall silent on an iPad */
    var made=null,bins=[];
    function A(k){var n=ctx["create"+k]();if(made)made.push(n);return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}
    /* a place in the stereo field is a fixed door into the room, opened once: a new panner per note piles up on an iPad */
    var doors=[];
    function pan(dest,p){if(!ctx.createStereoPanner)return dest;p=Math.round(p*10)/10;
      for(var i=0;i<doors.length;i++)if(doors[i].d===dest&&doors[i].p===p)return doors[i].n;
      var s=ctx.createStereoPanner();s.pan.value=p;s.connect(dest);doors.push({d:dest,p:p,n:s});return s;}
    function pan1(dest,p){if(!ctx.createStereoPanner)return dest;var s=A("StereoPanner");s.pan.value=p;s.connect(dest);return s;}

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      var L=null;if(log){L={k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,pos:step%16,ton:ph.th.ton,who:ph.th.who};log.push(L);}
      var r={m:m,t:t,e:t+dur,L:L};ring.push(r);if(ring.length>300)ring=ring.filter(function(q){return q.e>t-2;});return r;
    }
    function semi(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function heardAt(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m!==m&&Math.min(r.e,t+d)-Math.max(r.t,t)>.01&&semi(m,r.m))return true;}return false;}

    /* ---- the beat ---- */
    function duck(t,depth,l){
      if(ctx.createConstantSource){var q=A("ConstantSource");q.offset.value=0;q.offset.setValueAtTime(-depth,t);q.offset.linearRampToValueAtTime(0,t+l);
        q.connect(pump.gain);q.start(t);q.stop(t+l+.02);live.push({n:q,end:t+l+.02});}}
    function kick(t,v){                     /* Charli's floor: short, hard, and the chords bow to it */
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper"),dd=D("drums");ws.curve=curve;o.type="sine";
      o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(48,t+.09);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.28);
      o.connect(g);g.connect(ws);ws.connect(dd);o.start(t);o.stop(t+.3);live.push({n:o,end:t+.3});N(t,.012,"highpass",3500,.7,v*.25,dd);duck(t,.5,E*2.4);}
    var boomLast=null;
    function boom(t,m,v){                   /* SOPHIE's 808: tuned to the bass, a long distorted tail, and each new one chokes the last */
      var f=mtof(m),o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),tail=E*9,end=t+tail+.05;ws.curve=curve;lp.type="lowpass";lp.frequency.value=900;o.type="sine";
      o.frequency.setValueAtTime(f*4,t);o.frequency.exponentialRampToValueAtTime(f,t+.045);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.setValueAtTime(v*.8,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+tail);
      o.connect(g);g.connect(ws);ws.connect(lp);lp.connect(D("bass"));o.start(t);o.stop(end);
      if(boomLast&&boomLast.r.e>t){try{boomLast.o.stop(t+.01);}catch(e){}boomLast.r.e=t;if(boomLast.r.L)boomLast.r.L.d=t-boomLast.r.t;}
      live.push({n:o,end:end});N(t,.01,"highpass",4000,.7,v*.3,D("drums"));duck(t,.35,E*2);
      boomLast={o:o,r:note("808",t,m,tail)};}
    function clank(t,v){                    /* metal: two square waves at an unfriendly ratio and a hiss, gone in a blink */
      var g=A("Gain"),bp=A("BiquadFilter"),dd=D("drums");bp.type="bandpass";bp.frequency.value=3200;bp.Q.value=.9;
      O("square",587,t,t+.16,bp);O("square",845,t,t+.16,bp);pluck(g,t,v,.14);bp.connect(g);g.connect(pan(dd,.1));N(t,.06,"highpass",5200,.7,v*.7,dd);N(t,.12,"bandpass",1800,1.2,v*.5,dd);}
    function bubble(t,v){                   /* a pop: a sine that rushes up and bursts */
      var g=A("Gain"),o=O("sine",280,t,t+.08,g);o.frequency.setValueAtTime(280+rnd()*200,t);o.frequency.exponentialRampToValueAtTime(1600+rnd()*900,t+.05);
      pluck(g,t,v,.07);g.connect(pan(D("drums"),(rnd()-.5)*1.6));}
    function clap(t,v){var dd=D("drums");N(t,.02,"bandpass",1300,.9,v*.8,dd);N(t+.011,.02,"bandpass",1250,.9,v*.8,dd);N(t+.022,.16,"bandpass",1200,.8,v,dd);}
    function hat(t,v,open){N(t,open?.16:.026,"highpass",9000,.7,v,D("drums"));}
    function crash(t,v){N(t,1.3,"highpass",5600,.5,v,D("drums"),.006);}
    function sweep(t,l,f0,f1,v,engine){     /* the siren into the drop, or the engine that revs: one voice climbing, never a held note */
      var o=A("Oscillator"),g=A("Gain"),lp=A("BiquadFilter"),lf=A("Oscillator"),lg=A("Gain"),end=t+l+.05;
      o.type=engine?"sawtooth":"triangle";o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l);
      lf.frequency.setValueAtTime(engine?18:6,t);lf.frequency.linearRampToValueAtTime(engine?44:9,t+l);lg.gain.value=engine?f0*.5:f0*.03;lf.connect(lg);lg.connect(o.frequency);
      lp.type="lowpass";lp.frequency.setValueAtTime(engine?260:1200,t);lp.frequency.exponentialRampToValueAtTime(engine?5200:7000,t+l);lp.Q.value=engine?4:1;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+l*.9);g.gain.linearRampToValueAtTime(.0001,t+l+.02);
      if(engine){var ws=A("WaveShaper");ws.curve=curve;o.connect(ws);ws.connect(lp);}else o.connect(lp);
      lp.connect(g);g.connect(D("drums"));o.start(t);o.stop(end);lf.start(t);lf.stop(end);live.push({n:o,end:end},{n:lf,end:end});}

    /* ---- what plays the notes ---- */
    function flute(t,m,dur,v){              /* a flute: a near-sine, a chiff of breath at the start, breath under the note, vibrato once it settles */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.2,o=O("sine",f,t,end,lp),h=A("Gain"),o2;lp.type="lowpass";lp.frequency.value=Math.min(9000,f*5);
      h.gain.value=.12;h.connect(lp);o2=O("triangle",f*2,t,end,h);
      N(t,.05,"bandpass",Math.min(8000,f*3),1.5,v*.35,D("lead"),.006);if(dur>.2)N(t,dur,"bandpass",Math.min(9000,f*2),3,v*.06,D("lead"),.05);
      if(dur>.3){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=5.4;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+.18);vg.gain.linearRampToValueAtTime(f*.006,t+Math.min(dur,.7));
        vb.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      env(g,t,.014,v,dur*.88,.09);lp.connect(g);g.connect(pan(D("lead"),-.08));note("flute",t,m,dur);}
    var CEL=[[1,1,1.3],[2,.22,.45],[3,.06,.2],[4.01,.05,.12]];
    function celesta(t,m,dur,v){            /* the celesta: struck steel plates in a wooden box, sweet and short */
      var f=mtof(m),g=A("Gain");g.gain.value=v;g.connect(pan(D("cel"),.22));
      CEL.forEach(function(p){var gg=A("Gain"),dec=Math.min(p[2],dur+.6),end=t+dec+.05;pluck(gg,t,p[1],dec);O("sine",f*p[0],t,end,gg);gg.connect(g);});
      N(t,.012,"highpass",6000,.7,v*.3,D("cel"));note("cel",t,m,dur);}
    var side=1;
    function plastic(t,m,dur,v){            /* SOPHIE's lead: plastic that snaps into pitch, a resonant filter that squeaks shut */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.12,o=O("square",f,t,end,lp),o2=O("sine",f*2,t,end,lp),mo=A("Oscillator"),mg=A("Gain");
      lp.type="lowpass";lp.Q.value=7;lp.frequency.setValueAtTime(Math.min(8000,f*9),t);lp.frequency.exponentialRampToValueAtTime(Math.max(700,f*1.4),t+Math.max(.09,dur*.7));
      o.frequency.setValueAtTime(f*2,t);o.frequency.exponentialRampToValueAtTime(f,t+.022);
      mo.frequency.value=f;mg.gain.setValueAtTime(f*2.5,t);mg.gain.exponentialRampToValueAtTime(f*.02,t+.09);mo.connect(mg);mg.connect(o2.frequency);mo.start(t);mo.stop(end);live.push({n:mo,end:end});
      pluck(g,t,v,dur+.06);lp.connect(g);side=-side;g.connect(pan(D("lead"),side*.3));note("plastic",t,m,dur);}
    function latex(t,m,dur,v,drop){         /* the rubber bass: a square through a filter that snaps shut; the last one of a bar sags an octave */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.08,o=O("square",f,t,end,lp);lp.type="lowpass";lp.Q.value=9;
      lp.frequency.setValueAtTime(1900,t);lp.frequency.exponentialRampToValueAtTime(Math.max(140,f*1.6),t+.12);
      if(drop){o.frequency.setValueAtTime(f,t+dur*.35);o.frequency.exponentialRampToValueAtTime(f/2,t+dur);}
      pluck(g,t,v,dur+.05);lp.connect(g);g.connect(D("bass"));note("latex",t,m,dur);}
    function sub(t,m,dur,v){
      var f=mtof(m),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),end=t+dur+.1;ws.curve=curve;lp.type="lowpass";lp.frequency.value=480;
      O("sine",f,t,end,g);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+dur*.75);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.08);
      g.connect(ws);ws.connect(lp);lp.connect(P("bass"));note("bass",t,m,dur);}
    function supersaw(t,ms,dur,v){          /* the pop chord: seven saws, bright for an instant */
      var g=A("Gain"),lp=A("BiquadFilter"),hp=A("BiquadFilter"),end=t+dur+.12;lp.type="lowpass";lp.Q.value=.7;hp.type="highpass";hp.frequency.value=260;
      lp.frequency.setValueAtTime(7500,t);lp.frequency.exponentialRampToValueAtTime(2000,t+Math.max(.12,dur));pluck(g,t,v,dur+.1);
      var pl=pan1(lp,-.4),pr=pan1(lp,.4);
      ms.forEach(function(m){var f=mtof(m);[-18,-10,-4,0,4,10,18].forEach(function(ct,j){O("sawtooth",f,t,end,j%2?pl:pr,ct);});note("stab",t,m,dur);});
      lp.connect(hp);hp.connect(g);g.connect(P("keys"));}

    /* ---- the song ---- */
    var queue=[],who=opts.who!=null?(opts.who|0)%2:(rnd()<.5?0:1),lastTheme=-1;
    function compose(start){
      var cand=[],i;for(i=0;i<THEMES.length;i++)if(THEMES[i].who===who&&i!==lastTheme)cand.push(i);
      var ti=pick(cand);lastTheme=ti;who=1-who;                                             /* Чайковський, then Бах, then Чайковський: the brain alternates */
      var th=THEMES[ti],n=th.bars.length,l=n>=8?n:8%n===0?8:n*2,bpm=opts.bpm||126+Math.floor(rnd()*9);
      var form=start===0?[0,1,2,1]:start===1?[1,2,0,1]:start===2?[2,1,0,1]:pick(FORMS);
      for(i=0;i<form.length;i++)queue.push({sec:form[i],th:th,len:l,bpm:bpm,stab:pick(STABS),k8:pick(KICK8),lx:pick(LATEX)});
    }
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,plan=[],bassL=[],chords=[];
    if(!queue.length)compose();
    var E=60/ph.bpm/4,next=ctx.currentTime+.12;
    function hum(){return (rnd()-.5)*.006;}

    /* a bar is planned when it starts, so every part we add knows each note of the theme before it sounds */
    function lay(){
      var tb=ph.th.bars[bar%ph.th.bars.length],S=ph.sec,lastBar=bar===ph.len-1,half=bar>=ph.len/2,i,e,ev;
      plan=[];bassL=tb.b.map(function(x,j){return {p:x[0],m:x[1],d:(j<tb.b.length-1?tb.b[j+1][0]:16)-x[0]};});chords=tb.c;
      for(i=0;i<tb.n.length;i++){e=tb.n[i];ev={p:e[0],m:e[1],d:e[2]};
        if(S===0){if(lastBar){if(ev.p>=8)continue;ev.d=Math.min(ev.d,12-ev.p);}
          plan.push({p:ev.p,m:ev.m,d:ev.d,kind:"flute"});
          if(half)plan.push({p:ev.p,m:ev.m+12<=98?ev.m+12:ev.m,d:ev.d,kind:"cel"});}
        else if(S===1){if(lastBar&&ev.p>=12)continue;if(lastBar)ev.d=Math.min(ev.d,12-ev.p);
          var lab=bar>=2;                                                                         /* two clean bars to recognise the tune, then the brain plays */
          if(lab&&i>0&&rnd()<.1)continue;                                                         /* a note pulled out of the phrase */
          var m=ev.m;if(lab&&i>0&&rnd()<.2){var up=m+12<=96&&(m<76||rnd()<.3);m=up?m+12:m-12>=62?m-12:m;}
          if(lab&&ev.d>=2&&rnd()<.28){for(var s=0;s<ev.d;s+=.5)plan.push({p:ev.p+s,m:m,d:.42,kind:"plastic"});}   /* the stutter: thirty-second notes */
          else plan.push({p:ev.p,m:m,d:ev.d,kind:"plastic"});}
        else{plan.push({p:ev.p,m:ev.m,d:ev.d,kind:"flute"});
          if(half)plan.push({p:ev.p,m:ev.m+12<=98?ev.m+12:ev.m,d:ev.d,kind:"cel"});}
      }
    }
    function free(m,s0,s1,t,d){
      var i,e;for(i=0;i<plan.length;i++){e=plan[i];if(e.p<s1&&e.p+e.d>s0&&semi(m,e.m))return false;}
      for(i=0;i<bassL.length;i++){e=bassL[i];if(e.p<s1&&e.p+e.d>s0&&semi(m,e.m))return false;}
      return !heardAt(m,t,d);
    }
    function chordAt(pos){var x=chords[0];for(var i=0;i<chords.length;i++)if(chords[i][0]<=pos)x=chords[i];return x;}
    function bassAt(pos){var x=bassL[0];for(var i=0;i<bassL.length;i++)if(bassL[i].p<=pos)x=bassL[i];return x;}

    function tick(t){
      var pos=step%16,S=ph.sec,lastBar=bar===ph.len-1,half=bar>=ph.len/2,i,e,bs;
      if(pos===0)lay();
      for(i=0;i<plan.length;i++){e=plan[i];if(e.p<pos||e.p>=pos+1)continue;
        var tt=t+(e.p-pos)*E+hum(),dd=E*e.d*.94;
        if(e.kind==="flute")flute(tt,e.m,dd,S===0?.17:.15);
        else if(e.kind==="cel")celesta(tt,e.m,dd,S===0?.075:.07);
        else plastic(tt,e.m,dd,e.d<1?.11:.13);}
      if(S===0){
        /* «Флейта»: the breakdown, just the tune; a soft floor in the second half, and the siren into the drop */
        if(half&&!lastBar){bs=bassL.filter(function(x){return x.p===pos;})[0];if(bs)sub(t,bs.m+12,E*bs.d*.95,.07);}
        if(lastBar&&pos===8)sweep(t,E*8,240,1900,.05,false);
      }else if(S===1){
        /* «Софі»: the lab */
        var cut=lastBar&&pos>=12;                                                                 /* the last four steps: nothing at all */
        if(!cut){
          bs=bassL.filter(function(x){return x.p===pos;})[0];
          if(bs||(ph.k8.indexOf(pos)>=0&&pos!==0))boom(t,(bs||bassAt(pos)).m,.5);
          else if(ph.lx.indexOf(pos)>=0){var lb=bassAt(pos),lastLx=pos===ph.lx[ph.lx.length-1];latex(t+hum(),lb.m+12,E*(lastLx?2:1.2),.12,lastLx);}
          if(pos===8)clank(t,.24);
          if(pos%2===0&&pos!==8)hat(t+hum(),pos%4===0?.05:.03);
          if(pos%4!==0&&rnd()<.16)bubble(t+hum(),.05);
          if(bar===0&&pos===0)crash(t,.12);
        }
      }else{
        /* «Чарлі»: the pop floor around the same brain */
        if(pos%4===0)kick(t,.55);
        if(pos===4||pos===12)clap(t+hum(),.3);
        if(pos%2===0)hat(t+hum(),pos%4===2?.12:.06,pos%4===2&&half);
        if((bar===0||bar===ph.len/2)&&pos===0)crash(t,.15);
        bs=bassL.filter(function(x){return x.p===pos;})[0];
        if(bs)sub(t,bs.m,E*Math.min(bs.d,8)*.9,.2);
        else if((pos===6||pos===14)&&bassAt(pos).p+bassAt(pos).d>pos+1)sub(t,bassAt(pos).m+12,E*1.6,.12);   /* the octave bounce */
        var vroom=bar%4===3||lastBar;
        if(ph.stab.indexOf(pos)>=0&&!(vroom&&pos>=8)){                                                /* chords between the notes of the tune, and only where they rub with nothing */
          var ch=chordAt(pos),ms=[],m0,lo=half?64:60;
          Q[ch[2]].forEach(function(iv){m0=(ch[1]+iv)%12;while(m0<lo)m0+=12;if(free(m0,pos,pos+1.6,t,E*1.6))ms.push(m0);});
          if(ms.length>=2)supersaw(t+hum(),ms,E*1.4,half?.1:.085);}
        if(vroom&&pos===8)sweep(t,E*8,48,190,.06,true);                                               /* vroom */
      }
      step++;
      if(step%16===0){bar++;if(bar===ph.len){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/4;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next;made=[];tick(next);
          for(var i=l0;i<live.length;i++)if(live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(q){return q.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(q){try{q.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:WHO[ph.th.who]+", "+ph.th.name,bar:bar+1,tonic:ph.th.ton,form:SECTIONS[ph.sec],bpm:ph.bpm,chord:ph.th.key};}
    };
  }};
})();
