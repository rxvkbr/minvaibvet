/* «Подіум» — 105.5 FM, суміш: Miley Cyrus × Naomi Campbell × Андрійко, а в грудні зрідка виходить Щедрик.
   Нескінченне диско, яке браузер пише наживо за правилами теорії.
   Це стилізація жанру, а не переспів: жодної мелодії, слова, семпла чи голосу артисток тут немає —
   їхню пісню слухайте в них самих.

   Три манери (такт на шістнадцять шістнадцятих, розділ на вісім тактів). Темп один — 123 удари на хвилину,
   як у пісні, якій станція кланяється.
     «Майлі»    — диско з хрипотою, у мінорі з дорійською барвою (мажорна субдомінанта): бочка на кожну долю, тарілка
                  лише на вісімках, бас на долю бере основний тон, а на слабку вісімку стрибає на октаву вище; струнні
                  тримають акорд, мідні тихо позначають початок речення, у другій половині розділу вступає арпеджіо.
                  Мелодію веде «саксофон» (синтезатор, не запис): низько, небагатьма довгими нотами, які входять м'яко
                  й трохи позаду долі. У кожному четвертому такті він набирає повітря, і там струнні біжать гамою —
                  тільки вгору;
     «Наомі»    — подіум: бочка, бас на одній ноті, органні уколи й затвор фотоапарата. Мелодії немає.
                  Остання доля кожного четвертого такту — поза: спалах, і цілу долю ніщо не починається й не дзвенить.
                  Останній такт виходу — черга: «поза, поза, поза» — три постріли на перші три долі (бочка, затвор, спалах,
                  короткий акорд, а між ними тиша), і четверта доля — та сама поза, що тримається;
     «Андрійко» — той самий хорал, що на 88.1, тільки над диско-бочкою на півтемпі (бочка на раз, оплеск на три).
                  Однойменний мажор, мелодія довгими нотами, другий голос на терцію нижче (де терція не стає — на сексту).
                  Четвертий такт зупиняється на домінанті, сьомий бере мінорну субдомінанту з мінору — один мінорний акорд
                  перед самим «додому», — а восьмий приходить у тоніку, і остання нота мелодії теж тоніка;
     «Парасольки» — лірична тема в дусі французького кіно шістдесятих, під тим самим диско, тільки тихішим. Мелодія своя,
                  не цитата: «скрипка» (синтезатор) бере довгу ноту акорду, а на кінці такту трьома вісімками підіймається
                  до наступної — і та стоїть на крок нижче. Так, сходинками вниз, тема йде по колу квінт
                  (i–iv–VII–III–VI–iv–V–i) і в восьмому такті приходить у тоніку.
   У грудні, і тільки в грудні, між розділами часом виходить
     «Щедрик»   — мотив Леонтовича (мала терція, секунда, мала терція, тоніка; чверть, дві вісімки, чверть) на дзвіночках.
                  Він рахує на три, бочка під ним рахує на чотири: десять проведень на вісім тактів, а на останні дві долі
                  дзвіночки й бас змовкають, і оплески заводять наступний розділ.
                  Бас під ним щоразу інший, акорди відкриті — без другого й третього ступенів, щоб не тертися з мотивом.
   Форма: пісня з трьох-чотирьох розділів, далі нова пісня в спорідненій тональності.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою.

   VV_PODIUM.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   info() серед іншого віддає disco (секунди «Майлі», що вже прозвучали) і poses (пози «Наомі»): їх читає головна для досягнень «Диско» й «Вогінг».
   VV_PODIUM.season(date) → чи виходить Щедрик цього дня (грудень за годинником слухача).
   opts (для перевірки й прев'ю): section (з якої манери почати: 0–2, а в грудні й 3), seed, bpm, log (масив для нот),
   beats (масив для ударів), only (які групи звучать), date (котрий сьогодні день). */
