/* «Леді» — 99.3 FM, суміш: Billie Holiday × Aretha Franklin, за роялем Nina Simone.
   Нескінченна інструментальна п'єса для рояля, контрабаса й щіток, яку браузер пише наживо за правилами теорії.
   Це стилізація жанрів, а не переспів: жодної мелодії, слова, семпла чи голосу артисток тут немає —
   їхні пісні слухайте в них самих.

   Три манери (такт на дванадцять тріольних восьмих):
     «Біллі» — повільна свінгова балада в мажорі: джазова гармонія (ii–V, побічні домінанти, зменшені прохідні, IV–iv–I),
               бас «на два», щітки, ліва рука на другу й четверту; мелодію співає права рука позаду біту
               й до кінця речення наздоганяє; у паузах рояль відповідає сам собі коротким пасажем;
     «Арета» — госпел на 12/8: плагальні звороти (I⁹–IV, IV–♯iv°–I, IV над V перед V), тріолі рояля, орган, бубон
               і оплески на другу й четверту; поклик веде права рука, а відповідь — хорал із трьох голосів;
     «Ніна»  — інтерлюдія: двоголоса інвенція в паралельному мінорі наступної тональності. Опорні ноти голосів
               добираються разом (терції й сексти, зустрічний рух, без паралельних квінт та октав), тему
               за половину такту підхоплює нижній голос.
   Форма: пісня з восьмитактових фраз A і B (AABA, ABA…) в одній манері з бриджем в іншій, далі інвенція,
   далі нова пісня в спорідненій тональності. Рояль скрізь той самий, що на 88.1.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою.

   VV_LEDI.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать). */
