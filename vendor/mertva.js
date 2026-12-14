/* «Мертва вода» — 96.66 FM, нічний випуск «Жіньмінь Жібао». Пара до 97.7 «Аква віта»: там жива вода, тут мертва, як у казках.
   Те саме коріння (віолончельний бурдон, краплі, український лад), але без бубна в сім восьмих, гармошки й сопілки:
   саме вони дають «Аква віті» світло й рух, а тут світла немає. У 96.66 сховано 666.
   Біту немає. Розладнаний бурдон на октаву нижче, краплі падають у глибокий колодязь і відлунюють,
   далекий дзвін не стоїть у ладі, серцебиття збивається й часом зупиняється, удалині голосіння без слів,
   довгі паузи, після яких щось глухо гупає. Лад: локрійський (зменшена квінта, мала секунда над тонікою).
   Усе пишеться наживо в браузері: жодних семплів, записів чи чужих голосів.
   Три розділи по колу: «Колодязь» → «Голосіння» → «Тиша». Після «Тиші» колодязь стає глибшим: тоніка сходить нижче.
   Гучність тримається рівно: страшно має бути від тиші й від того, що в ній, а не від різкого вибуху у вухах.
   VV_MERTVA.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки): section (з якого розділу почати: номер або назва), log (масив, куди пишуться події). */
