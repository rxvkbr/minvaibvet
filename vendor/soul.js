/* «Соул» — 101.1 FM, суміш: Amy Winehouse × RAYE, а на Різдво — Щедрик у соулі.
   Нескінченна інструментальна п'єса, яку браузер пише наживо за правилами теорії, а не грає з нот.
   Це стилізація жанру, а не переспів: жодної мелодії, слова, семпла чи голосу артисток тут немає —
   їхні пісні слухайте в них самих.

   Що вирішують правила:
     гармонія — функційний ланцюжок у мінорі з каденціями на четвертому й восьмому такті; побічні домінанти,
                ii–V, «задні двері» ♭VII⁹, тритонова заміна, неаполітанський акорд, i⁶ на повторі тоніки;
     форма    — п'єса з восьмитактових фраз A і B (AABA, ABA…), далі інтерлюдія, далі нова п'єса в спорідненій
                тональності (кварта, мала терція або тон) і в новому темпі; перед зміною тональності — її домінанта;
     мелодія  — мотив із ритмічної клітини й контуру: проведення, відповідь, секвенція, кульмінація; довгі ноти сідають
                на акордові звуки, стрибок заповнюється кроком назад, на повторі A мелодію впізнати;
     фразування — у манері «Емі» соліст починає речення позаду біту й до його кінця наздоганяє бенд, як у старих джазових баладах;
     голоси   — ніхто не стає на півтон над чужою нотою: кожну ноту соліста звірено з акордом, басом і тим, що ще звучить;
     аранжування — духові відповідають у паузах соліста, бас підходить до наступного акорду, барабани й піцикато щоразу інші.

   Три манери гри (такт на 12/8):
     «Емі»    — ретро-соул: тріолі електропіаніно, бас, римшот на другу й четверту, духові, а мелодію співає рояль у теплій залі,
                як на 88.1: на довгих нотах під мелодією ще один-два голоси з акордових звуків, по-хоральному;
     «RAYE»   — джаз-R&B: напівтемп, струнні, піцикато, мідні акценти, вібрафон;
     «Щедрик» — мотив Леонтовича (сі-бемоль–ля–сі-бемоль–соль, чверть–дві вісімки–чверть) на челесті над басом,
                який щоразу складається наново, і соул-бенд підсідає до нього щоразу в іншому порядку.

   VV_SOUL.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать). */
