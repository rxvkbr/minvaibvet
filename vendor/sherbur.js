/* «Шербур» — 93.3 FM: дощ, джазовий вальс і парасольки. Станція в дусі «Шербурзьких парасольок» — фільму, у якому співають
   кожне слово, навіть «вам залити повний бак?». 93.3 — бо +33 це код країни, де стоїть Шербур.
   Нескінченна музика, яку браузер пише наживо за правилами теорії. Це стилізація манери, а не переспів: жодної мелодії, слова,
   семпла чи голосу з фільму Жака Демі й Мішеля Леґрана тут немає — фільм дивіться, а його музику слухайте в оригіналі.

   Сітка одна на всю пісню: вальс на три, такт на шість свінгованих восьмих, 138–160 ударів на хвилину. Розділ — шістнадцять тактів.
     «Дощ»       — мінор, джазові акорди з септимами й ундецимою, напівзменшений ii і збільшений V перед поверненням додому.
                   Мелодію веде вібрафон із мотором: перші чотири такти — фраза, наступні чотири — та сама фраза на тон нижче,
                   а друга половина розділу повторює першу, щоб її впізнати. Фортепіано без басу кладе акорди між долями,
                   контрабас спершу грає на раз і на три, а з дев'ятого такту крокує чвертями. Щітки шурхотять, з дев'ятого такту
                   вступає райд, а за всім цим іде дощ: шум і краплі, без висоти, щоб ні з ким не сперечатися;
     «Речитатив» — те саме небо, але співають буденні фрази: два голоси, вищий питає, нижчий відповідає.
                   Кожен склад має свою голосну, наголошений склад довший і вищий, питання наприкінці підіймається,
                   відповідь опускається. Під ними струнні тримають акорд два такти, арфа перебирає його, смичковий бас тримає корінь.
                   Дощ тихіший;
     «Надія»     — дощ ущух, той самий дім, але мажорний: мелодію ведуть скрипки з вібрато, вібрафон відповідає між їхніми нотами,
                   контрабас крокує, м'яка бочка на раз, райд і щітки. Замість дощу — сніг: челеста високо, по одній сніжинці.
                   В останньому такті пісні арфа йде тільки вгору, а струнні тримають тоніку з секстою й ноною.
   Форма: пісня з трьох-чотирьох розділів, і кожна закінчується «Надією». Наступна пісня найчастіше в тій самій тональності,
   інакше на кварту, квінту чи терцію від неї.
   Спільне правило станцій: ніхто не стає на півтон над чужою нотою. Тому в мажорному акорді з великою септимою корінь грає
   тільки бас, а над ним септима й нона, і жоден голос не зупиняється на півтон від акорду.

   VV_SHERBUR.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якої манери почати), seed, bpm, log (масив для нот), only (які групи звучать:
   drums, bass, keys, lead, voice, rain). */
