/* «Щедрик» — радіосуміш: Скрябін + Леонтович, а на Різдво — Щедрик у тузі Андрійка.
   Нескінченна п'єса, що пишеться наживо в браузері: жодних семплів, записів чи чужих голосів.
   Обидва автори (Леонтович †1921, Скрябін †1915) давно в суспільному надбанні — тут лише оригінальний
   синтез у їхньому дусі, не переспів конкретного запису.
   Три розділи по колу: «Скрябін» (містичний акорд, м'який туман без долі) → «Леонтович»
   (упізнаваний щедриківський дзвіночковий мотив 4-проти-3 з хором у каноні) → «Щедрик»
   (той самий мотив у мінорі, різдвяні дзвони, дихання моря й туманний гудок, мінорний акорд
   перед «додому»).
   VV_SKRLEON.make(ctx, out) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс. */
(function(){
  "use strict";
  if(window.VV_SKRLEON)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  function rnd(a){return a[Math.floor(Math.random()*a.length)];}

  /* the «Carol of the Bells» ostinato: мі–ре–мі–до, a tight wobble that drops a third,
     four notes against a 3/4 bar (6 eighths) — the hemiola that makes it ring */
  var MOTIF=[0,-2,0,-4];            /* semitones below the top note (5th degree) */
  /* chords as pitch-class sets over the minor tonic; one per bar, kept near home so the
     ostinato never clashes: i, VI, iv, V, VII */
  var CH={
    i:[0,3,7], VI:[8,0,3], iv:[5,8,0], V:[7,11,2], VII:[10,2,5]
  };
  var PROG=["i","i","VI","VII","i","iv","V","i"];
  var SECTIONS=["Скрябін","Леонтович","Щедрик"];
  var ROOTS=[57,55,60,62];          /* A, G, C, D minor */
  var NAMES={57:"ля",55:"соль",60:"до",62:"ре"};
  /* Scriabin's mystic chord, voiced wide and used quietly: C F# B♭ E A D */
  var MYSTIC=[0,6,10,16,21];

  window.VV_SKRLEON={make:function(ctx,out){
    var bus=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver();
    var len=Math.floor(ctx.sampleRate*3.8),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++){var e=Math.pow(1-i/len,2.2);d[i]=(Math.random()*2-1)*e*(i<ctx.sampleRate*0.01?i/(ctx.sampleRate*0.01):1);}}
    rev.buffer=ir;dry.gain.value=.72;wet.gain.value=.5;bus.gain.value=.62;
    bus.connect(dry);bus.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    var live=[];function keep(n,end){live.push({n:n,end:end});}

    /* a clean bell-like voice that carries the motif: triangle + soft octave, gentle pluck */
    function ring(t,m,dur,v){
      var f=mtof(m),o=ctx.createOscillator(),o2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),g2=ctx.createGain();
      o.type="triangle";o.frequency.value=f;o2.type="sine";o2.frequency.value=f*2;g2.gain.value=.18;
      lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(6000,f*6+800),t);lp.frequency.exponentialRampToValueAtTime(Math.max(400,f*1.5),t+Math.min(2,dur+.4));
      var dec=Math.max(.5,dur*1.4);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);
      g.gain.exponentialRampToValueAtTime(v*.5,t+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,t+dec);
      o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(bus);
      o.start(t);o2.start(t);o.stop(t+dec+.05);o2.stop(t+dec+.05);keep(o,t+dec+.05);}
    /* a warm choir pad: sine-led, very soft, slow in and out */
    function pad(t,ms,dur,v){
      ms.forEach(function(m){var o=ctx.createOscillator(),o2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
        o.type="sine";o.frequency.value=mtof(m);o2.type="triangle";o2.frequency.value=mtof(m)*1.003;
        var g2=ctx.createGain();g2.gain.value=.25;lp.type="lowpass";lp.frequency.value=1500;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+dur*.4);
        g.gain.setValueAtTime(v,t+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.4);
        o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(bus);
        o.start(t);o2.start(t);o.stop(t+dur+.5);o2.stop(t+dur+.5);keep(o,t+dur+.5);});}
    /* a soft, in-tune Christmas bell */
    function bell(t,m,v){[[1,1,2.8],[2.0,.35,2.0],[3.0,.16,1.3],[4.0,.08,.8]].forEach(function(p){
      var o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=mtof(m)*p[0];
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*p[1],t+.006);
      g.gain.exponentialRampToValueAtTime(.0001,t+p[2]);o.connect(g);g.connect(bus);o.start(t);o.stop(t+p[2]+.05);keep(o,t+p[2]+.05);});}

    /* sea + foghorn under «Щедрик» — gentle */
    var sea=null;
    function seaOn(t){if(sea)return;var n=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),
      dd=buf.getChannelData(0),last=0;for(var i=0;i<dd.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;dd[i]=last*3.2;}
      n.buffer=buf;n.loop=true;var lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=560;
      var g=ctx.createGain(),sw=ctx.createGain(),lfo=ctx.createOscillator(),dp=ctx.createGain();
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8,t+5);sw.gain.value=.045;lfo.frequency.value=.08;dp.gain.value=.035;
      lfo.connect(dp);dp.connect(sw.gain);n.connect(lp);lp.connect(sw);sw.connect(g);g.connect(bus);
      n.start(t);lfo.start(t);sea={n:n,g:g,lfo:lfo};}
    function seaOff(t){if(!sea)return;var s0=sea;sea=null;s0.g.gain.setValueAtTime(s0.g.gain.value,t);
      s0.g.gain.exponentialRampToValueAtTime(.0001,t+5);try{s0.n.stop(t+5.2);s0.lfo.stop(t+5.2);}catch(e){}}
    function foghorn(t,m){var lp=ctx.createBiquadFilter(),g=ctx.createGain();lp.type="lowpass";lp.frequency.value=340;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+1.3);g.gain.setValueAtTime(.05,t+2.4);g.gain.exponentialRampToValueAtTime(.0001,t+4.3);
      [1,2.001].forEach(function(h,i){var o=ctx.createOscillator();o.type="sine";o.frequency.value=mtof(m)*h;
        var og=ctx.createGain();og.gain.value=[.6,.25][i];o.connect(og);og.connect(lp);o.start(t);o.stop(t+4.4);keep(o,t+4.4);});
      lp.connect(g);g.connect(bus);}

    var BPM=128,BEAT=60/BPM,EIGHTH=BEAT/2;
    var next=ctx.currentTime+.12,step=0,bar=0,sec=0,root=57,dead=false,mi=0;
    function chordMidis(name,lo){var pcs=CH[name],a=[];pcs.forEach(function(pc){a.push(root+pc+(lo||0));});return a;}

    function tick(t){
      var S=SECTIONS[sec],pos=step%6;                 /* 6 eighths = one 3/4 bar */
      var ch=PROG[bar%8];

      if(S==="Скрябін"){
        /* soft floating mystic chord, a quiet high sine drifting over it — no drums, no buzz */
        if(pos===0&&bar%2===0){MYSTIC.forEach(function(iv,i){
          var o=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
          o.type="sine";o.frequency.value=mtof(root-5+iv);lp.type="lowpass";lp.frequency.value=1100+i*250;
          var dur=EIGHTH*12;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05*(1-i*0.12),t+dur*.45);
          g.gain.setValueAtTime(.05*(1-i*0.12),t+dur*.55);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.6);
          o.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.7);keep(o,t+dur+.7);});}
        if(pos===0||pos===3){var hi=root+12+rnd([7,9,12,14,16]);ring(t,hi,EIGHTH*2.5,.03);}
        if(pos===0&&bar%4===2)bell(t,root+12,.02);
      } else {
        /* Leontovych / Щедрик: the bell-carol ostinato, four notes against the 3/4 bar */
        var minor=(S==="Щедрик");
        var top=root+12+7;                               /* the 5th, the top of the motif (мі in A minor) */
        var m=top+MOTIF[step%4];
        ring(t,m,EIGHTH*0.95,minor?.11:.1);
        if(pos===0){
          /* soft chord pad + bass on the downbeat; in «Щедрик» lean to iv (the minor ache) before home */
          var cname=(bar%8===6&&minor)?"iv":ch;
          pad(t,chordMidis(cname,0),EIGHTH*6.2,.04);
          ring(t,root,EIGHTH*5,.05);                      /* bass */
          if(S==="Леонтович"&&bar%2===1){                 /* a canon voice a sixth above, consonant */
            var cv=top+9+MOTIF[(step)%4];ring(t+EIGHTH*0.5,cv,EIGHTH*0.9,.05);
          }
          if(minor){
            bell(t,root+24,minor?.03:.02);
            if(bar%4===0)seaOn(t);
            if(bar%8===4)foghorn(t+EIGHTH*2,root-12);
          }
        }
        /* a quiet descant on the off-beat in Leontovych, a third above the motif */
        if(S==="Леонтович"&&pos===3)ring(t,top+3+MOTIF[(step+1)%4],EIGHTH*0.9,.04);
      }

      step++;
      if(step%6===0){bar++;
        if(bar%8===0){var was=sec;sec=(sec+1)%SECTIONS.length;root=rnd(ROOTS);
          if(SECTIONS[was]==="Щедрик")seaOff(next);}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){tick(next);next+=EIGHTH;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});},
      stop:function(){dead=true;seaOff(ctx.currentTime);live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[sec],key:(NAMES[root]||"")+" мінор",bar:bar%8+1};}
    };
  }};
})();
