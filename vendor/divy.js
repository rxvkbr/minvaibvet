/* «Діви» — 104.5 FM, суміш: Mariah Carey × Britney Spears під біти в дусі Charli xcx.
   Нескінченний інструментальний поп, який браузер пише наживо за правилами теорії.
   Це стилізація жанрів, а не переспів: жодної мелодії, слова, семпла чи голосу артисток тут немає —
   їхні пісні слухайте в них самих.

   Три манери (такт на шістнадцять шістнадцятих, 122–132 удари на хвилину):
     «Брітні» — куплет у мінорі: чотириакордове коло (i–VI–III–VII та споріднені), відривчасті акорди, синкопований бас,
                короткий гачок із повторюваних нот, який упізнається з другого такту;
     «Мерая»  — приспів у паралельному мажорі: пишні акорди (нони, великі септими, затримання перед домінантою),
                хаус-рояль, дзвіночок співає довгими нотами, наприкінці речення мелізм униз по ладу,
                а зрідка й нота «свисткового» регістру високо над усім;
     «Чарлі»  — клубний злам: довгий бас із ковзанням, акорд, що «дихає» під кожну бочку, і короткі вигуки-зрізи.
   Біт скрізь клубний: бочка, оплеск на другу й четверту, шістнадцяті на тарілці з дрібом наприкінці речення,
   і все, що тягнеться, пригинається під бочку.
   Форма: пісня з восьмитактових розділів (куплет, приспів, злам), далі нова пісня в спорідненій тональності
   або на тон вище, як останній приспів у дев'яностих.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою.

   VV_DIVY.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать). */