(function(){
  "use strict";
  if(window.VV_SHERBUR)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Дощ","Речитатив","Надія"];
  var KEYS=[45,46,47,48,49,50,51,52,53];          /* minor tonics of the rain; hope is the major on the same tonic */
  var PC=["до","до-дієз","ре","мі-бемоль","мі","фа","фа-дієз","соль","соль-дієз","ля","сі-бемоль","сі"],
      PCM=["до","ре-бемоль","ре","мі-бемоль","мі","фа","фа-дієз","соль","ля-бемоль","ля","сі-бемоль","сі"];
  /* v — the chord above its root (no two notes a semitone apart); s — what a tune may sing over it; t — where a long note may rest; f — its fifth */
  var Q={
    M:{v:[4,7,12,16],s:[0,2,4,7,9],t:[0,4,7],f:7},
    M7:{v:[4,7,11,14],s:[2,4,7,9,11],t:[4,7,11],f:7},      /* the root only in the bass: above it the seventh and the ninth, and the tune never rests on the root */
    M69:{v:[4,7,9,14],s:[0,2,4,7,9],t:[0,4,7,9],f:7},      /* home in hope: the sixth and the ninth instead of the seventh */
    m6:{v:[3,7,9,12],s:[0,3,5,7,9],t:[0,3,7,9],f:7},
    m7:{v:[3,7,10,12],s:[0,3,5,7,10],t:[0,3,7,10],f:7},
    m11:{v:[3,7,10,17],s:[0,3,5,7,10],t:[0,3,7,10],f:7},
    hd:{v:[3,6,10,12],s:[0,3,6,8,10],t:[0,3,6,10],f:6},    /* half-diminished ii of the minor */
    D7:{v:[4,7,10,12],s:[0,2,4,7,10],t:[0,4,7,10],f:7},
    D9:{v:[4,7,10,14],s:[0,2,4,7,10],t:[0,4,7,10],f:7},
    Da:{v:[4,8,10,12],s:[0,2,4,8,10],t:[0,4,8,10],f:8},     /* the augmented dominant that leans back home */
    s7:{v:[5,7,10,14],s:[0,2,5,7,10],t:[0,5,7],f:7},
    dim:{v:[3,6,9,12],s:[0,3,6,9],t:[0,3,6,9],f:6}
  };
  var SUF={M:"",M7:"Δ",M69:"⁶⁄⁹",m6:"m⁶",m7:"m⁷",m11:"m¹¹",hd:"ø⁷",D7:"⁷",D9:"⁹",Da:"⁺⁷",s7:"⁷sus4",dim:"°⁷"};
  /* rounds of eight: [semitones above the tonic, quality, name]. «Дощ» one chord a bar, «Речитатив» one chord every two bars */
  var RAIN=[[[0,"m11","i"],[5,"m7","iv"],[10,"D9","VII"],[3,"M7","III"],[8,"M7","VI"],[2,"hd","ii"],[7,"Da","V"],[0,"m6","i"]],
            [[0,"m11","i"],[8,"M7","VI"],[2,"hd","ii"],[7,"Da","V"],[0,"m7","i"],[5,"m7","iv"],[7,"s7","V"],[7,"Da","V"]],
            [[0,"m11","i"],[3,"M7","III"],[5,"m7","iv"],[10,"D9","VII"],[8,"M7","VI"],[2,"hd","ii"],[7,"s7","V"],[7,"Da","V"]],
            [[5,"m7","iv"],[10,"D9","VII"],[3,"M7","III"],[8,"M7","VI"],[2,"hd","ii"],[7,"Da","V"],[0,"m11","i"],[0,"m6","i"]],
            [[0,"m6","i"],[2,"hd","ii"],[7,"Da","V"],[0,"m11","i"],[8,"M7","VI"],[11,"dim","vii"],[0,"m7","i"],[7,"Da","V"]]];
  var RECIT=[[[0,"m7","i"],[8,"M7","VI"],[5,"m6","iv"],[7,"s7","V"],[0,"m11","i"],[2,"hd","ii"],[7,"Da","V"],[7,"s7","V"]],
             [[0,"m11","i"],[3,"M7","III"],[8,"M7","VI"],[2,"hd","ii"],[0,"m7","i"],[5,"m7","iv"],[11,"dim","vii"],[7,"Da","V"]],
             [[5,"m6","iv"],[0,"m7","i"],[10,"D9","VII"],[3,"M7","III"],[8,"M7","VI"],[2,"hd","ii"],[7,"s7","V"],[7,"Da","V"]]];
  var HOPE=[[[0,"M69","I"],[9,"m7","vi"],[2,"m7","ii"],[7,"D9","V"],[4,"m7","iii"],[9,"D7","VI"],[2,"m7","ii"],[7,"s7","V"]],
            [[0,"M69","I"],[5,"M7","IV"],[5,"m6","iv"],[0,"M69","I"],[9,"m7","vi"],[2,"m7","ii"],[7,"D9","V"],[7,"s7","V"]],
            [[5,"M7","IV"],[7,"D9","V"],[4,"m7","iii"],[9,"m7","vi"],[2,"m7","ii"],[7,"D9","V"],[0,"M69","I"],[7,"s7","V"]],
            [[0,"M7","I"],[2,"m7","ii"],[4,"m7","iii"],[5,"M7","IV"],[4,"m7","iii"],[9,"D7","VI"],[2,"m7","ii"],[7,"D9","V"]]];
  var FORMS=[["R","C","N"],["R","R","C","N"],["R","C","R","N"],["R","C","N","N"]],SEC={R:0,C:1,N:2};
  /* where things fall on the six eighths of a bar */
  var CELLS=[[[0,2],[2,2],[4,2]],[[0,3],[3,1],[4,2]],[[0,4],[4,2]],[[0,2],[2,1],[3,1],[4,2]],[[1,1],[2,2],[4,2]],[[0,1],[1,1],[2,4]]],
      LONG=[[[0,6]],[[0,4],[4,2]],[[0,5]]],
      COMP=[[[1,1],[3,2]],[[2,2],[5,1]],[[0,1],[3,1]],[[1,2],[4,1]],[[3,1],[5,1]]],
      RIDE=[0,2,3,4];
  /* the everyday, sung. "-" splits syllables, "!" marks the stressed one; the higher voice asks, the lower one answers */
  var TALK=[["Вам за-!ли-ти !пов-ний !бак?","!Так, і !мас-ло пе-ре-!вір-те."],
            ["!Чай чи !ка-ву вам зро-!би-ти?","!Ча-ю, !будь !лас-ка, з ли-!мо-ном."],
            ["!Кар-тко-ю чи го-!тів-ко-ю?","!Кар-тко-ю. !Реш-ти не !тре-ба."],
            ["Кви-!тан-ці-ю роз-дру-ку-!ва-ти?","!Так, бо я ї-!ї за-гу-!блю."],
            ["Па-ра-!соль-ку не за-!бу-ли?","Во-!на в ма-!ши-ні, як !зав-жди."],
            ["Ав-!то-бус !зно-ву за-пі-!зни-вся?","Як !зав-жди, ко-!ли !дощ."],
            ["!Две-рі за-чи-!ни-ти?","За-чи-!ніть, бо !про-тяг."],
            ["Я по-дзво-!ню вам у-!ве-че-рі?","Дзво-!ніть, я !бу-ду !вдо-ма."],
            ["!Лист при-!йшов, а-ле не !вам?","То-!ді від-не-!су су-!сід-ці."],
            ["Ви сьо-!год-ні до кот-!ро-ї?","До !во-сьмо-ї, а !по-тім до-!до-му."]];
  var VOW={"а":[800,1250],"о":[520,900],"у":[350,760],"е":[480,1750],"и":[420,1650],"і":[300,2250],"я":[800,1250],"ю":[350,760],"є":[480,1750],"ї":[300,2250]};
  function parse(s){              /* syllables with their stress; a lone consonant (з, в) joins the syllable after it */
    var out=[],carry="";
    s.split(/[\s-]+/).forEach(function(w){var st=w.charAt(0)==="!",x=w.replace(/^!/,"").replace(/[.,?]/g,"");
      if(!/[аоуеиіяюєї]/i.test(x)){carry+=x;return;}out.push({s:carry+x,st:st});carry="";});
    return out;}
  function plain(s){return s.replace(/!/g,"").replace(/-/g,"");}

  window.VV_SHERBUR={make:function(ctx,out,opts){
    opts=opts||{};
    function gen(s){return function(){s=(s+0x6D2B79F5)>>>0;var x=s;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return((x^(x>>>14))>>>0)/4294967296;};}
    var seed=opts.seed>>>0,rnd=seed?gen(seed):Math.random,nz=seed?gen(seed^0x9E3779B9):Math.random;   /* music and weather draw from separate streams */
    function pick(a){return a[Math.floor(rnd()*a.length)];}
    function wpick(a){var s=0,i,x;for(i=0;i<a.length;i++)s+=a[i][1];x=rnd()*s;for(i=0;i<a.length;i++){x-=a[i][1];if(x<0)return a[i][0];}return a[a.length-1][0];}
    var log=opts.log||null,only=opts.only||null;

    /* ---- the room: a soft compressor and a warm hall ---- */
    var bus=ctx.createGain(),comp=ctx.createDynamicsCompressor(),dry=ctx.createGain(),wet=ctx.createGain(),rev=ctx.createConvolver(),mute=ctx.createGain();
    comp.threshold.value=-18;comp.knee.value=14;comp.ratio.value=2.5;comp.attack.value=.01;comp.release.value=.25;
    var len=Math.floor(ctx.sampleRate*2.4),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,2.6)*(i<ctx.sampleRate*.01?i/(ctx.sampleRate*.01):1);}
    rev.buffer=ir;bus.gain.value=.38;dry.gain.value=.85;wet.gain.value=.24;mute.gain.value=0;
    bus.connect(comp);comp.connect(dry);comp.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);
    function D(name){return !only||only.indexOf(name)>=0?bus:mute;}
    var nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=nz()*2-1;
    var live=[];
    /* every node a note makes is written down with the moment its last sound ends, and unplugged after that:
       Safari keeps a played note's filters and gains in the graph until someone unplugs them (Dec 14, 100.7).
       The rain of a whole section lives longer than a note, so it has its own list and never holds the notes back */
    var made=null,bins=[],slow=[];
    function A(k){var n=ctx["create"+k]();if(made)made.push(n);return n;}
    function unplug(b){for(var i=0;i<b.ns.length;i++){try{b.ns[i].disconnect();}catch(e){}}}

    /* ---- building blocks ---- */
    function O(type,f,t,end,dest,cents){var o=A("Oscillator");o.type=type;o.frequency.value=f;if(cents)o.detune.value=cents;o.connect(dest);o.start(t);o.stop(end);live.push({n:o,end:end});return o;}
    function env(g,t,a,v,hold,r){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+Math.max(a,hold));g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(a,hold)+r);}
    function pluck(g,t,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dec);}
    function N(t,dur,type,freq,q,v,dest,a){var s=A("BufferSource"),f=A("BiquadFilter"),g=A("Gain");s.buffer=nb;f.type=type;f.frequency.value=freq;f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+(a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(dest);s.start(t,nz()*.5,dur+.05);live.push({n:s,end:t+dur+.05});}
    /* a place in the stereo field is a fixed door into the room, opened once: a new panner per note piles up on an iPad */
    var doors=[];
    function pan(dest,p){if(!ctx.createStereoPanner)return dest;p=Math.round(p*10)/10;
      for(var i=0;i<doors.length;i++)if(doors[i].d===dest&&doors[i].p===p)return doors[i].n;
      var s=ctx.createStereoPanner();s.pan.value=p;s.connect(dest);doors.push({d:dest,p:p,n:s});return s;}
    function vib(t,end,f,rate,depth,delay,os){var vb=A("Oscillator"),vg=A("Gain");vb.frequency.value=rate;vg.gain.setValueAtTime(0,t);vg.gain.setValueAtTime(0,t+delay);
      vg.gain.linearRampToValueAtTime(f*depth,Math.max(t+delay+.05,Math.min(end-.05,t+delay+.4)));vb.connect(vg);os.forEach(function(o){vg.connect(o.frequency);});vb.start(t);vb.stop(end);live.push({n:vb,end:end});}

    /* ---- who is sounding: every pitched note is written down here ---- */
    var ring=[];
    function note(kind,t,m,dur){
      var L=null;if(log){L={k:kind,t:t,m:m,d:dur,sec:ph.sec,bar:bar,pos:step%6,ton:ph.ton,last:ph.last};log.push(L);}
      ring.push({m:m,t:t,e:t+dur});if(ring.length>260)ring=ring.filter(function(r){return r.e>t-2;});return L;
    }

    /* ---- the weather and the brushes: noise only, so it never argues with a note ---- */
    function rain(t,lvl,l){                 /* the whole section's rain, two streams from left and right */
      var keep=made,end=t+l+2.2;made=[];
      [-.55,.55].forEach(function(p,j){var s=A("BufferSource"),hp=A("BiquadFilter"),lp=A("BiquadFilter"),g=A("Gain");s.buffer=nb;s.loop=true;
        hp.type="highpass";hp.frequency.value=j?650:480;lp.type="lowpass";lp.frequency.value=j?6200:5000;
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(lvl,t+1.6);g.gain.setValueAtTime(lvl,t+l);g.gain.exponentialRampToValueAtTime(.0001,t+l+2);
        s.connect(hp);hp.connect(lp);lp.connect(g);g.connect(pan(D("rain"),p));s.start(t,j*.37);s.stop(end);live.push({n:s,end:end,slow:1});});
      slow.push({end:end+.5,ns:made});made=keep;}
    function drop(t,v){N(t,.025+nz()*.03,"bandpass",2200+nz()*5200,5,v,pan(D("rain"),Math.round((nz()-.5)*16)/10));}
    function swish(t,l,v){N(t,l,"bandpass",2600,.6,v,pan(D("drums"),.3),l*.4);}
    function ride(t,v){var dd=pan(D("drums"),-.3);N(t,.55,"highpass",6800,.6,v,dd);N(t,.22,"bandpass",4300,2.5,v*.6,dd);}
    function kick(t,v){var o=A("Oscillator"),g=A("Gain");o.type="sine";o.frequency.setValueAtTime(115,t);o.frequency.exponentialRampToValueAtTime(48,t+.12);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g);g.connect(D("drums"));o.start(t);o.stop(t+.32);live.push({n:o,end:t+.32});}

    /* ---- what plays the notes ---- */
    function vibes(t,m,dur,v){              /* the vibraphone: a struck bar, its bright fourth partial gone in a moment, and the motor's tremolo */
      var f=mtof(m),g=A("Gain"),h=A("Gain"),tr=A("Gain"),dec=Math.min(dur*1.3+.35,1.8),end=t+dec+.05;
      O("sine",f,t,end,g);h.connect(g);O("sine",f*4,t,end,h);pluck(h,t,.16,dec*.25);pluck(g,t,v,dec);
      tr.gain.value=.78;var lf=A("Oscillator"),lg=A("Gain");lf.frequency.value=5.4;lg.gain.value=.22;lf.connect(lg);lg.connect(tr.gain);lf.start(t);lf.stop(end);live.push({n:lf,end:end});
      g.connect(tr);tr.connect(pan(D("lead"),-.15));note("vibes",t,m,dur);}
    function piano(t,ms,dur,v){             /* the comping piano, rootless: the bass already says where we are */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.3;lp.type="lowpass";lp.frequency.setValueAtTime(3400,t);lp.frequency.exponentialRampToValueAtTime(1100,t+dur+.2);
      ms.forEach(function(m){var f=mtof(m);O("triangle",f,t,end,lp);O("sine",f*2,t,end,lp,4);note("piano",t,m,dur);});
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(v*.4,t+.22);g.gain.setValueAtTime(v*.4,t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.25);
      lp.connect(g);g.connect(pan(D("keys"),.2));}
    function bass(t,m,dur,v,bow){           /* the upright bass: plucked with a thump, or bowed long under the recitative */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.2;lp.type="lowpass";
      if(bow){lp.frequency.value=520;O("sawtooth",f,t,end,lp);O("sine",f,t,end,lp);env(g,t,.18,v,dur*.9,.18);}
      else{lp.frequency.setValueAtTime(1100,t);lp.frequency.exponentialRampToValueAtTime(320,t+.18);O("triangle",f,t,end,lp);O("sine",f,t,end,lp);
        g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.45,t+.16);g.gain.setValueAtTime(v*.45,t+dur);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);
        N(t,.03,"lowpass",900,.7,v*.25,D("bass"));}
      lp.connect(g);g.connect(D("bass"));note("bass",t,m,dur);}
    function strings(t,ms,dur,v){           /* the string section holding a chord: two saws a hair apart, a slow bow */
      var g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.5;lp.type="lowpass";lp.frequency.value=1700;lp.Q.value=.5;
      ms.forEach(function(m){var f=mtof(m);O("sawtooth",f,t,end,lp,-7);O("sawtooth",f,t,end,lp,7);note("pad",t,m,dur);});
      env(g,t,.45,v,dur*.85,.4);lp.connect(g);g.connect(pan(D("keys"),-.2));}
    function fiddle(t,m,dur,v){             /* the violins carrying hope: bowed, vibrato once the note has settled */
      var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),end=t+dur+.3,os=[O("sawtooth",f,t,end,lp,-5),O("sawtooth",f,t,end,lp,5)];
      lp.type="lowpass";lp.frequency.value=Math.min(5200,f*4);lp.Q.value=.4;if(dur>.3)vib(t,end,f,5.6,.006,.16,os);
      env(g,t,.07,v,dur*.9,.22);lp.connect(g);g.connect(pan(D("lead"),.1));note("fiddle",t,m,dur);}
    function harp(t,m,dur,v){var f=mtof(m),g=A("Gain"),lp=A("BiquadFilter"),dec=Math.min(dur+.4,1.9),end=t+dec+.05;lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(7000,f*7),t);lp.frequency.exponentialRampToValueAtTime(Math.max(600,f*1.5),t+dec*.5);
      O("triangle",f,t,end,lp);O("sine",f*2,t,end,lp);pluck(g,t,v,dec);lp.connect(g);g.connect(pan(D("keys"),.35));note("harp",t,m,dur);}
    var CEL=[[1,1,1.3],[2,.22,.45],[3,.06,.2],[4.01,.05,.12]];
    function flake(t,m,v){                  /* a snowflake: the celesta, high and short */
      var f=mtof(m),g=A("Gain");g.gain.value=v;g.connect(pan(D("keys"),(rnd()-.5)*1.2));
      CEL.forEach(function(p){var gg=A("Gain"),dec=p[2],end=t+dec+.05;pluck(gg,t,p[1],dec);O("sine",f*p[0],t,end,gg);gg.connect(g);});note("cel",t,m,.3);}
    /* a sung syllable: a buzz shaped into its vowel by two formants, with its consonant as a breath or a click before it */
    function syl(t,m,dur,v,s,who){
      var f=mtof(m),low=s.toLowerCase(),vw="а",cons="",i,ch;
      for(i=0;i<low.length;i++){ch=low.charAt(i);if(VOW[ch]){vw=ch;break;}cons+=ch;}
      var F=VOW[vw],kk=who?.86:1,src=A("Gain"),g=A("Gain"),f1=A("BiquadFilter"),f2=A("BiquadFilter"),g2=A("Gain"),end=t+dur+.15,dest=pan(D("voice"),who?.25:-.25);
      var os=[O("sawtooth",f,t,end,src),O("triangle",f,t,end,src,who?-6:6)];src.gain.value=1;
      f1.type="bandpass";f1.frequency.value=F[0]*kk;f1.Q.value=4;f2.type="bandpass";f2.frequency.value=F[1]*kk;f2.Q.value=7;g2.gain.value=.55;
      src.connect(f1);src.connect(f2);f1.connect(g);f2.connect(g2);g2.connect(g);
      if(dur>.28)vib(t,end,f,5.2,.008,.12,os);
      if(/[сшцчщзжфх]/.test(cons))N(Math.max(0,t-.07),.08,"bandpass",/[сцз]/.test(cons)?5200:/[фх]/.test(cons)?1500:2600,2.5,v*.5,dest,.03);
      else if(/[ктпдбгґ]/.test(cons))N(Math.max(0,t-.015),.02,"highpass",2400,.7,v*.6,dest);
      env(g,t,.035,v,dur*.86,.12);g.connect(dest);var L=note("voice",t,m,dur);if(L){L.who=who;L.s=s;}}

    /* ---- theory: chords, and who may stand next to whom ---- */
    function mk(ton,x,lo){
      var off=x[0],q=x[1],r=ton+off;while(r>ton+6)r-=12;var sh=Q[q],base=r;lo=lo||55;
      while(base+sh.v[0]<lo)base+=12;while(base+sh.v[0]>lo+11)base-=12;
      var b=r;while(b>44)b-=12;while(b<33)b+=12;
      var vo=sh.v.map(function(v){return base+v;}),o={q:q,n:x[2]+SUF[q],b:b,vo:vo,five:b+sh.f,oct:b+12,s:sh.s.map(function(v){return (r+v)%12;}),tn:sh.t.map(function(v){return (r+v)%12;})};
      o.H=vo.concat(vo.map(function(v){return v+12;}),vo.map(function(v){return v+24;}),vo.map(function(v){return v-12;}),[b,o.five,o.oct,o.five+12]);   /* everything the band may play on this chord */
      return o;}
    function semi(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function rub(m,H){for(var i=0;i<H.length;i++)if(semi(m,H[i]))return true;return false;}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m===m||Math.min(r.e,t+d)-Math.max(r.t,t)<.15)continue;if(semi(m,r.m))return true;}return false;}
    function avail(c,lo,hi,strong,t,d){var set=strong?c.tn:c.s,L=[],m;for(m=lo;m<=hi;m++)if(set.indexOf(m%12)>=0&&!rub(m,c.H)&&!busy(m,t,d))L.push(m);return L;}
    function nearest(L,m){var b=0,dd=99,i,x;for(i=0;i<L.length;i++){x=Math.abs(L[i]-m);if(x<dd){dd=x;b=i;}}return b;}
    function related(h){   /* the next song: most often the same tonic, otherwise a fourth, a fifth or a minor third away */
      var cnd=[];[0,5,7,3,9].forEach(function(dd,i){var pc=(h+dd)%12;KEYS.forEach(function(kk){if(kk%12===pc)cnd.push([kk,[3,2,2,1.5,1][i]]);});});
      return cnd.length?wpick(cnd):pick(KEYS);}
    function contour(n){var o=[0],p=0,s;for(var i=1;i<n;i++){s=Math.abs(p)>=2?(p>0?-1:1):pick([-2,-1,-1,1,1,2,-1]);o.push(s);p=s;}return o;}

    var queue=[],nextT=null,ti=Math.floor(rnd()*TALK.length);
    function phrase(T,role,lastOne){
      var sec=SEC[role],round=T[role],bars=[],i;
      for(i=0;i<16;i++)bars.push(mk(T.ton,sec===1?round[i>>1]:round[i%8]));
      if(sec===2&&lastOne)bars[15]=mk(T.ton,[0,"M69","I"]);                                   /* the last bar of the song is home */
      var cells=[pick(CELLS),pick(CELLS),pick(CELLS),pick(LONG)];
      var P={sec:sec,role:role,ton:T.ton,bpm:T.bpm,sw:T.sw,bars:bars,last:lastOne,cells:cells,cont:cells.map(function(x){return contour(x.length);}),mel:[],
        home:sec===2?76:74,comp:[pick(COMP),pick(COMP)],say:""};
      return P;
    }
    function compose(start){
      var ton=nextT!=null?nextT:pick(KEYS);nextT=related(ton);
      var T={ton:ton,bpm:opts.bpm||138+Math.floor(rnd()*23),sw:.6+rnd()*.06,R:pick(RAIN),C:pick(RECIT),N:pick(HOPE)};
      var form=start===1?["C","R","N"]:start===2?["N","R","C","N"]:pick(FORMS),i;
      for(i=0;i<form.length;i++)queue.push(phrase(T,form[i],i===form.length-1));
    }

    /* ---- the conductor ---- */
    var sec0=opts.section!=null?((opts.section|0)%3+3)%3:null;
    compose(sec0);
    var ph=queue.shift(),bar=0,step=0,dead=false,heard=null,last=74,lastBass=40,climb=0,talk=null,said="";
    if(!queue.length)compose();
    var Bt=60/ph.bpm,next=ctx.currentTime+.12;
    function sl(p){return p%2?Bt*(1-ph.sw):Bt*ph.sw;}                                        /* swung eighths: long, short */
    function span(p,k){var s=0;for(var i=p;i<p+k;i++)s+=sl(i);return s;}
    function hum(){return (rnd()-.5)*.008;}

    function tune(c,pos,t,play,lo,hi,v){
      var cl=ph.cells[bar%4],j,ev=null;
      for(j=0;j<cl.length;j++)if(cl[j][0]===pos){ev=cl[j];break;}
      if(!ev)return;
      var n=Math.min(ev[1],6-pos),d=span(pos,n)*.92,strong=j===0||n>=3,L=avail(c,lo,hi,strong,t,d),m,i;
      if(L.length<2)L=avail(c,lo,hi,false,t,d);
      if(!L.length)return;
      if(bar<4){i=nearest(L,j===0&&bar===0?ph.home:last);if(!(j===0&&bar===0))i+=ph.cont[bar][j]||0;m=L[Math.max(0,Math.min(L.length-1,i))];}
      else if(bar<8){var w=ph.mel[bar-4]&&ph.mel[bar-4][j];m=w!=null?L[nearest(L,w-2)]:L[nearest(L,last)];}    /* the same phrase a tone lower */
      else{var w2=ph.mel[bar-8]&&ph.mel[bar-8][j];m=w2!=null?(L.indexOf(w2)>=0?w2:L[nearest(L,w2)]):L[nearest(L,last)];}   /* and the second half is the first, recognised */
      if(bar<8){ph.mel[bar]=ph.mel[bar]||[];ph.mel[bar][j]=m;}
      last=m;play(t+hum(),m,d,v);
    }
    function nextRoot(){var nb=bar<15?ph.bars[bar+1]:queue[0]?queue[0].bars[0]:null;return nb?nb.b:ph.bars[bar].b;}
    function walk(c,pos,t,walking,v){
      if(pos%2)return;
      var n=walking?2:pos===0?4:2,d=span(pos,n)*.9,m=null,L;
      if(pos===0)m=c.b;
      else if(!walking){if(pos===4){L=[c.five,c.oct].filter(function(x){return !busy(x,t,d);});if(L.length)m=pick(L);}}
      else if(pos===2){L=avail(c,c.b+2,c.b+12,true,t,d);if(L.length)m=L[nearest(L,lastBass+pick([2,3,4]))];}
      else{var nx=nextRoot();while(nx<lastBass-6)nx+=12;while(nx>lastBass+6)nx-=12;
        L=avail(c,nx-4,nx+4,false,t,d).filter(function(x){return x!==nx&&x>=31&&x<=55;});if(L.length)m=L[nearest(L,nx+(rnd()<.6?-2:2))];}   /* the step into the next bar's root */
      if(m==null)return;
      lastBass=m;bass(t,m,d,v,false);
    }

    function tick(t){
      var pos=step%6,S=ph.sec,c=ph.bars[bar],dd,i,m,L;
      Bt=60/ph.bpm;dd=sl(pos);heard=c;
      if(bar===0&&pos===0&&S<2)rain(t,S===0?.05:.022,span(0,6)*16);
      if(S===0){
        /* «Дощ»: the vibraphone in the rain */
        if(nz()<.5)drop(t+nz()*dd,.02+nz()*.035);
        if(pos%2===0)swish(t,span(pos,2)*.85,.022);
        if(bar>=8&&RIDE.indexOf(pos)>=0)ride(t+hum(),pos===3?.018:.03);
        walk(c,pos,t,bar>=8,.19);
        var cp=ph.comp[bar%2];for(i=0;i<cp.length;i++)if(cp[i][0]===pos)piano(t+hum(),c.vo,span(pos,cp[i][1])*.85,.045);
        tune(c,pos,t,vibes,65,86,.24);
      }else if(S===1){
        /* «Речитатив»: the everyday, sung */
        if(nz()<.18)drop(t+nz()*dd,.012+nz()*.02);
        var hold=span(0,6)*2*.95;
        if(bar%2===0&&pos===0){strings(t,c.vo.slice(0,3),hold,.05);bass(t,c.b,hold,.07,true);}
        if(bar%2===0){var arp=c.vo.slice(0,4).sort(function(a,b){return a-b;});if(pos<arp.length)harp(t+hum(),arp[pos]+12,Math.min(1.4,hold-span(0,pos)-.05),.07);}
        sing(c,pos,t);
      }else{
        /* «Надія»: the rain has stopped; violins, and snow */
        var end=ph.last&&bar===15;
        if(pos===0&&!end)kick(t,.2);
        if(RIDE.indexOf(pos)>=0&&!end)ride(t+hum(),pos===3?.016:.028);
        if(pos%2===0)swish(t,span(pos,2)*.85,.018);
        if(end){                                                                                 /* the way home: the harp climbs through the chord, the strings hold it */
          if(pos===0){climb=0;strings(t,c.vo.slice(0,4),span(0,6)*.95,.055);bass(t,c.b,span(0,6)*.95,.17,false);}
          L=avail(c,Math.max(67+pos*2,climb+1),96,false,t,span(pos,1)*.9);if(L.length){climb=L[0];harp(t,climb,span(pos,6-pos)*.9,.09);}
        }else{
          walk(c,pos,t,true,.18);
          var cq=ph.comp[bar%2];for(i=0;i<cq.length;i++)if(cq[i][0]===pos)piano(t+hum(),c.vo,span(pos,cq[i][1])*.85,.035);
          tune(c,pos,t,fiddle,67,88,.1);
          if(pos===3&&rnd()<.5){var on=ph.cells[bar%4].some(function(x){return x[0]===3;});if(!on){L=avail(c,72,86,true,t,span(3,3)*.9);if(L.length)vibes(t+hum(),pick(L),span(3,3)*.9,.07);}}   /* the vibraphone answers between the violins' notes */
        }
        if(rnd()<.2){L=avail(c,86,98,false,t,.3);if(L.length)flake(t+nz()*dd*.5,pick(L),.05);}
      }
      step++;
      if(step%6===0){bar++;if(bar===16){bar=0;ph=queue.shift();if(!queue.length)compose();last=ph.home;talk=null;}}
      return dd;
    }

    function sing(c,pos,t){
      var k=(bar%2)*6+pos,i;
      if(bar%2===0&&pos===0){                                                                    /* a new line: the higher voice asks, two bars later the lower one answers */
        var who=bar%4===0?0:1,txt=TALK[ti][who],sy=parse(txt),st=0,n=0,slots=[],s=1;
        if(who===1)ti=(ti+1)%TALK.length;
        sy.forEach(function(x){if(x.st)st++;});
        sy.forEach(function(x,j){var l=x.st&&sy.length+st<=10?2:1;slots.push({p:s,l:l,s:x.s,st:x.st});s+=l;});
        var lastS=slots[slots.length-1];lastS.l=Math.max(lastS.l,Math.min(3,12-lastS.p));
        talk={who:who,q:/\?$/.test(txt),slots:slots,r:null};said=plain(txt);ph.say=said;
      }
      if(!talk)return;
      for(i=0;i<talk.slots.length;i++){var x=talk.slots[i];if(x.p!==k)continue;
        var d=Math.min(span(pos,x.l),span(0,6)*2-span(0,k)-.06)*.92,lo=talk.who?53:62,hi=talk.who?69:79,home=talk.who?60:70,L,m;
        if(talk.r==null){L=avail(c,lo,hi,true,t,d);if(!L.length)L=avail(c,lo,hi,false,t,d);if(!L.length)continue;talk.r=L[nearest(L,home)];}
        var r=talk.r,lastOne=i===talk.slots.length-1;
        if(lastOne&&talk.q){L=avail(c,r+2,Math.min(hi+3,r+7),false,t,d);m=L.length?L[L.length>1?1:0]:null;}           /* a question goes up at the end */
        else if(lastOne){L=avail(c,lo,r-1,true,t,d);m=L.length?L[L.length-1]:null;}                              /* an answer comes down */
        else if(x.st){L=avail(c,r+1,r+5,false,t,d);m=L.length?L[0]:null;}                                         /* the stressed syllable steps up */
        else{L=avail(c,r-2,r+2,false,t,d);m=L.length?(L.indexOf(r)>=0?r:L[nearest(L,r)]):null;}                   /* the rest is said on one note */
        if(m==null){L=avail(c,lo,hi,false,t,d);if(!L.length)continue;m=L[nearest(L,r)];}
        syl(t,m,d,.3,x.s,talk.who);}
    }

    return {
      schedule:function(now){if(dead)return;now=now||ctx.currentTime;if(next<now-.5)next=now+.05;
        while(next<now+.25){var l0=live.length,end=next,dd;made=[];dd=tick(next);
          for(var i=l0;i<live.length;i++)if(!live[i].slow&&live[i].end>end)end=live[i].end;
          if(made.length)bins.push({end:end+.5,ns:made});made=null;next+=dd;}
        var tt=ctx.currentTime;live=live.filter(function(x){return x.end>tt;});
        while(bins.length&&bins[0].end<tt)unplug(bins.shift());
        if(bins.length>64)bins=bins.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});
        if(slow.length&&slow[0].end<tt)slow=slow.filter(function(b){if(b.end<tt){unplug(b);return false;}return true;});},
      stop:function(){dead=true;live.forEach(function(x){try{x.n.stop();}catch(e){}});live=[];bins.forEach(unplug);bins=[];slow.forEach(unplug);slow=[];try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[ph.sec],key:ph.sec<2?PC[ph.ton%12]+" мінор":PCM[ph.ton%12]+" мажор",bar:bar+1,tonic:ph.ton,form:ph.role,bpm:ph.bpm,chord:heard?heard.n:"",phrase:said};}
    };
  }};
})();
