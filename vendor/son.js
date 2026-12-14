/* «Відбій» — 92.3 FM: ефір для сну.
   Нескінченна тиха музика без ритму, яку браузер пише наживо: нічого не записано й не процитовано.
   З чого вона складається:
   · поле    — п'ять нот без жодного півтону між ними (пентатоніка), тому все, що звучить разом, між собою згодне;
               раз на кілька хвилин поле зсувається на квінту: чотири ноти з п'яти лишаються, одна міняється;
   · бурдон  — низька нота з квінтою над нею, що дуже повільно входить і так само повільно поступається наступній;
   · пласт   — три голоси з поля, що напливають і тануть, щоразу в іншому розташуванні;
   · рояль   — той самий, що на 88.1, тільки тихіший і темніший: окремі ноти й короткі фігури, крок за кроком по полю;
               що довше триває ніч, то рідше він озивається;
   · прибій  — низький шум, що дихає раз на десять секунд, у темпі спокійного дихання.
   Спільне правило станцій: нова нота не з'являється, поки ще звучить чужа нота за півтон від неї.
   VV_SON.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): seed, log (масив для нот), at (скільки хвилин ночі вже минуло). */
(function(){
  "use strict";
  if(window.VV_SON)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var PHASES=["Засинання","Сон","Глибокий сон"];
  var FIELD=[0,2,4,7,9];                                  /* no two of them a semitone apart */
  var ROOTS=[[0,4],[9,3],[2,2],[7,1.5]];                  /* where the drone may sit in the field: the fifth above each is in the field too */
  var KEYS=[1,3,5,6,8,10,0],NAMES={0:"до",1:"ре-бемоль",3:"мі-бемоль",5:"фа",6:"соль-бемоль",8:"ля-бемоль",10:"сі-бемоль",7:"соль",2:"ре",9:"ля",4:"мі",11:"сі"};

  window.VV_SON={make:function(ctx,out,opts){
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
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random,log=opts.log||null;
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    function span(a,b){return a+(b-a)*rnd();}

    /* ---- the room: a long dark hall, and nothing bright gets out of it ---- */
    var bus=A("Gain"),tone=A("BiquadFilter"),dry=A("Gain"),wet=A("Gain"),rev=A("Convolver");
    var len=Math.floor(ctx.sampleRate*4.6),ir=ctx.createBuffer(2,len,ctx.sampleRate),c,i,d,y;
    for(c=0;c<2;c++){d=ir.getChannelData(c);y=0;for(i=0;i<len;i++){y+=((nz()*2-1)-y)*.35;d[i]=y*Math.pow(1-i/len,2.4)*(i<ctx.sampleRate*.02?i/(ctx.sampleRate*.02):1);}}
    rev.buffer=ir;tone.type="lowpass";tone.frequency.value=3000;tone.Q.value=.3;bus.gain.value=.9;dry.gain.value=.62;wet.gain.value=.6;
    bus.connect(tone);tone.connect(dry);tone.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    var live=[],stopped=false;
    function keep(n,end){live.push({n:n,end:end});return n;}

    /* ---- the tide: low noise that breathes once in ten seconds ---- */
    var nlen=Math.floor(ctx.sampleRate*3),nb=ctx.createBuffer(1,nlen,ctx.sampleRate),nd=nb.getChannelData(0);y=0;
    for(i=0;i<nlen;i++){y+=((nz()*2-1)-y)*.06;nd[i]=y*3.2;}
    for(i=0;i<2000;i++){var k=i/2000;nd[nlen-2000+i]=nd[nlen-2000+i]*(1-k)+nd[i]*k;}          /* the loop closes without a click */
    var sea=A("BufferSource"),seaLp=A("BiquadFilter"),seaG=A("Gain"),tide=A("Oscillator"),tideG=A("Gain");
    sea.buffer=nb;sea.loop=true;seaLp.type="lowpass";seaLp.frequency.value=460;seaLp.Q.value=.2;seaG.gain.value=.04;tide.frequency.value=.1;tideG.gain.value=.026;
    sea.connect(seaLp);seaLp.connect(seaG);seaG.connect(bus);tide.connect(tideG);tideG.connect(seaG.gain);sea.start();tide.start();

    /* ---- who may sound next to whom ---- */
    var ring=[],K=pick(KEYS),root=0,fields=0,born=ctx.currentTime-(opts.at||0)*60;
    function pcOf(m){return ((m-K)%12+12)%12;}
    function inField(m){return FIELD.indexOf(pcOf(m))>=0;}
    function free(m,t,dur){for(var j=0;j<ring.length;j++){var r=ring[j],x=((m-r.m)%12+12)%12;if((x===1||x===11)&&Math.min(r.e,t+dur)-Math.max(r.t,t)>=.2)return false;}return true;}
    function note(kind,t,m,dur){if(log)log.push({k:kind,t:t,m:m,d:dur,sec:phase(t),bar:fields,ton:K});
      ring.push({m:m,t:t,e:t+dur});if(ring.length>80)ring=ring.filter(function(r){return r.e>t-1;});}
    function phase(t){var el=(t-born)/60;return el<8?0:el<25?1:2;}
    function calm(t){var el=(t-born)/60;return el<8?1:el<25?1-(el-8)/17*.5:.5-Math.min(.2,(el-25)/60);}   /* the night thins the music out */

    /* ---- voices ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);keep(o,end);return o;}
    function swell(g,t,a,v,dur,r){g.gain.value=.0001;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,dur-r));g.gain.linearRampToValueAtTime(.0001,t+dur);}
    function drone(t,m,dur){            /* a low note and its fifth; they take nine seconds to arrive and eleven to leave */
      [[m,.026],[m+7,.013]].forEach(function(p,j){var f=mtof(p[0]),g=A("Gain"),h=A("Gain"),h2=A("Gain");
        swell(g,t+j*2,9,p[1],dur-j*2,11);h.gain.value=.34;h2.gain.value=.22;
        O("sine",f,t,t+dur+.1,g);O("triangle",f,t,t+dur+.1,h,3);h.connect(g);O("sine",f*2,t,t+dur+.1,h2,-4);h2.connect(g);g.connect(bus);note("drone",t,p[0],dur);});}
    function pad(t,ms,dur,v){           /* three voices that drift in, stay and melt */
      var lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.value=1300;lp.Q.value=.2;lp.connect(bus);
      ms.forEach(function(m,j){var f=mtof(m),g=A("Gain"),h=A("Gain");swell(g,t+j*1.3,5,v,dur-j*1.3,7);h.gain.value=.3;
        O("sine",f,t,t+dur+.1,g);O("triangle",f,t,t+dur+.1,h,5);h.connect(g);g.connect(lp);note("pad",t,m,dur);});}
    function piano(t,m,vel){            /* the grand from 88.1, played with the lid down */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),g2=A("Gain"),g3=A("Gain"),decay=(m<60?6.5:5)*(.9+rnd()*.2),end=t+decay+.05;
      lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(3600,f*4+500),t);lp.frequency.exponentialRampToValueAtTime(Math.max(260,f*1.3),t+2.2);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+.012);g.gain.exponentialRampToValueAtTime(vel*.5,t+.2);g.gain.exponentialRampToValueAtTime(.0001,t+decay);
      g2.gain.value=.2;g3.gain.value=.5;O("triangle",f,t,end,lp);O("sine",f*2.003,t,end,g2);O("sine",f*.999,t,end,g3);g2.connect(lp);g3.connect(lp);lp.connect(g);g.connect(bus);note("piano",t,m,Math.min(decay*.6,3.2));}

    /* ---- the night: each layer keeps its own slow clock ---- */
    var now0=ctx.currentTime,nextDrone=now0+.3,nextPad=now0+4,nextPiano=now0+9,nextField=now0+span(170,260),lastP=K+72,dir=-1;
    function ladder(lo,hi){var a=[],m;for(m=lo;m<=hi;m++)if(inField(m))a.push(m);return a;}
    function doDrone(t){var r=wpick(ROOTS.filter(function(x){return x[0]!==root||fields===0&&ring.length===0;})),m=36+((K+r)%12),dur=span(52,80);
      if(!free(m,t,dur)||!free(m+7,t,dur)){nextDrone=t+6;return;}                               /* someone a semitone away is still ringing: wait */
      root=r;drone(t,m,dur);nextDrone=t+dur-10;}
    function doPad(t){var L=ladder(55,76),dur=span(17,27),tries,ms,j,m,ok;
      for(tries=0;tries<12;tries++){m=pick(L.filter(function(x){return x<=64;}));ms=[m];
        for(j=0;j<2;j++){ok=L.filter(function(x){var gap=x-ms[ms.length-1];return gap===3||gap===4||gap===5||gap===7;});if(!ok.length)break;ms.push(pick(ok));}
        if(ms.length===3&&ms.every(function(x){return free(x,t,dur);})){pad(t,ms,dur,.021*(.8+.2*calm(t)));break;}}
      nextPad=t+span(13,21);}
    function doPiano(t){var L=ladder(57,81),n=wpick([[1,3],[2,3],[3,1.5]]),c=calm(t),vel=span(.075,.115)*(.55+.45*c),at=t,j,i0,m,st,q;
      for(j=0;j<n;j++){i0=0;for(q=1;q<L.length;q++)if(Math.abs(L[q]-lastP)<Math.abs(L[i0]-lastP))i0=q;
        if(L[i0]>=78)dir=-1;if(L[i0]<=62)dir=1;st=wpick([[dir,4],[2*dir,1.5],[-dir,1.5],[0,j?0:.6]]);m=L[Math.max(0,Math.min(L.length-1,i0+st))];
        if(!free(m,at,3)){m=null;for(q=1;q<4&&m===null;q++)[i0+st+q,i0+st-q].forEach(function(x){if(m===null&&L[x]!=null&&free(L[x],at,3))m=L[x];});}
        if(m!==null){piano(at,m,vel*(j?.85:1));if(rnd()<.18&&m<=72&&free(m+12,at+1.6,3))piano(at+1.6,m+12,vel*.4);lastP=m;}                 /* now and then an echo an octave up */
        at+=span(1.5,2.6);}
      if(rnd()<.3)dir=-dir;nextPiano=at+span(4,9)/Math.max(.3,c);}
    function doField(t){K=(K+pick([7,7,5]))%12;fields++;nextField=t+span(170,280);}             /* four notes of five stay; the new one waits until its neighbour has faded */

    return {
      schedule:function(now){sweepBins(ctx.currentTime);var bin=made={end:0,ns:[],open:[]};try{(function(){if(stopped)return;now=now||ctx.currentTime;var h=now+.4;
        if(nextField<h)doField(nextField);
        if(nextDrone<h)doDrone(Math.max(nextDrone,now));
        if(nextPad<h)doPad(Math.max(nextPad,now));
        if(nextPiano<h)doPiano(Math.max(nextPiano,now));
        live=live.filter(function(x){return x.end>now;});}).call(this);}finally{made=null;if(bin.ns.length)bins.push(bin);}},
      stop:function(){bins.forEach(unplug);bins=[];stopped=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];[sea,tide].forEach(function(x){try{x.stop();}catch(e){}});try{bus.disconnect();}catch(e){}},
      info:function(){var t=ctx.currentTime;return {section:PHASES[phase(t)],key:(NAMES[K]||"")+" мажор",tonic:K,bar:fields+1,chord:NAMES[(K+root)%12]||""};}
    };
  }};
})();