(function(){
  "use strict";
  if(window.VV_PODIUM)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  function season(d){d=d==null?new Date():new Date(d);return d.getMonth()===11;}      /* the carol's month: on the first of January it is gone, next December it is back */
  var SECTIONS=["Майлі","Наомі","Андрійко","Щедрик","Парасольки"],SEC={A:0,N:1,H:2,S:3,L:4};
  var KEYS=[45,47,48,49,50,52,53,54,55];           /* minor tonics; the hymn stays on the same tonic and turns it major */
  var MINOR={9:"ля",11:"сі",0:"до",1:"до-дієз",2:"ре",4:"мі",5:"фа",6:"фа-дієз",7:"соль"},MAJOR={9:"ля",11:"сі",0:"до",1:"ре-бемоль",2:"ре",4:"мі",5:"фа",6:"фа-дієз",7:"соль"};
  /* v — the chord above its root; s — what a voice may sing over it (no two of them a semitone apart); t — where a long note may rest */
  var Q={
    M:{v:[4,7,12,16],s:[0,2,4,7,9],t:[0,4,7]},
    M9:{v:[4,7,12,14],s:[0,2,4,7,9],t:[0,2,4,7]},
    M7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    m:{v:[3,7,12,15],s:[0,3,5,7,10],t:[0,3,7]},
    sus:{v:[5,7,10,12],s:[0,2,5,7,10],t:[0,5,7,10]},
    D:{v:[4,7,12,16],s:[0,4,7,10],t:[0,4,7]},
    /* open shapes for the carol: nothing in them is the key's second or third degree, or a semitone from the bells */
    o5:{v:[7,12,19],s:[0,5,7,10],t:[0,7]},
    six:{v:[4,9,16],s:[0,4,9],t:[0,4,9]},
    q4:{v:[5,10,17],s:[0,5,10],t:[0,5,10]},
    mt:{v:[3,7,12],s:[0,3,7],t:[0,3,7]}
  };
  var SUF={M:"",M9:"add9",M7:"Δ",m7:"m⁷",m:"m",sus:"sus",D:"",o5:"⁵",six:"⁶",q4:"sus",mt:"m"};
  /* rounds, one bar a chord: [semitones above the tonic, quality, name] */
  var VERSE=[[[0,"m7","i"],[0,"m7","i"],[5,"M","IV"],[5,"M","IV"]],[[0,"m7","i"],[5,"M","IV"],[0,"m7","i"],[5,"M9","IV"]],[[0,"m7","i"],[0,"m7","i"],[10,"M","VII"],[5,"M","IV"]],
             [[0,"m7","i"],[3,"M","III"],[10,"M","VII"],[5,"M","IV"]],[[0,"m7","i"],[8,"M7","VI"],[3,"M","III"],[10,"M","VII"]]];   /* mostly Dorian: the minor tonic and a major IV, often two bars to a chord */
  var WALK=[[[0,"m7","i"],[0,"m7","i"],[8,"M7","VI"],[10,"M","VII"]],[[0,"m","i"],[0,"m","i"],[5,"m7","iv"],[5,"m7","iv"]],[[0,"m7","i"],[10,"M","VII"],[8,"M7","VI"],[8,"M7","VI"]]];
  /* the hymn, eight bars: the fourth stops on the dominant, the seventh borrows the minor iv, the eighth is home */
  var HYMN=[[[0,"M9","I"],[9,"m7","vi"],[5,"M7","IV"],[7,"sus","V"],[0,"M9","I"],[4,"m7","iii"],[5,"m","iv"],[0,"M","I"]],
            [[0,"M","I"],[4,"m7","iii"],[9,"m7","vi"],[7,"sus","V"],[5,"M7","IV"],[0,"M9","I"],[5,"m","iv"],[0,"M","I"]],
            [[0,"M9","I"],[5,"M7","IV"],[9,"m7","vi"],[7,"sus","V"],[9,"m7","vi"],[5,"M7","IV"],[5,"m","iv"],[0,"M","I"]],
            [[0,"M","I"],[5,"M7","IV"],[2,"m7","ii"],[7,"sus","V"],[0,"M9","I"],[9,"m7","vi"],[5,"m","iv"],[0,"M","I"]]];
  /* the bass under the carol: down the tetrachord, or round by the fourth */
  var CAROL=[[[0,"o5","i"],[10,"o5","VII"],[8,"six","VI"],[7,"q4","v"]],[[0,"o5","i"],[5,"mt","iv"],[8,"six","VI"],[7,"q4","v"]],
             [[0,"o5","i"],[8,"six","VI"],[5,"mt","iv"],[7,"q4","v"]],[[0,"o5","i"],[10,"o5","VII"],[5,"mt","iv"],[7,"q4","v"]]];
  /* the lyrical theme: down the circle of fifths, one bar a chord, and home */
  var RAIN=[[[0,"m7","i"],[5,"m7","iv"],[10,"M","VII"],[3,"M7","III"],[8,"M7","VI"],[5,"m","iv"],[7,"D","V"],[0,"m","i"]],
            [[0,"m","i"],[5,"m7","iv"],[10,"M","VII"],[3,"M","III"],[8,"M7","VI"],[5,"m7","iv"],[7,"D","V"],[0,"m","i"]]];
  /* where the long note of each bar wants to stand, in semitones from the tune's home: a step lower every bar, the leading tone under the dominant, home at the end */
  var STAIR=[[7,5,4,2,0,-2,-1,0],[8,7,5,3,2,0,-1,0],[7,5,3,2,0,-2,-1,0]];
  var MOTIF=[[0,4,3],[4,2,2],[6,2,3],[8,4,0]];        /* Leontovych: [sixteenth in the three-beat cell, length, semitones above the tonic] */
  /* the shape of the hymn tune, in semitones above the tonic, one number to a half-bar: the first line climbs a little and waits
     on the dominant, the second starts higher and walks home */
  var ARCH=[[0,2,4,5,4,2,2,2,7,5,4,7,5,4,0,0],[4,2,0,2,4,5,4,4,7,9,7,5,4,2,0,0],[0,4,2,0,2,4,2,2,5,7,9,7,5,2,0,0],[7,5,4,2,4,5,2,2,4,5,7,9,7,5,0,0]];
  var FORMS=[["A","N","H"],["A","A","N","H"],["A","N","A","H"],["A","H","N","A"],["A","N","L","H"],["A","L","N","H"]];
  /* where things fall on the sixteen steps of a bar */
  var JABS=[[6,14],[3,11],[2,10],[6,11]],                                                 /* the electric piano of «Майлі»: twice a bar, off the beat */
      RIFFS=[[[0,2,"b"],[3,1,"b"],[6,2,"oct"],[8,1,"b"],[10,1,"b"],[11,1,"oct"],[14,2,"five"]],[[0,1,"b"],[2,1,"b"],[3,2,"oct"],[7,1,"b"],[8,2,"b"],[11,1,"five"],[14,1,"oct"]],
             [[0,3,"b"],[4,1,"oct"],[6,2,"b"],[10,1,"b"],[11,2,"oct"],[14,2,"b"]]],     /* the runway's bass: one note, and where it lands */
      STABS=[[3,10],[2,7,10],[6,10],[3,6,11]],                                           /* the organ on the runway */
      SHUTS=[[6,14],[3,11],[7,10,15],[2,14]];                                            /* the camera */

  window.VV_PODIUM={season:season,make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,beats=opts.beats||null,only=opts.only||null;

    /* ---- the room: a hall with a runway down the middle — a firm compressor and a short bright plate ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain();
    comp.threshold.value=-14;comp.knee.value=10;comp.ratio.value=3.5;comp.attack.value=.008;comp.release.value=.18;
    var len=Math.floor(ctx.sampleRate*1.8),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3)*(i<ctx.sampleRate*.006?i/(ctx.sampleRate*.006):1);}
    rev.buffer=ir;bus.gain.value=.29;dry.gain.value=.86;wet.gain.value=.19;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    pump.connect(bus);                                                             /* everything sustained goes through here and bows to the bass drum */
    var air=ctx.createGain();air.gain.value=.4;air.connect(rev);                    /* the reed stands a little further into the hall than the band */
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024);for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*2.4)/Math.tanh(2.4);}   /* a soft clip for the bass drum */
    var live=[];
    /* every node a note makes is written down with the moment its last sound ends, and unplugged after that.
       Safari keeps a played note's filters and gains in the graph until someone unplugs them: on an iPad
       half an hour or so of notes left plugged in makes a station stutter and then fall silent (Dec 14, 100.7) */
    var made=null,bins=[];
    function A(k){var n=ctx["create"+k]();if(made)made.push(n);return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}

    /* ---- who is sounding: every pitched note is written down; the log is for checking, the ring is what a voice listens to before it chooses ---- */
    var ring=[];
    function note(kind,t,m,dur){
      if(log)log.push({k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,pos:step%16,ton:ph.ton,E:E});
      ring.push({m:m,t:t,e:t+dur});if(ring.length>300)ring=ring.filter(function(r){return r.e>t-1.5;});
    }
    function beat(kind,t,len){if(beats){var o={k:kind,t:t,sec:ph.sec,bar:bar,pos:step%16};if(len)o.len=len;beats.push(o);}}

    /* ---- the beat ---- */
    /* the pump: each bass drum pushes the sustained voices down and lets them climb back. It is written on a short-lived source of its own that adds
       to the pump's gain, never on the gain itself: WebKit keeps every point ever scheduled on a param, and after an hour of bass drums
       the iPad spent its audio time walking that list, and the music stuttered. */
    function duck(t,depth,len){
      if(ctx.createConstantSource){var k=A("ConstantSource");k.offset.value=0;k.offset.setValueAtTime(-depth,t);k.offset.linearRampToValueAtTime(0,t+len);
        k.connect(pump.gain);k.start(t);k.stop(t+len+.02);live.push({n:k,end:t+len+.02});return;}
      pump.gain.cancelScheduledValues(t);pump.gain.setValueAtTime(1-depth,t);pump.gain.linearRampToValueAtTime(1,t+len);}
    function kick(t,v){                   /* a round disco bass drum; the strings bow to it */
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper");ws.curve=curve;o.type="sine";
      o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(48,t+.1);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.26);
      o.connect(g);g.connect(ws);ws.connect(D("drums"));o.start(t);o.stop(t+.28);live.push({n:o,end:t+.28});N(t,.012,"highpass",3000,.7,v*.22,D("drums"));
      duck(t,.62,E*2.8);beat("kick",t);}
    function clap(t,v){[0,.011,.022].forEach(function(dl,i){N(t+dl,i<2?.02:.17,"bandpass",1250,1.1,v*(i<2?.7:1),D("drums"));});N(t,.05,"bandpass",2500,5,v*.55,D("drums"));beat("clap",t);}
    function snare(t,v){N(t,.14,"bandpass",2000,.9,v,D("drums"));var g=A("Gain");pluck(g,t,v*.6,.09);O("triangle",190,t,t+.1,g);g.connect(D("drums"));}
    function hat(t,v){N(t,.03,"highpass",8200,.7,v,D("drums"));beat("hat",t);}
    function ohat(t,v){N(t,.2,"highpass",6800,.6,v,D("drums"),.004);}
    function shutter(t,v){N(t,.012,"bandpass",3900,6,v,D("drums"),.001);N(t+.05,.022,"bandpass",2300,4,v*.75,D("drums"),.001);beat("shutter",t);}   /* the click of a camera: up, down */
    function flash(t){N(t,.11,"highpass",5200,.7,.3,D("drums"),.001);N(t+.004,.5,"bandpass",9000,1.2,.07,D("drums"),.002);}                   /* the pose is lit */

    /* ---- what plays the notes ---- */
    function sub(t,m,dur,v){              /* the round disco bass */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain");lp.type="lowpass";lp.Q.value=1.2;lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(340,t+.12);env(g,t,.006,v,dur,.05);h.gain.value=.5;
      O("sine",f,t,t+dur+.1,lp);O("sawtooth",f,t,t+dur+.1,h);h.connect(lp);lp.connect(g);g.connect(P("bass"));note("bass",t,m,dur);}
    function strings(t,ms,dur,v,kind,att){ /* detuned saws behind a filter: held as a chord, or run as a scale */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.25;lp.type="lowpass";lp.Q.value=.5;lp.frequency.setValueAtTime(1900,t);lp.frequency.linearRampToValueAtTime(3000,t+dur);
      env(g,t,att||.08,v,dur,.16);ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-10);O("sawtooth",f,t,end,lp,9);note(kind||"pad",t,m,dur);});lp.connect(g);g.connect(P("pad"));}
    function brass(t,ms,dur,v){           /* a section of horns playing softly: the filter opens a little and closes again */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.2;lp.type="lowpass";lp.Q.value=1.2;lp.frequency.setValueAtTime(400,t);lp.frequency.exponentialRampToValueAtTime(1900,t+.09);lp.frequency.exponentialRampToValueAtTime(800,t+dur+.12);
      env(g,t,.03,v,dur,.14);ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-5);O("sawtooth",f,t,end,lp,6);note("horn",t,m,dur);});lp.connect(g);g.connect(D("keys"));}
    function jab(t,ms,dur,v){             /* an electric piano chord: round, with a little bell at the front */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.Q.value=.7;lp.frequency.setValueAtTime(2200,t);lp.frequency.exponentialRampToValueAtTime(700,t+.3);pluck(g,t,v,.42);
      ms.forEach(function(m){var f=mtof(m),h=A("Gain");h.gain.setValueAtTime(.3,t);h.gain.exponentialRampToValueAtTime(.001,t+.12);O("triangle",f,t,t+.46,lp);O("sine",f*2,t,t+.2,h);h.connect(lp);note("keys",t,m,dur);});lp.connect(g);g.connect(D("keys"));}
    function arp(t,m,dur,v){              /* the sequencer: one note of the chord at a time */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.Q.value=1.5;lp.frequency.setValueAtTime(Math.min(2600,f*3),t);lp.frequency.exponentialRampToValueAtTime(Math.max(400,f*1.1),t+.1);pluck(g,t,v,.14);
      O("square",f,t,t+.17,lp);lp.connect(g);g.connect(D("keys"));note("arp",t,m,dur);}
    function organ(t,ms,dur,v){           /* the runway's chord: three drawbars, on and off */
      var g=A("Gain"),end=t+dur+.07;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.04);
      ms.forEach(function(m){var f=mtof(m),h=A("Gain"),h3=A("Gain");h.gain.value=.5;h3.gain.value=.22;O("sine",f,t,end,g);O("sine",f*2,t,end,h);O("sine",f*3,t,end,h3);h.connect(g);h3.connect(g);note("stab",t,m,dur);});g.connect(D("keys"));}
    function sax(t,m,dur,v){              /* a soft, breathy reed: mostly a triangle with a little saw behind a low filter; the note is slid into from just below,
                                             swells in, and only then begins to tremble; air runs under it all the way — a synth, not a recording */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),pk=A("BiquadFilter"),edge=A("Gain"),end=t+dur+.32,o1=O("triangle",f,t,end,lp),o2=O("sawtooth",f,t,end,edge,3),vb=A("Oscillator"),vg=A("Gain"),dst=D("lead");
      edge.gain.value=.3;edge.connect(lp);lp.type="lowpass";lp.Q.value=.7;lp.frequency.setValueAtTime(Math.min(1700,f*1.8+250),t);lp.frequency.linearRampToValueAtTime(Math.min(2700,f*3.2+400),t+Math.min(.4,dur));lp.frequency.linearRampToValueAtTime(Math.min(1500,f*1.6+250),t+dur+.25);
      pk.type="peaking";pk.frequency.value=900;pk.Q.value=1.2;pk.gain.value=4;
      [o1,o2].forEach(function(o){o.frequency.setValueAtTime(f*.985,t);o.frequency.exponentialRampToValueAtTime(f,t+.12);});
      vb.frequency.value=4.6;vg.gain.setValueAtTime(0,t+.28);vg.gain.linearRampToValueAtTime(f*.005,t+Math.max(.55,dur));vb.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});
      env(g,t,.09,v,dur,.26);lp.connect(pk);pk.connect(g);g.connect(dst);if(dst===bus)g.connect(air);
      var s=A("BufferSource"),bf=A("BiquadFilter"),bg=A("Gain");s.buffer=nb;s.loop=true;bf.type="bandpass";bf.frequency.value=1500;bf.Q.value=.6;env(bg,t,.11,v*.035,dur,.2);   /* the breath */
      s.connect(bf);bf.connect(bg);bg.connect(dst);s.start(t,nz()*.5);s.stop(end);live.push({n:s,end:end});note("lead",t,m,dur);}
    function reed(t,m,dur,v,kind){        /* a small reed organ, the kind a village church has: it speaks softly and holds */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain"),end=t+dur+.3;lp.type="lowpass";lp.Q.value=.4;lp.frequency.value=Math.min(3600,f*4+400);h.gain.value=.28;
      O("triangle",f,t,end,lp,-4);O("triangle",f,t,end,lp,5);O("sawtooth",f,t,end,h);O("sine",f*2,t,end,h);h.connect(lp);env(g,t,.06,v,dur,.22);lp.connect(g);g.connect(P("lead"));note(kind,t,m,dur);}
    function bell(t,m,v,dec,kind){        /* celesta */
      dec=dec||1.4;var f=mtof(m),g=A("Gain");pluck(g,t,v,dec);O("sine",f,t,t+dec+.05,g);
      var h=A("Gain");h.gain.setValueAtTime(.35,t);h.gain.exponentialRampToValueAtTime(.001,t+.25);O("sine",f*4,t,t+.3,h);h.connect(g);
      var h2=A("Gain");h2.gain.value=.12;O("sine",f*2,t,t+dec,h2);h2.connect(g);g.connect(D("lead"));note(kind||"bell",t,m,Math.min(dec*.6,.6));}

    function fiddle(t,m,dur,v){           /* the violin of the lyrical theme: two saws a breath apart behind a soft filter, bowed in slowly; it trembles only once the note has settled */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.36,o1=O("sawtooth",f,t,end,lp,-4),o2=O("sawtooth",f,t,end,lp,5),vb=A("Oscillator"),vg=A("Gain");
      lp.type="lowpass";lp.Q.value=.6;lp.frequency.setValueAtTime(Math.min(1500,f*2),t);lp.frequency.linearRampToValueAtTime(Math.min(3200,f*4),t+Math.min(.5,dur));
      vb.frequency.value=5.4;vg.gain.setValueAtTime(0,t+.25);vg.gain.linearRampToValueAtTime(f*.006,t+Math.max(.5,dur*.8));vb.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});
      env(g,t,Math.min(.14,dur*.4),v,dur,.3);lp.connect(g);var dst=P("lead");g.connect(dst);if(dst===pump)g.connect(air);note("theme",t,m,dur);}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,x,lo){
      var off=x[0],q=x[1],r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||55;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>44)b-=12;while(b<33)b+=12;
      var vo=sh.v.map(function(v){return base+v;}),o={q:q,n:x[2]+SUF[q],b:b,vo:vo,five:b+7,oct:b+12,s:sh.s.map(function(v){return (r+v)%12;}),tn:sh.t.map(function(v){return (r+v)%12;})};
      o.H=vo.concat(vo.map(function(v){return v+12;}),[b,o.five,o.oct,o.five+12]);   /* everything the band may play on this chord */
      return o;}
    function rub(m,H){for(var i=0;i<H.length;i++){var x=m-H[i];if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.2)continue;var x=m-r.m;if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}
    function related(t){   /* the next song: a whole tone up, a fourth or fifth away, or a third */
      var cnd=[];[2,5,7,3,9,1].forEach(function(dd,i){var pc=(t+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3.5,2.5,2.5,1.5,1.5,1.2][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS.filter(function(kk){return kk!==t;}));
    }

    /* ---- the tune of «Майлі» ---- */
    function cell(){       /* where the notes of one bar fall: few of them, on the beats or just behind, and they are held */
      var W=[.85,0,0,.15,.3,0,.2,0,.55,0,.1,.15,.25,0,.1,0],on=[],i;
      for(i=0;i<16;i++)if(rnd()<W[i])on.push(i);
      if(on.length<2)on=pick([[0,8],[0,6,12],[0,10]]);if(on.length>3)on=on.slice(0,3);
      return on.map(function(x,j){var nx=j<on.length-1?on[j+1]:16;return [x,Math.min(nx-x,8)];});
    }
    function contour(n){   /* steps along the allowed notes; a leap is answered by a step back */
      var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2]);o.push(s);p=s;}return o;
    }
    function material(ton){
      var a=cell(),b=cell(),home=63,dd=99;
      [0,3,7,10].forEach(function(v){var p=57+((ton+v-57)%12+12)%12,x=Math.abs(p-63.5);if(x<dd){dd=x;home=p;}});   /* the tune lives round the note of the tonic chord nearest the middle of a tenor's voice */
      return {a:a,b:b,ca:contour(a.length),cb:contour(b.length),home:home,mel:{}};
    }
    /* ---- the hymn of «Андрійко»: two notes to the bar, one long note where the line ends ---- */
    function hymnal(ton){
      var bars=[],i;
      for(i=0;i<8;i++)bars.push(i%4===3?[[0,16]]:rnd()<.22?[[0,12],[12,4]]:[[0,8],[8,8]]);
      return {bars:bars,arch:pick(ARCH),home:62+((ton-62)%12+12)%12,mel:{}};                          /* home: the tonic in the octave a congregation can sing */
    }
    var queue=[],nextTon=null;
    function phrase(T,role,last,pivot){
      var st=SEC[role],round=T[role],M=T.mat[role],bars=[],i,cl,P;
      for(i=0;i<8;i++)bars.push([mk(T.ton,round[i%round.length])]);
      if(st===0&&rnd()<.4)bars[7]=[mk(T.ton,[7,"sus","V"])];                                         /* the last bar may turn the round over, softly */
      if(st===0&&pivot!=null)bars[7]=[bars[7][0],mk(pivot,[7,"D","V"])];                               /* the next song is announced by its dominant */
      P={sec:st,role:role,ton:T.ton,bpm:T.bpm,bars:bars,first:bars[0][0],plan:[],cont:[],anchor:[],memo:M?M.mel:{},home:M?M.home:72,fresh:last?6:-1,
         jab:pick(JABS),riff:pick(RIFFS),stab:pick(STABS),shut:pick(SHUTS)};
      for(i=0;i<8;i++){
        if(st===0){cl=i%4===3?null:(i%2?"b":"a");P.plan.push(cl?M[cl]:null);P.cont.push(cl?M["c"+cl]:null);}      /* the reed rests in every fourth bar, and the strings run there */
        else if(st===2){P.plan.push(M.bars[i]);P.cont.push(null);}
        else{P.plan.push(null);P.cont.push(null);}
        P.anchor.push(null);
      }
      if(st===0){P.anchor[0]=M.home;P.anchor[2]=M.home+pick([2,3,5]);P.anchor[4]=M.home;P.anchor[6]=M.home+pick([3,5,7]);}   /* the second line climbs higher than the first */
      if(st===2)P.arch=M.arch;
      if(st===4)P.stair=M.stair;
      return P;
    }
    function carols(){return season(opts.date);}
    function compose(start){
      var ton=nextTon!=null?nextTon:pick(KEYS);nextTon=related(ton);
      var T={ton:ton,bpm:opts.bpm||123,A:pick(VERSE),N:pick(WALK),H:pick(HYMN),S:pick(CAROL),L:pick(RAIN)};       /* one tempo for every song: the tempo of the song the station bows to */
      T.mat={A:material(ton),H:hymnal(ton),L:{stair:pick(STAIR),home:67+((ton-67)%12+12)%12,mel:{}}};   /* home: the tonic in the violin's singing octave */
      var dec=carols(),form,i;
      if(start===4)form=["L","A","N","H"];else if(start===0)form=["A","N","H"];else if(start===1)form=["N","A","H"];else if(start===2)form=["H","A","N"];else if(start===3&&dec)form=["S","A","N","H"];
      else{form=pick(FORMS).slice();if(dec&&rnd()<.5)form.splice(1+Math.floor(rnd()*form.length),0,"S");}        /* in December the carol steps out between two sections, in about every other song */
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1,i===form.length-1?nextTon:null));
    }

    /* ---- the voices ---- */
    var last=72,twice=false;
    function avail(c,cN,lo,hi,strong,t,d){
      var set=strong?c.tn:c.s,L=[],m;
      for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!(cN&&rub(m,cN.H))&&!busy(m,t,d))L.push(m);
      return L;
    }
    function at(pos){var b=ph.bars[bar];return b[b.length>1&&pos>=8?1:0];}
    function after(pos){var b=ph.bars[bar];if(b.length>1&&pos<8)return b[1];if(bar<7)return ph.bars[bar+1][0];return queue.length?queue[0].first:null;}
    function near(L,base){var i,best=0,dd=99,x;for(i=0;i<L.length;i++){x=Math.abs(L[i]-base);if(x<dd){dd=x;best=i;}}return best;}
    function sing(c,pos,ticks,lo,hi,j,ev,t,d){
      var edge=ph.bars[bar].length>1&&pos<8?8:16,cN=(pos+ticks-edge)*E>=.2?after(pos):null;       /* a note that rings into the next chord must suit it too */
      var strong=ev[1]>=3,lo2=Math.max(lo,ph.home-7),hi2=Math.min(hi,ph.home+10),L=avail(c,cN,lo2,hi2,strong,t,d),m,best;   /* the tune keeps to its tessitura */
      if(L.length<2&&strong)L=avail(c,cN,lo2,hi2,false,t,d);
      if(L.length<2)L=avail(c,cN,lo,hi,false,t,d);
      if(!L.length)return null;
      var memo=ph.memo[bar]&&ph.memo[bar][j];
      if(memo!=null&&bar!==ph.fresh&&L.indexOf(memo)>=0&&rnd()<.82)m=memo;                         /* on the repeat the tune is recognised */
      else{
        best=near(L,j===0&&ph.anchor[bar]!=null?ph.anchor[bar]:last);
        if(!(j===0&&ph.anchor[bar]!=null))best+=ph.cont[bar][j]||0;
        best=Math.max(0,Math.min(L.length-1,best));m=L[best];
        if(m===last&&twice&&L.length>1)m=L[best>0&&(best===L.length-1||rnd()<.5)?best-1:best+1];   /* the same note a third time running is one too many: it moves to its neighbour */
      }
      twice=m===last;last=m;(ph.memo[bar]=ph.memo[bar]||[])[j]=m;return m;
    }
    function under(c,m,t,d,gaps){         /* the second voice: the first of these distances below that the chord and the room allow */
      for(var i=0;i<gaps.length;i++){var x=m-gaps[i];if(c.s.indexOf(x%12)>=0&&!rub(x,c.H)&&!busy(x,t,d))return x;}return null;}
    function psalm(c,j,t,d,fin){           /* one note of the hymn */
      var L,W,m,best,memo;
      if(fin){m=last-((last-ph.ton)%12+12)%12;if(last-m>6)m+=12;last=m;return m;}                  /* the last note is the tonic nearest by: home */
      L=avail(c,null,ph.home-5,ph.home+12,true,t,d);if(!L.length)L=avail(c,null,ph.home-7,ph.home+14,false,t,d);if(!L.length)return null;
      W=L.filter(function(x){return under(c,x,t,d,[3,4])!=null;});if(W.length)L=W;                 /* it prefers a note the second voice can stand a third under */
      memo=ph.memo[bar]&&ph.memo[bar][j];
      if(memo!=null&&L.indexOf(memo)>=0&&rnd()<.85)m=memo;
      else{best=near(L,ph.home+ph.arch[bar*2+(j?1:0)]);m=L[best];                                   /* the note nearest the tune's shape… */
        if(m===last&&L.length>1){W=L.filter(function(x){return x!==last&&Math.abs(x-last)<=4;});if(W.length)m=W[near(W,ph.home+ph.arch[bar*2+(j?1:0)])];}}   /* …and a step away rather than the same note twice */
      last=m;(ph.memo[bar]=ph.memo[bar]||[])[j]=m;return m;
    }
    function hum(){return (rnd()-.5)*.012;}  /* a human hand is never exactly on the grid */
    var rz=60;
    function riseNote(c,cN,t,d){           /* the strings' run: the lowest free note of the chord's scale above the last one — it only ever goes up, and stops when it runs out of room */
      var L=avail(c,cN,58,98,false,t,d),i;for(i=0;i<L.length;i++)if(L[i]>rz){rz=L[i];return rz;}return null;}

    function rain(c,pos,t,d){             /* one note of the lyrical theme: a long note on the stair, or one of the three eighths climbing to the next */
      var L,m,aim,cN;
      if(pos===0){
        if(bar===7){m=ph.home;if(!busy(m,t,d)&&!rub(m,c.H)){last=m;return m;}}                       /* home */
        aim=ph.home+ph.stair[bar];L=avail(c,null,ph.home-5,ph.home+12,true,t,d);if(!L.length)L=avail(c,null,ph.home-7,ph.home+12,false,t,d);if(!L.length)return null;
        if(ph.low!=null&&bar<7){var W=L.filter(function(x){return x<ph.low;});if(!W.length)W=avail(c,null,ph.home-9,ph.low-1,true,t,d);if(W.length)L=W;}       /* every long note stands lower than the one before: the stair only goes down */
        m=L[near(L,aim)];last=m;ph.low=m;return m;}
      cN=null;aim=bar<7?ph.home+ph.stair[bar+1]:ph.home;                                              /* the eighths climb towards the next long note from below */
      aim-=pos===10?5:pos===12?3:1;
      L=avail(c,cN,ph.home-10,ph.home+12,false,t,d).filter(function(x){return x>last-8&&x!==last;});if(!L.length)return null;
      if(pos>10){var U=L.filter(function(x){return x>last;});if(U.length)L=U;}                       /* once the climb has begun it only goes up */
      m=L[near(L,aim)];last=m;return m;}

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%5+5)%5:null;
    var ph={sec:0,ton:0},bar=0,step=0,E=.125;                                      /* (placeholders until the first song is written) */
    compose(sec0);
    ph=queue.shift();
    var dead=false,discoT=0,poseN=0;      /* what the awards read: seconds of «Майлі» walked through, and poses lit */
    if(!queue.length)compose();
    E=60/ph.bpm/4;var next=ctx.currentTime+.12;      /* E — one sixteenth; sixteen to the bar */
    last=ph.home;

    function tick(t){
      var pos=step%16,S=ph.sec,b=ph.bars[bar],sp=b.length>1,c=at(pos),nx=after(pos),cl=ph.plan[bar],edge=sp&&pos<8?8:16,left=edge-pos,cN,m,d,a,room;
      if(S===0){
        /* «Майлі»: disco in minor — four on the floor, the octave bass, strings, horns, a sequencer, and a reed that sings */
        discoT+=E;
        if(pos%4===0)kick(t,pos===0?.62:.56);
        if(pos===4||pos===12){clap(t,.3);snare(t,.2);}
        if(pos%4===0)hat(t+hum(),.1);else if(pos%4===2){ohat(t,.17);beat("ohat",t);}               /* the cymbal keeps to the eighths: the beat walks, it does not run */
        if(pos%4===0)sub(t,c.b,E*1.6,.21);else if(pos%4===2)sub(t,c.oct,E*1.4,.16);                 /* the note on the beat, its octave on the off-beat */
        if(pos===0||(sp&&pos===8))strings(t,c.vo,E*(left-.3),.06);
        if(bar%4===0&&pos===0)brass(t+hum(),c.vo.slice(1).map(function(v){return v+12;}),E*2.4,.055);
        if(ph.jab.indexOf(pos)>=0)jab(t+hum(),c.vo.slice(0,3),E*1.6,.17);
        if(bar>=4&&pos%2===1)arp(t,c.vo[(pos>>1)%4]+12,E*.8,.04);                                   /* the sequencer joins for the second line, quietly */
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=E*ev[1]*.92;m=sing(c,pos,ev[1]*.92,53,76,j,ev,t,d);if(m!=null){sax(t+.022+hum(),m,d,.26);rz=Math.min(m-5,64);}});   /* the reed leans back a little behind the beat */
        else if(pos>=9){d=E*.9;cN=(pos+.9-edge)*E>=.2?nx:null;if(pos===9)rz=Math.min(rz,62);m=riseNote(c,cN,t,d);if(m!=null)strings(t+hum(),[m],d,.1+.008*(pos-9),"rise",.012);}   /* up the scale in sixteenths, into the next line */
      }else if(S===1){
        /* «Наомі»: the runway — a bass drum, one bass note, an organ, a camera; and the pose */
        if(bar%4===3&&pos>=12){if(pos===12){flash(t);beat("flash",t,E*4);poseN++;}}                           /* one beat in which nothing starts and nothing rings */
        else if(bar===7){                                                                            /* the last bar of the walk is a volley: pose, pose, pose — and the fourth holds */
          if(pos%4===0){kick(t,.66);shutter(t,.28);flash(t);beat("shot",t);organ(t,c.vo.slice(0,3),E*1.2,.18);sub(t,c.b,E*1.2,.24);}
        }
        else{
          room=bar%4===3?(12-pos)*E-.012:left*E-.012;                                               /* nothing may reach into the pose */
          if(pos%4===0)kick(t,pos===0?.64:.58);
          if(bar%4===3&&pos>=8)clap(t,.2+.04*(pos-8));else if(pos===4||pos===12)clap(t,.34);         /* the claps crowd together before the pose */
          hat(t+hum(),pos%4===2?.26:pos%2?.08:.15);if(pos%4===2&&!(bar%4===3&&pos>8)){ohat(t,.16);beat("ohat",t);}
          if(ph.shut.indexOf(pos)>=0)shutter(t+hum(),.2);
          ph.riff.forEach(function(r){if(r[0]===pos)sub(t,c[r[2]],Math.min(E*r[1]*.9,room),.23);});
          if(ph.stab.indexOf(pos)>=0)organ(t+hum(),c.vo.slice(0,3),Math.min(E*1.1,room),.15);
          if(bar>=4&&pos===0)strings(t,[c.vo[0],c.vo[2]],Math.min(E*15.5,room),.028);               /* in the second half a thin line of strings holds the chord */
        }
      }else if(S===2){
        /* «Андрійко»: the hymn — half the beat, a warm chord, a reed organ in two voices */
        if(pos===0)kick(t,.6);else if(pos===10)kick(t,.4);
        if(pos===8){clap(t,.3);snare(t,.16);}
        if(pos%2===0)hat(t+hum(),pos%4===0?.13:.07);
        if(pos===0)sub(t,c.b,E*6.5,.2);else if(pos===10)sub(t,c.b,E*1.6,.13);else if(pos===13)sub(t,c.five,E*2.2,.12);
        if(pos===0)strings(t,c.vo,E*15.4,.06,"pad",.2);
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=E*ev[1]*.92;var fin=bar===7&&j===cl.length-1;m=psalm(c,j,t,d,fin);if(m==null)return;
          reed(t,m,d,.2,"hymn");a=fin?under(c,m,t,d,[8,9,3,4]):under(c,m,t,d,[3,4,8,9]);if(a!=null)reed(t,a,d,.12,"alto");});   /* at home the second voice takes the sixth: a plain triad */
      }else if(S===4){
        /* «Парасольки»: the lyrical theme — the disco steps back, the strings hold, a violin walks down the circle of fifths */
        if(pos%4===0)kick(t,pos===0?.5:.42);
        if(pos===4||pos===12)clap(t,.2);
        if(pos%2===0)hat(t+hum(),pos%4===0?.08:.05);
        if(pos===0)sub(t,c.b,E*3.4,.19);else if(pos===6)sub(t,c.five,E*1.6,.12);else if(pos===8)sub(t,c.oct,E*1.6,.13);else if(pos===12)sub(t,c.b,E*3.4,.15);
        if(pos===0)strings(t,c.vo,E*15.4,.05,"pad",.3);
        if(pos===0||(bar<7&&pos>=10&&pos%2===0)){d=pos===0?E*(bar===7?14:9)*.94:E*2*.9;m=rain(c,pos,t,d);if(m!=null)fiddle(t+.015+hum(),m,d,pos===0?.17:.13);}
      }else{
        /* «Щедрик»: Leontovych's bells count in three, the disco under them counts in four; the last two beats are silent */
        var ms16=bar*16+pos,top=ph.ton+24;
        if(ms16<120){
          if(pos%4===0)kick(t,pos===0?.62:.56);
          if(pos===4||pos===12)clap(t,.3);
          hat(t+hum(),pos%2?.08:.15);if(pos%4===2){ohat(t,.19);beat("ohat",t);}
          room=(120-ms16)*E-.012;
          if(pos%4===0)sub(t,c.b,Math.min(E*1.6,room),.2);else if(pos%4===2)sub(t,c.oct,Math.min(E*1.4,room),.15);
          if(pos===0)strings(t,c.vo,Math.min(E*15.4,room),.05);
          MOTIF.forEach(function(mv){if(mv[0]!==ms16%12)return;bell(t,top+mv[2],.3,Math.max(.35,E*mv[1]*1.15),"motif");if(bar>=4)bell(t,top+12+mv[2],.09,.35,"motif");});
        }else if(pos%2===0)clap(t,.16+.03*(pos-8));                                                  /* the claps bring the next section in */
      }
      step++;
      if(step%16===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/4;last=ph.home;}}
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
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec===2?(MAJOR[ph.ton%12]||"")+" мажор":(MINOR[ph.ton%12]||"")+" мінор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:at(step%16).n,disco:discoT,poses:poseN};}
    };
  }};
})();
