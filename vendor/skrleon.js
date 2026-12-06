/* «Щедрик» — радіосуміш: Скрябін + Леонтович, а на Різдво — Щедрик у тузі Андрійка.
   Нескінченна п'єса, що пишеться наживо в браузері: жодних семплів, записів чи чужих голосів.
   Обидва автори (Леонтович †1921, Скрябін †1915) давно в суспільному надбанні — тут лише оригінальний
   синтез у їхньому дусі, не переспів конкретного запису.
   Три розділи по колу: «Скрябін» (містичний акорд, тремоло без долі) → «Леонтович» (щедриківський
   остинато з хором у каноні) → «Щедрик» (той самий мотив у мінорі, дзвони, дихання моря й туманний
   гудок, один мінорний акорд перед «додому»).
   VV_SKRLEON.make(ctx, out) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс. */
(function(){
  "use strict";
  if(window.VV_SKRLEON)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  function rnd(a){return a[Math.floor(Math.random()*a.length)];}

  var AEOL=[0,2,3,5,7,8,10];                 /* natural minor */
  var MYSTIC=[0,6,10,16,21,26];              /* Scriabin's mystic chord: C F# B♭ E A D */
  /* Shchedryk's four-note cell: a wobble inside a minor third, then a step down — scale degrees */
  var OST=[2,3,2,0];
  var SECTIONS=["Скрябін","Леонтович","Щедрик"];
  var ROOTS=[57,55,60,62];                   /* A, G, C, D (minor) */
  var NAMES={57:"ля",55:"соль",60:"до",62:"ре"};

  window.VV_SKRLEON={make:function(ctx,out){
    var bus=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver();
    var len=Math.floor(ctx.sampleRate*3.4),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4);}
    rev.buffer=ir;dry.gain.value=.8;wet.gain.value=.4;bus.gain.value=.85;
    bus.connect(dry);bus.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);
    for(var k=0;k<nd.length;k++)nd[k]=Math.random()*2-1;
    var live=[];function keep(n,end){live.push({n:n,end:end});}
    function env(g,t,a,v,dur,rel){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);
      g.gain.setValueAtTime(v,t+Math.max(a,dur));g.gain.exponentialRampToValueAtTime(.0001,t+dur+rel);}

    /* a choral «ah»: triangle + saw through a vowel band, a little late vibrato */
    function voice(t,m,dur,v){
      var o=ctx.createOscillator(),o2=ctx.createOscillator(),bp=ctx.createBiquadFilter(),g=ctx.createGain(),
          vb=ctx.createOscillator(),vg=ctx.createGain();
      o.type="triangle";o.frequency.value=mtof(m);o2.type="sawtooth";o2.frequency.value=mtof(m)*1.004;
      bp.type="bandpass";bp.frequency.value=mtof(m)*2.2;bp.Q.value=.9;
      vb.frequency.value=5;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(mtof(m)*.006,t+dur);
      vb.connect(vg);vg.connect(o.frequency);
      env(g,t,dur*.3,v,dur*.6,dur*.5);o.connect(bp);o2.connect(bp);bp.connect(g);g.connect(bus);
      o.start(t);o2.start(t);vb.start(t);o.stop(t+dur*1.2);o2.stop(t+dur*1.2);vb.stop(t+dur*1.2);keep(o,t+dur*1.2);}
    /* a bell: struck octave with inharmonic partials */
    function bell(t,m,v){[[1,1,3.6],[2.01,.5,2.6],[2.74,.3,1.9],[5.3,.14,1.1]].forEach(function(p){
      var o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=mtof(m)*p[0];
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*p[1],t+.004);
      g.gain.exponentialRampToValueAtTime(.0001,t+p[2]);o.connect(g);g.connect(bus);o.start(t);o.stop(t+p[2]+.05);keep(o,t+p[2]+.05);});}
    /* Scriabin's floating pad: the mystic chord, slow in, no beat; a high tremolo over it */
    function mystic(t,root,dur,v){
      MYSTIC.forEach(function(iv,i){var o=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
        o.type=i<2?"sawtooth":"triangle";o.frequency.value=mtof(root+iv);lp.type="lowpass";lp.frequency.value=1400+i*400;lp.Q.value=.5;
        env(g,t,dur*.4,v*(i<2?.7:.5),dur*.5,dur*.5);o.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o.stop(t+dur*1.1);keep(o,t+dur*1.1);});}
    function tremolo(t,m,dur,v){
      var o=ctx.createOscillator(),g=ctx.createGain(),am=ctx.createOscillator(),ag=ctx.createGain();
      o.type="sine";o.frequency.value=mtof(m);am.type="sine";am.frequency.value=11;ag.gain.value=v*.5;
      am.connect(ag);ag.connect(g.gain);g.gain.value=v*.5;env(g,t,.05,v,dur,.2);
      o.connect(g);g.connect(bus);o.start(t);am.start(t);o.stop(t+dur+.2);am.stop(t+dur+.2);keep(o,t+dur+.2);}

    /* the sea that breathes, and a foghorn — the «туга» under Shchedryk */
    var sea=null;
    function seaOn(t){if(sea)return;var n=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),
      dd=buf.getChannelData(0),last=0;for(var i=0;i<dd.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;dd[i]=last*3.5;}
      n.buffer=buf;n.loop=true;var lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=680;
      var g=ctx.createGain(),sw=ctx.createGain(),lfo=ctx.createOscillator(),dp=ctx.createGain();
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1,t+4);sw.gain.value=.05;lfo.frequency.value=.09;dp.gain.value=.04;
      lfo.connect(dp);dp.connect(sw.gain);n.connect(lp);lp.connect(sw);sw.connect(g);g.connect(bus);
      n.start(t);lfo.start(t);sea={n:n,g:g,lfo:lfo};}
    function seaOff(t){if(!sea)return;var s0=sea;sea=null;s0.g.gain.setValueAtTime(1,t);
      s0.g.gain.exponentialRampToValueAtTime(.0001,t+5);try{s0.n.stop(t+5.2);s0.lfo.stop(t+5.2);}catch(e){}}
    function foghorn(t,m){var lp=ctx.createBiquadFilter(),g=ctx.createGain();lp.type="lowpass";lp.frequency.value=380;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06,t+1.2);g.gain.setValueAtTime(.06,t+2.4);g.gain.exponentialRampToValueAtTime(.0001,t+4.2);
      [1,2.002,3.01].forEach(function(h,i){var o=ctx.createOscillator();o.type=i?"sine":"sawtooth";o.frequency.value=mtof(m)*h;
        var og=ctx.createGain();og.gain.value=[.5,.35,.15][i];o.connect(og);og.connect(lp);o.start(t);o.stop(t+4.3);keep(o,t+4.3);});
      lp.connect(g);g.connect(bus);}

    var BPM=138,BEAT=60/BPM,EIGHTH=BEAT/2;     /* Shchedryk lives in a brisk 3/4 */
    var next=ctx.currentTime+.12,step=0,bar=0,sec=0,root=57,dead=false;
    function sdeg(deg,oct){var o=Math.floor(deg/7)+(oct||0),i=((deg%7)+7)%7;return root+12+o*12+AEOL[i];}

    function tick(t){
      var S=SECTIONS[sec],pos=step%6;               /* 6 eighths = one 3/4 bar */
      if(S==="Скрябін"){
        if(pos===0&&bar%2===0)mystic(t,root-5,EIGHTH*12,.05);
        if(Math.random()<.5)tremolo(t+Math.random()*EIGHTH,sdeg(rnd([4,5,6,7,8]),1),EIGHTH*rnd([2,3,4]),.045);
        if(pos===0&&bar%4===2)bell(t,root+12,.03);
      }else{
        /* Shchedryk ostinato: the four-note cell, two cells per 3/4 bar */
        var minor=(S==="Щедрик");
        var cell=OST[(step%4)];
        var m=sdeg(cell,1);
        voice(t,m,EIGHTH*.95,minor?.1:.085);
        if(pos===0){
          /* bass + a choir pad on the downbeat; in «Щедрик» a borrowed minor iv before home */
          var deg0=(bar%4===3)?(minor?3:0):0;      /* last bar leans to iv, then resolves */
          voice(t,sdeg(0,0),EIGHTH*5.5,.06);
          voice(t+.02,sdeg(deg0===3?3:2,0),EIGHTH*5.5,.05);
          if(S==="Леонтович"&&bar%2===1)voice(t+EIGHTH,sdeg(4,1),EIGHTH*4,.05);   /* a canon voice enters */
          if(minor){if(bar%4===0)seaOn(t);if(bar%4===0)bell(t,root+24,.035);
            if(bar%8===4)foghorn(t+EIGHTH*2,root-12);}
        }
        if(pos===3&&S==="Леонтович")voice(t,sdeg(OST[(step+2)%4]+2,1),EIGHTH*.9,.06);  /* upper descant */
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
