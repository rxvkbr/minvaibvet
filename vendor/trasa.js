/* «Траса» — 107.7 FM, у дусі хейтспіч × Жадан і Собаки: рожева піксельна траса, кермо в пухнастому чохлі.
   Нескінченна дорожня музика, яку браузер пише наживо за правилами теорії.
   Це стилізація жанрів, а не переспів: жодної мелодії, слова, семпла чи голосу артистів тут немає —
   їхні пісні слухайте в них самих.

   Сітка одна на всю пісню: такт на шістнадцять кроків, 86–94 удари на хвилину. Три манери, розділ на вісім тактів:
     «Собаки»   — ска-панк удвічі швидше: кожен такт сітки — два швидкі такти. Бочка на раз і три, малий барабан на два й чотири,
                  гітара б'є акорд лише на слабку вісімку (скенк), бас ходить вісімками по тонах акорду.
                  Мінор з гармонічною домінантою (мажорна V), часом андалузький спуск i–VII–VI–V.
                  Перші два такти кожної четвірки співає труба, наступні два відповідає секція мідних уколами;
                  на повторі труба впізнає свою фразу;
     «хейтспіч» — біт на півкроку: бочка з відтяжкою, малий на два й чотири, тарілка вісімками з легким свінгом,
                  довгий бас ковзає з ноти на ноту, темний пад, а над ним коротка петля електропіаніно,
                  яка повторюється щотакту й переставляє ноти так, щоб лягти на новий акорд. Часом фригійський ♭II;
     «8-біт»    — гра на трасі: паралельний мажор, квадратні хвилі. Арпеджіо шістнадцятими по тонах акорду,
                  трикутний бас стрибає на октаву, шумовий барабан, мелодія вісімками з вібрато,
                  а в останньому такті розділу — підйом угору, як перед новим рівнем.
   Форма: пісня з трьох-чотирьох розділів, далі нова пісня в спорідненій тональності (на тон вище, на кварту, на квінту).
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою.

   VV_TRASA.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать:
   drums, bass, keys, pad, lead). */