(function(){
  "use strict";
  if(window.VV_LEDI)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Біллі","Арета","Ніна"];
  var KEYS=[48,50,51,53,55,56,58];
  var NAMES={48:"до",50:"ре",51:"мі-бемоль",53:"фа",55:"соль",56:"ля-бемоль",58:"сі-бемоль"},MINOR={9:"ля",11:"сі",0:"до",2:"ре",4:"мі",5:"фа",7:"соль"};
  /* v — how the piano voices the chord above its root (the bass has the root);
     s — pitch classes the melody may sing over it, with no two of them a semitone apart;
     t — of those, the chord tones a long note may rest on. */
  var Q={
    "6":{v:[4,7,9,12],s:[0,2,4,7,9],t:[0,4,7,9]},
    maj7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[2,4,7,11]},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10]},
    m6:{v:[3,7,9,12],s:[0,3,5,7,9],t:[0,3,7,9]},
    d9:{v:[4,7,10,14],s:[0,2,4,7,9],t:[0,2,4,7]},
    d7:{v:[4,7,10,12],s:[0,4,7,10],t:[0,4,7,10]},
    dim:{v:[3,6,9,12],s:[0,3,6,9],t:[0,3,6,9]},
    sus:{v:[5,7,10,14],s:[0,2,5,7,10],t:[0,5,7,10]}
  };
  /* the chords of a major key: [semitones above the tonic, quality] */
  var DEG={I:[0,"6"],IM:[0,"maj7"],ii:[2,"m7"],iii:[4,"m7"],IV:[5,"maj7"],V:[7,"d9"],Vs:[7,"sus"],vi:[9,"m7"],iv:[5,"m6"],bVII:[10,"d9"],
    VI7:[9,"d7"],II7:[2,"d9"],III7:[4,"d7"],I7:[0,"d9"],T:[1,"d9"],sI:[1,"dim"],sIV:[6,"dim"]};
  /* where each chord likes to go next, and how much */
  var GO={
    I:[["IV",3.5],["vi",3],["ii",2.5],["iii",1.5],["V",1.2],["I",.8]],
    ii:[["V",6],["iv",.5]],
    iii:[["vi",4],["IV",2],["ii",1]],
    IV:[["V",3],["I",2.5],["iv",1.5],["ii",1.5],["bVII",.7]],
    V:[["I",6],["vi",1.2],["IV",.6]],
    vi:[["ii",4],["IV",3],["V",1]],
    iv:[["I",4],["V",1]],
    bVII:[["I",4]]
  };
  var SECDOM={ii:"VI7",V:"II7",vi:"III7",IV:"I7"};   /* each of these may be announced by its own dominant */
  var FORMS=[["A","A","B","A"],["A","B","A"],["A","A","B","A"],["A","A","B"]];
  var ROM=["I","♭II","II","♭III","III","IV","♯IV","V","♭VI","VI","♭VII","VII"],SUF={"6":"⁶",maj7:"Δ",m7:"m⁷",m6:"m⁶",d9:"⁹",d7:"⁷",dim:"°",sus:"sus"};
  /* melody rhythms on the twelve ticks of a bar: [tick, length]; more are written on the spot by cell() */
  var RH=[[[0,3],[3,2],[5,1],[6,5]],[[2,1],[3,3],[6,2],[8,1],[9,3]],[[0,2],[2,1],[3,2],[5,1],[6,6]],[[6,2],[8,1],[9,2]]];
  var RESP=[[[0,5],[6,5]],[[0,3],[3,3],[6,5]],[[0,2],[3,3],[6,6]],[[0,5],[6,2],[9,3]]];      /* how the choir of three answers */
  /* the invention: chords of a minor key as pitch classes above its tonic, root first, and the scale that goes with each */
  var MIN=[0,2,3,5,7,8,10],MEL=[0,2,3,5,7,9,11];
  var CM={i:{n:"i",pc:[0,3,7],sc:MIN},iv:{n:"iv",pc:[5,8,0],sc:MIN},V:{n:"V",pc:[7,11,2],sc:MEL},V7:{n:"V⁷",pc:[7,11,2,5],sc:MEL},VI:{n:"VI",pc:[8,0,3],sc:MIN},III:{n:"III",pc:[3,7,10],sc:MIN},VII:{n:"VII",pc:[10,2,5],sc:MIN},ii:{n:"ii°",pc:[2,5,8],sc:MIN}};
  var IA=[["i","iv","V","i","VI","iv","V","V"],["i","V","i","VI","iv","ii","V","V"],["i","VII","III","VI","iv","i","V","V"]];      /* the first half leaves for the dominant */
  var IB=[["III","VII","i","iv","VI","ii","V7","i"],["iv","VII","III","VI","ii","i","V7","i"],["V","i","iv","VII","III","iv","V7","i"]];   /* the second comes home */
  var SHAPES=[[0,1,2],[0,-1,-2],[0,2,1],[0,-1,0],[0,1,0],[0,2,4],[0,-2,-1]];        /* how a subject begins, in scale steps */

  window.VV_LEDI={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and noise draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a warm hall, as on 88.1, and a light hand on the compressor ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain();
    comp.threshold.value=-18;comp.knee.value=14;comp.ratio.value=2.4;comp.attack.value=.02;comp.release.value=.25;
    var len=Math.floor(ctx.sampleRate*3),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,2.6)*(i<ctx.sampleRate*.012?i/(ctx.sampleRate*.012):1);}
    rev.buffer=ir;bus.gain.value=.33;dry.gain.value=.8;wet.gain.value=.32;mute.gain.value=0;   /* level matched to the other stations */
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    var hall=ctx.createGain();hall.gain.value=!only||only.indexOf("lead")>=0?.12:0;hall.connect(rev);   /* the singing hand gets more of the room */
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    /* the organ turns slowly in its cabinet */
    var lesl=ctx.createGain(),lfo=ctx.createOscillator(),ld=ctx.createGain();lesl.gain.value=.88;lfo.frequency.value=5.8;ld.gain.value=.12;
    lfo.connect(ld);ld.connect(lesl.gain);lfo.start();lesl.connect(D("organ"));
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

    /* ---- the trio and its guests ---- */
    function keys(t,ms,dur,v){            /* the left hand: the same grand, played short */
      ms.forEach(function(m,i){var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),g2=A("Gain"),g3=A("Gain"),tt=t+i*.008,decay=Math.max(.4,dur*1.25),end=tt+decay+.05;
        lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(5200,f*5+600),tt);lp.frequency.exponentialRampToValueAtTime(Math.max(280,f*1.5),tt+Math.min(1.6,dur+.4));
        g.gain.setValueAtTime(.0001,tt);g.gain.exponentialRampToValueAtTime(v,tt+.006);g.gain.exponentialRampToValueAtTime(v*.45,tt+.1);g.gain.exponentialRampToValueAtTime(.0001,tt+decay);
        g2.gain.value=.25;g3.gain.value=.5;O("triangle",f,tt,end,lp);O("sine",f*2.003,tt,end,g2);O("sine",f*.999,tt,end,g3);g2.connect(lp);g3.connect(lp);
        lp.connect(g);g.connect(D("keys"));note("keys",t,m,dur);});}
    function hymn(t,ms,dur,v,kind){            /* the grand from 88.1 sings: ms[0] is the melody, the rest stand under it like a chorale */
      ms.forEach(function(m,i){var f=mtof(m),vel=i?v*.55:v,g=A("Gain"),lp=A("BiquadFilter"),g2=A("Gain"),g3=A("Gain"),tt=t+i*.012,
            decay=Math.min(3.4,Math.max(.6,dur*1.5))*(m<60?1.25:1),end=tt+decay+.05;
        lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(8000,f*6+800),tt);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*1.6),tt+Math.min(2.5,dur+.6));
        g.gain.setValueAtTime(.0001,tt);g.gain.exponentialRampToValueAtTime(vel,tt+.006);g.gain.exponentialRampToValueAtTime(vel*.45,tt+.12);g.gain.exponentialRampToValueAtTime(.0001,tt+decay);
        g2.gain.value=.28;g3.gain.value=.5;O("triangle",f,tt,end,lp);O("sine",f*2.003,tt,end,g2);O("sine",f*.999,tt,end,g3);g2.connect(lp);g3.connect(lp);
        lp.connect(g);g.connect(D("lead"));g.connect(hall);note(i?"choir":(kind||"lead"),t,m,dur);});}
    function under(c,cN,m,t,d,n){          /* the voices under the tune: the nearest chord tones below, each a third to a sixth under the one above, and none of them a semitone from anybody */
      var out=[],top=m,x,k,ok;
      for(k=0;k<n;k++){ok=null;for(x=top-3;x>=top-9&&x>=55;x--)if(c.tn.indexOf(x%12)>=0&&!rub(x,c.H)&&!(cN&&rub(x,cN.H))&&!busy(x,t,d)){ok=x;break;}
        if(ok==null)break;out.push(ok);top=ok;}
      return out;}
    function bass(t,m,dur,v,from,kind){   /* round bass with an octave ghost, so a tablet speaker still hears it */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(420,t+.3);
      env(g,t,.015,v,dur,.15);
      var end=t+dur+.2,o=O("triangle",f,t,end,lp),h=A("Gain");h.gain.value=.35;O("sine",f*2,t,end,h);h.connect(lp);
      o.frequency.setValueAtTime(from?mtof(from):f*.97,t);o.frequency.exponentialRampToValueAtTime(f,t+(from?.09:.03));
      lp.connect(g);g.connect(D("bass"));note(kind||"bass",t,m,dur);}
    function kick(t,v){var o=A("Oscillator"),g=A("Gain");o.type="sine";o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);
      pluck(g,t,v,.32);o.connect(g);g.connect(D("drums"));o.start(t);o.stop(t+.36);live.push({n:o,end:t+.36});N(t,.02,"highpass",1500,.5,v*.15,D("drums"));}
    function tamb(t,v){N(t,.07,"bandpass",6200,2.5,v,D("drums"));}
    function clap(t,v){[0,.011,.022].forEach(function(dl,i){N(t+dl,i<2?.02:.16,"bandpass",1300,1.1,v*(i<2?.7:1),D("drums"));});N(t,.05,"bandpass",2600,5,v*.6,D("drums"));}
    function brush(t,v,sweep){N(t,sweep?.2:.05,"bandpass",sweep?2600:4200,.7,v,D("drums"),sweep?.07:.003);}   /* a sweep on the beat, a tap between */
    function organ(t,ms,dur,v){           /* three drawbars and nothing else */
      var g=A("Gain"),end=t+dur+.2;env(g,t,.06,v,dur,.12);
      ms.forEach(function(m){var f=mtof(m),h=A("Gain"),h3=A("Gain");h.gain.value=.5;h3.gain.value=.2;O("sine",f,t,end,g);O("sine",f*2,t,end,h);O("sine",f*3,t,end,h3);h.connect(g);h3.connect(g);note("organ",t,m,dur);});
      g.connect(lesl);}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,off,q,lo){
      var r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||48;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>51)b-=12;while(b<40)b+=12;
      var vo=sh.v.map(function(x){return base+x;}),five=b+(q==="dim"?6:7);if(five>50)five-=12;
      var o={q:q,n:(q==="m7"||q==="m6"||q==="dim"?ROM[((off%12)+12)%12].toLowerCase():ROM[((off%12)+12)%12])+SUF[q],b:b,vo:vo,five:five,third:b+sh.v[0],
        s:sh.s.map(function(x){return (r+x)%12;}),tn:sh.t.map(function(x){return (r+x)%12;})};
      o.H=vo.concat(vo.map(function(x){return x+12;}),[b,o.five,o.third]);   /* everything the band may play on this chord */
      return o;}
    function rub(m,H){for(var i=0;i<H.length;i++){var x=m-H[i];if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.2)continue;var x=m-r.m;if((x>0&&x%12===1)||(x<0&&(-x)%12===1))return true;}return false;}

    /* ---- harmony: eight bars that leave home, breathe in the middle and turn round at the end ---- */
    function chain(role){
      for(var tries=0;tries<400;tries++){
        var a=[role==="B"?wpick([["IV",3],["vi",2.5],["ii",2],["iii",1.5]]):"I"],i,ok=true,seen={},n=0;
        for(i=1;i<8;i++)a.push(wpick(GO[a[i-1]]));
        if(a[7]!=="V")continue;                                                     /* the turnaround */
        if(role==="B"&&a.slice(0,3).indexOf("I")>=0)continue;                       /* the bridge stays away from home at first */
        if(!(a[3]==="V"||a[3]==="IV"))continue;                                     /* half or plagal cadence in the middle */
        for(i=2;i<8;i++)if(a[i]===a[i-1]&&a[i]===a[i-2])ok=false;                   /* nothing stands still for three bars */
        for(i=0;i<8;i++)if(!seen[a[i]]){seen[a[i]]=1;n++;}
        if(ok&&n>=4)return a;
      }
      return role==="B"?["IV","iv","I","vi","ii","V","I","V"]:["I","vi","ii","V","I","IV","ii","V"];
    }
    function dress(a,st){  /* each bar gets one chord or two; the jazz ballad and the gospel song dress the same skeleton differently */
      var bars=a.map(function(x){return [DEG[x]];}),i,x,nx,jz=st===0;
      for(i=1;i<8;i++)if(a[i]==="I"&&a[i-1]==="I")bars[i]=[DEG.IM];                                  /* the sixth gives way to the major seventh */
      for(i=0;i<7;i++){nx=a[i+1];x=SECDOM[nx];
        if(x&&a[i]!=="V"&&a[i]!=="ii"&&a[i]!==nx&&rnd()<(jz?.32:nx==="IV"?.5:.12))bars[i]=[bars[i][0],DEG[x]];}   /* a dominant of its own announces the next chord; gospel loves I⁹ before IV */
      for(i=1;i<8;i++)if(a[i]==="V"&&bars[i].length===1){
        if(jz){if(a[i-1]!=="ii"&&rnd()<.4)bars[i]=[DEG.ii,DEG.V];}                                   /* ii–V */
        else if(rnd()<.5)bars[i]=[DEG.Vs,DEG.V];}                                                    /* IV over V, then V */
      for(i=0;i<7;i++)if(bars[i].length===1){
        if(jz&&a[i]==="I"&&a[i+1]==="ii"&&rnd()<.4)bars[i]=[bars[i][0],DEG.sI];                      /* I – ♯i° – ii */
        else if(a[i]==="IV"&&a[i+1]==="I"){if(jz){if(rnd()<.4)bars[i]=[DEG.IV,DEG.iv];}else if(rnd()<.45)bars[i]=[DEG.IV,DEG.sIV];}}   /* IV–iv–I in the ballad, IV–♯iv°–I in church */
      if(jz&&bars[7].length===1&&rnd()<.15)bars[7]=[DEG.T];                                          /* tritone substitute at the turnaround */
      return bars;
    }
    function related(t){   /* the next key: a fourth or fifth away, a whole tone up (the lift), or a third */
      var cnd=[];[5,7,2,3,9,10].forEach(function(dd,i){var pc=(t+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3,3,2.5,1.5,1.5,1][i]]);});});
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
    function material(ton,st){
      var a=rnd()<.5?pick(RH):cell(),b=rnd()<.5?pick(RH):cell(),r=pick(RESP);
      var x=ton+pick([0,4,7,7]),base=st===0?66:69;                      /* the tune lives around a note of the tonic chord, in a singer's octave, above the left hand */
      return {a:a,b:b,r:r,ca:contour(a.length),cb:contour(b.length),cr:contour(r.length),home:base+((x-base)%12+12)%12,mel:{}};
    }
    var queue=[],nextTon=null;
    function phrase(T,role,last,pivot){
      var st=role==="B"?T.sB:T.sA,src=role==="B"?T.B:T.A,M=T.mat[role],bars=src.map(function(b){return b.map(function(x){return mk(T.ton,x[0],x[1]);});}),i,cl;
      if(last&&role==="A"&&rnd()<.5){bars[6]=[mk(T.ton,7,"d9")];bars[7]=[mk(T.ton,0,"6")];}        /* the last A may close at home */
      if(pivot)bars[7]=[bars[7][0],mk(pivot.ton,7,pivot.q)];                                        /* what comes next is announced by its dominant */
      var P={sec:st,role:role,ton:T.ton,bpm:T.bpm,bars:bars,first:bars[0][0],plan:[],cont:[],anchor:[],resp:[],b6:[],app:[],comp:[],memo:M.mel,home:M.home,fresh:last?6:-1};
      for(i=0;i<8;i++){
        cl=st===0?(i%4===3?null:(i%4===1?"b":"a")):(i%2===0?"a":"r");                               /* the ballad sings three bars and rests one; in church every call gets its answer */
        P.plan.push(cl?M[cl]:null);P.cont.push(cl?M["c"+cl]:null);P.anchor.push(null);P.resp.push(cl==="r");
        P.b6.push(wpick([["five",5],["third",1.5],["b",.8]]));P.app.push(wpick([[-1,3],[1,2],[-2,1]]));
        P.comp.push(pick([[3,9],[3,9],[3,8],[0,5,9],[5,9]]));                                      /* where the left hand puts its chords in the ballad */
      }
      if(st===0){P.anchor[0]=M.home;P.anchor[2]=M.home+pick([2,4,-3]);P.anchor[4]=M.home;P.anchor[6]=M.home+pick([4,5,7]);}   /* statement, sequence, restatement, climax */
      else{P.anchor[0]=M.home;P.anchor[1]=M.home+pick([4,5,7]);P.anchor[4]=M.home;P.anchor[5]=M.home+pick([5,7,9]);}          /* the answer comes from above */
      P.lay=st===0?.45+.3*rnd():.12+.14*rnd();                                                      /* how far behind the beat a line starts, in triplet eighths */
      return P;
    }

    /* ---- the invention: two voices on one piano, six eighths to a half-bar ---- */
    function invent(mt,bpm){
      var K=((mt%12)+12)%12,P={sec:2,role:"N",ton:mt,minor:K,bpm:bpm,inv:[[],[],[],[],[],[],[],[]],names:[]},A=pick(IA),Bn=pick(IB),sub=pick(SHAPES),sub2=pick(SHAPES);
      function pcOf(m){return ((m-K)%12+12)%12;}
      function has(set,m){return set.indexOf(pcOf(m))>=0;}
      function near(set,target,lo,hi,not){var best=null,m;for(m=lo;m<=hi;m++)if(has(set,m)&&m!==not&&(best===null||Math.abs(m-target)<Math.abs(best-target)))best=m;return best===null?target:best;}
      function ladder(set){var a=[],m;for(m=30;m<=100;m++)if(has(set,m))a.push(m);return a;}
      function at(L,m){var b=0,i;for(i=1;i<L.length;i++)if(Math.abs(L[i]-m)<Math.abs(L[b]-m))b=i;return b;}
      function structure(names,end){   /* one note per half-bar for each voice, chosen together: thirds and sixths, contrary motion, no parallel fifths or octaves */
        var cs=names.map(function(x){return CM[x];}),n=cs.length,cand=[],i;
        for(i=0;i<n;i++){(function(i){var c=cs[i],ups=[],los=[],m,p,st=[];
          for(m=62;m<=79;m++){p=c.pc.indexOf(pcOf(m));if(p>=0&&p<3)ups.push(m);}
          for(m=43;m<=59;m++){p=c.pc.indexOf(pcOf(m));if(p===0||(p===1&&i>0&&i<n-1))los.push(m);}            /* the root, or mid-phrase the third, in the bass */
          ups.forEach(function(u){los.forEach(function(l){var iv=(u-l)%12,cost=iv===3||iv===4||iv===8||iv===9?0:iv===0?(i===n-1?0:3):iv===7?2:99;
            if(i===0&&pcOf(u)===c.pc[0])cost+=1.5;
            if(i===n-1){if(pcOf(l)!==c.pc[0]||l<48)cost+=99;if(end==="home"&&pcOf(u)!==c.pc[0])cost+=99;}     /* the cadence: root in the bass, high enough to drop an octave */
            if(cost<50)st.push({u:u,l:l,iv:iv,c:cost+rnd()*1.2,from:-1});});});
          cand.push(st);})(i);}
        for(i=1;i<n;i++)cand[i].forEach(function(s){var best=1e9,bj=-1;cand[i-1].forEach(function(p,j){var du=s.u-p.u,dl=s.l-p.l,au=Math.abs(du),al=Math.abs(dl),t=p.c;
          t+=au===0?2:au<=2?0:au<=4?1:au<=7?3:8;t+=al===0?2.5:al<=2?0:al<=4?1:al===5||al===7?1.5:al===12?2:6;
          if((s.iv===0||s.iv===7)&&du*dl>0)t+=p.iv===s.iv?100:4;if(du*dl<0)t-=1;
          if(t<best){best=t;bj=j;}});s.c+=best;s.from=bj;});
        var o=[],bi=0;cand[n-1].forEach(function(s,j){if(s.c<cand[n-1][bi].c)bi=j;});
        for(i=n-1;i>=0;i--){var s=cand[i][bi];o[i]={c:cs[i],S:s.u,B:s.l};bi=s.from;}
        return o;
      }
      function approach(from,to,c){var L=ladder(c.sc),it=at(L,to);return L[from>to?it+1:from<to?it-1:it+(rnd()<.5?1:-1)];}   /* the note next door to where we are going */
      function runLine(from,to,shape,c,lo,hi){   /* six eighths: the subject's first steps, then by step to the note next to where the following half-bar begins */
        var L=ladder(c.sc),i0=at(L,from),a=[i0,i0+shape[1],i0+shape[2]],it=at(L,to),goal=a[2]>=it?it+1:it-1,rem=goal-a[2],best=null,bc=1e9,x,y,z;
        for(x=-2;x<=2;x++)for(y=-2;y<=2;y++){z=rem-x-y;if(!x||!y||!z||Math.abs(z)>2)continue;
          var cost=Math.abs(x)+Math.abs(y)+Math.abs(z)+(x*y<0?1:0)+(y*z<0?1:0)+rnd();if(cost<bc){bc=cost;best=[x,y,z];}}
        if(!best){var sg=rem>0?1:-1;best=[rem-2*sg,sg,sg];}
        a.push(a[2]+best[0],a[2]+best[0]+best[1],goal);
        var o=a.map(function(j){return L[Math.max(0,Math.min(L.length-1,j))];}),sh=0;
        if(Math.max.apply(null,o)>hi)sh=-12;if(Math.min.apply(null,o)<lo)sh=12;
        return o.map(function(m,j){return {o:j,d:1,m:j?m+sh:m};});
      }
      function gigLine(from,to,c,lo,hi){         /* long–short, long–short: the gigue's own gait, through a chord tone to the note next door */
        var ap=approach(from,to,c),goal=(from+ap)/2,mid=null,m,L=ladder(c.sc),i0=at(L,from);
        for(m=Math.max(lo,Math.min(from,ap)-5);m<=Math.min(hi,Math.max(from,ap)+5);m++)if(has(c.pc,m)&&m!==from&&m!==ap&&(mid===null||Math.abs(m-goal)<Math.abs(mid-goal)))mid=m;
        if(mid===null)mid=from;
        return [{o:0,d:2,m:from},{o:2,d:1,m:L[Math.max(0,Math.min(L.length-1,i0+(mid>=from?1:-1)))]},{o:3,d:2,m:mid},{o:5,d:1,m:ap}];
      }
      function holdLine(from,to,c){var ap=approach(from,to,c);return ap===from?[{o:0,d:6,m:from}]:[{o:0,d:5,m:from},{o:5,d:1,m:ap}];}
      function reconcile(up,lo,c){   /* two notes that sound together for more than an eighth must agree: move the one that is not the half-bar's own note */
        var bad=[1,2,6,10,11];
        function clash(x,y){return Math.min(x.o+x.d,y.o+y.d)-Math.max(x.o,y.o)>=1.1&&bad.indexOf(((x.m-y.m)%12+12)%12)>=0;}
        function fix(z,others,lo2,hi2){var best=null,m;for(m=lo2;m<=hi2;m++){if(!has(c.pc,m))continue;var w={o:z.o,d:z.d,m:m};
            if(others.every(function(q){return !clash(q,w);})&&(best===null||Math.abs(m-z.m)<Math.abs(best-z.m)))best=m;}
          if(best!==null)z.m=best;}
        up.forEach(function(x){lo.forEach(function(y){if(!clash(x,y))return;
          if(y.o>0)fix(y,up,y.m-7,y.m+7);else if(x.o>0){var keep=x.m;x.m=near(c.pc,keep,keep-5,keep+5);if(clash(x,y))x.m=keep;}});});
        up.forEach(function(x){lo.forEach(function(y){if(clash(x,y)){var late=x.o>=y.o?x:y;late.d=1;}});});   /* and if nothing else helps, the later of the two is played short */
      }
      var ROLE={A:{u:["run","gig","run","gig","run","run","gig","cad"],l:["hold","run","gig","gig","hold","gig","run","cad"]},
                B:{u:["gig","run","gig","run","run","gig","run","cad"],l:["run","gig","run","gig","gig","run","gig","cad"]}};
      [[A,"open",ROLE.A],[Bn,"home",ROLE.B]].forEach(function(part,pi){var S=structure(part[0],part[1]),R=part[2],b;
        for(b=0;b<8;b++){var st=S[b],nx=b<7?S[b+1]:{S:S[0].S,B:S[0].B},c=st.c,up,lo,u=pi*8+b,bar=u>>1,off=(u&1)*6;
          if(R.u[b]==="cad"){up=[{o:0,d:6,m:st.S}];lo=[{o:0,d:3,m:st.B},{o:3,d:3,m:st.B-12}];}
          else{
            up=R.u[b]==="run"?runLine(st.S,nx.S,b%2?sub2:sub,c,60,86):R.u[b]==="gig"?gigLine(st.S,nx.S,c,60,84):holdLine(st.S,nx.S,c);
            lo=R.l[b]==="run"?runLine(st.B,nx.B,b===1||pi===1&&b===0?sub:sub2,c,40,64):R.l[b]==="gig"?gigLine(st.B,nx.B,c,40,62):holdLine(st.B,nx.B,c);   /* the lower voice takes up the subject half a bar later */
            reconcile(up,lo,c);}
          up.forEach(function(x){P.inv[bar].push([off+x.o,x.d,x.m,0]);});lo.forEach(function(x){P.inv[bar].push([off+x.o,x.d,x.m,1]);});
          P.names[u]=c.n;}
      });
      var H=[],m;for(m=36;m<=96;m++)if([0,3,7].indexOf(pcOf(m))>=0)H.push(m);P.first={H:H,n:"i"};      /* what a note ringing into the invention must agree with */
      return P;
    }
    function compose(force,ninaFirst){
      var ton=nextTon!=null?nextTon:pick(KEYS);nextTon=related(ton);
      var T={ton:ton,bpm:opts.bpm||62+Math.floor(rnd()*11)};
      T.sA=force!=null?force:(rnd()<.5?0:1);T.sB=1-T.sA;                                            /* the bridge is played in the other manner */
      T.A=dress(chain("A"),T.sA);T.B=dress(chain("B"),T.sB);T.mat={A:material(ton,T.sA),B:material(ton,T.sB)};
      var form=pick(FORMS),nina=rnd()<.8,i,mt=nextTon-3;
      if(ninaFirst)queue.push(invent(ton-3,T.bpm+18+Math.floor(rnd()*6)));
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1,i===form.length-1?(nina?{ton:mt,q:"d7"}:{ton:nextTon,q:"d9"}):null));
      if(nina)queue.push(invent(mt,T.bpm+18+Math.floor(rnd()*6)));                                  /* Nina's interlude is already in the relative minor of the next song */
    }

    /* ---- the singing hand ---- */
    var last=76;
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
    var fl=80,fdir=1;
    function fillNote(c,cN,t,d){          /* the piano answers itself: the next free note of the chord's scale, a step further each time */
      var L=avail(c,cN,64,88,false,t,d),i,best=0;if(!L.length)return null;
      for(i=1;i<L.length;i++)if(Math.abs(L[i]-fl)<Math.abs(L[best]-fl))best=i;
      best=Math.max(0,Math.min(L.length-1,best+fdir));if(L[best]>=84)fdir=-1;if(L[best]<=67)fdir=1;fl=L[best];return fl;}

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0===2?null:sec0,sec0===2);
    var ph=queue.shift(),bar=0,step=0,dead=false,heard=null;
    if(!queue.length)compose();
    var E=60/ph.bpm/3,next=ctx.currentTime+.12;      /* E — one triplet eighth; twelve to the bar */
    if(ph.sec<2)last=ph.home;

    function tick(t){
      var pos=step%12,S=ph.sec,c,b,sp,nx,cl,edge,cN;
      if(S<2){b=ph.bars[bar];sp=b.length>1;c=b[sp&&pos>=6?1:0];nx=after(pos);cl=ph.plan[bar];heard=c;}
      if(S===0){
        /* «Біллі»: a slow swing ballad — brushes, bass in two, the left hand on two and four, the right hand sings behind the beat */
        if(ph.comp[bar].indexOf(pos)>=0)keys(t+hum(),c.vo.slice(0,3),E*Math.min(2.2,(sp&&pos<6?6:12)-pos-.15),pos===0?.2:.17);   /* a chord never rings into the next one */
        if(pos===0)bass(t,c.b,E*5.2,.16);
        if(pos===6)bass(t,sp?c.b:c[ph.b6[bar]],E*2.6,.13);
        if(pos===9&&bar%4===3)bass(t,c.five,E*1.6,.105);
        if(pos===11&&nx&&nx.b!=null&&nx.b!==c.b)bass(t,nx.b+ph.app[bar],E*.8,.09,0,"pass");
        if(pos%3===0)brush(t+hum(),pos===3||pos===9?.17:.1,true);else if(pos%3===2)brush(t+hum(),.06,false);
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;var d=E*ev[1]*.92,m=sing(c,pos,ev[1]*.92,60,82,j,ev,t,d);if(m==null)return;
          var p=Math.min(1,((bar%4)*12+pos)/36),lb=Math.min(ph.lay*E*(1-p*p),d*.45);                 /* the line starts behind the beat and is back with the band by its end */
          edge=sp&&pos<6?6:12;cN=(pos+ev[1]*.92-edge)*E>=.2?after(pos):null;
          hymn(t+lb+hum(),[m].concat(ev[1]>=4?under(c,cN,m,t,d,1):[]),d-lb,.38);fl=m+pick([5,7,9]);});
        else if(pos>=6&&pos<=10&&(pos!==7||bar%8===3)){var fd=E*(pos===10?1.8:.9);edge=sp&&pos<6?6:12;cN=(pos+(pos===10?1.8:.9)-edge)*E>=.2?after(pos):null;
          var fm=fillNote(c,cN,t,fd);if(fm!=null)hymn(t+hum(),[fm],fd,.24,"fill");}                 /* in the rest the piano answers itself */
      }else if(S===1){
        /* «Арета»: gospel in 12/8 — piano triplets, organ, tambourine and claps on two and four; a call, and three voices answer */
        if(pos%3===0)keys(t+hum(),c.vo.slice(0,3),E*1.7,pos===0||pos===6?.2:.17);else if(pos%3===2)keys(t+hum(),[c.vo[1],c.vo[2]],E*.8,.1);
        if(pos===0||(sp&&pos===6))organ(t,[c.vo[0],c.vo[2],c.vo[3]],E*(sp?5.5:11.5),.03);
        if(pos===0)bass(t,c.b,E*5,.18);
        if(pos===6)bass(t,sp?c.b:c[ph.b6[bar]],E*2.6,.14);
        if(pos===9)bass(t,c.five,E*1.7,.105);
        if(pos===11&&nx&&nx.b!=null&&nx.b!==c.b)bass(t,nx.b+ph.app[bar],E*.8,.1,0,"pass");
        if(pos===0||pos===6)kick(t,pos?.2:.26);
        if(pos===3||pos===9){clap(t,.13);tamb(t,.06);}else tamb(t+hum(),pos%3===0?.03:.018);
        if(cl)cl.forEach(function(ev,j){if(ev[0]!==pos)return;var d=E*ev[1]*.92,m=sing(c,pos,ev[1]*.92,62,86,j,ev,t,d);if(m==null)return;
          edge=sp&&pos<6?6:12;cN=(pos+ev[1]*.92-edge)*E>=.2?after(pos):null;
          if(ph.resp[bar])hymn(t+hum(),[m].concat(under(c,cN,m,t,d,2)),d,.32,"answer");            /* the answer: a chorale of three */
          else{var p=Math.min(1,((bar%2)*12+pos)/12),lb=Math.min(ph.lay*E*(1-p*p),d*.45);hymn(t+lb+hum(),[m].concat(ev[1]>=3?under(c,cN,m,t,d,1):[]),d-lb,.38);}});
      }else{
        /* «Ніна»: the interlude — an invention for two voices; the brushes come in for its second half */
        ph.inv[bar].forEach(function(x){if(x[0]!==pos)return;hymn(t+hum(),[x[2]],E*x[1]*.9,x[3]?.28:.34,x[3]?"lo":"up");});
        if(bar>=4&&pos%3===0)brush(t+hum(),pos===3||pos===9?.1:.06,true);
        heard={n:ph.names[bar*2+(pos>=6?1:0)]};
      }
      step++;
      if(step%12===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();E=60/ph.bpm/3;if(ph.sec<2&&ph.role==="A")last=ph.home;}}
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
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec===2?(MINOR[ph.minor]||"")+" мінор":(NAMES[ph.ton]||"")+" мажор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:""};}
    };
  }};
})();
