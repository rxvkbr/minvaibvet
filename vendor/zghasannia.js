/* «Згасання» — 98.6 FM: готичний рок Емі Лі й Evanescence, переплетений із тріп-хопом Portishead.
   Evanescence і означає «згасання». А 98.6 — нормальна температура тіла за Фаренгейтом: холодно тут лише в звуці.
   Нескінченна музика, яку браузер пише наживо. Це стилізація манер, а не переспів: жодної мелодії, слова, семпла чи голосу
   Evanescence, Емі Лі чи Portishead тут немає — їхні пісні слухайте в них самих. Голосу теж немає: замість співу веде
   безсловесна лінія, «а-а» хору чи свист терменвокса.

   Сітка одна на всю пісню: такт на шістнадцять кроків, 72–80 ударів на хвилину — повільно, як обом пасує.
   Кожна пісня бере мінорну тональність і чотири акорди та проводить їх крізь три манери, по вісім тактів:
     «Емі»       — собор. Фортепіано перебирає акорд, хор тягне «а-а» без слів, безсловесний голос веде лінію.
                   У другій половині вривається важке: перевантажені гітари з обох боків, струнні, великі барабани з тарілкою;
     «Портісхед» — накурений підвал шпигунського фільму. Тріск платівки, ламаний повільний біт, тепле електропіано,
                   глибокий бас, а лінію виє терменвокс, що ковзає з ноти на ноту. Перший такт першого розділу — тільки платівка й піано;
     «Шов»       — де вони зустрічаються: фортепіано Емі й хор над битом Portishead і тріском платівки.
                   Голос і терменвокс ведуть по черзі: чотири такти один, чотири другий.
   Форма: пісня з трьох-чотирьох розділів, найчастіше Емі → Портісхед → Шов → Емі. Після пісні — нова тональність і новий темп.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою. Лінія обирає лише ті ноти ладу, що не труться з акордом,
   а все інше будується з нот акорду.
   Кожен вузол, який створила нота, відключають, щойно вона відзвучала (урок 14 грудня: інакше на iPad станція з часом німіє).

   VV_ZGHASANNIA.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот),
   only (які групи звучать: drums, bass, keys, pad, gtr, lead, dust). */
