/* «Соул» — 101.1 FM, суміш: Amy Winehouse × RAYE, а на Різдво — Щедрик у соулі.
   Нескінченна інструментальна п'єса, що пишеться наживо в браузері. Це стилізація жанру, а не переспів:
   жодної мелодії, слова, семпла чи голосу артисток тут немає — їхні пісні слухайте в них самих.
   Три розділи по колу, кожен по вісім тактів на 12/8:
     «Емі»    — ретро-соул: фортепіанні тріолі, бас, римшот на другу й четверту, духові й саксофон;
     «RAYE»   — джаз-R&B: напівтемп, струнні, піцикато, мідні акценти, вібрафон, хід по квінтах;
     «Щедрик» — мотив Леонтовича (сі-бемоль–ля–сі-бемоль–соль, чверть–дві вісімки–чверть) на челесті
                над низхідним басом, і з кожним колом до нього підсідає соул-бенд.
   VV_SOUL.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section, seed, bpm, log (масив для нот), only (які групи інструментів звучать). */
(function(){
  "use strict";
  if(window.VV_SOUL)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Емі","RAYE","Щедрик"];
  var KEYS=[55,57,52,50];                      /* G, A, E, D minor */
  var NAMES={55:"соль",57:"ля",52:"мі",50:"ре"};
  /* v — how the keyboard voices the chord (stacked above its root, rootless where the bass has it);
     s — pitch classes the melody may sing over it. Chosen so nothing sits a semitone above a chord tone. */
  var Q={
    m7:{v:[3,7,10,12],s:[0,3,5,7,10]},
    maj7:{v:[4,7,11,14],s:[2,4,7,9,11]},
    d9:{v:[4,7,10,14],s:[0,2,4,7,9]},
    d7:{v:[4,7,10,12],s:[0,4,7,10]},
    hd:{v:[3,6,10,12],s:[0,3,5,6,10]},
    /* open modal shapes under Shchedryk: the bell motif keeps its own notes to itself */
    s1:{v:[0,7,12,15],s:[0,3,7]},
    s7:{v:[0,7,14],s:[0,7,2]},
    s6:{v:[0,7,12,16],s:[0,4,7]},
    s5:{v:[0,10,15],s:[0,3,10]}
  };
  var PROG=[
    [[0,"m7"],[8,"maj7"],[5,"m7"],[7,"d7"],[0,"m7"],[5,"m7"],[8,"maj7"],[7,"d7"]],
    [[5,"m7"],[10,"d9"],[3,"maj7"],[8,"maj7"],[2,"hd"],[7,"d7"],[0,"m7"],[0,"m7"]]
  ];
  var CAROL=[[0,"s1"],[10,"s7"],[8,"s6"],[7,"s5"]];   /* the falling line: tonic, ♭7, ♭6, 5 */
  var MOTIF=[[0,2,3],[2,1,2],[3,1,3],[4,2,0]];        /* [tick in the half-bar, length in ticks, semitones above the tonic] */
  var HORN=[7,5,3,7];                                  /* a quiet counter-line under the motif */
  /* melody rhythms on the twelve ticks of a bar: [tick, length] */
  var RH=[[[0,3],[3,2],[5,1],[6,5]],[[2,1],[3,3],[6,2],[8,1],[9,3]],[[0,2],[2,1],[3,2],[5,1],[6,6]],[[6,2],[8,1],[9,2]]];

  window.VV_SOUL={make:function(ctx,out,opts){
    opts=opts||{};
    var seed=opts.seed>>>0;
    var rnd=seed?function(){seed=(seed+0x6D2B79F5)>>>0;var x=seed;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;}:Math.random;
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a glue compressor, a short plate ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain();
    comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.012;comp.release.value=.22;
    var len=Math.floor(ctx.sampleRate*2.2),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(rnd()*2-1)*Math.pow(1-i/len,3)*(i<ctx.sampleRate*.008?i/(ctx.sampleRate*.008):1);}
    rev.buffer=ir;bus.gain.value=.42;dry.gain.value=.86;wet.gain.value=.2;   /* level matched to the other stations */
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=rnd()*2-1;
    /* the electric piano breathes through a slow tremolo */
    var trem=ctx.createGain(),lfo=ctx.createOscillator(),ld=ctx.createGain();trem.gain.value=.9;lfo.frequency.value=4.6;ld.gain.value=.1;
    lfo.connect(ld);ld.connect(trem.gain);lfo.start();trem.connect(D("keys"));
    var live=[];

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=ctx.createOscillator();o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,rnd()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}
    function note(kind,t,m,dur){if(log)log.push({k:kind,t:t,m:m,d:dur,sec:sec,bar:bar});}

    /* ---- the band ---- */
    function stab(t,ms,dur,v){            /* electric piano chord */
      var g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=2600;lp.Q.value=.4;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.4,t+dur*.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.35);
      var end=t+dur+.4;ms.forEach(function(m){var f=mtof(m);O("sine",f,t,end,lp);var h=ctx.createGain();h.gain.value=.3;O("triangle",f,t,end,h,4);h.connect(lp);note("keys",t,m,dur);});
      lp.connect(g);g.connect(trem);}
    function bass(t,m,dur,v,from,kind){   /* round bass with an octave ghost, so a tablet speaker still hears it */
      var f=mtof(m),g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(900,t);lp.frequency.exponentialRampToValueAtTime(420,t+.3);
      env(g,t,.015,v,dur,.15);
      var end=t+dur+.2,o=O("triangle",f,t,end,lp),h=ctx.createGain();h.gain.value=.35;O("sine",f*2,t,end,h);h.connect(lp);
      o.frequency.setValueAtTime(from?mtof(from):f*.97,t);o.frequency.exponentialRampToValueAtTime(f,t+(from?.09:.03));
      lp.connect(g);g.connect(D("bass"));note(kind||"bass",t,m,dur);}
    function kick(t,v){var o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);
      pluck(g,t,v,.32);o.connect(g);g.connect(D("drums"));o.start(t);o.stop(t+.36);live.push({n:o,end:t+.36});N(t,.02,"highpass",1500,.5,v*.15,D("drums"));}
    function rim(t,v){N(t,.09,"bandpass",1900,1.6,v,D("drums"));var g=ctx.createGain();pluck(g,t,v*.5,.07);O("triangle",330,t,t+.09,g);g.connect(D("drums"));}
    function hat(t,v){N(t,.04,"highpass",7500,.7,v,D("drums"));}
    function tamb(t,v){N(t,.07,"bandpass",6200,2.5,v,D("drums"));}
    function clap(t,v){[0,.011,.022].forEach(function(dl,i){N(t+dl,i<2?.02:.16,"bandpass",1300,1.1,v*(i<2?.7:1),D("drums"));});N(t,.05,"bandpass",2600,5,v*.6,D("drums"));}
    function brass(t,ms,dur,v,swell){     /* horn section: saws through a filter that opens like a breath */
      var g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.Q.value=1.2;
      lp.frequency.setValueAtTime(500,t);lp.frequency.linearRampToValueAtTime(swell?2400:2100,t+(swell?dur*.8:.05));lp.frequency.exponentialRampToValueAtTime(800,t+dur+.1);
      if(swell){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v*.3,t+.08);g.gain.linearRampToValueAtTime(v,t+dur*.85);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);}
      else env(g,t,.025,v,dur,.1);
      var end=t+dur+.25;ms.forEach(function(m){var f=mtof(m),a=O("sawtooth",f,t,end,lp,-6);O("sawtooth",f,t,end,lp,6);
        a.frequency.setValueAtTime(f*.985,t);a.frequency.linearRampToValueAtTime(f,t+.05);note("brass",t,m,dur);});
      lp.connect(g);g.connect(D("brass"));}
    function sax(t,m,dur,v){              /* the lead: scoops into the note, vibrato arrives late */
      var f=mtof(m),g=ctx.createGain(),lp=ctx.createBiquadFilter(),pk=ctx.createBiquadFilter();
      lp.type="lowpass";lp.frequency.value=Math.min(3200,f*4.2);lp.Q.value=.8;pk.type="peaking";pk.frequency.value=1150;pk.Q.value=1.1;pk.gain.value=5;
      env(g,t,.045,v,dur,.14);
      var end=t+dur+.3,o=O("sawtooth",f,t,end,lp),s=ctx.createGain();s.gain.value=.5;var o2=O("square",f,t,end,s);s.connect(lp);
      [o,o2].forEach(function(x){x.frequency.setValueAtTime(f*.972,t);x.frequency.linearRampToValueAtTime(f,t+.07);});
      if(dur>.45){var vb=ctx.createOscillator(),vg=ctx.createGain();vb.frequency.value=5.2;vg.gain.setValueAtTime(0,t+.25);vg.gain.linearRampToValueAtTime(f*.011,t+dur);
        vb.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      N(t,Math.min(dur,.25),"bandpass",f*2,2,v*.12,lp,.02);
      lp.connect(pk);pk.connect(g);g.connect(D("lead"));note("lead",t,m,dur);}
    function strings(t,ms,dur,v){
      var g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1900;lp.Q.value=.3;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.5,dur*.35));g.gain.setValueAtTime(v,t+dur*.8);g.gain.linearRampToValueAtTime(.0001,t+dur+.5);
      var end=t+dur+.55;ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-8);O("sawtooth",f,t,end,lp,7);note("strings",t,m,dur);});
      lp.connect(g);g.connect(D("strings"));}
    function pizz(t,m,v){var f=mtof(m),g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(5000,f*6),t);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*1.2),t+.18);
      pluck(g,t,v,.28);O("triangle",f,t,t+.3,lp);var h=ctx.createGain();h.gain.value=.3;O("sawtooth",f,t,t+.3,h);h.connect(lp);lp.connect(g);g.connect(D("pizz"));note("pizz",t,m,.2);}
    function bell(t,m,v,dec,kind){        /* celesta / vibraphone */
      dec=dec||1.4;var f=mtof(m),g=ctx.createGain();pluck(g,t,v,dec);O("sine",f,t,t+dec+.05,g);
      var h=ctx.createGain();h.gain.setValueAtTime(.35,t);h.gain.exponentialRampToValueAtTime(.001,t+.25);O("sine",f*4,t,t+.3,h);h.connect(g);
      var h2=ctx.createGain();h2.gain.value=.12;O("sine",f*2,t,t+dec,h2);h2.connect(g);g.connect(D("bell"));note(kind||"bell",t,m,Math.min(dec*.6,.6));}

    /* ---- harmony ---- */
    var BPM=opts.bpm||74,E=60/BPM/3;                  /* E — one triplet eighth; twelve to the bar */
    var next=ctx.currentTime+.12,step=0,bar=0,sec=(opts.section|0)%SECTIONS.length,tonic=55,dead=false,last=74,cur=null,ch=null,nx=null,prevB=0;
    function chord(off,q,lo){var r=tonic+off;while(r>tonic+6)r-=12;var sh=Q[q],base=r;lo=lo||52;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>51)b-=12;while(b<40)b+=12;
      return {q:q,b:b,vo:sh.v.map(function(x){return base+x;}),s:sh.s.map(function(x){return (r+x)%12;})};}
    function sing(c,lo,hi,strong){        /* the melody moves by step along the notes the chord allows */
      var L=[],m;for(m=lo;m<=hi;m++)if(c.s.indexOf(m%12)>=0)L.push(m);
      var best=0,dd=99;for(var i=0;i<L.length;i++){var x=Math.abs(L[i]-last);if(x<dd){dd=x;best=i;}}
      var j=Math.max(0,Math.min(L.length-1,best+pick(strong?[0,0,1,-1]:[-2,-1,-1,1,1,2])));last=L[j];return last;}
    function fifth(c){var x=c.b+(c.q==="hd"?6:7);return x>50?x-12:x;}
    function hum(){return (rnd()-.5)*.012;}  /* a human hand is never exactly on the grid */

    function tick(t){
      var pos=step%12,S=sec,acc=pos%3===0,p;
      if(S<2){
        if(pos===0){p=PROG[S];ch=chord(p[bar][0],p[bar][1]);nx=bar<7?chord(p[bar+1][0],p[bar+1][1]):null;
          cur=S===0?(bar%4===3?null:pick(RH)):(bar%2===1?pick(RH):null);}
      }
      if(S===0){
        /* «Емі»: the 12/8 ballad — piano triplets, backbeat rimshot, horns answer, the sax sings */
        stab(t+hum(),ch.vo.slice(0,3),E*.85,acc?.09:.055);
        if(pos===0)bass(t,ch.b,E*4.5,.16);
        if(pos===6)bass(t,fifth(ch),E*2.5,.125);
        if(pos===9)bass(t,ch.b,E*1.6,.11);
        if(pos===11&&nx&&nx.b!==ch.b)bass(t,nx.b-1,E*.8,.09,0,"pass");
        if(pos===0||pos===6)kick(t,pos?.3:.38);
        if(pos===5&&bar%2===1)kick(t,.16);
        if(pos===3||pos===9){rim(t,.26);tamb(t,.07);}
        hat(t+hum(),acc?.07:.04);
        if(bar%4===1&&(pos===9||pos===11))brass(t,ch.vo.slice(1),E*.6,.07);
        if(bar%4===3&&pos===6)brass(t,ch.vo.slice(1),E*5.5,.085,true);
        if(bar===7&&pos>=9)rim(t,.1+.04*(pos-9));
        if(cur)cur.forEach(function(ev){if(ev[0]===pos)sax(t+hum(),sing(ch,60,79,ev[1]>=3),E*ev[1]*.92,.09);});
      }else if(S===1){
        /* «RAYE»: half-time, strings and pizzicato, brass on the off-beats, a vibraphone answers */
        if(pos===0){strings(t,ch.vo,E*11.4,.042);strings(t,[ch.vo[3]+12],E*11.4,.017);bass(t,ch.b,E*8,.19,prevB||0);prevB=ch.b;}
        if(pos===9)bass(t,fifth(ch),E*1.8,.1);
        if(pos===0)kick(t,.4);if(pos===8)kick(t,.22);if(pos===11&&bar%2===1)kick(t,.18);
        if(pos===6)clap(t,.26);
        hat(t+hum(),acc?.06:.035);if(pos===10&&bar%2===1)hat(t+E*.5,.04);
        if([0,2,3,5,6,8,9,11].indexOf(pos)>=0)pizz(t+hum(),ch.vo[[0,1,2,3,2,1,2,3][[0,2,3,5,6,8,9,11].indexOf(pos)]]+12,.15);
        if(bar%2===0&&(pos===4||pos===10))brass(t,ch.vo.slice(1),E*.7,.065);
        if(bar===7&&pos>=9)rim(t,.1+.04*(pos-9));
        if(cur)cur.forEach(function(ev){if(ev[0]===pos)bell(t+hum(),sing(ch,67,86,ev[1]>=3),.2,Math.max(.5,E*ev[1]*1.6),"lead");});
      }else{
        /* «Щедрик»: the bell motif over the falling line; every two bars someone else sits in */
        var half=Math.floor(pos/6),hp=pos%6,lp2=Math.floor(bar/2),cc=CAROL[(bar%2)*2+half],sc=chord(cc[0],cc[1],43),top=tonic+12;
        MOTIF.forEach(function(mv){if(mv[0]===hp){bell(t,top+mv[2],.26,Math.max(.35,E*mv[1]*1.15),"motif");if(lp2>=2)bell(t,top+12+mv[2],.085,.35,"motif");}});
        if(hp===0){
          strings(t,sc.vo,E*5.6,lp2?.035:.045);
          if(lp2>=1)bass(t,sc.b,E*5.2,.16);
          if(lp2>=2)stab(t,sc.vo,E*2.4,.085);
          if(lp2>=3)brass(t,[tonic+HORN[(bar%2)*2+half]],E*5.4,.075);
        }
        if(lp2>=2&&hp===3)stab(t,sc.vo,E*1.2,.06);
        if(lp2>=1)hat(t+hum(),acc?.055:.032);
        if(lp2>=2){if(pos===0||pos===6)kick(t,.34);if(pos===3||pos===9){rim(t,.24);tamb(t,.06);}}
        if(bar===7&&pos>=9)rim(t,.1+.04*(pos-9));
      }
      step++;
      if(step%12===0){bar++;if(bar===8){bar=0;sec=(sec+1)%SECTIONS.length;prevB=0;
        if(sec===0){var cand=KEYS.filter(function(x){return x!==tonic;});tonic=pick(cand);}last=tonic+19;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){tick(next);next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});},
      stop:function(){dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];try{lfo.stop();}catch(e){}try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[sec],key:(NAMES[tonic]||"")+" мінор",bar:bar+1};}
    };
  }};
})();
