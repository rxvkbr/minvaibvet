/* «Блиск» — 103.1 FM, Slayyyter з мозком Mitski: гіперпоп і клубний глянець двотисячних ззовні, тихі гострі рядки всередині,
   а наприкінці кожної пісні — надія на дім, у якому ще не жив, але вже знаєш, де стоятиме чайник.
   Нескінченна музика, яку браузер пише наживо за правилами теорії.
   Це стилізація манер, а не переспів: жодної мелодії, слова, семпла чи голосу артисток тут немає —
   їхні пісні слухайте в них самих. 103.1 — бо +31 це код країни, де стоїть той дім.

   Сітка одна на всю пісню: такт на шістнадцять кроків, 124–132 удари на хвилину. Три манери, розділ на вісім тактів:
     «Слейтер» — танцпол. Дорійський мінор, темний і дорослий: акорди з септимами, ноною, ундецимою й затриманнями, а єдиний мажорний —
                 IV із ноною. Бочка на кожну долю, оплески на два й чотири, тарілка шістнадцятими з перекотом наприкінці четвірки.
                 Скляний лід у середньому регістрі кидає хук до десятого кроку такту: ноти здебільшого між долями, кілька повторів
                 і стрибок на октаву чи квінту з ковзанням. Решту такту відповідають акорди, а кожен четвертий такт хук мовчить і
                 відповідає бас. Перші чотири такти — темний куплет, наступні чотири — підйом у світлі акорди, хук на кварту вище й блискітки;
     «Міцкі»   — двері вбиральні зачинились. Той самий мінор, але натуральний: зник навіть той один світлий акорд. Клуб гупає крізь стіну (та сама бочка за фільтром),
                 близька гітара перебирає акорд вісімками, а голос — тихий синус — каже фразу й замовкає:
                 кожен четвертий такт голос мовчить, гітара лише раз б'є акорд і дає йому звучати. Пауза тут теж нота.
                 В останньому такті розділу на третій долі стихає все, навіть стіна, і тільки шум піднімається вгору:
                 двері відчиняються;
     «Надія»   — двері відчинились. Той один світлий акорд із танцполу стає тональністю: мажор на кварту вище мінору,
                 бочка повертається, фільтр над акордами відкривається такт за тактом, а мелодію веде карильйон,
                 як на ратуші нідерландського містечка. В останньому такті мелодія йде тільки вгору, до дому.
   Форма: пісня з трьох-чотирьох розділів, і кожна закінчується «Надією». Наступна пісня починається в спорідненій тональності,
   найчастіше в тій самій, у якій щойно була надія.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою.

   VV_BLYSK.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать:
   drums, bass, keys, pad, lead). */