(function(){
  "use strict";
  if(window.VV_DIVY)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Мерая","Брітні","Чарлі"];
  var KEYS=[45,47,48,49,50,52,53,54,55];           /* minor tonics; the chorus lives a minor third above, in the relative major */
  var MINOR={9:"ля",11:"сі",0:"до",1:"до-дієз",2:"ре",4:"мі",5:"фа",6:"фа-дієз",7:"соль"},MAJOR={0:"до",2:"ре",3:"мі-бемоль",4:"мі",5:"фа",7:"соль",8:"ля-бемоль",9:"ля",10:"сі-бемоль"};
  /* v — the chord above its root; s — what the melody may sing over it (no two of them a semitone apart); t — where a long note may rest */
  var Q={
    M:{v:[4,7,12,16],s:[0,2,4,7,9],t:[0,4,7]},
    M9:{v:[4,7,12,14],s:[0,2,4,7,9],t:[0,2,4,7]},
    M7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    m:{v:[3,7,12,15],s:[0,3,5,7,10],t:[0,3,7]},
    sus:{v:[5,7,10,12],s:[0,2,5,7,10],t:[0,5,7,10]},
    D:{v:[4,7,12,16],s:[0,4,7,10],t:[0,4,7]}
  };
  var SUF={M:"",M9:"add9",M7:"Δ",m7:"m⁷",m:"m",sus:"sus",D:""};
  /* four-chord rounds, one bar each: [semitones above the minor tonic, quality, name] */
  var VERSE=[[[0,"m7","i"],[8,"M7","VI"],[3,"M","III"],[10,"M","VII"]],[[0,"m","i"],[10,"M","VII"],[8,"M7","VI"],[7,"D","V"]],[[0,"m7","i"],[5,"m7","iv"],[8,"M7","VI"],[7,"D","V"]],
             [[8,"M7","VI"],[10,"M","VII"],[0,"m7","i"],[0,"m","i"]],[[0,"m7","i"],[3,"M","III"],[10,"M","VII"],[5,"m7","iv"]]];
  var CHORUS=[[[3,"M9","I"],[10,"M","V"],[0,"m7","vi"],[8,"M7","IV"]],[[8,"M7","IV"],[10,"M","V"],[7,"m7","iii"],[0,"m7","vi"]],[[3,"M9","I"],[0,"m7","vi"],[5,"m7","ii"],[10,"sus","V"]],
              [[8,"M7","IV"],[7,"m7","iii"],[5,"m7","ii"],[10,"sus","V"]],[[3,"M9","I"],[7,"m7","iii"],[8,"M7","IV"],[10,"sus","V"]]];
  var DROP=[[[0,"m","i"],[0,"m","i"],[8,"M","VI"],[8,"M","VI"]],[[0,"m","i"],[0,"m","i"],[8,"M","VI"],[10,"M","VII"]],[[0,"m","i"],[3,"M","III"],[8,"M","VI"],[10,"M","VII"]]];
  var FORMS=[["A","B","D"],["A","A","B","D"],["A","B","D","B"],["A","B","A","B","D"]];
  /* where things fall on the sixteen steps of a bar */
  var STABS=[[0,3,6,10,12],[0,3,6,8,11,14],[2,5,8,11,14],[0,6,8,14]],                 /* the house piano in the chorus */
      JABS=[[0,3,6,8,11,14],[0,2,3,8,10,11],[0,4,7,8,12,15],[0,3,8,11]],              /* the staccato chords of the verse */
      KICKS=[[0,7,8],[0,6,8,15],[0,8,10],[0,3,8,11]],                                 /* the verse's bass drum: one and three, with a push */
      RIFFS=[[[0,2,"b"],[3,1,"b"],[6,2,"oct"],[10,1,"b"],[12,2,"five"],[14,2,"b"]],[[0,3,"b"],[6,1,"oct"],[8,2,"b"],[11,1,"five"],[14,2,"oct"]],[[0,1,"b"],[2,1,"b"],[3,2,"oct"],[8,1,"b"],[10,1,"b"],[11,2,"five"]]],
      CHOPS=[[3,6,11,14],[2,3,10,11],[6,7,14],[3,7,11,15]];

  window.VV_DIVY={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a club, so a firm compressor and a short bright plate ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain();
    comp.threshold.value=-14;comp.knee.value=10;comp.ratio.value=3.5;comp.attack.value=.008;comp.release.value=.18;
    var len=Math.floor(ctx.sampleRate*1.6),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3.2)*(i<ctx.sampleRate*.006?i/(ctx.sampleRate*.006):1);}
    rev.buffer=ir;bus.gain.value=.29;dry.gain.value=.88;wet.gain.value=.16;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    pump.connect(bus);                                                             /* everything sustained goes through here and ducks under the bass drum */
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var hall=ctx.createGain();hall.gain.value=0;                                    /* (the lead needs no extra room in a club) */
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024);for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*2.6)/Math.tanh(2.6);}   /* a soft clip: the bass drum and the long bass get their grit from it */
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
    /* every pitched note is written down: the log is for checking, the ring is what the singer listens to before choosing a note */

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      if(log)log.push({k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,ton:ph.ton});
      if(kind!=="pass"){ring.push({m:m,t:t,e:t+dur});if(ring.length>260)ring=ring.filter(function(r){return r.e>t-1.5;});}
    }

    /* ---- the beat ---- */
    /* the pump: each bass drum pushes the sustained voices down and lets them climb back. It is written on a short-lived source of its own that adds
       to the pump's gain, never on the gain itself: WebKit keeps every point ever scheduled on a param, and after an hour of bass drums
       the iPad spent its audio time walking that list, and the music stuttered. */
    function duck(t,depth,len){
      if(ctx.createConstantSource){var k=A("ConstantSource");k.offset.value=0;k.offset.setValueAtTime(-depth,t);k.offset.linearRampToValueAtTime(0,t+len);
        k.connect(pump.gain);k.start(t);k.stop(t+len+.02);live.push({n:k,end:t+len+.02});return;}
      pump.gain.cancelScheduledValues(t);pump.gain.setValueAtTime(1-depth,t);pump.gain.linearRampToValueAtTime(1,t+len);}
    function kick(t,v){                   /* a hard, short bass drum; the pads bow to it */
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper");ws.curve=curve;o.type="sine";
      o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(46,t+.11);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.24);
      o.connect(g);g.connect(ws);ws.connect(D("drums"));o.start(t);o.stop(t+.26);live.push({n:o,end:t+.26});N(t,.012,"highpass",3000,.7,v*.25,D("drums"));
      duck(t,.68,E*2.9);}
    function clap(t,v){[0,.011,.022].forEach(function(dl,i){N(t+dl,i<2?.02:.16,"bandpass",1300,1.1,v*(i<2?.7:1),D("drums"));});N(t,.05,"bandpass",2600,5,v*.6,D("drums"));}
    function snare(t,v){N(t,.13,"bandpass",2100,.9,v,D("drums"));var g=A("Gain");pluck(g,t,v*.6,.09);O("triangle",196,t,t+.1,g);g.connect(D("drums"));}
    function hat(t,v){N(t,.03,"highpass",8200,.7,v,D("drums"));}
    function ohat(t,v){N(t,.16,"highpass",7000,.6,v,D("drums"),.004);}
    function riser(t,dur,v){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;s.loop=true;f.type="bandpass";f.Q.value=1.4;
      f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(7000,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+dur*.95);g.gain.linearRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(D("drums"));s.start(t);s.stop(t+dur+.02);live.push({n:s,end:t+dur+.02});}

    /* ---- what plays the notes ---- */
    function keys(t,ms,dur,v){            /* the house piano: the grand from 88.1, played short and bright */
      ms.forEach(function(m,i){var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),g2=A("Gain"),g3=A("Gain"),tt=t+i*.008,decay=Math.max(.4,dur*1.25),end=tt+decay+.05;
        lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(5200,f*5+600),tt);lp.frequency.exponentialRampToValueAtTime(Math.max(280,f*1.5),tt+Math.min(1.6,dur+.4));
        g.gain.setValueAtTime(.0001,tt);g.gain.exponentialRampToValueAtTime(v,tt+.006);g.gain.exponentialRampToValueAtTime(v*.45,tt+.1);g.gain.exponentialRampToValueAtTime(.0001,tt+decay);
        g2.gain.value=.25;g3.gain.value=.5;O("triangle",f,tt,end,lp);O("sine",f*2.003,tt,end,g2);O("sine",f*.999,tt,end,g3);g2.connect(lp);g3.connect(lp);
        lp.connect(g);g.connect(D("keys"));note("keys",t,m,dur);});}
    function sub(t,m,dur,v,kind){         /* the round bass under the chorus and the verse */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain");lp.type="lowpass";lp.frequency.value=380;env(g,t,.008,v,dur,.06);h.gain.value=.4;
      O("sine",f,t,t+dur+.1,lp);O("sawtooth",f,t,t+dur+.1,h);h.connect(lp);lp.connect(g);g.connect(P("bass"));note(kind||"bass",t,m,dur);}
    var slideFrom=0;
    function long808(t,m,dur,v){          /* the long bass of the breakdown: it slides in from the last note and growls a little */
      var f=mtof(m),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),o=A("Oscillator"),end=t+dur+.12;ws.curve=curve;lp.type="lowpass";lp.frequency.value=520;o.type="sine";
      o.frequency.setValueAtTime(slideFrom?mtof(slideFrom):f*1.5,t);o.frequency.exponentialRampToValueAtTime(f,t+(slideFrom?.09:.04));
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);
      o.connect(g);g.connect(ws);ws.connect(lp);lp.connect(P("bass"));o.start(t);o.stop(end);live.push({n:o,end:end});slideFrom=m;note("bass",t,m,dur);}
    function pad(t,ms,dur,v,open){        /* detuned saws behind a filter; it breathes with the bass drum */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.2;lp.type="lowpass";lp.Q.value=.6;lp.frequency.setValueAtTime(700+2600*(open||0),t);lp.frequency.linearRampToValueAtTime(1000+3200*(open||0),t+dur);
      env(g,t,.04,v,dur,.14);ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-11);O("sawtooth",f,t,end,lp,9);note("pad",t,m,dur);});lp.connect(g);g.connect(P("pad"));}
    function jab(t,ms,dur,v){             /* the verse's short, dry chord */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.Q.value=2;lp.frequency.setValueAtTime(3600,t);lp.frequency.exponentialRampToValueAtTime(500,t+.13);pluck(g,t,v,.16);
      ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,t+.2,lp,-6);O("square",f,t,t+.2,lp,5);note("jab",t,m,dur);});lp.connect(g);g.connect(D("keys"));}
    function bell(t,m,v,dec,kind){        /* celesta / vibraphone */
      dec=dec||1.4;var f=mtof(m),g=A("Gain");pluck(g,t,v,dec);O("sine",f,t,t+dec+.05,g);
      var h=A("Gain");h.gain.setValueAtTime(.35,t);h.gain.exponentialRampToValueAtTime(.001,t+.25);O("sine",f*4,t,t+.3,h);h.connect(g);
      var h2=A("Gain");h2.gain.value=.12;O("sine",f*2,t,t+dec,h2);h2.connect(g);g.connect(D("lead"));note(kind||"bell",t,m,Math.min(dec*.6,.6));}
    function hook(t,m,dur,v){             /* the verse's lead: a plucked synth, dry and close */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),h=A("Gain"),dec=Math.max(.16,dur*1.3);lp.type="lowpass";lp.Q.value=1.4;lp.frequency.setValueAtTime(Math.min(6000,f*7),t);lp.frequency.exponentialRampToValueAtTime(Math.max(500,f*1.5),t+dec*.8);
      pluck(g,t,v,dec);h.gain.value=.45;O("triangle",f,t,t+dec+.05,lp);O("sawtooth",f,t,t+dec+.05,h,6);h.connect(lp);lp.connect(g);g.connect(D("lead"));note("lead",t,m,dur);}
    function whistle(t,m,dur,v){          /* one note far above everything: a sine that slides up into place and trembles */
      var f=mtof(m),g=A("Gain"),end=t+dur+.2,o=O("sine",f,t,end,g),vb=A("Oscillator"),vg=A("Gain");
      o.frequency.setValueAtTime(f*.94,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);vb.frequency.value=6;vg.gain.setValueAtTime(0,t+.12);vg.gain.linearRampToValueAtTime(f*.008,t+dur);vb.connect(vg);vg.connect(o.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});
      env(g,t,.04,v,dur,.16);g.connect(D("lead"));note("whistle",t,m,dur);}
    function chop(t,m,v){                 /* a clipped shout made of a saw and two resonances — a synth, not a voice */
      var f=mtof(m),g=A("Gain"),f1=A("BiquadFilter"),f2=A("BiquadFilter"),o=O("sawtooth",f,t,t+.17,f1);o.connect(f2);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.95,t+.14);
      f1.type="bandpass";f1.frequency.value=820;f1.Q.value=5;f2.type="bandpass";f2.frequency.value=1250;f2.Q.value=7;pluck(g,t,v*9,.15);f1.connect(g);f2.connect(g);g.connect(D("lead"));note("chop",t,m,.12);}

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
    function related(t){   /* the next song: a whole tone up (the last-chorus lift), a fourth or fifth away, or a third */
      var cnd=[];[2,5,7,3,9,1].forEach(function(dd,i){var pc=(t+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3.5,2.5,2.5,1.5,1.5,1.2][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS.filter(function(kk){return kk!==t;}));
    }

    /* ---- melody ---- */
    function cell(st){     /* where the notes of one bar fall. The verse: short, syncopated, close together. The chorus: on the beats, and long */
      var W=st===1?[.9,0,.15,.55,0,.1,.6,.2,.75,0,.2,.5,.1,0,.55,.2]:[.85,0,0,.2,.5,0,.3,0,.7,0,.2,.2,.45,0,.3,0],on=[],i;
      for(i=0;i<16;i++)if(rnd()<W[i])on.push(i);
      if(on.length<3)on=st===1?[0,3,6,8,11]:[0,4,8,12];if(on.length>7)on=on.slice(0,7);
      return on.map(function(x,j){var nx=j<on.length-1?on[j+1]:16,l=nx-x;return [x,st===1?Math.min(l,j===on.length-1?3:2):Math.min(l,6)];});
    }
    function contour(n){   /* steps along the allowed notes; a leap is answered by a step back */
      var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2]);o.push(s);p=s;}return o;
    }
    function stutter(n){   /* the hook: the same note again and again, then a step */
      var o=[0],i;for(i=1;i<n;i++)o.push(pick([0,0,0,1,-1,0,2,-2]));return o;
    }
    function material(st,ton){
      var a=cell(st),b=cell(st),x=ton+3+pick(st===1?[9,9,4,0]:[0,4,7,7]),base=st===1?67:72;      /* the verse circles the minor tonic, the chorus a note of the major chord */
      return {a:a,b:b,ca:st===1?stutter(a.length):contour(a.length),cb:st===1?stutter(b.length):contour(b.length),home:base+((x-base)%12+12)%12,mel:{}};
    }
    var queue=[],nextTon=null;
    function phrase(T,role,last,pivot){
      var st=role==="B"?0:role==="A"?1:2,round=T[role],M=T.mat[role],bars=[],i,cl,P;
      for(i=0;i<8;i++)bars.push([mk(T.ton,round[i%4])]);
      if(st<2&&rnd()<.6)bars[7]=[mk(T.ton,st===0?[10,"sus","V"]:[7,"D","V"])];                   /* the last bar turns the round over */
      if(pivot!=null)bars[7]=[bars[7][0],mk(pivot,[7,"D","V"])];                                    /* the next song is announced by its dominant */
      P={sec:st,role:role,ton:T.ton,bpm:T.bpm,bars:bars,first:bars[0][0],plan:[],cont:[],anchor:[],run:[],memo:M?M.mel:{},home:M?M.home:72,fresh:last?6:-1,
        stab:pick(STABS),jab:pick(JABS),kick:pick(KICKS),riff:pick(RIFFS),chop:pick(CHOPS),high:st===0&&rnd()<.6?7:-1};
      for(i=0;i<8;i++){
        cl=st===2?null:st===1?(i%2?"b":"a"):(i%4===3?null:(i%2?"b":"a"));                           /* the chorus rests in every fourth bar, and the melisma goes there */
        P.plan.push(cl?M[cl]:null);P.cont.push(cl?M["c"+cl]:null);P.anchor.push(null);P.run.push(st===0&&i%4===3);
      }
      if(st===0){P.anchor[0]=M.home;P.anchor[2]=M.home+pick([2,4,5]);P.anchor[4]=M.home;P.anchor[6]=M.home+pick([5,7,9]);}   /* the chorus climbs */
      if(st===1){P.anchor[0]=M.home;P.anchor[4]=M.home;P.anchor[6]=M.home+pick([3,5]);}
      return P;
    }
    function compose(start){
      var ton=nextTon!=null?nextTon:pick(KEYS);nextTon=related(ton);
      var T={ton:ton,bpm:opts.bpm||122+Math.floor(rnd()*11),A:pick(VERSE),B:pick(CHORUS),D:pick(DROP)};
      T.mat={A:material(1,ton),B:material(0,ton)};
      var form=start===0?["B","A","B","D"]:start===2?["D","A","B"]:pick(FORMS),i;
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1,i===form.length-1?nextTon:null));
    }

    /* ---- the singer ---- */
    var last=72;
    function avail(c,cN,lo,hi,strong,t,d){
      var set=strong?c.tn:c.s,L=[],m;
      for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!(cN&&rub(m,cN.H))&&!busy(m,t,d))L.push(m);
      return L;
    }
    function after(pos){var b=ph.bars[bar];if(b.length>1&&pos<8)return b[1];if(bar<7)return ph.bars[bar+1][0];return queue.length?queue[0].first:null;}
    function sing(c,pos,ticks,lo,hi,j,ev,t,d){
      var edge=ph.bars[bar].length>1&&pos<8?8:16,cN=(pos+ticks-edge)*E>=.2?after(pos):null;       /* a note that rings into the next chord must suit it too */
      var strong=ev[1]>=3,lo2=Math.max(lo,ph.home-7),hi2=Math.min(hi,ph.home+10),L=avail(c,cN,lo2,hi2,strong,t,d),m,i,best=0,dd=99,base,x;   /* the tune keeps to its tessitura */
      if(L.length<2&&strong)L=avail(c,cN,lo2,hi2,false,t,d);
      if(L.length<2)L=avail(c,cN,lo,hi,false,t,d);
      if(!L.length)return null;
      var memo=ph.memo[bar]&&ph.memo[bar][j];
      if(memo!=null&&bar!==ph.fresh&&L.indexOf(memo)>=0&&rnd()<.82)m=memo;                         /* on the repeat the tune is recognised */
      else{
        base=j===0&&ph.anchor[bar]!=null?ph.anchor[bar]:last;
        for(i=0;i<L.length;i++){x=Math.abs(L[i]-base);if(x<dd){dd=x;best=i;}}
        if(!(j===0&&ph.anchor[bar]!=null))best+=ph.cont[bar][j]||0;
        m=L[Math.max(0,Math.min(L.length-1,best))];
      }
      last=m;(ph.memo[bar]=ph.memo[bar]||[])[j]=m;return m;
    }
    function hum(){return (rnd()-.5)*.012;}  /* a human hand is never exactly on the grid */
    var rn=79;
    function runNote(c,cN,t,d){           /* the melisma: the highest free note of the chord's scale below the last one — it only ever goes down, and stops when it runs out of room */
      var L=avail(c,cN,60,90,false,t,d),i;for(i=L.length-1;i>=0;i--)if(L[i]<rn){rn=L[i];return rn;}return null;}

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,heard=null;
    if(!queue.length)compose();
    var E=60/ph.bpm/4,next=ctx.currentTime+.12;      /* E — one sixteenth; sixteen to the bar */
    last=ph.home;

    function tick(t){
      var pos=step%16,S=ph.sec,b=ph.bars[bar],sp=b.length>1,c=b[sp&&pos>=8?1:0],nx=after(pos),cl=ph.plan[bar],edge=sp&&pos<8?8:16,left=edge-pos,cN,m,d;
      heard=c;
      /* the beat */
      if(S===1){if(ph.kick.indexOf(pos)>=0)kick(t,pos===0?.6:.5);}else if(pos%4===0)kick(t,pos===0?.62:.56);
      if(pos===4||pos===12){clap(t,S===2?.36:.3);if(S===1)snare(t,.26);}
      hat(t+hum(),pos%4===2?.3:pos%2?.1:.18);if(S!==1&&pos%4===2)ohat(t,.2);
      if(bar%4===3&&pos>=13)hat(t+E/2,.15);                                                        /* the roll before the next line */
      if(S===2&&bar===7&&pos===0)riser(t,E*15.5,.16);
      if(S===0){
        /* «Мерая»: the chorus — pad, house piano, bouncing bass, a bell that sings */
        if(pos===0||(sp&&pos===8))pad(t,c.vo,E*(left-.3),.07,.25);
        if(ph.stab.indexOf(pos)>=0)keys(t+hum(),c.vo.slice(0,3),E*Math.min(1.8,left-.15),.2);
        if(pos%4===0)sub(t,c.b,E*1.7,.2);else if(pos%4===2)sub(t,c.oct,E*1.5,.15);
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=E*ev[1]*.92;m=sing(c,pos,ev[1]*.92,64,88,j,ev,t,d);if(m!=null){bell(t+hum(),m,.46,Math.max(.4,d*1.5),"lead");rn=m;}});
        else if(ph.run[bar]){
          if(pos>=2&&pos<=9){d=E*(pos===9?3:.9);cN=(pos+(pos===9?3:.9)-edge)*E>=.2?nx:null;m=runNote(c,cN,t,d);if(m!=null)bell(t+hum(),m,pos===9?.42:.3,pos===9?.8:.3,"run");}   /* down the scale in sixteenths, landing on a long note */
          if(bar===ph.high&&pos===12){d=E*3.4;cN=(pos+3.4-edge)*E>=.2?nx:null;var L=avail(c,cN,91,101,true,t,d);if(L.length)whistle(t,L[Math.min(L.length-1,1)],d,.07);}                    /* and, now and then, the note above all notes */
        }
      }else if(S===1){
        /* «Брітні»: the verse — dry chords, a syncopated bass, a hook made of one note said many times */
        if(pos===0||(sp&&pos===8))pad(t,[c.vo[0],c.vo[2]],E*(left-.3),.045,0);
        if(ph.jab.indexOf(pos)>=0)jab(t+hum(),c.vo.slice(0,3),E*.9,.3);
        ph.riff.forEach(function(r){if(r[0]===pos)sub(t,c[r[2]],E*Math.min(r[1],left-.1)*.9,.22);});
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;d=E*ev[1]*.92;m=sing(c,pos,ev[1]*.92,62,84,j,ev,t,d);if(m!=null)hook(t+hum(),m,d,.5);});
      }else{
        /* «Чарлі»: the breakdown — a long sliding bass, a chord that opens up bar by bar, and clipped shouts */
        if(pos===0||(sp&&pos===8))pad(t,c.vo,E*(left-.3),.08,bar/8);
        if(pos===0)long808(t,c.b,E*Math.min(7,left-.3),.12);
        if(pos===10&&!sp)long808(t,c.oct,E*1.8,.085);
        if(pos===13&&!sp)long808(t,c.five,E*2.4,.09);
        if(ph.chop.indexOf(pos)>=0&&bar%4!==3)chop(t+hum(),c.vo[bar%2?3:2],.36);
        if(bar%4===3&&pos%2===0&&pos>=8)chop(t+hum(),c.vo[2+(pos>>1)%2],.28);                       /* the shouts crowd together before the turn */
      }
      step++;
      if(step%16===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/4;if(ph.sec<2)last=ph.home;if(ph.sec!==2)slideFrom=0;}}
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
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec===0?(MAJOR[(ph.ton+3)%12]||"")+" мажор":(MINOR[ph.ton%12]||"")+" мінор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:""};}
    };
  }};
})();