(function(){
  "use strict";
  if(window.VV_MERTVA)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  function rnd(a){return a[Math.floor(Math.random()*a.length)];}
  function rr(a,b){return a+Math.random()*(b-a);}
  var SECTIONS=["Колодязь","Голосіння","Тиша"];
  var SEC_LEN={"Колодязь":48,"Голосіння":56,"Тиша":32};   /* seconds */
  /* Locrian: 1 b2 b3 4 b5 b6 b7 */
  var LAD=[0,1,3,5,6,8,10];
  var ROOTS=[50,49,47,46];var NAMES={50:"ре",49:"до-дієз",47:"сі",46:"сі-бемоль"};

  window.VV_MERTVA={make:function(ctx,out,opts){
    /* every node the music makes while a slice of time is being written is kept in that slice's bin, with the moment its
       last sound ends, and unplugged after that. Safari keeps a played note's filters and gains in the graph until someone
       unplugs them: on an iPad half an hour or so of notes left plugged in makes a station stutter and fall silent (Dec 14) */
    var made=null,bins=[];
    function A(k){var n=ctx["create"+k]();var b=made;if(!b)return n;b.ns.push(n);
      if(typeof n.stop==="function"){var s0=n.start,s1=n.stop;
        n.start=function(t,o,d){var t0=t||ctx.currentTime;if(d!=null){if(t0+d>b.end)b.end=t0+d;}else if(!n.__e){n.__t0=t0;b.open.push(n);}return s0.apply(n,arguments);};
        n.stop=function(t){var e=t==null?ctx.currentTime:t;n.__e=true;var i=b.open.indexOf(n);if(i>=0)b.open.splice(i,1);if(e>b.end)b.end=e;return s1.apply(n,arguments);};}
      return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}
    function due(b,now){                         /* a buffer that plays out by itself ends when it runs out; a loop never ends until it is stopped */
      for(var i=0;i<b.open.length;i++){var n=b.open[i];if(n.loop||!n.buffer)return false;var r=n.playbackRate&&n.playbackRate.value>0?n.playbackRate.value:1;if(n.__t0+n.buffer.duration/r+.5>now)return false;}
      return b.end+.5<now;}
    function sweepBins(now){if(bins.length)bins=bins.filter(function(b){if(due(b,now)){unplug(b);return false;}return true;});}
    opts=opts||{};var log=opts.log||null;function note(e){if(log)log.push(e);}
    var bus=A("Gain"),dry=A("Gain"),wet=A("Gain"),rev=A("Convolver"),dark=A("BiquadFilter");
    /* a stone room under the ground: a long tail with the highs gone */
    var len=Math.floor(ctx.sampleRate*6),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c),lp=0;for(var i=0;i<len;i++){lp+=( (Math.random()*2-1)-lp)*.18;d[i]=lp*2.2*Math.pow(1-i/len,1.8);}}
    rev.buffer=ir;dry.gain.value=.55;wet.gain.value=.7;bus.gain.value=.85;
    dark.type="lowpass";dark.frequency.value=2600;dark.Q.value=.4;
    bus.connect(dry);bus.connect(rev);rev.connect(wet);dry.connect(dark);wet.connect(dark);dark.connect(out);
    /* the well's echo: drops and thuds come back from the walls */
    var echo=ctx.createDelay(2),fb=A("Gain"),eg=A("Gain"),ef=A("BiquadFilter");
    echo.delayTime.value=.47;fb.gain.value=.42;ef.type="lowpass";ef.frequency.value=1400;eg.gain.value=.5;
    echo.connect(ef);ef.connect(fb);fb.connect(echo);ef.connect(eg);eg.connect(bus);
    var nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=Math.random()*2-1;
    var live=[];function keep(n,end){live.push({n:n,end:end});}
    function pan(v){if(!ctx.createStereoPanner)return null;var p=A("StereoPanner");p.pan.value=v;return p;}
    function env(g,t,a,v,dur,rel){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,dur));g.gain.exponentialRampToValueAtTime(.0001,t+dur+rel);}

    function drone(t,root,dur,v,tritone){   /* the cello bourdon an octave lower, two strings not quite in tune with each other */
      var ms=[root-24,root-12];if(tritone)ms.push(root-18);
      ms.forEach(function(m,i){var o=A("Oscillator"),lp=A("BiquadFilter"),g=A("Gain"),lfo=A("Oscillator"),lg=A("Gain");
        o.type="sawtooth";o.frequency.value=mtof(m)*Math.pow(2,(i===1?-9:i===2?7:0)/1200);
        lp.type="lowpass";lp.frequency.value=i===2?220:300;lp.Q.value=.9;
        lfo.frequency.value=rr(.03,.08);lg.gain.value=110;lfo.connect(lg);lg.connect(lp.frequency);   /* the bow presses and lets go, very slowly */
        env(g,t,dur*.3,v*(i===0?1:i===1?.55:.3),dur*.55,dur*.4);o.connect(lp);lp.connect(g);g.connect(bus);
        o.start(t);o.stop(t+dur*1.3);lfo.start(t);lfo.stop(t+dur*1.3);keep(o,t+dur*1.3);keep(lfo,t+dur*1.3);});
      note({k:"drone",t:t,root:root,tritone:!!tritone});}
    function drop(t){   /* a drop: a sine that falls (in 97.7 it rises), far down a well, and the walls answer */
      var m=rnd([79,81,84,86,88]),o=A("Oscillator"),g=A("Gain"),p=pan(rr(-.4,.4));o.type="sine";
      o.frequency.setValueAtTime(mtof(m)*1.3,t);o.frequency.exponentialRampToValueAtTime(mtof(m)*.6,t+.09);
      env(g,t,.002,.07,.01,.22);o.connect(g);if(p){g.connect(p);p.connect(bus);p.connect(echo);}else{g.connect(bus);g.connect(echo);}
      o.start(t);o.stop(t+.35);keep(o,t+.35);note({k:"drop",t:t});}
    function bell(t,root){   /* a far bell, cast badly: inharmonic partials, and it stands a little flat of the lad */
      var f0=mtof(root+rnd([0,6,13]))*Math.pow(2,-rr(28,48)/1200),p=pan(rr(-.8,.8)),g0=A("Gain"),lp=A("BiquadFilter");
      lp.type="lowpass";lp.frequency.value=1800;g0.gain.value=1;g0.connect(lp);if(p){lp.connect(p);p.connect(rev);}else lp.connect(rev);
      [[1,.05,7],[2.76,.025,4],[5.4,.014,2.5],[8.93,.008,1.4],[.5,.03,9]].forEach(function(x){var o=A("Oscillator"),g=A("Gain");o.type="sine";
        o.frequency.value=f0*x[0];g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(x[1],t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+x[2]);
        o.connect(g);g.connect(g0);o.start(t);o.stop(t+x[2]+.1);keep(o,t+x[2]+.1);});
      note({k:"bell",t:t});}
    function beat(t,v){   /* one heartbeat: lub and a quieter dub */
      [[0,1],[.24,.6]].forEach(function(x){var tt=t+x[0],o=A("Oscillator"),g=A("Gain");o.type="sine";
        o.frequency.setValueAtTime(62,tt);o.frequency.exponentialRampToValueAtTime(34,tt+.14);
        env(g,tt,.006,v*x[1],.03,.22);o.connect(g);g.connect(dry);o.start(tt);o.stop(tt+.32);keep(o,tt+.32);});
      note({k:"beat",t:t});}
    function thud(t,v){   /* something heavy, somewhere below: low noise and a sinking sine, then the well repeats it */
      var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type="lowpass";f.frequency.value=140;f.Q.value=1.2;
      env(g,t,.01,v,.08,.9);s.connect(f);f.connect(g);g.connect(bus);g.connect(echo);s.start(t,Math.random(),1.1);keep(s,t+1.1);
      var o=A("Oscillator"),og=A("Gain");o.type="sine";o.frequency.setValueAtTime(48,t);o.frequency.exponentialRampToValueAtTime(26,t+.6);
      env(og,t,.01,v*.8,.05,.7);o.connect(og);og.connect(bus);o.start(t);o.stop(t+.9);keep(o,t+.9);
      note({k:"thud",t:t});}
    function creak(t){   /* the rope over the well's wheel: slow rasping pulses through a narrow band */
      var o=A("Oscillator"),f=A("BiquadFilter"),g=A("Gain"),p=pan(rr(-.7,.7)),dur=rr(.9,1.8);o.type="sawtooth";
      o.frequency.setValueAtTime(rr(22,30),t);o.frequency.linearRampToValueAtTime(rr(9,14),t+dur);
      f.type="bandpass";f.frequency.setValueAtTime(rr(900,1300),t);f.frequency.linearRampToValueAtTime(rr(600,800),t+dur);f.Q.value=9;
      env(g,t,.15,.05,dur*.7,.3);o.connect(f);f.connect(g);if(p){g.connect(p);p.connect(bus);}else g.connect(bus);o.start(t);o.stop(t+dur+.4);keep(o,t+dur+.4);
      note({k:"creak",t:t});}
    function wail(t,root){   /* голосіння without words: a voice made of a reed and two formants (an «о» going to «у»),
                                far to one side, sliding down by steps of the lad, a quarter-tone flat at the end of each breath */
      var deg=rnd([4,5,6]),n=rnd([3,4,5]),dur=rr(1.4,2.2),o=A("Oscillator"),g=A("Gain"),
          f1=A("BiquadFilter"),f2=A("BiquadFilter"),mix=A("Gain"),vb=A("Oscillator"),vg=A("Gain"),p=pan(rnd([-1,1])*rr(.55,.9));
      o.type="sawtooth";f1.type="bandpass";f2.type="bandpass";f1.Q.value=8;f2.Q.value=10;
      f1.frequency.setValueAtTime(450,t);f1.frequency.linearRampToValueAtTime(320,t+n*dur);
      f2.frequency.setValueAtTime(820,t);f2.frequency.linearRampToValueAtTime(700,t+n*dur);
      vb.frequency.value=rr(4.6,5.6);vb.connect(vg);vg.connect(o.frequency);
      var tt=t,lastF=0;
      for(var i=0;i<n;i++){var o8=Math.floor(deg/7),ix=((deg%7)+7)%7,fq=mtof(root+12+o8*12+LAD[ix]);   /* a woman's register, as голосіння is */
        if(i===0)o.frequency.setValueAtTime(fq,tt);else o.frequency.exponentialRampToValueAtTime(fq,tt+.35);   /* each step is a slide, not a jump */
        vg.gain.setValueAtTime(fq*.006,tt);vg.gain.linearRampToValueAtTime(fq*.014,tt+dur);
        lastF=fq;tt+=dur;deg-=rnd([1,1,2]);}
      o.frequency.exponentialRampToValueAtTime(lastF*Math.pow(2,-50/1200),tt+.4);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.6);g.gain.setValueAtTime(.05,tt-.3);g.gain.exponentialRampToValueAtTime(.0001,tt+.9);
      o.connect(f1);o.connect(f2);f1.connect(mix);f2.connect(mix);mix.gain.value=.9;mix.connect(g);
      if(p){g.connect(p);p.connect(bus);}else g.connect(bus);
      o.start(t);o.stop(tt+1);vb.start(t);vb.stop(tt+1);keep(o,tt+1);keep(vb,tt+1);
      note({k:"wail",t:t,steps:n});return tt-t;}

    var TICK=.25;
    var next=ctx.currentTime+.1,sec=typeof opts.section==="number"?((opts.section%3)+3)%3:Math.max(0,SECTIONS.indexOf(opts.section||"")),root=50,secT=0,dead=false,bar=0;
    var droneAt=0,heartAt=1.5,heartGap=1.15,heartStop=0,wailAt=3,bellAt=rr(3,8),hush=false,thudDone=false;
    function startSection(t){secT=0;thudDone=false;hush=false;droneAt=0;wailAt=rr(2,5);bellAt=rr(2,7);note({k:"section",t:t,name:SECTIONS[sec],root:root});}
    startSection(next);

    function tick(t){
      var S=SECTIONS[sec],L=SEC_LEN[S];
      /* the bourdon: always there except in the middle of «Тиша», where it thins to almost nothing and then is gone */
      droneAt-=TICK;
      if(droneAt<=0){var dl=S==="Тиша"?rr(10,14):rr(12,16);
        if(!(S==="Тиша"&&secT>L*.35))drone(t,root,dl,S==="Тиша"?.025:S==="Голосіння"?.055:.06,S==="Голосіння");
        droneAt=dl*.8;}
      /* the heart: about 52 a minute, never quite even; now and then it stops for a few beats, and in «Тиша» it stops for good half-way */
      heartAt-=TICK;
      if(heartAt<=0){
        if(heartStop>0){heartStop--;heartAt=heartGap;}
        else if(!(S==="Тиша"&&secT>L*.5)){beat(t,S==="Колодязь"?.22:S==="Голосіння"?.18:.12);
          heartGap=Math.max(.9,Math.min(1.5,heartGap+rr(-.08,.08)));heartAt=heartGap*rr(.94,1.06);
          if(Math.random()<.06)heartStop=Math.floor(rr(3,7));}
        else heartAt=1;}
      /* drops into the well */
      var pd=S==="Колодязь"?.09:S==="Голосіння"?.04:(secT<L*.5?.035:.012);
      if(Math.random()<pd)drop(t+Math.random()*TICK);
      /* the bell, far and out of tune */
      bellAt-=TICK;if(bellAt<=0&&S!=="Тиша"){bell(t,root);bellAt=S==="Колодязь"?rr(9,16):rr(12,20);}
      /* the rope creaks once in a while at the well */
      if(S==="Колодязь"&&Math.random()<.012)creak(t);
      /* голосіння: a breath of three to five slides, then a long rest; only in its own section */
      if(S==="Голосіння"){wailAt-=TICK;if(wailAt<=0&&secT<L-6){var w=wail(t,root);wailAt=w+rr(3,7);}}
      /* «Тиша»: the bed drains away, then near the end, out of nothing, one thud and its echo from the well */
      if(S==="Тиша"&&!thudDone&&secT>=L-4){thud(t,.32);thudDone=true;}
      if(S==="Колодязь"&&Math.random()<.004)thud(t,.16);
      secT+=TICK;bar++;
      if(secT>=L){sec=(sec+1)%SECTIONS.length;if(sec===0){var i=ROOTS.indexOf(root);root=ROOTS[(i+1)%ROOTS.length];}startSection(t+TICK);}
    }
    return {
      schedule:function(now){sweepBins(ctx.currentTime);var bin=made={end:0,ns:[],open:[]};try{(function(){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;while(next<now+.3){tick(next);next+=TICK;}
        var t=ctx.currentTime;live=live.filter(function(x){return x.end>t;});}).call(this);}finally{made=null;if(bin.ns.length)bins.push(bin);}},
      stop:function(){bins.forEach(unplug);bins=[];dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];try{bus.disconnect();}catch(e){}try{echo.disconnect();ef.disconnect();eg.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[sec],key:NAMES[root]+" локрійський",bar:bar};}
    };
  }};
})();