(function(){
  "use strict";
  if(window.VV_BLYSK)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Слейтер","Міцкі","Надія"];
  var KEYS=[48,49,50,51,52,53,54,55,56];          /* major tonics of the dance floor; the bathroom lives a minor third below, hope a whole tone above */
  var PC=["до","до-дієз","ре","мі-бемоль","мі","фа","фа-дієз","соль","соль-дієз","ля","сі-бемоль","сі"],
      PCM=["до","ре-бемоль","ре","мі-бемоль","мі","фа","фа-дієз","соль","ля-бемоль","ля","сі-бемоль","сі"];
  /* v — the chord above its root; s — what a tune may sing over it (no two of them a semitone apart); t — where a long note may rest */
  var Q={
    M:{v:[4,7,12,16],s:[0,2,4,7,9],t:[0,4,7]},
    M7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    m:{v:[3,7,12,15],s:[0,3,5,7,10],t:[0,3,7]},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    D:{v:[4,7,12,16],s:[0,4,7,10],t:[0,4,7]},
    m11:{v:[3,7,10,17],s:[0,3,5,7,10],t:[0,3,7,10]},       /* the dance floor's dark home: minor seventh with the eleventh on top, its tune is the minor pentatonic */
    D9:{v:[4,7,10,14],s:[0,2,4,7,10],t:[0,4,7,10]},        /* the dorian IV: the one major chord in a minor song, with seventh and ninth */
    A:{v:[4,7,12,14],s:[0,2,4,7,9],t:[0,4,7]},             /* major with the ninth added */
    s2:{v:[2,7,12,14],s:[0,2,5,7,9],t:[0,2,7]},            /* no third at all: open, undecided */
    s7:{v:[5,7,10,14],s:[0,2,5,7,10],t:[0,5,7]}            /* seventh with the fourth held instead of the third */
  };
  var SUF={M:"",M7:"Δ",m:"m",m7:"m⁷",D:"",m11:"m¹¹",D9:"⁹",A:"add9",s2:"sus2",s7:"⁷sus4"};
  /* rounds, one bar a chord: [semitones above the section's tonic, quality, name] */
  /* «Слейтер» is dorian: a minor song whose fourth chord is major. Four bars of verse in the dark, four bars of lift to the bright side */
  var SLAY=[[[0,"m11","i"],[5,"D9","IV"],[0,"m11","i"],[10,"s2","VII"]],[[0,"m7","i"],[3,"A","III"],[10,"s7","VII"],[5,"D9","IV"]],[[0,"m11","i"],[7,"m7","v"],[3,"A","III"],[5,"D9","IV"]],
            [[5,"D9","IV"],[0,"m11","i"],[10,"s2","VII"],[7,"s7","v"]],[[0,"m11","i"],[0,"m11","i"],[5,"D9","IV"],[10,"s7","VII"]]];
  var LIFT=[[[3,"A","III"],[10,"A","VII"],[5,"D9","IV"],[7,"s7","v"]],[[5,"D9","IV"],[3,"A","III"],[10,"s2","VII"],[0,"m11","i"]],[[10,"A","VII"],[5,"D9","IV"],[3,"A","III"],[7,"s7","v"]],
            [[3,"A","III"],[5,"D9","IV"],[10,"A","VII"],[10,"s7","VII"]]];
  var ROOM=[[[0,"m","i"],[8,"M","VI"],[3,"M","III"],[10,"M","VII"]],[[5,"m","iv"],[0,"m","i"],[10,"M","VII"],[8,"M","VI"]],[[0,"m7","i"],[5,"m7","iv"],[10,"M","VII"],[3,"M7","III"]],
            [[8,"M7","VI"],[10,"M","VII"],[0,"m","i"],[0,"m","i"]],[[0,"m","i"],[3,"M","III"],[8,"M7","VI"],[7,"m","v"]]];
  var HOPE=[[[0,"M","I"],[7,"M","V"],[9,"m","vi"],[5,"M","IV"]],[[5,"M","IV"],[7,"M","V"],[0,"M","I"],[0,"M","I"]],[[0,"M","I"],[5,"M","IV"],[9,"m","vi"],[7,"M","V"]],
            [[9,"m","vi"],[5,"M","IV"],[0,"M","I"],[7,"M","V"]],[[5,"M7","IV"],[7,"M","V"],[4,"m7","iii"],[0,"M","I"]]];
  var FORMS=[["S","M","N"],["S","S","M","N"],["S","M","S","N"],["S","M","N","N"]],SEC={S:0,M:1,N:2};
  /* where things fall on the sixteen steps of a bar */
  var STABS=[[0,3,6,10,12],[0,6,10,14],[2,6,8,14],[0,3,7,10,14]],          /* the glossy chords */
      SUBS=[[0,8],[0,6,10],[0,3,8,11],[0,10]],                              /* the sub bass */
      PICK=[[0,1,2,1,3,2,1,2],[0,2,1,2,3,2,1,0],[0,1,2,3,2,1,2,1]],         /* the close guitar, eighths over the chord */
      /* «Слейтер»'s hook. Where its notes fall: mostly off the beat, all of them before step ten, so the rest of the bar is left to the chords' answer */
      HOOKR=[[[0,2],[3,1],[6,3]],[[0,1],[2,1],[3,2],[6,1],[7,2]],[[1,1],[3,2],[6,2],[9,1]],[[0,3],[3,3],[6,3]],[[2,1],[3,1],[6,2],[8,2]],[[3,2],[6,1],[7,3]]],
      /* and what they sing: a — the anchor note, o — its octave, f — its fifth, d — the chord tone below. Repeats, then a leap */
      HOOKS={3:["aao","aaf","aof","faa","oaa"],4:["aaoa","aaof","ffao","aafo","aoaa","oafa"],5:["aaaof","aaoaf","faaoa","aafoa","aaoaa"]},
      RIFF=[[0,"b"],[3,"o"],[6,"b"],[8,"f"],[10,"o"],[14,"f"]];             /* the bass answers in the bar the hook keeps quiet */

  window.VV_BLYSK={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the club: a glossy compressor and a bright room; behind the bathroom door, a wall that lets only the low thump through ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain(),
        wall=ctx.createBiquadFilter(),wallG=ctx.createGain();
    comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.005;comp.release.value=.18;
    var len=Math.floor(ctx.sampleRate*1.8),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3)*(i<ctx.sampleRate*.006?i/(ctx.sampleRate*.006):1);}
    rev.buffer=ir;bus.gain.value=.3;dry.gain.value=.88;wet.gain.value=.16;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    wall.type="lowpass";wall.frequency.value=150;wall.Q.value=.7;wallG.gain.value=.55;wall.connect(wallG);wallG.connect(bus);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    function W(name){return !only||only.indexOf(name)>=0?wall:mute;}
    pump.connect(bus);                                                             /* the sustained voices go through here and bow to the bass drum */
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024);for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*2.4)/Math.tanh(2.4);}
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
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}
    function pan(dest,p){if(!ctx.createStereoPanner)return dest;var s=A("StereoPanner");s.pan.value=p;s.connect(dest);return s;}

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      if(log)log.push({k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,pos:step%16,ton:ph.ton});
      ring.push({m:m,t:t,e:t+dur});if(ring.length>260)ring=ring.filter(function(r){return r.e>t-1.5;});
    }

    /* ---- the beat ---- */
    /* the pump is written on a short-lived source that adds to the pump's gain, never on the gain itself:
       WebKit keeps every point ever scheduled on a param, and an hour of bass drums would make an iPad stutter */
    function duck(t,depth,len){
      if(ctx.createConstantSource){var k=A("ConstantSource");k.offset.value=0;k.offset.setValueAtTime(-depth,t);k.offset.linearRampToValueAtTime(0,t+len);
        k.connect(pump.gain);k.start(t);k.stop(t+len+.02);live.push({n:k,end:t+len+.02});}}
    function kick(t,v,dest,pumps){
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper");ws.curve=curve;o.type="sine";
      o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(46,t+.1);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.3);
      o.connect(g);g.connect(ws);ws.connect(dest);o.start(t);o.stop(t+.33);live.push({n:o,end:t+.33});
      if(pumps){N(t,.01,"highpass",3200,.7,v*.2,dest);duck(t,.45,E*2.2);}}
    function clap(t,v){var dd=D("drums");N(t,.02,"bandpass",1300,.9,v*.8,dd);N(t+.011,.02,"bandpass",1250,.9,v*.8,dd);N(t+.022,.16,"bandpass",1200,.8,v,dd);}
    function hat(t,v){N(t,.026,"highpass",9000,.7,v,D("drums"));}
    function crash(t,v){N(t,1.4,"highpass",5600,.5,v,D("drums"),.006);}
    function door(t,len,v){                 /* the bathroom door opens: noise climbs from the floor to the ceiling */
      var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;s.loop=true;f.type="bandpass";f.Q.value=1.2;
      f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(7000,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+len*.95);g.gain.linearRampToValueAtTime(.0001,t+len+.02);
      s.connect(f);f.connect(g);g.connect(D("drums"));s.start(t);s.stop(t+len+.05);live.push({n:s,end:t+len+.05});}

    /* ---- what plays the notes ---- */
    function gloss(t,ms,dur,v){             /* detuned saws, a bright filter that closes fast: the Y2K club chord */
      var g=A("Gain"),lp=A("BiquadFilter"),hp=A("BiquadFilter"),end=t+dur+.12;lp.type="lowpass";lp.Q.value=.8;hp.type="highpass";hp.frequency.value=220;
      lp.frequency.setValueAtTime(6200,t);lp.frequency.exponentialRampToValueAtTime(1600,t+Math.max(.12,dur));pluck(g,t,v,dur+.1);
      ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-11);O("sawtooth",f,t,end,lp,0);O("sawtooth",f,t,end,lp,12);note("stab",t,m,dur);});
      lp.connect(hp);hp.connect(g);g.connect(P("keys"));}
    function pad(t,ms,dur,v,open){          /* the same saws held long; the filter opens bar by bar while hope comes in */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.25;lp.type="lowpass";lp.Q.value=.6;lp.frequency.setValueAtTime(open,t);lp.frequency.linearRampToValueAtTime(open*1.35,t+dur);
      env(g,t,.08,v,dur*.85,dur*.2);ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-9);O("sawtooth",f,t,end,lp,9);note("pad",t,m,dur);});lp.connect(g);g.connect(P("pad"));}
    var slideFrom=0;
    function sub(t,m,dur,v){                /* the sub bass: a sine that slides in from the last note, a little grit on top */
      var f=mtof(m),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),o=A("Oscillator"),end=t+dur+.1;ws.curve=curve;lp.type="lowpass";lp.frequency.value=520;o.type="sine";
      o.frequency.setValueAtTime(slideFrom?mtof(slideFrom):f,t);o.frequency.exponentialRampToValueAtTime(f,t+(slideFrom?.06:.01));
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.setValueAtTime(v,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.08);
      o.connect(g);g.connect(ws);ws.connect(lp);lp.connect(P("bass"));o.start(t);o.stop(end);live.push({n:o,end:end});slideFrom=m;note("bass",t,m,dur);}
    function glitter(t,m,v){                /* a bell high up, struck and gone: the sequins */
      var f=mtof(m),g=A("Gain"),mo=A("Oscillator"),mg=A("Gain"),o=O("sine",f,t,t+.3,g);
      mo.frequency.value=f*3.5;mg.gain.setValueAtTime(f*1.2,t);mg.gain.exponentialRampToValueAtTime(f*.01,t+.12);mo.connect(mg);mg.connect(o.frequency);mo.start(t);mo.stop(t+.3);live.push({n:mo,end:t+.3});
      pluck(g,t,v,.26);g.connect(pan(D("keys"),(rnd()-.5)*1.4));note("glit",t,m,.18);}
    /* the dance-floor lead: glass, not a duck. Five saws spread a few cents apart and an octave sine on top, a soft attack,
       a lowpass that opens as the note blooms and never rings (no resonance, no vowel filter, no pitch scoop), a slow late vibrato,
       and a dotted-eighth echo behind it. It feeds its own fixed echo line, so nothing piles points onto a shared param */
    var echo=ctx.createDelay(1),echoFb=A("Gain"),echoLp=A("BiquadFilter"),echoOut=A("Gain");
    echoFb.gain.value=.22;echoLp.type="lowpass";echoLp.frequency.value=3200;echoOut.gain.value=.24;echo.delayTime.value=.33;
    echo.connect(echoLp);echoLp.connect(echoFb);echoFb.connect(echo);echoLp.connect(echoOut);echoOut.connect(pan(D("lead"),.35));
    function chirp(t,m,dur,v,from){
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.35,sp=[-14,-6,0,6,14],os=[];
      echo.delayTime.value=Math.min(.9,E*3);
      lp.type="lowpass";lp.Q.value=.3;lp.frequency.setValueAtTime(Math.min(5000,f*2.2),t);lp.frequency.linearRampToValueAtTime(Math.min(7500,f*4.5),t+Math.min(.18,dur*.6));
      var L=pan(lp,-.28),R=pan(lp,.28);
      sp.forEach(function(c,i){os.push(O("sawtooth",f,t,end,i%2?L:R,c));});
      var gl=A("Gain");gl.gain.value=.7;gl.connect(lp);var oc=O("sine",f*2,t,end,gl);       /* the glass: a clean octave on top */
      if(from){var r0=mtof(from)/f;os.forEach(function(o){o.frequency.setValueAtTime(f*r0,t);o.frequency.exponentialRampToValueAtTime(f,t+.07);});
        oc.frequency.setValueAtTime(2*f*r0,t);oc.frequency.exponentialRampToValueAtTime(2*f,t+.07);}                  /* a leap glides up or down to its note */
      os.push(oc);
      if(dur>.3){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=5.2;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+dur*.45);vg.gain.linearRampToValueAtTime(f*.004,t+dur);
        vb.connect(vg);os.forEach(function(o){vg.connect(o.frequency);});vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      env(g,t,.028,v*.42,dur*.8,.28);lp.connect(g);g.connect(D("lead"));var s2=A("Gain");s2.gain.value=.55;g.connect(s2);s2.connect(echo);note("lead",t,m,dur);}
    function voice(t,m,dur,v){              /* the bathroom voice: a soft sine and a breath before it, vibrato only once the note has settled */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.3,o=O("sine",f,t,end,lp),o2=O("triangle",f,t,end,lp,-4);
      lp.type="lowpass";lp.frequency.value=2400;N(t-.03,.07,"bandpass",1900,1.4,v*.12,D("lead"),.02);
      if(dur>.35){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=5;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+dur*.4);vg.gain.linearRampToValueAtTime(f*.007,t+dur);vb.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      env(g,t,.05,v,dur*.9,.25);lp.connect(g);g.connect(D("lead"));note("voice",t,m,dur);}
    function guitar(t,m,dur,v){             /* the close guitar: a plucked string, bright for an instant and then wood */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain"),dec=Math.max(.4,dur);lp.type="lowpass";lp.Q.value=.9;
      lp.frequency.setValueAtTime(Math.min(5200,f*8),t);lp.frequency.exponentialRampToValueAtTime(Math.max(500,f*1.6),t+dec*.6);
      O("triangle",f,t,t+dec+.05,lp);h.gain.value=.35;O("sawtooth",f,t,t+dec+.05,h,3);h.connect(lp);N(t,.015,"highpass",4000,.7,v*.25,D("keys"));
      pluck(g,t,v,dec);lp.connect(g);g.connect(pan(D("keys"),.18));note("gtr",t,m,dur);}
    var BELL=[[.5,.5,2.6],[1,1,2.2],[1.2,.4,1.6],[1.5,.25,1.1],[2,.32,.9],[2.51,.12,.6],[3,.08,.45]];   /* a carillon bell: hum, strike, the minor third every bell has, fifth, octave and the shimmer */
    function bell(t,m,dur,v){
      var f=mtof(m),g=A("Gain");g.gain.value=v;g.connect(pan(D("lead"),-.12));
      BELL.forEach(function(p){var gg=A("Gain"),end=t+p[2]+.05;pluck(gg,t,p[1],p[2]);O("sine",f*p[0],t,end,gg);gg.connect(g);});
      note("bell",t,m,dur);}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,x,lo){
      var off=x[0],q=x[1],r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||55;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>44)b-=12;while(b<33)b+=12;
      var vo=sh.v.map(function(v){return base+v;}),o={q:q,n:x[2]+SUF[q],b:b,vo:vo,five:b+7,oct:b+12,third:b+sh.v[0],s:sh.s.map(function(v){return (r+v)%12;}),tn:sh.t.map(function(v){return (r+v)%12;})};
      o.H=vo.concat(vo.map(function(v){return v+12;}),vo.map(function(v){return v+24;}),vo.map(function(v){return v+36;}),[b,o.five,o.oct,o.third,o.five+12]);   /* everything the band may play on this chord */
      return o;}
    function semi(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function rub(m,H){for(var i=0;i<H.length;i++)if(semi(m,H[i]))return true;return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.2)continue;if(semi(m,r.m))return true;}return false;}
    function related(h){   /* the next song: most often in the key hope was just in, otherwise a fourth, a fifth or a third away from it */
      var cnd=[];[0,5,7,9,3].forEach(function(dd,i){var pc=(h+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3,2,2,1.5,1][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS);
    }
    function avail(c,lo,hi,strong,t,d){
      var set=strong?c.tn:c.s,L=[],m;
      for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!busy(m,t,d))L.push(m);
      return L;
    }
    function nearest(L,m){var b=0,dd=99,i,x;for(i=0;i<L.length;i++){x=Math.abs(L[i]-m);if(x<dd){dd=x;b=i;}}return b;}

    /* ---- melody: a rhythm per bar, a contour, and memory, so the repeat is recognised ---- */
    function cell(kind){
      var Wt=kind==="chirp"?[.9,0,.5,.4,.6,0,.5,.3,.8,0,.5,.4,.6,0,.3,0]:kind==="voice"?[.9,0,0,.2,.4,0,.3,0,.6,0,0,.3,0,0,0,0]:[.9,0,.3,0,.7,0,.3,0,.8,0,.3,0,.6,0,0,0],on=[],i;
      for(i=0;i<16;i++)if(rnd()<Wt[i])on.push(i);
      if(on.length<(kind==="voice"?2:3))on=kind==="voice"?[0,8]:[0,4,8,12];if(on.length>8)on=on.slice(0,8);
      return on.map(function(x,j){var nx=j<on.length-1?on[j+1]:16;return [x,Math.min(nx-x,j===on.length-1?(kind==="voice"?6:4):(kind==="voice"?6:3))];});
    }
    function contour(n){var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2,0]);o.push(s);p=s;}return o;}

    var queue=[],nextT=null;
    function phrase(T,role,lastOne){
      var sec=SEC[role],ton=sec<2?T.ton+9:T.ton+2,round=T[role],bars=[],i;
      for(i=0;i<8;i++)bars.push(mk(ton,sec===0&&i>=4?T.L[i%4]:round[i%4]));
      if(sec===0&&rnd()<.5)bars[7]=mk(ton,[7,"s7","v"]);                                    /* the dance floor turns over on a suspended v */
      if(sec===2&&lastOne)bars[7]=mk(ton,[0,"M","I"]);                                       /* the last bar of the song is home */
      var kind=sec===0?"chirp":sec===1?"voice":"bell";
      var P={sec:sec,role:role,ton:ton,T:T.ton,bpm:T.bpm,bars:bars,last:lastOne,mel:{},home:sec===0?64:sec===1?69:79,
        a:cell(kind),b:cell(kind),stab:pick(STABS),sub:pick(SUBS),pick:pick(PICK)};
      P.ca=contour(P.a.length);P.cb=contour(P.b.length);
      if(sec===0){var r=pick(HOOKR),a=pick(HOOKS[r.length]),e=a.charAt(a.length-1);
        P.hk={r:r,a:a,b:a.slice(0,-1)+pick("dfa".replace(e,"").split(""))};}                  /* the answer half repeats the call and ends elsewhere */
      return P;
    }
    function compose(start){
      var ton=nextT!=null?nextT:pick(KEYS);nextT=related(ton+2);
      var T={ton:ton,bpm:opts.bpm||124+Math.floor(rnd()*9),S:pick(SLAY),L:pick(LIFT),M:pick(ROOM),N:pick(HOPE)};
      var form=start===1?["M","S","N"]:start===2?["N","S","M","N"]:pick(FORMS),i;
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1));
    }

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,heard=null,last=72,climb=0;
    if(!queue.length)compose();
    var E=60/ph.bpm/4,next=ctx.currentTime+.12;      /* E — one sixteenth */
    function hum(){return (rnd()-.5)*.008;}

    function sing(c,ev,j,cl,cont,lo,hi,t,d){
      var strong=ev[1]>=3||ev[0]===0,L=avail(c,Math.max(lo,ph.home-7),Math.min(hi,ph.home+9),strong,t,d),m,i;
      if(L.length<2)L=avail(c,lo,hi,false,t,d);
      if(!L.length)return null;
      var key=(bar%2)+":"+cl+":"+j,memo=ph.mel[key];
      if(memo!=null&&bar>=4&&L.indexOf(memo)>=0&&rnd()<.85)m=memo;                              /* on the repeat the tune is recognised */
      else{i=nearest(L,j===0&&bar%4===0?ph.home:last);i+=j===0?0:cont[j]||0;m=L[Math.max(0,Math.min(L.length-1,i))];}
      last=m;if(bar<4)ph.mel[key]=m;return m;
    }
    function tune(c,pos,left,lo,hi,t,play,len){
      var cl=bar%2?ph.b:ph.a,cont=bar%2?ph.cb:ph.ca,m,d;
      cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=Math.min(E*ev[1]*len,E*(left-.3));m=sing(c,ev,j,bar%2?"b":"a",cont,lo,hi,t,d);if(m!=null)play(t+hum(),m,d);});
    }

    var anc=null,hookLast=null;
    function hook(c,pos,t){
      var r=ph.hk.r,toks=bar%2?ph.hk.b:ph.hk.a,j,ev=null;
      for(j=0;j<r.length;j++)if(r[j][0]===pos){ev=r[j];break;}
      if(!ev)return;
      var d=E*ev[1]*.92,lift=bar>=4,lo=55,hi=81,A=avail(c,lo,hi,false,t,d),S=avail(c,lo,hi,true,t,d),tok=toks.charAt(j),m,want;
      if(!A.length)return;if(!S.length)S=A;
      if(j===0||anc==null)anc=S[nearest(S,ph.home+(lift?5:0))];                              /* the anchor: the chord tone nearest the middle of the voice, a fourth higher in the lift */
      want=tok==="o"?anc+12:tok==="f"?anc+7:tok==="d"?anc-3:anc;
      if(want>hi)want-=12;
      if(tok==="d"){var below=S.filter(function(x){return x<anc;});m=below.length?below[below.length-1]:A[nearest(A,want)];}
      else m=A.indexOf(want)>=0?want:A[nearest(A,want)];
      var accent=pos%4!==0;                                                                     /* the notes off the beat are the loud ones */
      chirp(t+hum(),m,d,accent?.15:.11,hookLast!=null&&Math.abs(hookLast-m)>=5?hookLast:0);
      hookLast=m;last=m;
    }

    function tick(t){
      var pos=step%16,S=ph.sec,c=ph.bars[bar],left=16-pos,i,m;
      heard=c;
      if(S===0){
        /* «Слейтер»: the dance floor */
        if(pos%4===0)kick(t,.52,D("drums"),true);
        if(pos===4||pos===12)clap(t+hum(),.3);
        hat(t+hum(),pos%4===2?.13:.06);
        if(bar%4===3&&pos>=12)hat(t+E/2,.07);                                                  /* the little roll before the next four bars */
        if((bar===0||bar===4)&&pos===0)crash(t,bar?.12:.15);
        var answer=bar%4===3;                                                                   /* call and response: the hook sings, the chords and the bass answer */
        if(ph.stab.indexOf(pos)>=0&&(answer||pos>=10))gloss(t+hum(),c.vo.slice(0,3).map(function(x){return bar>=4?x+12:x;}),E*1.4,answer?.15:.12);
        if(answer){for(i=0;i<RIFF.length;i++)if(RIFF[i][0]===pos){var rr=RIFF[i][1];sub(t,rr==="o"?c.oct:rr==="f"?c.five:c.b,E*2,.21);}}
        else if(ph.sub.indexOf(pos)>=0)sub(t,pos===0?c.b:pick([c.b,c.oct,c.five]),E*Math.min(left-.5,6),.2);
        if(bar>=4&&pos%2===0&&rnd()<.55){var G=avail(c,84,100,false,t,.18);if(G.length)glitter(t+hum(),pick(G),.045);}   /* the sequins come out only in the lift */
        if(!answer)hook(c,pos,t);
      }else if(S===1){
        /* «Міцкі»: the bathroom. The club only thumps through the wall; the guitar is close, the voice closer */
        var hush=bar===7&&pos>=8;                                                               /* the last half-bar: everything stops, even the wall */
        if(hush){if(pos===8)door(t+E*2,E*6,.05);}
        else{
          if(pos%4===0)kick(t,.5,W("drums"),false);
          if(pos===0)pad(t,c.vo.slice(0,3),E*(bar===7?7.5:15.5),.05,380);
          if(pos===0&&bar%4!==3)sub(t,c.b+12,E*(bar===7?7:14),.09);
          if(bar%4===3){                                                                       /* the pause: one strum, left to ring */
            if(pos===0){var st=c.vo.slice(0,3).concat([c.vo[0]+12]);st.forEach(function(x,ii){guitar(t+ii*.018,x,E*12,.12);});}
          }else if(pos%2===0){var V=c.vo.concat([c.vo[0]+12,c.vo[1]+12]);guitar(t+hum(),V[ph.pick[pos>>1]],E*3,.12);}
          if(bar%4!==3)tune(c,pos,left,62,79,t,function(tt,mm,dd){voice(tt,mm,dd,.16);},.95);
        }
      }else{
        /* «Надія»: the door is open, a whole tone higher, and a carillon carries the tune home */
        if(pos%4===0)kick(t,.5,D("drums"),true);
        if(pos===4||pos===12)clap(t+hum(),.27);
        hat(t+hum(),pos%4===2?.12:.055);
        if((bar===0||bar===4)&&pos===0)crash(t,.16);
        if(pos===0)pad(t,c.vo.slice(0,3).map(function(x){return x+12;}),E*15.5,.045,700+bar*600);
        if(pos===0||pos===8)sub(t,pos===0?c.b:c.five,E*7,.19);
        if(pos%2===0&&rnd()<.4){var G2=avail(c,86,100,false,t,.18);if(G2.length)glitter(t+hum(),pick(G2),.04);}
        if(bar===7){                                                                            /* the way home: a climb through the chord, never down */
          if(pos===0)climb=0;
          if(pos%2===0){var up=avail(c,Math.max(74+pos,climb+1),96,false,t,E*1.8);if(up.length){climb=up[0];bell(t,climb,E*1.8,.1);}}
        }else tune(c,pos,left,72,91,t,function(tt,mm,dd){bell(tt,mm,dd,.11);},.9);
      }
      step++;
      if(step%16===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/4;last=ph.home;if(ph.sec===1)slideFrom=0;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next;made=[];tick(next);
          for(var i=l0;i<live.length;i++)if(live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];try{bus.disconnect();}catch(e){}try{wallG.disconnect();}catch(e){}try{echoOut.disconnect();echoFb.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec<2?PC[ph.ton%12]+" мінор":PCM[ph.ton%12]+" мажор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:""};}
    };
  }};
})();