(function(){
  "use strict";
  if(window.VV_SOUL)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Емі","RAYE","Щедрик"];
  var KEYS=[50,51,52,53,54,55,56,57];
  var NAMES={50:"ре",51:"мі-бемоль",52:"мі",53:"фа",54:"фа-дієз",55:"соль",56:"ля-бемоль",57:"ля"};
  /* v — how the keyboard voices the chord above its root (the bass has the root);
     s — pitch classes the melody may sing over it, with no two of them a semitone apart;
     t — of those, the chord tones a long note may rest on. */
  var Q={
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    m6:{v:[3,7,9,12],s:[0,3,5,7,9],t:[0,3,7,9]},
    maj7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    d9:{v:[4,7,10,14],s:[0,2,4,7,9],t:[0,2,4,7]},
    d7:{v:[4,7,10,12],s:[0,4,7,10],t:[0,4,7,10]},
    hd:{v:[3,6,10,12],s:[0,3,6,10],t:[0,3,6,10]},
    /* open modal shapes under Shchedryk: the bell motif keeps its own notes to itself */
    s1:{v:[0,7,12,15],s:[0,3,7]},
    s7:{v:[0,7,14],s:[0,7,2]},
    s6:{v:[0,7,12,16],s:[0,4,7]},
    s5:{v:[0,10,15],s:[0,3,10]}
  };
  /* the chords of a minor key: [semitones above the tonic, quality] */
  var DEG={I:[0,"m7"],I6:[0,"m6"],ii:[2,"hd"],III:[3,"maj7"],iv:[5,"m7"],v:[7,"m7"],V:[7,"d7"],VI:[8,"maj7"],VII:[10,"d9"],N:[1,"maj7"],T:[1,"d9"]};
  /* where each chord likes to go next, and how much: tonic → subdominant → dominant → home, with the usual side doors */
  var GO={
    I:[["iv",4],["VI",3],["ii",2],["VII",2],["III",1.5],["v",1],["I",1]],
    iv:[["V",4],["VII",3],["I",1.5],["ii",1.5],["VI",1]],
    ii:[["V",6],["N",.5]],
    V:[["I",6],["VI",1.2]],
    VI:[["V",3],["VII",3],["iv",2],["ii",2],["N",.8],["III",.5]],
    VII:[["III",4],["I",3],["VI",1]],
    III:[["VI",4],["iv",3],["ii",1]],
    N:[["V",4],["I",1]],
    v:[["VI",3],["iv",2],["I",1]]
  };
  var NM={"0m7":"i⁷","0m6":"i⁶","2hd":"iiø⁷","3maj7":"♭IIIΔ","5m7":"iv⁷","7m7":"v⁷","7d7":"V⁷","8maj7":"♭VIΔ","10d9":"♭VII⁹","1maj7":"♭IIΔ","1d9":"♭II⁹","0d7":"I⁷","3d9":"♭III⁹","2d7":"II⁷",
    "0s1":"i","5s1":"iv","3s6":"♭III","8s6":"♭VI","10s7":"♭VII","7s5":"v"};
  var SECDOM={iv:[0,"d7"],VI:[3,"d9"],V:[2,"d7"],III:[10,"d9"]};   /* each of these may be announced by its own dominant */
  var FORMS=[["A","A","B","A"],["A","B","A"],["A","A","B"],["A","B","A","B"],["A","A","B","A"]];
  /* Shchedryk: which open shape sits on each bass note, and what a horn may hold over it — nothing a semitone under the bells */
  var SHAPE={0:"s1",5:"s1",3:"s6",8:"s6",10:"s7",7:"s5"};
  var TONES={0:[0,3,7],5:[5,8,0],3:[3,7,10],8:[8,0,3],10:[10,5,0],7:[7,10,5]};
  var LINE={0:[[10,5],[8,1],[5,1.5],[3,1],[0,.7]],10:[[8,5],[0,1],[3,1]],8:[[7,5],[10,2],[5,1]],5:[[7,3],[8,1],[3,1],[10,1]],3:[[5,2],[8,2],[7,1]],7:[[0,1]]};
  var MOTIF=[[0,2,3],[2,1,2],[3,1,3],[4,2,0]];        /* [tick in the half-bar, length in ticks, semitones above the tonic] */
  /* melody rhythms on the twelve ticks of a bar: [tick, length]; more are written on the spot by cell() */
  var RH=[[[0,3],[3,2],[5,1],[6,5]],[[2,1],[3,3],[6,2],[8,1],[9,3]],[[0,2],[2,1],[3,2],[5,1],[6,6]],[[6,2],[8,1],[9,2]]];

  window.VV_SOUL={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),x=a[i];a[i]=a[j];a[j]=x;}return a;}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a glue compressor, a short plate ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain();
    comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.012;comp.release.value=.22;
    var len=Math.floor(ctx.sampleRate*2.2),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,3)*(i<ctx.sampleRate*.008?i/(ctx.sampleRate*.008):1);}
    rev.buffer=ir;bus.gain.value=.42;dry.gain.value=.86;wet.gain.value=.2;   /* level matched to the other stations */
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    var hall=ctx.createGain();hall.gain.value=!only||only.indexOf("lead")>=0?.16:0;hall.connect(rev);   /* the singing piano gets more of the room than the band does */
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    /* the electric piano breathes through a slow tremolo */
    var trem=ctx.createGain(),lfo=ctx.createOscillator(),ld=ctx.createGain();trem.gain.value=.9;lfo.frequency.value=4.6;ld.gain.value=.1;
    lfo.connect(ld);ld.connect(trem.gain);lfo.start();trem.connect(D("keys"));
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
    var ring=[];
    function note(kind,t,m,dur){
      if(log)log.push({k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,ton:ph.ton});
      if(kind!=="pass"){ring.push({m:m,t:t,e:t+dur});if(ring.length>260)ring=ring.filter(function(r){return r.e>t-1.5;});}
    }

    /* ---- the band ---- */
    function stab(t,ms,dur,v){            /* electric piano chord */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.value=2600;lp.Q.value=.4;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.4,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.35);
      var end=t+dur+.4;ms.forEach(function(m){var f=mtof(m);O("sine",f,t,end,lp);var h=A("Gain");h.gain.value=.3;O("triangle",f,t,end,h,4);h.connect(lp);note("keys",t,m,dur);});
      lp.connect(g);g.connect(trem);}
    function bass(t,m,dur,v,from,kind){   /* round bass with an octave ghost, so a tablet speaker still hears it */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(420,t+.3);
      env(g,t,.015,v,dur,.15);
      var end=t+dur+.2,o=O("triangle",f,t,end,lp),h=A("Gain");h.gain.value=.35;O("sine",f*2,t,end,h);h.connect(lp);
      o.frequency.setValueAtTime(from?mtof(from):f*.97,t);o.frequency.exponentialRampToValueAtTime(f,t+(from?.09:.03));
      lp.connect(g);g.connect(D("bass"));note(kind||"bass",t,m,dur);}
    function kick(t,v){var o=A("Oscillator"),g=A("Gain");o.type="sine";o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);
      pluck(g,t,v,.32);o.connect(g);g.connect(D("drums"));o.start(t);o.stop(t+.36);live.push({n:o,end:t+.36});N(t,.02,"highpass",1500,.5,v*.15,D("drums"));}
    function rim(t,v){N(t,.09,"bandpass",1900,1.6,v,D("drums"));var g=A("Gain");pluck(g,t,v*.5,.07);O("triangle",330,t,t+.09,g);g.connect(D("drums"));}
    function hat(t,v){N(t,.04,"highpass",7500,.7,v,D("drums"));}
    function tamb(t,v){N(t,.07,"bandpass",6200,2.5,v,D("drums"));}
    function clap(t,v){[0,.011,.022].forEach(function(dl,i){N(t+dl,i<2?.02:.16,"bandpass",1300,1.1,v*(i<2?.7:1),D("drums"));});N(t,.05,"bandpass",2600,5,v*.6,D("drums"));}
    function brass(t,ms,dur,v,swell){     /* horn section: saws through a filter that opens like a breath */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.Q.value=1.2;
      lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(swell?2400:2100,t+(swell?dur*.8:.05));lp.frequency.exponentialRampToValueAtTime(800,t+dur+.1);
      if(swell){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.3,t+.08);g.gain.linearRampToValueAtTime(v,t+dur*.85);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);}
      else env(g,t,.025,v,dur,.1);
      var end=t+dur+.25;ms.forEach(function(m){var f=mtof(m),a=O("sawtooth",f,t,end,lp,-6);O("sawtooth",f,t,end,lp,6);
        a.frequency.setValueAtTime(f*.985,t);a.frequency.linearRampToValueAtTime(f,t+.05);note("brass",t,m,dur);});
      lp.connect(g);g.connect(D("brass"));}
    function hymn(t,ms,dur,v){            /* the tune is sung by a piano in a warm hall, the way 88.1 plays: ms[0] is the melody, the rest stand under it like a chorale */
      ms.forEach(function(m,i){var f=mtof(m),vel=i?v*.55:v,g=A("Gain"),lp=A("BiquadFilter"),g2=A("Gain"),g3=A("Gain"),tt=t+i*.012,
            decay=Math.min(3.4,Math.max(.6,dur*1.5))*(m<60?1.25:1),end=tt+decay+.05;
        lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(8000,f*6+800),tt);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*1.6),tt+Math.min(2.5,dur+.6));
        g.gain.setValueAtTime(.0001,tt);g.gain.exponentialRampToValueAtTime(vel,tt+.006);g.gain.exponentialRampToValueAtTime(vel*.45,tt+.12);g.gain.exponentialRampToValueAtTime(.0001,tt+decay);
        g2.gain.value=.28;g3.gain.value=.5;O("triangle",f,tt,end,lp);O("sine",f*2.003,tt,end,g2);O("sine",f*.999,tt,end,g3);g2.connect(lp);g3.connect(lp);
        lp.connect(g);g.connect(D("lead"));g.connect(hall);note(i?"choir":"lead",t,m,dur);});}
    function under(c,cN,m,t,d,n){          /* the voices under the tune: the nearest chord tones below, each a third to a sixth under the one above, and none of them a semitone from anybody */
      var out=[],top=m,x,k,ok;
      for(k=0;k<n;k++){ok=null;for(x=top-3;x>=top-9&&x>=55;x--)if(c.tn.indexOf(x%12)>=0&&!rub(x,c.H)&&!(cN&&rub(x,cN.H))&&!busy(x,t,d)){ok=x;break;}
        if(ok==null)break;out.push(ok);top=ok;}
      return out;}
    function strings(t,ms,dur,v){
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.value=1900;lp.Q.value=.3;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.5,dur*.35));g.gain.setValueAtTime(v,t+dur*.8);g.gain.linearRampToValueAtTime(.0001,t+dur+.5);
      var end=t+dur+.55;ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-8);O("sawtooth",f,t,end,lp,7);note("strings",t,m,dur);});
      lp.connect(g);g.connect(D("strings"));}
    function pizz(t,m,v){var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(5000,f*6),t);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*1.2),t+.18);
      pluck(g,t,v,.28);O("triangle",f,t,t+.3,lp);var h=A("Gain");h.gain.value=.3;O("sawtooth",f,t,t+.3,h);h.connect(lp);lp.connect(g);g.connect(D("pizz"));note("pizz",t,m,.2);}
    function bell(t,m,v,dec,kind){        /* celesta / vibraphone */
      dec=dec||1.4;var f=mtof(m),g=A("Gain");pluck(g,t,v,dec);O("sine",f,t,t+dec+.05,g);
      var h=A("Gain");h.gain.setValueAtTime(.35,t);h.gain.exponentialRampToValueAtTime(.001,t+.25);O("sine",f*4,t,t+.3,h);h.connect(g);
      var h2=A("Gain");h2.gain.value=.12;O("sine",f*2,t,t+dec,h2);h2.connect(g);g.connect(D("bell"));note(kind||"bell",t,m,Math.min(dec*.6,.6));}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,off,q,lo){
      var r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||52;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>51)b-=12;while(b<40)b+=12;
      var vo=sh.v.map(function(x){return base+x;}),five=b+(q==="hd"?6:7);if(five>50)five-=12;
      var o={q:q,n:NM[((off%12)+12)%12+q]||q,b:b,vo:vo,five:five,third:b+(sh.v[0]===4?4:3),s:sh.s.map(function(x){return (r+x)%12;}),tn:(sh.t||sh.s).map(function(x){return (r+x)%12;})};
      o.H=vo.concat(vo.map(function(x){return x+12;}),[b,o.five,o.third]);   /* everything the band may play on this chord */
      return o;}
    /* the one hard rule of the house: no note a semitone (or a minor ninth) above another */
    function rub(m,H){for(var i=0;i<H.length;i++){var x=m-H[i];if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.2)continue;var x=m-r.m;if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}

    /* ---- harmony: eight bars that leave home, breathe in the middle and cadence at the end ---- */
    function isD(x){return x==="V"||x==="VII";}
    function chain(role){
      for(var tries=0;tries<400;tries++){
        var a=[role==="B"?wpick([["iv",3],["VI",3],["III",2]]):"I"],i,ok=true,seen={},n=0;
        for(i=1;i<8;i++)a.push(wpick(GO[a[i-1]]));
        if(role==="B"){if(a[7]!=="V"||a.slice(0,4).indexOf("I")>=0)continue;}      /* the bridge stays away from home and ends on the dominant */
        else if(!isD(a[7]))continue;                                                /* the turnaround */
        if(!(isD(a[3])||a[3]==="iv"||a[3]==="VI"))continue;                         /* half or plagal cadence in the middle */
        for(i=2;i<8;i++)if(a[i]===a[i-1]&&a[i]===a[i-2])ok=false;                   /* nothing stands still for three bars */
        for(i=0;i<8;i++)if(!seen[a[i]]){seen[a[i]]=1;n++;}
        if(ok&&n>=4)return a;
      }
      return role==="B"?["iv","VII","III","VI","ii","V","I","V"]:["I","VI","iv","V","I","iv","VI","V"];
    }
    function dress(a){     /* each bar gets one chord or two: colour and the dominants that announce what comes next */
      var bars=a.map(function(x){return [DEG[x]];}),i,x,nx;
      for(i=1;i<8;i++)if(a[i]==="I"&&a[i-1]==="I")bars[i]=[DEG.I6];                                  /* the seventh slips down to the sixth */
      for(i=0;i<7;i++){nx=a[i+1];x=SECDOM[nx];
        if(x&&a[i]!=="V"&&a[i]!=="ii"&&a[i]!==nx&&!(nx==="III"&&a[i]==="VII")&&rnd()<(nx==="iv"?.34:.2))bars[i]=[bars[i][0],x];}
      for(i=1;i<8;i++)if(a[i]==="V"&&bars[i].length===1&&a[i-1]!=="ii"&&rnd()<.3)bars[i]=[DEG.ii,DEG.V];   /* ii–V */
      if(a[7]==="V"&&bars[7].length===1&&rnd()<.12)bars[7]=[DEG.T];                                  /* tritone substitute at the turnaround */
      return bars;
    }
    function related(t){   /* the next key is a relative: a fourth or fifth, a minor third, or a whole tone away */
      var cnd=[];[5,7,3,9,2,10].forEach(function(dd,i){var pc=(t+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3,3,2,2,1.5,1][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS.filter(function(kk){return kk!==t;}));
    }

    /* ---- melody: a rhythm cell and a contour, stated, answered and moved in sequence ---- */
    function cell(){       /* where the notes of one bar fall: beats are likely, the upbeat before a beat ties over it */
      var W=[.62,0,.22,.5,0,.3,.62,0,.3,.42,0,.12],on=[],i;
      for(i=0;i<12;i++)if(rnd()<W[i])on.push(i);
      on=on.filter(function(x,j){return !(x%3===0&&j>0&&on[j-1]===x-1);});
      if(on.length<2)on=[0,6];if(on.length>5)on=on.slice(0,5);
      return on.map(function(x,j){var nx=j<on.length-1?on[j+1]:12,l=nx-x;if(j===on.length-1)l=Math.min(l,pick([3,4,5,6]));return [x,l];});
    }
    function contour(n){   /* steps along the allowed notes; a leap is answered by a step back */
      var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2]);o.push(s);p=s;}return o;
    }
    function material(style,ton){
      var a=rnd()<.5?pick(RH):cell(),b=rnd()<.5?pick(RH):cell();
      var x=ton+pick([0,3,7,7]),base=style===0?69:74;                   /* the tune lives around a note of the tonic chord, in the singer's own octave, above the keyboard */
      return {a:a,b:b,ca:contour(a.length),cb:contour(b.length),home:base+((x-base)%12+12)%12,mel:{}};
    }

    /* ---- form: a tune is two eight-bar ideas in one key; phrases wait in a queue so the band can see what comes next ---- */
    var queue=[],nextTon=null;
    function phrase(T,role,last,pivot){
      var st=role==="B"?T.sB:T.sA,src=role==="B"?T.B:T.A,M=T.mat[role],bars=src.map(function(b){return b.map(function(x){return mk(T.ton,x[0],x[1]);});}),i,cl,e;
      if(last&&role==="A"&&rnd()<.5){bars[6]=[mk(T.ton,7,"d7")];bars[7]=[mk(T.ton,0,"m7")];}      /* the last A may close at home */
      if(pivot!=null)bars[7]=[bars[7][0],mk(pivot,7,"d7")];                                         /* the new key is announced by its dominant */
      var P={sec:st,role:role,ton:T.ton,bpm:T.bpm,bars:bars,first:bars[0][0],plan:[],cont:[],anchor:[],horn:[],b6:[],app:[],ghost:[],memo:M.mel,home:M.home,fresh:last?6:-1};
      for(i=0;i<8;i++){
        cl=st===0?(i%4===3?null:(i%4===1?"b":"a")):(i%2===1?(i%4===3?"b":"a"):null);
        P.plan.push(cl?M[cl]:null);P.cont.push(cl?M["c"+cl]:null);P.anchor.push(null);
        e=cl?M[cl][M[cl].length-1][0]+M[cl][M[cl].length-1][1]:0;
        if(st===0)P.horn.push(cl?(e<=9&&rnd()<.55?1:0):pick([2,2,2,3]));                            /* horns answer where the singer rests */
        else P.horn.push(cl?(e<=9&&rnd()<.3?2:0):pick([1,1,1,2,0]));
        P.b6.push(wpick([["five",5],["third",1.2],["b",.8]]));P.app.push(wpick([[-1,3],[1,2],[-5,1]]));
        P.ghost.push(i%2===1?pick([5,5,8,11,-1]):pick([-1,-1,-1,5]));
      }
      if(st===0){P.anchor[0]=M.home;P.anchor[2]=M.home+pick([2,3,-2]);P.anchor[4]=M.home;P.anchor[6]=M.home+pick([4,5,7]);}   /* statement, sequence, restatement, climax */
      else{P.anchor[1]=M.home;P.anchor[5]=M.home+pick([2,3,-2]);}
      P.fig=[0];for(i=1;i<8;i++){e=P.fig[i-1]+(rnd()<.5?1:-1);P.fig.push(e<0?1:e>3?2:e);}           /* the pizzicato figure walks through the chord */
      P.fill=pick([0,0,1]);
      P.lay=st===0?.38+.24*rnd():0;                                                                 /* how far behind the beat the singer starts a line, in triplet eighths */
      return P;
    }
    function carol(T,pivot){   /* Shchedryk: the motif is Leontovych's, the bass under it is composed anew */
      var ton=T.ton,top=ton+12,mot=[top+3,top+2,top,top+15,top+14,top+12],i,u;
      function line(){for(var n=0;n<60;n++){var l=[0];for(var j=1;j<4;j++)l.push(wpick(LINE[l[j-1]]));if((l[3]===7||l[3]===10)&&l[2]!==7&&l[1]!==7)return l;}return [0,10,8,7];}
      var X=line(),Y=rnd()<.5?X:line(),units=[X,X,Y,rnd()<.5?X:Y],P={sec:2,role:"S",ton:ton,bpm:T.bpm,half:[],horn:[],entry:{}},prev=ton+7;
      for(u=0;u<4;u++)for(i=0;i<4;i++){
        var root=units[u][i],sc=mk(ton,root,SHAPE[root],43);sc.H=sc.vo.concat([sc.b],mot);P.half.push(sc);
        var best=null;TONES[root].forEach(function(pc){var m=ton+pc;if(best===null||Math.abs(m-prev)<Math.abs(best-prev)||(Math.abs(m-prev)===Math.abs(best-prev)&&rnd()<.5))best=m;});
        P.horn.push(best);prev=best;                                                                /* the counter-line moves to the nearest chord tone */
      }
      if(pivot!=null){var pv=mk(pivot,7,"s5",43),clean=true;pv.vo.concat([pv.b]).forEach(function(m){if(rub(m,mot)||mot.some(function(x){return rub(x,[m]);}))clean=false;});
        if(clean){pv.H=pv.vo.concat([pv.b],mot);P.half[15]=pv;P.horn[15]=null;}}                     /* if the bells allow it, the last half-bar is the new key's dominant */
      shuffle(["bass","drums","keys","brass"]).forEach(function(nm,j){P.entry[nm]=[1,2,2,3][j];});   /* who sits in first */
      P.first=P.half[0];
      return P;
    }
    function compose(force,carolFirst){
      var ton=nextTon!=null?nextTon:pick(KEYS);nextTon=related(ton);
      var T={ton:ton,bpm:opts.bpm||68+Math.floor(rnd()*12)};
      T.sA=force!=null?force:(rnd()<.5?0:1);T.sB=1-T.sA;                                            /* the bridge is played in the other manner */
      T.A=dress(chain("A"));T.B=dress(chain("B"));T.mat={A:material(T.sA,ton),B:material(T.sB,ton)};
      var form=pick(FORMS),withCarol=!carolFirst&&rnd()<.7,i;
      if(carolFirst)queue.push(carol(T,null));
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1,i===form.length-1&&!withCarol?nextTon:null));
      if(withCarol)queue.push(carol(T,nextTon));
    }

    /* ---- the singer ---- */
    var last=72;
    function avail(c,cN,lo,hi,strong,t,d){
      var set=strong?c.tn:c.s,L=[],m;
      for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!(cN&&rub(m,cN.H))&&!busy(m,t,d))L.push(m);
      return L;
    }
    function after(pos){var b=ph.bars[bar];if(b.length>1&&pos<6)return b[1];if(bar<7)return ph.bars[bar+1][0];return queue.length?queue[0].first:null;}
    function sing(c,pos,ticks,lo,hi,j,ev,t,d){
      var edge=ph.bars[bar].length>1&&pos<6?6:12,cN=(pos+ticks-edge)*E>=.2?after(pos):null;       /* a note that rings into the next chord must suit it too */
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

    /* ---- the conductor ---- */
    compose(opts.section!=null?((opts.section|0)%3===2?null:(opts.section|0)%3):null,(opts.section|0)%3===2&&opts.section!=null);
    var ph=queue.shift(),bar=0,step=0,dead=false,prevB=0,heard=null;
    if(!queue.length)compose();
    var E=60/ph.bpm/3,next=ctx.currentTime+.12;      /* E — one triplet eighth; twelve to the bar */
    last=ph.ton+19;

    function tick(t){
      var pos=step%12,S=ph.sec,acc=pos%3===0,c,b,sp,nx,cl,hb;
      if(S<2){b=ph.bars[bar];sp=b.length>1;c=b[sp&&pos>=6?1:0];nx=after(pos);cl=ph.plan[bar];hb=ph.horn[bar];heard=c;}
      if(S===0){
        /* «Емі»: the 12/8 ballad — electric-piano triplets, backbeat rimshot, horns answer, and a grand piano sings the tune like a chorale */
        stab(t+hum(),c.vo.slice(0,3),E*.85,acc?.09:.055);
        if(pos===0)bass(t,c.b,E*4.5,.16);
        if(pos===6)bass(t,sp?c.b:c[ph.b6[bar]],E*2.5,.125);
        if(pos===9)bass(t,c.b,E*1.6,.11);
        if(pos===11&&nx&&nx.b!==c.b)bass(t,nx.b+ph.app[bar],E*.8,.09,0,"pass");
        if(pos===0||pos===6)kick(t,pos?.3:.38);
        if(pos===ph.ghost[bar])kick(t,.16);
        if(pos===3||pos===9){rim(t,.26);tamb(t,.07);}
        hat(t+hum(),acc?.07:.04);
        if(hb===1&&(pos===9||pos===11))brass(t,c.vo.slice(1),E*.6,.07);
        if(hb===2&&pos===6)brass(t,c.vo.slice(1),E*5.5,.085,true);
        if(hb===3&&(pos===6||pos===9))brass(t,c.vo.slice(1),E*.6,.075);
        if(bar===7&&pos>=9){if(ph.fill&&pos<11)kick(t,.2);else rim(t,.1+.04*(pos-9));}
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;var d=E*ev[1]*.92,m=sing(c,pos,ev[1]*.92,62,84,j,ev,t,d);if(m==null)return;
          var p=Math.min(1,((bar%4)*12+pos)/36),lb=Math.min(ph.lay*E*(1-p*p),d*.45);                 /* the line starts behind the beat and is back with the band by its end; the note still ends where it would have */
          var edge=sp&&pos<6?6:12,cN=(pos+ev[1]*.92-edge)*E>=.2?after(pos):null;
          hymn(t+lb+hum(),[m].concat(ev[1]>=2?under(c,cN,m,t,d,ev[1]>=3?2:1):[]),d-lb,.25);});
      }else if(S===1){
        /* «RAYE»: half-time, strings and pizzicato, brass on the off-beats, a vibraphone answers */
        if(pos===0||(sp&&pos===6)){strings(t,c.vo,E*(sp?5.4:11.4),.042);strings(t,[c.vo[3]+12],E*(sp?5.4:11.4),.017);
          bass(t,c.b,E*(sp?(pos?2.6:5.2):8),pos?.15:.19,prevB||0);prevB=c.b;}
        if(pos===9)bass(t,c.five,E*1.8,.1);
        if(pos===0)kick(t,.4);if(pos===8)kick(t,.22);if(pos===11&&bar%2===1)kick(t,.18);
        if(pos===ph.ghost[bar]&&pos===5)kick(t,.12);
        if(pos===6)clap(t,.26);
        hat(t+hum(),acc?.06:.035);if(pos===10&&bar%2===1)hat(t+E*.5,.04);
        var pi=[0,2,3,5,6,8,9,11].indexOf(pos);if(pi>=0)pizz(t+hum(),c.vo[ph.fig[pi]]+12,.15);
        if((hb===1&&(pos===4||pos===10))||(hb===2&&pos===10))brass(t,c.vo.slice(1),E*.7,.065);
        if(bar===7&&pos>=9)rim(t,.1+.04*(pos-9));
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;var dec=Math.max(.5,E*ev[1]*1.6),d=Math.min(dec*.6,.6),m=sing(c,pos,d/E,69,88,j,ev,t,d);if(m!=null)bell(t+hum(),m,.2,dec,"lead");});
      }else{
        /* «Щедрик»: the bell motif over a bass line written for this visit; every two bars someone else sits in */
        var hf=bar*2+(pos>=6?1:0),hp=pos%6,u=bar>>1,sc=ph.half[hf],top=ph.ton+12,en=ph.entry;heard=sc;
        MOTIF.forEach(function(mv){if(mv[0]===hp){bell(t,top+mv[2],.26,Math.max(.35,E*mv[1]*1.15),"motif");if(u>=2)bell(t,top+12+mv[2],.085,.35,"motif");}});
        if(hp===0){
          strings(t,sc.vo,E*5.6,u?.035:.045);
          if(u>=en.bass)bass(t,sc.b,E*5.2,.16);
          if(u>=en.keys)stab(t,sc.vo,E*2.4,.085);
          if(u>=en.brass&&ph.horn[hf]!=null)brass(t,[ph.horn[hf]],E*5.4,.075);
        }
        if(u>=en.keys&&hp===3)stab(t,sc.vo,E*1.2,.06);
        if(u>=1)hat(t+hum(),acc?.055:.032);
        if(u>=en.drums){if(pos===0||pos===6)kick(t,.34);if(pos===3||pos===9){rim(t,.24);tamb(t,.06);}}
        if(bar===7&&pos>=9)rim(t,.1+.04*(pos-9));
      }
      step++;
      if(step%12===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/3;prevB=0;if(ph.sec<2&&ph.role==="A")last=ph.ton+19;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next;made=[];tick(next);
          for(var i=l0;i<live.length;i++)if(live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];try{lfo.stop();}catch(e){}try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:(NAMES[ph.ton]||"")+" мінор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:""};}
    };
  }};
})();