(function(){
  "use strict";
  if(window.VV_TRASA)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Собаки","хейтспіч","8-біт"];
  var KEYS=[45,47,48,49,50,52,53,54,55];           /* minor tonics; the game section lives a minor third above, in the relative major */
  var PC=["до","до-дієз","ре","мі-бемоль","мі","фа","фа-дієз","соль","соль-дієз","ля","сі-бемоль","сі"],
      PCM=["до","ре-бемоль","ре","мі-бемоль","мі","фа","фа-дієз","соль","ля-бемоль","ля","сі-бемоль","сі"];
  /* v — the chord above its root; s — what a tune may sing over it (no two of them a semitone apart); t — where a long note may rest */
  var Q={
    M:{v:[4,7,12,16],s:[0,2,4,7,9],t:[0,4,7]},
    M7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    m:{v:[3,7,12,15],s:[0,3,5,7,10],t:[0,3,7]},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    D:{v:[4,7,12,16],s:[0,4,7,10],t:[0,4,7]}
  };
  var SUF={M:"",M7:"Δ",m:"m",m7:"m⁷",D:""};
  /* rounds, one bar a chord: [semitones above the minor tonic, quality, name] */
  var SKA=[[[0,"m","i"],[10,"M","VII"],[8,"M","VI"],[7,"D","V"]],[[0,"m","i"],[5,"m","iv"],[7,"D","V"],[0,"m","i"]],[[0,"m","i"],[8,"M","VI"],[3,"M","III"],[10,"M","VII"]],
           [[0,"m","i"],[3,"M","III"],[5,"m","iv"],[7,"D","V"]],[[5,"m","iv"],[0,"m","i"],[7,"D","V"],[0,"m","i"]]];
  var HIP=[[[0,"m7","i"],[0,"m7","i"],[8,"M7","VI"],[7,"m","v"]],[[0,"m","i"],[8,"M7","VI"],[5,"m7","iv"],[7,"m","v"]],[[0,"m7","i"],[10,"M","VII"],[8,"M7","VI"],[8,"M7","VI"]],
           [[0,"m","i"],[1,"M","♭II"],[0,"m","i"],[1,"M","♭II"]],[[0,"m7","i"],[5,"m7","iv"],[1,"M7","♭II"],[7,"m","v"]]];
  var CHIP=[[[3,"M","I"],[10,"M","V"],[0,"m","vi"],[8,"M","IV"]],[[8,"M","IV"],[10,"M","V"],[3,"M","I"],[3,"M","I"]],[[3,"M","I"],[8,"M","IV"],[5,"m","ii"],[10,"M","V"]],
            [[0,"m","vi"],[8,"M","IV"],[3,"M","I"],[10,"M","V"]],[[3,"M","I"],[7,"m","iii"],[8,"M","IV"],[10,"M","V"]]];
  var FORMS=[["S","H","C"],["S","S","H","C"],["S","H","S","C"],["S","C","H","S"]],SEC={S:0,H:1,C:2};
  /* where things fall on the sixteen steps of a bar */
  var SKANK=[[2,6,10,14],[2,6,10,14],[2,3,6,10,11,14]],                                    /* the guitar on the off-beat of the fast bar */
      STABS=[[2,6,8,14],[0,3,6,10],[2,5,10,13],[0,6,8,14]],                                /* the brass section answers */
      WALKS=[["b","b","five","b","b","third","five","oct"],["b","five","oct","five","b","five","third","five"],["b","b","third","five","oct","five","third","b"]],
      HKICK=[[0,10],[0,7,10],[0,3,10],[0,6,9,11]],                                         /* the half-step bass drum */
      LOOPS=[[0,3,6,10],[0,6,8,11],[0,4,7,10,14],[2,6,10,12]],                             /* the electric piano's loop */
      CHIPK=[[0,8],[0,6,8],[0,8,11],[0,3,8]];

  window.VV_TRASA={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the car: a firm compressor and a short, boxy room ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain();
    comp.threshold.value=-15;comp.knee.value=10;comp.ratio.value=3.5;comp.attack.value=.006;comp.release.value=.16;
    var len=Math.floor(ctx.sampleRate*1.1),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3.6)*(i<ctx.sampleRate*.004?i/(ctx.sampleRate*.004):1);}
    rev.buffer=ir;bus.gain.value=.3;dry.gain.value=.9;wet.gain.value=.12;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    pump.connect(bus);                                                             /* the sustained voices go through here and bow to the bass drum */
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024);for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*2.4)/Math.tanh(2.4);}
    var fuzz=new Float32Array(1024);for(k=0;k<1024;k++){x=k/511.5-1;fuzz[k]=Math.tanh(x*6)/Math.tanh(6);}   /* the guitar's overdrive */
    /* a narrow pulse (a quarter of the cycle) for the game section: the sound of an old console */
    var pulse=null;try{var re=new Float32Array(32),im=new Float32Array(32);for(k=1;k<32;k++)im[k]=2*Math.sin(Math.PI*k*.25)/(Math.PI*k);pulse=ctx.createPeriodicWave(re,im);}catch(e){pulse=null;}
    var live=[];
    /* every node a note makes is written down with the moment its last sound ends, and unplugged after that.
       Safari keeps a played note's filters and gains in the graph until someone unplugs them: on an iPad
       half an hour or so of notes left plugged in makes a station stutter and then fall silent (Dec 14, 100.7) */
    var made=null,bins=[];
    function A(k){var n=ctx["create"+k]();if(made)made.push(n);return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");if(type==="pulse"){if(pulse&&o.setPeriodicWave)o.setPeriodicWave(pulse);else o.type="square";}else o.type=type;
      o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      if(log)log.push({k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,ton:ph.ton});
      ring.push({m:m,t:t,e:t+dur});if(ring.length>260)ring=ring.filter(function(r){return r.e>t-1.5;});
    }

    /* ---- the beat ---- */
    /* the pump is written on a short-lived source that adds to the pump's gain, never on the gain itself:
       WebKit keeps every point ever scheduled on a param, and an hour of bass drums would make an iPad stutter */
    function duck(t,depth,len){
      if(ctx.createConstantSource){var k=A("ConstantSource");k.offset.value=0;k.offset.setValueAtTime(-depth,t);k.offset.linearRampToValueAtTime(0,t+len);
        k.connect(pump.gain);k.start(t);k.stop(t+len+.02);live.push({n:k,end:t+len+.02});}}
    function kick(t,v,deep){
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper");ws.curve=curve;o.type="sine";
      o.frequency.setValueAtTime(deep?140:180,t);o.frequency.exponentialRampToValueAtTime(deep?40:52,t+(deep?.16:.09));g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+(deep?.42:.2));
      o.connect(g);g.connect(ws);ws.connect(D("drums"));o.start(t);o.stop(t+.45);live.push({n:o,end:t+.45});N(t,.012,"highpass",2800,.7,v*.22,D("drums"));
      duck(t,deep?.55:.4,E*(deep?3:1.6));}
    function snare(t,v,fat){N(t,fat?.2:.12,"bandpass",fat?1700:2300,.8,v,D("drums"));var g=A("Gain");pluck(g,t,v*.55,.08);O("triangle",fat?180:210,t,t+.09,g);g.connect(D("drums"));}
    function rim(t,v){N(t,.03,"bandpass",3200,6,v,D("drums"));}
    function hat(t,v){N(t,.028,"highpass",8400,.7,v,D("drums"));}
    function ohat(t,v){N(t,.14,"highpass",7200,.6,v,D("drums"),.004);}
    function crash(t,v){N(t,1.2,"highpass",5200,.5,v,D("drums"),.006);}
    function chipDrum(t,kind,v){            /* the console's noise channel: short, bright, a little crushed */
      if(kind==="k"){var o=A("Oscillator"),g=A("Gain");o.type="triangle";o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(48,t+.08);pluck(g,t,v,.12);
        o.connect(g);g.connect(D("drums"));o.start(t);o.stop(t+.14);live.push({n:o,end:t+.14});duck(t,.3,E*1.2);}
      else if(kind==="s")N(t,.11,"bandpass",1500,.5,v,D("drums"));
      else N(t,.02,"highpass",6000,.5,v,D("drums"));}

    /* ---- what plays the notes ---- */
    function skank(t,ms,v){                 /* an overdriven guitar chord, cut short: the off-beat */
      var g=A("Gain"),ws=A("WaveShaper"),hp=A("BiquadFilter"),lp=A("BiquadFilter"),pre=A("Gain");ws.curve=fuzz;pre.gain.value=.5;
      hp.type="highpass";hp.frequency.value=380;lp.type="lowpass";lp.frequency.value=3400;pluck(g,t,v,.11);
      ms.forEach(function(m,i){O("sawtooth",mtof(m),t+i*.004,t+.14,pre,i%2?5:-5);note("skank",t,m,.1);});
      pre.connect(ws);ws.connect(hp);hp.connect(lp);lp.connect(g);g.connect(D("keys"));}
    function walk(t,m,dur,v){               /* the punk bass: a pick on a string */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain");lp.type="lowpass";lp.frequency.setValueAtTime(1100,t);lp.frequency.exponentialRampToValueAtTime(300,t+dur);
      pluck(g,t,v,Math.max(.12,dur));h.gain.value=.5;O("triangle",f,t,t+dur+.05,lp);O("sawtooth",f,t,t+dur+.05,h);h.connect(lp);lp.connect(g);g.connect(P("bass"));note("bass",t,m,dur);}
    function trumpet(t,m,dur,v){            /* a brassy saw: scoops up into the note, opens the filter, a little vibrato on long notes */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.08,o=O("sawtooth",f,t,end,lp),o2=O("sawtooth",f,t,end,lp,7);
      o.frequency.setValueAtTime(f*.94,t);o.frequency.exponentialRampToValueAtTime(f,t+.045);
      lp.type="lowpass";lp.Q.value=1.2;lp.frequency.setValueAtTime(700,t);lp.frequency.linearRampToValueAtTime(Math.min(4800,f*6),t+.05);lp.frequency.exponentialRampToValueAtTime(Math.max(900,f*2.5),t+dur);
      if(dur>.3){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=5.5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.006,t+dur);vb.connect(vg);vg.connect(o.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      env(g,t,.03,v,dur*.85,.07);lp.connect(g);g.connect(D("lead"));note("lead",t,m,dur);}
    function stab(t,ms,v){                  /* the brass section: one short chord */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.Q.value=1;lp.frequency.setValueAtTime(3800,t);lp.frequency.exponentialRampToValueAtTime(900,t+.16);pluck(g,t,v,.2);
      ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,t+.22,lp,-6);O("sawtooth",f,t,t+.22,lp,6);note("stab",t,m,.16);});lp.connect(g);g.connect(D("keys"));}
    var slideFrom=0;
    function glide(t,m,dur,v){              /* the long bass of the half-step: slides in from the last note and growls */
      var f=mtof(m),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),o=A("Oscillator"),end=t+dur+.12;ws.curve=curve;lp.type="lowpass";lp.frequency.value=480;o.type="sine";
      o.frequency.setValueAtTime(slideFrom?mtof(slideFrom):f,t);o.frequency.exponentialRampToValueAtTime(f,t+(slideFrom?.08:.01));
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+dur*.65);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);
      o.connect(g);g.connect(ws);ws.connect(lp);lp.connect(P("bass"));o.start(t);o.stop(end);live.push({n:o,end:end});slideFrom=m;note("bass",t,m,dur);}
    function pad(t,ms,dur,v,dark){          /* detuned saws behind a low filter; dark under the half-step, brighter in the game */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.2;lp.type="lowpass";lp.Q.value=.5;lp.frequency.setValueAtTime(dark?520:1400,t);lp.frequency.linearRampToValueAtTime(dark?900:2200,t+dur);
      env(g,t,.12,v,dur*.8,dur*.2);ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-9);O("sawtooth",f,t,end,lp,8);note("pad",t,m,dur);});lp.connect(g);g.connect(P("pad"));}
    function rhodes(t,m,dur,v){             /* the electric piano: a sine with a bell in its attack */
      var f=mtof(m),g=A("Gain"),dec=Math.max(.3,dur*1.4),mo=A("Oscillator"),mg=A("Gain"),o=O("sine",f,t,t+dec+.05,g);
      mo.frequency.value=f*7;mg.gain.setValueAtTime(f*1.6,t);mg.gain.exponentialRampToValueAtTime(f*.02,t+.18);mo.connect(mg);mg.connect(o.frequency);mo.start(t);mo.stop(t+dec+.05);live.push({n:mo,end:t+dec+.05});
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.4,t+.25);g.gain.exponentialRampToValueAtTime(.0001,t+dec);g.connect(D("lead"));note("loop",t,m,dur);}
    function chip(t,m,dur,v,kind){          /* the console's square: arpeggio, lead or bass */
      var f=mtof(m),g=A("Gain"),end=t+dur+.03,o=O(kind==="tri"?"triangle":kind==="arp"?"pulse":"square",f,t,end,g);
      if(kind==="lead"&&dur>.25){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=6.5;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+.12);vg.gain.linearRampToValueAtTime(f*.012,t+dur);vb.connect(vg);vg.connect(o.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.setValueAtTime(v,t+dur*.8);g.gain.linearRampToValueAtTime(.0001,t+dur);
      g.connect(kind==="tri"?P("bass"):kind==="arp"?D("keys"):D("lead"));note(kind==="tri"?"bass":kind==="arp"?"arp":"lead",t,m,dur);}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,x,lo){
      var off=x[0],q=x[1],r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||55;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>44)b-=12;while(b<33)b+=12;
      var vo=sh.v.map(function(v){return base+v;}),o={q:q,n:x[2]+SUF[q],b:b,vo:vo,five:b+7,oct:b+12,third:b+sh.v[0],s:sh.s.map(function(v){return (r+v)%12;}),tn:sh.t.map(function(v){return (r+v)%12;})};
      o.H=vo.concat(vo.map(function(v){return v+12;}),vo.map(function(v){return v+24;}),[b,o.five,o.oct,o.third,o.five+12]);   /* everything the band may play on this chord */
      return o;}
    function semi(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function rub(m,H){for(var i=0;i<H.length;i++)if(semi(m,H[i]))return true;return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.2)continue;if(semi(m,r.m))return true;}return false;}
    function related(t){   /* the next song: a whole tone up, a fourth or fifth away, or a third */
      var cnd=[];[2,5,7,3,9].forEach(function(dd,i){var pc=(t+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3,2.5,2.5,1.5,1.5][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS.filter(function(kk){return kk!==t;}));
    }
    function avail(c,lo,hi,strong,t,d){
      var set=strong?c.tn:c.s,L=[],m;
      for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!busy(m,t,d))L.push(m);
      return L;
    }
    function nearest(L,m){var b=0,dd=99,i,x;for(i=0;i<L.length;i++){x=Math.abs(L[i]-m);if(x<dd){dd=x;b=i;}}return b;}

    /* ---- melody: a rhythm per bar, a contour, and memory, so the repeat is recognised ---- */
    function cell(kind){
      var W=kind==="ska"?[.9,0,.4,.3,.6,0,.5,.3,.7,0,.4,.3,.5,0,.4,0]:[.9,0,.5,0,.7,0,.4,0,.8,0,.5,0,.6,0,.5,0],on=[],i;
      for(i=0;i<16;i++)if(rnd()<W[i])on.push(i);
      if(on.length<3)on=[0,4,8,12];if(on.length>8)on=on.slice(0,8);
      return on.map(function(x,j){var nx=j<on.length-1?on[j+1]:16;return [x,Math.min(nx-x,j===on.length-1?4:3)];});
    }
    function contour(n){var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2,0]);o.push(s);p=s;}return o;}

    var queue=[],nextTon=null;
    function phrase(T,role,lastOne){
      var sec=SEC[role],round=T[role],bars=[],i;
      for(i=0;i<8;i++)bars.push(mk(T.ton,round[i%4]));
      if(sec===0&&rnd()<.6)bars[7]=mk(T.ton,[7,"D","V"]);                                   /* the punk turns the round over on its dominant */
      if(sec===2&&rnd()<.6)bars[7]=mk(T.ton,[10,"M","V"]);
      var P={sec:sec,role:role,ton:T.ton,bpm:T.bpm,bars:bars,last:lastOne,mel:{},home:sec===2?76:72,
        a:cell(sec===0?"ska":"chip"),b:cell(sec===0?"ska":"chip"),skank:pick(SKANK),stab:pick(STABS),walk:pick(WALKS),hkick:pick(HKICK),loop:pick(LOOPS),ck:pick(CHIPK),
        loopMemo:null,arp:pick([[0,1,2,3],[0,2,1,3],[0,1,2,1],[3,2,1,0]])};
      P.ca=contour(P.a.length);P.cb=contour(P.b.length);
      return P;
    }
    function compose(start){
      var ton=nextTon!=null?nextTon:pick(KEYS);nextTon=related(ton);
      var T={ton:ton,bpm:opts.bpm||86+Math.floor(rnd()*9),S:pick(SKA),H:pick(HIP),C:pick(CHIP)};
      var form=start===1?["H","S","C"]:start===2?["C","S","H"]:pick(FORMS),i;
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1));
    }

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,heard=null,last=72,climb=0;
    if(!queue.length)compose();
    var E=60/ph.bpm/4,next=ctx.currentTime+.12;      /* E — one sixteenth of the grid; in the fast sections it is an eighth of the fast bar */
    function hum(){return (rnd()-.5)*.01;}

    function sing(c,ev,j,cl,cont,lo,hi,t,d){
      var strong=ev[1]>=3||ev[0]===0,L=avail(c,Math.max(lo,ph.home-7),Math.min(hi,ph.home+9),strong,t,d),m,i;
      if(L.length<2)L=avail(c,lo,hi,false,t,d);
      if(!L.length)return null;
      var key=(bar%2)+":"+cl+":"+j,memo=ph.mel[key];
      if(memo!=null&&bar>=4&&L.indexOf(memo)>=0&&rnd()<.85)m=memo;                              /* on the repeat the tune is recognised */
      else{i=nearest(L,j===0&&bar%4===0?ph.home:last);i+=j===0?0:cont[j]||0;m=L[Math.max(0,Math.min(L.length-1,i))];}
      last=m;if(bar<4)ph.mel[key]=m;return m;
    }

    function tick(t){
      var pos=step%16,S=ph.sec,c=ph.bars[bar],left=16-pos,m,d,fill=bar%4===3&&pos>=12;
      heard=c;
      if(S===0){
        /* «Собаки»: ska-punk at double speed — eight steps make one fast bar */
        var fp=pos%8;
        if(fp===0||(fp===4))kick(t,.5);
        if(fp===2||fp===6)snare(t+hum(),fp===6&&fill?.34:.28);
        hat(t+hum(),fp%2?.1:.16);
        if(fill&&pos%2)snare(t,.16);
        if(bar===0&&pos===0)crash(t,.16);
        if(ph.skank.indexOf(pos)>=0)skank(t+hum(),c.vo.slice(0,3).map(function(x){return x+12;}),.2);
        if(pos%2===0){var w=ph.walk[pos>>1];walk(t,c[w],E*1.7,.26);}
        var call=bar%4<2;
        if(call){var cl=bar%2?ph.b:ph.a,cont=bar%2?ph.cb:ph.ca;
          cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=Math.min(E*ev[1]*.9,E*(left-.3));m=sing(c,ev,j,bar%2?"b":"a",cont,64,86,t,d);if(m!=null)trumpet(t+hum(),m,d,.34);});}
        else if(ph.stab.indexOf(pos)>=0)stab(t+hum(),c.vo.slice(0,3).map(function(x){return x+12;}),.22);
      }else if(S===1){
        /* «хейтспіч»: the half-step — a lazy kick, a fat snare, a long sliding bass, a dark pad, a looping electric piano */
        if(ph.hkick.indexOf(pos)>=0)kick(t,pos===0?.62:.5,true);
        if(pos===4||pos===12)snare(t,.34,true);
        if((pos===7||pos===15)&&rnd()<.35)rim(t,.12);
        var sw=pos%2?E*.18:0;hat(t+sw+hum(),pos%4===0?.16:pos%2?.07:.11);
        if(bar%2===1&&pos===14)ohat(t,.12);
        if(pos===0){pad(t,c.vo.slice(0,3),E*15.5,.05,true);glide(t,c.b,E*(bar%2?9:14),.16);}
        if(pos===10&&bar%2)glide(t,c.five,E*5.4,.13);
        if(ph.loop.indexOf(pos)>=0&&!(ph.last&&bar===7&&pos>8)){
          var j=ph.loop.indexOf(pos);d=E*Math.min(2.6,left-.4);
          if(!ph.loopMemo)ph.loopMemo={};
          var L=avail(c,70,86,j===0,t,d);
          if(L.length){var want=ph.loopMemo[j]!=null?ph.loopMemo[j]:L[Math.min(L.length-1,[1,3,2,4,0][j]%L.length)];m=L[nearest(L,want)];if(ph.loopMemo[j]==null)ph.loopMemo[j]=m;rhodes(t+hum(),m,d,.22);}
        }
      }else{
        /* «8-біт»: the game — pulse arpeggios, a triangle bass, the noise channel and a square that sings */
        if(ph.ck.indexOf(pos%16)>=0)chipDrum(t,"k",.5);
        if(pos===4||pos===12)chipDrum(t,"s",.3);
        if(pos%2===0)chipDrum(t,"h",.07);
        var arp=c.vo.slice(0,4).map(function(x){return x+12;});
        chip(t,arp[ph.arp[pos%4]]+(bar===7&&ph.last?12*(pos>>3):0),E*.85,.06,"arp");
        if(pos%2===0)chip(t,pos%4===0?c.b+12:c.oct+12,E*1.7,.32,"tri");
        if(bar===7){                                                                            /* the level-up: a climb through the chord */
          if(pos===0)climb=0;if(pos%2===0){var up=avail(c,Math.max(72+pos,climb+1),98,false,t,E*1.8);if(up.length){climb=up[0];chip(t,climb,E*1.8,.1,"lead");}}
        }else{var cl2=bar%2?ph.b:ph.a,cont2=bar%2?ph.cb:ph.ca;
          cl2.forEach(function(ev,j){if(ev[0]!==pos)return;d=Math.min(E*ev[1]*.88,E*(left-.3));m=sing(c,ev,j,bar%2?"b":"a",cont2,67,91,t,d);if(m!=null)chip(t+hum(),m,d,.1,"lead");});}
      }
      step++;
      if(step%16===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/4;last=ph.home;if(ph.sec!==1)slideFrom=0;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next;made=[];tick(next);
          for(var i=l0;i<live.length;i++)if(live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec===2?PCM[(ph.ton+3)%12]+" мажор":PC[ph.ton%12]+" мінор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:""};}
    };
  }};
})();