(function(){
  "use strict";
  if(window.VV_ZGHASANNIA)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Емі","Портісхед","Шов"];
  var KEYS=[[62,"ре мінор"],[64,"мі мінор"],[60,"до мінор"],[59,"сі мінор"],[57,"ля мінор"],[61,"до-дієз мінор"]];
  var SCALE=[0,2,3,5,7,8,10];
  /* four chords to a song, one to a bar: [step from the tonic, minor or major, its name] */
  var PROGS=[[[0,"m","i"],[8,"M","VI"],[3,"M","III"],[10,"M","VII"]],
             [[0,"m","i"],[5,"m","iv"],[8,"M","VI"],[7,"M","V"]],
             [[0,"m","i"],[8,"M","VI"],[5,"m","iv"],[7,"M","V"]],
             [[0,"m","i"],[10,"M","VII"],[8,"M","VI"],[7,"M","V"]],
             [[0,"m","i"],[3,"M","III"],[8,"M","VI"],[5,"m","iv"]],
             [[0,"m","i"],[8,"M","VI"],[0,"m","i"],[7,"M","V"]]];
  var TRI={m:[0,3,7],M:[0,4,7]},EXT={m:[0,3,7,10],M:[0,4,7,9]};     /* the electric piano's chords: a minor seventh, a sixth; no note in them rubs another */
  var FORMS=[[0,1,2,0],[0,1,2,0],[0,1,2],[1,2,0,2],[2,0,1,2],[0,2,1,0]];
  /* the piano's figure: indices into the chord laid out low to high */
  var ARP=[[0,1,2,3,4,3,2,1,0,1,2,3,5,4,3,2],[0,2,1,3,2,4,3,5,0,2,1,3,2,4,3,1],[0,1,2,1,3,1,2,1,0,1,2,1,4,1,3,1],[0,2,4,2,3,2,4,5,0,2,4,2,3,2,4,2]];
  /* where the line's notes fall in a bar: [step, length] */
  var LINE=[[[0,6],[6,2],[8,8]],[[0,4],[4,4],[8,6],[14,2]],[[2,6],[8,4],[12,4]],[[0,12],[12,4]],[[0,3],[3,3],[6,2],[8,8]],[[0,8],[8,8]]];
  var WAIL=[[[0,10],[10,6]],[[2,14]],[[0,6],[6,10]],[[0,16]]];
  var BREAK=[{k:[0,7,10],s:[4,12],g:[15]},{k:[0,3,10],s:[4,12],g:[7,14]},{k:[0,9,10],s:[4,12],g:[15]},{k:[0,6,8,11],s:[4,12],g:[]}];
  var ROCK=[{k:[0,3,8,10],s:[4,12]},{k:[0,6,8,11],s:[4,12]},{k:[0,2,8,9],s:[4,12]}];
  var CHUG=[[0,2,4,6,8,10,12,14],[0,3,6,8,10,12,14],[0,2,3,6,8,10,11,14]];
  var VOW=[[800,1150,2900],[450,800,2830],[325,700,2530]];          /* «а», «о», «у»: the wordless voice's vowels */

  window.VV_ZGHASANNIA={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a cathedral that also has to be a basement, so a long dark hall ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain(),pump=ctx.createGain();
    comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3.5;comp.attack.value=.006;comp.release.value=.25;
    var len=Math.floor(ctx.sampleRate*3.2),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,2.6)*(i<ctx.sampleRate*.012?i/(ctx.sampleRate*.012):1);}
    rev.buffer=ir;bus.gain.value=.3;dry.gain.value=.82;wet.gain.value=.28;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    pump.connect(bus);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    function P(name){return !only||only.indexOf(name)>=0?pump:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var curve=new Float32Array(1024),fuzz=new Float32Array(1024);
    for(k=0;k<1024;k++){var x=k/511.5-1;curve[k]=Math.tanh(x*2.5)/Math.tanh(2.5);fuzz[k]=Math.tanh(x*9)/Math.tanh(9);}
    var live=[];
    /* every node a note makes is written down with the moment its last sound ends, and unplugged after that */
    var made=null,bins=[];
    function A(k){var n=ctx["create"+k]();if(made)made.push(n);return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*Math.max(0,1.94-dur),dur+.05);live.push({n:s,end:t+dur+.05});}
    /* a place in the stereo field is a fixed door into the room, opened once: a new panner per note piles up on an iPad */
    var doors=[];
    function pan(dest,p){if(!ctx.createStereoPanner)return dest;p=Math.round(p*10)/10;
      for(var i=0;i<doors.length;i++)if(doors[i].d===dest&&doors[i].p===p)return doors[i].n;
      var s=ctx.createStereoPanner();s.pan.value=p;s.connect(dest);doors.push({d:dest,p:p,n:s});return s;}

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      var L=null;if(log){L={k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,pos:step%16,ton:song.ton};log.push(L);}
      ring.push({m:m,t:t,e:t+dur});if(ring.length>300)ring=ring.filter(function(q){return q.e>t-2;});
    }
    function semi(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function heardAt(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m!==m&&Math.min(r.e,t+d)-Math.max(r.t,t)>.05&&semi(m,r.m))return true;}return false;}
    function clash(pc,pcs){for(var i=0;i<pcs.length;i++){var x=((pc-pcs[i])%12+12)%12;if(x===1||x===11)return true;}return false;}

    /* ---- the beat ---- */
    function duck(t,depth,l){
      if(ctx.createConstantSource){var q=A("ConstantSource");q.offset.value=0;q.offset.setValueAtTime(-depth,t);q.offset.linearRampToValueAtTime(0,t+l);
        q.connect(pump.gain);q.start(t);q.stop(t+l+.02);live.push({n:q,end:t+l+.02});}}
    function kick(t,v,dusty){                /* Portishead's is soft and dusty, the cathedral's is a big round hit */
      var o=A("Oscillator"),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),dd=D("drums");ws.curve=curve;o.type="sine";lp.type="lowpass";lp.frequency.value=dusty?700:2400;
      o.frequency.setValueAtTime(dusty?120:160,t);o.frequency.exponentialRampToValueAtTime(dusty?45:50,t+.1);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+(dusty?.42:.34));
      o.connect(g);g.connect(ws);ws.connect(lp);lp.connect(dd);o.start(t);o.stop(t+.45);live.push({n:o,end:t+.45});
      if(!dusty){N(t,.015,"highpass",3000,.7,v*.3,dd);duck(t,.35,E*3);}}
    function snare(t,v,dusty){
      var dd=D("drums"),g=A("Gain"),o=O("triangle",dusty?170:190,t,t+.2,g);o.frequency.setValueAtTime(dusty?210:240,t);o.frequency.exponentialRampToValueAtTime(dusty?160:175,t+.08);
      pluck(g,t,v*.6,.16);g.connect(dd);
      if(dusty){N(t,.22,"bandpass",1500,.8,v,dd);N(t,.08,"lowpass",3800,.7,v*.5,dd);}
      else{N(t,.34,"bandpass",1900,.6,v*1.1,dd);N(t,.5,"highpass",5000,.5,v*.4,dd,.004);}}
    function hat(t,v,open,dusty){N(t,open?.22:.03,"highpass",dusty?6500:8500,.7,v,pan(D("drums"),.3));}
    function crash(t,v){N(t,1.9,"highpass",4800,.5,v,pan(D("drums"),-.3),.006);}
    function tom(t,f,v){var g=A("Gain"),o=O("sine",f,t,t+.5,g);o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f,t+.06);pluck(g,t,v,.42);g.connect(pan(D("drums"),f>100?.3:-.3));}

    /* ---- the dust on the record: clicks, pops and a hiss under it all ---- */
    function click(t,v){N(t,.003+rnd()*.004,"highpass",1500+rnd()*4000,.7,v,pan(D("dust"),Math.round((rnd()-.5)*12)/10));}
    function hiss(t,l){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;s.loop=true;f.type="bandpass";f.frequency.value=5200;f.Q.value=.5;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.014,t+.06);g.gain.setValueAtTime(.014,t+l-.06);g.gain.linearRampToValueAtTime(.0001,t+l+.02);
      s.connect(f);f.connect(g);g.connect(D("dust"));s.start(t,nz()*1.5,l+.05);live.push({n:s,end:t+l+.05});}

    /* ---- what plays the notes ---- */
    var PNO=[[1,1,1],[2,.35,.7],[3,.12,.4],[4,.06,.25]];
    function piano(t,m,dur,v){              /* a grand in a stone hall: struck, bright for an instant, then a long fading body */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),body=Math.min(3.2,1.2+(84-m)*.05),k;lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(9000,f*8),t);lp.frequency.exponentialRampToValueAtTime(Math.min(4000,f*3),t+.4);
      g.gain.value=v;lp.connect(g);g.connect(pan(D("keys"),m<60?-.3:m>72?.3:0));
      for(k=0;k<PNO.length;k++){var p=PNO[k],gg=A("Gain"),dec=Math.min(body*p[2]+.08,dur+.9),end=t+dec+.05;pluck(gg,t,p[1],dec);O(k?"sine":"triangle",f*p[0],t,end,gg,k?(k%2?2:-2):0);gg.connect(lp);}
      N(t,.01,"bandpass",Math.min(7000,f*6),1,v*.25,D("keys"));note("piano",t,m,dur);}
    function rhodes(t,m,dur,v){             /* the electric piano: a sine with a bell-like tine on top, wobbling slowly from side to side */
      var f=mtof(m),g=A("Gain"),end=t+dur+.5,o=O("sine",f,t,end,g),mo=A("Oscillator"),mg=A("Gain"),tr=A("Oscillator"),tg=A("Gain");
      mo.frequency.value=f*7;mg.gain.setValueAtTime(f*1.4,t);mg.gain.exponentialRampToValueAtTime(f*.02,t+.35);mo.connect(mg);mg.connect(o.frequency);mo.start(t);mo.stop(end);
      var wob=A("Gain");wob.gain.value=.8;tr.frequency.value=4.2;tg.gain.value=.2;tr.connect(tg);tg.connect(wob.gain);tr.start(t);tr.stop(end);live.push({n:mo,end:end},{n:tr,end:end});
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setValueAtTime(v*.8,t+Math.min(.3,dur));g.gain.exponentialRampToValueAtTime(.0001,t+dur+.45);
      var lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.value=2600;g.connect(wob);wob.connect(lp);lp.connect(pan(D("keys"),m%2?-.3:.3));note("rhodes",t,m,dur);}
    function choir(t,m,dur,v){              /* a choir with no words: two saws through the formants of «а» */
      var f=mtof(m),g=A("Gain"),end=t+dur+1.3,mix=A("Gain"),vw=VOW[0];mix.gain.value=1;
      O("sawtooth",f,t,end,mix,-7);O("sawtooth",f,t,end,mix,7);
      for(var j=0;j<3;j++){var bp=A("BiquadFilter"),bg=A("Gain");bp.type="bandpass";bp.frequency.value=vw[j];bp.Q.value=6+j*2;bg.gain.value=[1,.5,.18][j];mix.connect(bp);bp.connect(bg);bg.connect(g);}
      env(g,t,Math.min(.9,dur*.4),v,dur*.8,1.2);g.connect(pan(D("pad"),m%3===0?-.4:m%3===1?.4:0));note("choir",t,m,dur);}
    function strings(t,m,dur,v){            /* low strings under the storm: three saws, a slow bow */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.8;lp.type="lowpass";lp.frequency.value=2000;lp.Q.value=.6;
      [-9,0,9].forEach(function(ct){O("sawtooth",f,t,end,lp,ct);});env(g,t,.35,v,dur*.85,.7);lp.connect(g);g.connect(pan(D("pad"),m%2?-.5:.5));note("strings",t,m,dur);}
    function guitar(t,r,dur,v){             /* heavy guitars: a power chord through fuzz, one take on each side */
      [-.8,.8].forEach(function(p,j){var ws=A("WaveShaper"),lp=A("BiquadFilter"),hp=A("BiquadFilter"),g=A("Gain"),tt=t+j*.007,end=tt+dur+.12;ws.curve=fuzz;
        lp.type="lowpass";lp.frequency.value=j?2900:3300;lp.Q.value=.9;hp.type="highpass";hp.frequency.value=95;
        [r,r+7,r+12].forEach(function(m){O(j?"square":"sawtooth",mtof(m),tt,end,ws,j?-5:5);});
        ws.connect(lp);lp.connect(hp);hp.connect(g);pluck(g,tt,v,dur+.1);g.connect(pan(P("gtr"),p));});
      note("gtr",t,r,dur);note("gtr",t,r+7,dur);note("gtr",t,r+12,dur);}
    function bass(t,m,dur,v,dusty){         /* the sub of the basement, or a bass guitar under the storm */
      var f=mtof(m),g=A("Gain"),ws=A("WaveShaper"),lp=A("BiquadFilter"),end=t+dur+.12;ws.curve=curve;lp.type="lowpass";lp.frequency.value=dusty?320:900;
      O(dusty?"sine":"sawtooth",f,t,end,g);if(dusty)O("triangle",f*2,t,end,g).detune.value=3;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.setValueAtTime(v,t+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);
      g.connect(ws);ws.connect(lp);lp.connect(P("bass"));note("bass",t,m,dur);}
    var vowel=0;
    function voice(t,m,dur,v,from){         /* the wordless voice: a breath, then the vowel, a slide up from below, and vibrato once it holds */
      var f=mtof(m),g=A("Gain"),mix=A("Gain"),end=t+dur+.4,vw=VOW[vowel],o1=O("sawtooth",f,t,end,mix,-4),o2=O("sawtooth",f,t,end,mix,4),j;
      var f0=from?mtof(from):f*.94;[o1,o2].forEach(function(o){o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f,t+.09);});
      for(j=0;j<3;j++){var bp=A("BiquadFilter"),bg=A("Gain");bp.type="bandpass";bp.frequency.value=vw[j]*(m>74?1.1:1);bp.Q.value=7+j*3;bg.gain.value=[1,.55,.22][j];mix.connect(bp);bp.connect(bg);bg.connect(g);}
      if(dur>.45){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=5.2;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+.3);vg.gain.linearRampToValueAtTime(f*.012,t+Math.min(dur,.9));
        vb.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});}
      N(t,.07,"bandpass",2400,1.2,v*.2,D("lead"),.01);env(g,t,.06,v,dur*.9,.3);g.connect(pan(D("lead"),-.1));note("voice",t,m,dur);}
    function theremin(t,m,dur,v,from){      /* the theremin: a pure tone that slides into its note and wails with a deep vibrato */
      var f=mtof(m),g=A("Gain"),end=t+dur+.35,o=O("sine",from?mtof(from):f*.9,t,end,g),h=A("Gain"),o2=O("triangle",f,t,end,h),vb=A("Oscillator"),vg=A("Gain");
      h.gain.value=.12;h.connect(g);o.frequency.setValueAtTime(from?mtof(from):f*.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.16);o2.frequency.setValueAtTime(from?mtof(from):f*.9,t);o2.frequency.exponentialRampToValueAtTime(f,t+.16);
      vb.frequency.value=6.3;vg.gain.setValueAtTime(f*.004,t);vg.gain.linearRampToValueAtTime(f*.018,t+Math.min(dur,1.2));vb.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);vb.start(t);vb.stop(end);live.push({n:vb,end:end});
      env(g,t,.12,v,dur*.9,.3);g.connect(pan(D("lead"),.15));note("theremin",t,m,dur);}

    /* ---- the song ---- */
    var queue=[],song=null,lastKey=-1;
    function compose(start){
      var ki;do{ki=Math.floor(rnd()*KEYS.length);}while(ki===lastKey);lastKey=ki;
      song={ton:KEYS[ki][0],key:KEYS[ki][1],prog:pick(PROGS),bpm:opts.bpm||72+Math.floor(rnd()*9)};
      var form=start===0?[0,1,2,0]:start===1?[1,2,0,2]:start===2?[2,0,1,2]:pick(FORMS);
      for(var i=0;i<form.length;i++)queue.push({sec:form[i],song:song,first:i===0,arp:pick(ARP),br:pick(BREAK),rk:pick(ROCK),ch:pick(CHUG)});
    }
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,plan=[],chord=null,lastLead=0,leadName="voice";
    song=ph.song;if(!queue.length)compose();
    var E=60/song.bpm/4,next=ctx.currentTime+.12;
    function hum(){return (rnd()-.5)*.006;}

    /* a bar is planned when it starts, so every part knows the chord and the line before a note of it sounds */
    function lay(){
      var S=ph.sec,c=song.prog[bar%4],root=(song.ton+c[0])%12,pcs=(S===0?TRI:EXT)[c[1]].map(function(x){return (root+x)%12;}),half=bar>=4,i;
      chord={root:root,type:c[1],name:c[2],pcs:pcs,tri:TRI[c[1]].map(function(x){return (root+x)%12;})};
      plan=[];
      /* who leads: the voice in «Емі», the theremin in «Портісхед», and in «Шов» four bars each */
      var who=S===0?"voice":S===1?"theremin":(half?"theremin":"voice");
      if(who!==leadName){leadName=who;lastLead=0;}
      if(S===1&&ph.first&&bar===0)return;                                                 /* the record starts with only the piano and the dust */
      if(bar%4===3&&rnd()<.6)return;                                                      /* a breath at the end of a phrase */
      var lo=who==="voice"?62:67,hi=who==="voice"?79:86,shape=who==="voice"?pick(LINE):pick(WAIL),prev=lastLead||Math.round((lo+hi)/2);
      for(i=0;i<shape.length;i++){
        var strong=shape[i][0]%8===0,cand=[],m;
        for(m=Math.max(lo,prev-5);m<=Math.min(hi,prev+5);m++){var pc=((m-song.ton)%12+12)%12;
          if(SCALE.indexOf(pc)<0||clash(m%12,pcs))continue;
          if(strong&&pcs.indexOf(m%12)<0)continue;cand.push(m);}
        if(!cand.length)for(m=lo;m<=hi;m++)if(chord.tri.indexOf(m%12)>=0)cand.push(m);
        cand.sort(function(a,b){return Math.abs(a-prev)-Math.abs(b-prev);});
        m=cand[Math.min(cand.length-1,Math.floor(rnd()*Math.min(3,cand.length)))];
        if(m===prev&&cand.length>1&&rnd()<.6)m=cand[1];
        plan.push({p:shape[i][0],m:m,d:shape[i][1],from:i>0||lastLead?prev:0,kind:who});prev=m;}
      lastLead=prev;
    }
    /* the chord laid out low to high, for the piano's figure */
    function spread(){var r=chord.root,b=36+((r-36)%12+12)%12;if(b<45)b+=12;var t3=chord.tri[1],t5=chord.tri[2];
      function up(pc,from){var m=from;while(m%12!==pc)m++;return m;}
      var a=b,f5=up(t5,a+1),o=a+12,th=up(t3,o+1),f2=up(t5,th+1),o2=o+12;return [a,f5,o,th,f2,o2];}
    function voicing(lo,pcs){var out=[];pcs.forEach(function(pc){var m=lo;while(m%12!==pc)m++;out.push(m);});return out.sort(function(a,b){return a-b;});}
    function ok(m,t,d){return !heardAt(m,t,d);}

    function tick(t){
      var pos=step%16,S=ph.sec,half=bar>=4,lastBar=bar===7,BAR=E*16,i,e;
      if(pos===0)lay();
      /* the line */
      for(i=0;i<plan.length;i++){e=plan[i];if(e.p!==pos)continue;
        var dd=E*e.d*.95;if(!ok(e.m,t,dd))continue;
        if(e.kind==="voice")voice(t+hum(),e.m,dd,S===2?.11:.12,e.from);else theremin(t+hum(),e.m,dd,.1,e.from);}
      var dust=S!==0,dusty=S!==0;
      if(dust){if(rnd()<.42)click(t+rnd()*E,.02+rnd()*.05);if(rnd()<.04)click(t+rnd()*E,.12);if(pos===0)hiss(t,BAR);}
      if(S===0){
        /* «Емі»: the piano and the choir, then the storm */
        var arpStep=half?1:2;
        if(pos%arpStep===0){var sp=spread(),m=sp[ph.arp[pos]],pl=E*Math.min(arpStep*1.6,(16-pos)*.97);if(ok(m,t,pl))piano(t+hum(),m,pl,half?.06:.1);}
        if(pos===0){voicing(64,chord.tri).forEach(function(m){if(ok(m,t,BAR*.97))choir(t,m,BAR*.97,half?.05:.045);});}
        if(!half&&pos===0&&bar%2===0&&ok(chord.root+36,t,BAR*.97))piano(t,chord.root+36,BAR*.97,.08);
        if(half){
          if(pos===0)voicing(50,chord.tri).forEach(function(m){if(ok(m,t,BAR*.97))strings(t,m,BAR*.97,.04);});
          var r=38+((chord.root-38)%12+12)%12;
          if(ph.ch.indexOf(pos)>=0&&!(lastBar&&pos>=12)){var nxt=ph.ch[ph.ch.indexOf(pos)+1],l=E*Math.min(2,(nxt==null?16:nxt)-pos)*.9;
            if(ok(r,t,l)&&ok(r+7,t,l))guitar(t,r,pos===0&&bar%4===0?E*3.6:l,pos===0?.085:.065);
            if(ok(r,t,l))bass(t,r,l,.16,false);}
          if(ph.rk.k.indexOf(pos)>=0)kick(t,.5,false);
          if(ph.rk.s.indexOf(pos)>=0)snare(t+hum(),.32,false);
          if(pos%2===0)hat(t+hum(),pos%4===0?.06:.04,false,false);
          if(pos===0&&(bar===4||bar%4===0))crash(t,.13);
          if(lastBar&&pos>=12){tom(t,pos<14?140:95,.3);}
        }else if(bar===3&&pos>=12&&pos%2===0)tom(t,pos<14?150:100,.2);              /* a fill into the storm */
      }else if(S===1){
        /* «Портісхед»: the basement */
        var intro=ph.first&&bar===0;
        if(!intro){
          if(ph.br.k.indexOf(pos)>=0)kick(t,.5,true);
          if(ph.br.s.indexOf(pos)>=0)snare(t+hum(),.3,true);
          if(ph.br.g.indexOf(pos)>=0&&rnd()<.7)snare(t+hum(),.08,true);
          if(pos%2===0)hat(t+(pos%4===2?E*.18:0)+hum(),pos%4===0?.05:.035,pos===14&&bar%2===1,true);
          if(ph.br.k.indexOf(pos)>=0){var bl=E*((ph.br.k[ph.br.k.indexOf(pos)+1]||16)-pos)*.95,bm=chord.root+36;if(bm>43)bm-=12;if(ok(bm,t,bl))bass(t,bm,bl,.24,true);}
        }
        if(pos===0||pos===10){var rl=pos===0?E*9.5:E*5.6;voicing(57,chord.pcs).forEach(function(m){if(ok(m,t,rl))rhodes(t+hum(),m,rl,.045);});}
      }else{
        /* «Шов»: the cathedral's piano and choir over the basement's beat */
        if(pos%2===0){var sp2=spread(),m2=sp2[ph.arp[pos]],pl2=E*Math.min(3,(16-pos)*.97);if(ok(m2,t,pl2))piano(t+hum(),m2,pl2,.075);}
        if(pos===0)voicing(64,chord.tri).forEach(function(m){if(ok(m,t,BAR*.97))choir(t,m,BAR*.97,.04);});
        if(ph.br.k.indexOf(pos)>=0)kick(t,.48,true);
        if(ph.br.s.indexOf(pos)>=0)snare(t+hum(),.28,true);
        if(pos%2===0)hat(t+(pos%4===2?E*.18:0)+hum(),pos%4===0?.045:.03,false,true);
        if(pos===0||pos===8){var sm=chord.root+36;if(sm>43)sm-=12;if(ok(sm,t,E*7.6))bass(t,sm,E*7.6,.22,true);}
        if(lastBar&&pos===12)crash(t,.07);
      }
      step++;
      if(step%16===0){bar++;if(bar===8){bar=0;ph=queue.shift();if(!queue.length)compose();if(ph.song!==song){song=ph.song;lastLead=0;}E=60/song.bpm/4;}}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next;made=[];tick(next);
          for(var i=l0;i<live.length;i++)if(live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=E;}
        var tt=ctx.currentTime;live=live.filter(function(q){return q.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(q){try{q.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:song.key,bar:bar+1,tonic:song.ton,form:SECTIONS[ph.sec],bpm:song.bpm,chord:chord?chord.name:"i"};}
    };
  }};
})();
