/* «Туман і вальс» — 90.5 FM: Чайковський, Дебюссі, Бах.
   Нескінченна музика на три, яку браузер пише наживо за правилами теорії: нічого не записано й не процитовано.
   Три розділи по колу, кожен щоразу складається наново:
   · «Менует Баха»        — двоголосся на клавесині, 3/4: тема у верхньому голосі, за такт її підхоплює нижній; секвенції;
                            форма A A B (A йде в домінанту, B повертається додому). Опорні ноти обох голосів добираються так,
                            щоб на сильних долях були терції й сексти, голоси рухались назустріч і не було паралельних квінт та октав;
   · «Туман Дебюссі»      — поля без півтонів (пентатоніки на I, IV, V, цілотонова гама): педаль, акорди, що пливуть паралельно
                            в межах поля, арфа хвилею, краплі челести. Останнє поле вже належить новій тональності;
   · «Вальс Чайковського» — бас на «раз», акорд на «два-три» з плавним голосоведенням; період із половинною й повною каденцією,
                            побічні домінанти; мелодія струнних із мотиву, секвенції й затримань, що розв'язуються вниз;
                            челеста відповідає на довгих нотах; наприкінці фрази темп дихає.
   Спільне правило: кожна нота належить гамі свого акорду чи поля, і ніхто не стає на півтон над чужою довгою нотою.
   VV_VALS.make(ctx, out, opts) → {schedule(now), stop(), info()} — schedule() кожні ~100 мс.
   opts (для перевірки й прев'ю): section (з якого розділу почати), seed, log (масив для нот). */
(function(){
  "use strict";
  if(window.VV_VALS)return;
  function mtof(m){return 440*Math.pow(2,(m-69)/12);}
  var SECTIONS=["Менует Баха","Туман Дебюссі","Вальс Чайковського"];
  var KEYS=[0,2,3,5,7,9,10],NAMES={0:"до",2:"ре",3:"мі-бемоль",5:"фа",7:"соль",9:"ля",10:"сі-бемоль"};   /* open, sunny major keys */
  var MAJ=[0,2,4,5,7,9,11];
  /* the chords of a major key as pitch classes above the tonic, root first; alt — the scale note a chromatic chord bends */
  var CH={I:{n:"I",pc:[0,4,7]},ii:{n:"ii",pc:[2,5,9]},iii:{n:"iii",pc:[4,7,11]},IV:{n:"IV",pc:[5,9,0]},V:{n:"V",pc:[7,11,2]},V7:{n:"V⁷",pc:[7,11,2,5]},vi:{n:"vi",pc:[9,0,4]},vii:{n:"vii°",pc:[11,2,5]},
    VI7:{n:"V⁷/ii",pc:[9,1,4,7],alt:[0,1]},III7:{n:"V⁷/vi",pc:[4,8,11,2],alt:[7,8]},II7:{n:"V⁷/V",pc:[2,6,9,0],alt:[5,6]},I7:{n:"V⁷/IV",pc:[0,4,7,10],alt:[11,10]},iv:{n:"iv",pc:[5,8,0],alt:[9,8]}};
  Object.keys(CH).forEach(function(k){var c=CH[k];c.id=k;
    c.sc=MAJ.map(function(x){return c.alt&&x===c.alt[0]?c.alt[1]:x;}).sort(function(a,b){return a-b;});                       /* the scale that goes with the chord */
    c.avoid=c.sc.filter(function(x){return c.pc.indexOf(x)<0&&c.pc.indexOf((x+11)%12)>=0;});});                                /* scale notes a semitone above a chord tone: never held */
  /* where a chord likes to go next (waltz) */
  var GO={I:[["I",2],["IV",3],["ii",3],["vi",3],["V",2.5],["VI7",.8],["I7",.7],["iii",.5]],ii:[["V7",5],["V",2],["ii",1.2]],iii:[["vi",4],["IV",2]],
    IV:[["V",3],["V7",2],["I",2],["ii",2],["iv",.8]],iv:[["I",3],["V7",2]],V:[["I",4],["V7",2],["vi",1.2],["V",1]],V7:[["I",6],["vi",1],["V7",1.5]],
    vi:[["ii",4],["IV",3],["II7",1.2],["iii",.4]],VI7:[["ii",1]],III7:[["vi",1]],II7:[["V",2],["V7",2]],I7:[["IV",1]]};
  /* the minuet's two halves: the first leaves for the dominant, the second comes home */
  var MA=[["I","IV","V","I","vi","II7","V","V"],["I","V","vi","iii","IV","II7","V","V"],["I","ii","V7","I","vi","II7","V","V"],["I","IV","vii","iii","vi","II7","V","V"]];
  var MB=[["V","V7","I","I7","IV","ii","V7","I"],["V","III7","vi","ii","V","I","V7","I"],["iii","vi","ii","V","I","IV","V7","I"],["V","vi","II7","V","I7","IV","V7","I"]];
  var SHAPES=[[0,1,2],[0,-1,-2],[0,2,1],[0,-1,0],[0,1,0],[0,2,4],[0,-2,-1]];        /* how a subject begins, in scale steps */
  /* Debussy's fields: no two notes a semitone apart, so whatever floats in a field agrees with everything else in it */
  var FIELDS={P1:[0,2,4,7,9],P4:[5,7,9,0,2],P5:[7,9,11,2,4],WT:[0,2,4,6,8,10],PM:[8,10,0,3,5]};
  var NEXTF={P1:["P4","P5","WT"],P4:["P1","PM","P5"],P5:["P1","WT","P4"],WT:["P1","P5"],PM:["P4"]};

  window.VV_VALS={make:function(ctx,out,opts){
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

    var bus=A("Gain"),dry=A("Gain"),wet=A("Gain"),rev=A("Convolver");
    var len=Math.floor(ctx.sampleRate*3.8),ir=ctx.createBuffer(2,len,ctx.sampleRate);
    for(var c=0;c<2;c++){var d=ir.getChannelData(c);for(var i=0;i<len;i++)d[i]=(nz()*2-1)*Math.pow(1-i/len,2.2);}
    rev.buffer=ir;dry.gain.value=.8;wet.gain.value=.3;bus.gain.value=.85;
    bus.connect(dry);bus.connect(rev);rev.connect(wet);dry.connect(out);wet.connect(out);

    /* ---- instruments ---- */
    function strings(t,m,vel,dur){   /* a small section: three detuned saws, slow bow, soft top */
      var g=A("Gain"),lp=A("BiquadFilter");lp.type="lowpass";lp.frequency.value=Math.min(7000,mtof(m)*6);lp.Q.value=.4;
      var att=Math.min(.35,dur*.3);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+att);g.gain.setValueAtTime(vel,t+dur*.85);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.4);
      [-7,0,6].forEach(function(cents){var o=A("Oscillator");o.type="sawtooth";o.frequency.value=mtof(m)*Math.pow(2,cents/1200);
        var v=A("Oscillator"),vg=A("Gain");v.frequency.value=5.2;vg.gain.value=mtof(m)*.004;v.connect(vg);vg.connect(o.frequency);   /* vibrato */
        o.connect(lp);o.start(t);o.stop(t+dur+.5);v.start(t);v.stop(t+dur+.5);});
      var sc=A("Gain");sc.gain.value=.22;lp.connect(sc);sc.connect(g);g.connect(bus);
    }
    function celesta(t,m,vel){   /* bright bell over a soft hammer */
      var f=mtof(m);[[1,1,1.6],[4,.25,.5],[10.2,.06,.2]].forEach(function(p){var o=A("Oscillator"),g=A("Gain");o.type="sine";o.frequency.value=f*p[0];
        g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel*p[1],t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+p[2]);o.connect(g);g.connect(bus);o.start(t);o.stop(t+p[2]+.05);});
    }
    function harp(t,m,vel){
      var f=mtof(m),o=A("Oscillator"),o2=A("Oscillator"),g=A("Gain"),lp=A("BiquadFilter");
      o.type="triangle";o.frequency.value=f;o2.type="sine";o2.frequency.value=f*2;lp.type="lowpass";lp.frequency.setValueAtTime(f*8,t);lp.frequency.exponentialRampToValueAtTime(f*1.5,t+.6);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+1.8);
      var g2=A("Gain");g2.gain.value=.3;o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o2.start(t);o.stop(t+1.9);o2.stop(t+1.9);
    }
    function harpsi(t,m,vel,dur){   /* a plucked string with a second, brighter one an octave up; it stops when the key is let go */
      var f=mtof(m),g=A("Gain"),hp=A("BiquadFilter"),hold=Math.max(.12,dur||.4);hp.type="highpass";hp.frequency.value=f*.8;
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+.002);g.gain.exponentialRampToValueAtTime(vel*.35,t+hold);g.gain.exponentialRampToValueAtTime(.0001,t+hold+.25);
      [[1,1],[2,.35]].forEach(function(p){var o=A("Oscillator"),og=A("Gain");o.type="sawtooth";o.frequency.value=f*p[0];og.gain.value=p[1];o.connect(og);og.connect(hp);o.start(t);o.stop(t+hold+.3);});
      hp.connect(g);g.connect(bus);
    }
    function bass(t,m,vel,dur){var o=A("Oscillator"),o2=A("Oscillator"),g=A("Gain"),lp=A("BiquadFilter");o.type="sawtooth";o.frequency.value=mtof(m);o2.type="sine";o2.frequency.value=mtof(m)*2;lp.type="lowpass";lp.frequency.value=700;
      var g2=A("Gain");g2.gain.value=.4;   /* an octave above, so a small speaker still hears the «раз» */
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel*.7,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o2.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05);}

    /* ---- pitch tools; K is the tonic's pitch class, everything else is counted from it ---- */
    var K=pick(KEYS),ring=[],sec=0,barNo=0,chordName="",scaleNow=MAJ;
    function pcOf(m){return ((m-K)%12+12)%12;}
    function has(set,m){return set.indexOf(pcOf(m))>=0;}
    function near(set,target,lo,hi,not){var best=null,m;for(m=lo;m<=hi;m++)if(has(set,m)&&m!==not&&(best===null||Math.abs(m-target)<Math.abs(best-target)||(Math.abs(m-target)===Math.abs(best-target)&&rnd()<.5)))best=m;return best===null?target:best;}
    function ladder(set){var a=[],m;for(m=28;m<=103;m++)if(has(set,m))a.push(m);return a;}
    function at(L,m){var b=0,i;for(i=1;i<L.length;i++)if(Math.abs(L[i]-m)<Math.abs(L[b]-m))b=i;return b;}
    function rubs(a,b){var x=a-b;return (x>0&&x%12===1)||(x<0&&(-x)%12===1);}
    function busy(m,t,d){for(var i=0;i<ring.length;i++){var r=ring[i];if(r.m!==m&&Math.min(r.e,t+d)-Math.max(r.t,t)>=.2&&rubs(m,r.m))return true;}return false;}
    function note(kind,t,m,d){if(log)log.push({k:kind,t:t,m:m,d:d,sec:sec,bar:barNo,ton:K,in:has(scaleNow,m)?1:0});
      ring.push({m:m,t:t,e:t+d});if(ring.length>300)ring=ring.filter(function(r){return r.e>t-2;});}
    /* one written note → sound. k: s strings, c celesta, h harp, x harpsichord, b bass; o — seconds after the beat */
    function sound(t,e){var tt=t+(e.o||0);
      if(e.k==="s")strings(tt,e.m,e.v,e.d);else if(e.k==="c")celesta(tt,e.m,e.v);else if(e.k==="h")harp(tt,e.m,e.v);else if(e.k==="b")bass(tt,e.m,e.v,e.d);
      else if(e.orn){harpsi(tt,e.m,e.v*.8,.06);harpsi(tt+.07,e.orn,e.v*.7,.06);harpsi(tt+.14,e.m,e.v,e.d);}                    /* a mordent before the cadence */
      else harpsi(tt,e.m,e.v,e.d);
      note(e.n||e.k,tt,e.m,e.k==="c"||e.k==="h"?Math.min(e.d||.3,.3):e.d);}

    /* ============ Bach: a minuet in two voices ============ */
    function structure(names,end){   /* one note per bar for each voice, chosen together: thirds and sixths, contrary motion, no parallel fifths or octaves */
      var cs=names.map(function(x){return CH[x];}),n=cs.length,cand=[],i;
      for(i=0;i<n;i++){(function(i){var c=cs[i],ups=[],los=[],m,p,st=[];
        for(m=69;m<=84;m++){p=c.pc.indexOf(pcOf(m));if(p>=0&&p<3)ups.push(m);}
        for(m=43;m<=59;m++){p=c.pc.indexOf(pcOf(m));if(p===0||(p===1&&i>0&&i<n-1))los.push(m);}            /* the root, or mid-phrase the third, in the bass */
        ups.forEach(function(u){los.forEach(function(l){var iv=(u-l)%12,cost=iv===3||iv===4||iv===8||iv===9?0:iv===0?(i===n-1?0:3):iv===7?2:99;
          if(i===0&&pcOf(u)===c.pc[0])cost+=1.5;
          if(i===n-1){if(pcOf(l)!==c.pc[0]||l<48)cost+=99;if(end==="home"&&pcOf(u)!==c.pc[0])cost+=99;}       /* the cadence: root in the bass, high enough to drop an octave */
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
    function runLine(from,to,shape,c,lo,hi){   /* six eighths: the subject's first steps, then by step to the note next to where the following bar begins */
      var L=ladder(c.sc),i0=at(L,from),a=[i0,i0+shape[1],i0+shape[2]],it=at(L,to),goal=a[2]>=it?it+1:it-1,rem=goal-a[2],best=null,bc=1e9,x,y,z;
      for(x=-2;x<=2;x++)for(y=-2;y<=2;y++){z=rem-x-y;if(!x||!y||!z||Math.abs(z)>2)continue;
        var cost=Math.abs(x)+Math.abs(y)+Math.abs(z)+(x*y<0?1:0)+(y*z<0?1:0)+rnd();if(cost<bc){bc=cost;best=[x,y,z];}}
      if(!best){var sg=rem>0?1:-1;best=[rem-2*sg,sg,sg];}
      a.push(a[2]+best[0],a[2]+best[0]+best[1],goal);
      var o=a.map(function(j){return L[Math.max(0,Math.min(L.length-1,j))];}),sh=0;
      if(Math.max.apply(null,o)>hi)sh=-12;if(Math.min.apply(null,o)<lo)sh=12;
      return o.map(function(m,j){return {o:j*.5,d:.5,m:j?m+sh:m};});
    }
    function approach(from,to,c){var L=ladder(c.sc),it=at(L,to);return L[from>to?it+1:from<to?it-1:it+(rnd()<.5?1:-1)];}   /* the note next door to where we are going */
    function walkLine(from,to,c,lo,hi){var ap=approach(from,to,c),best=null,m,goal=(from+ap)/2;
      for(m=Math.max(lo,Math.min(from,ap)-5);m<=Math.min(hi,Math.max(from,ap)+5);m++)if(has(c.pc,m)&&m!==from&&m!==ap&&(best===null||Math.abs(m-goal)<Math.abs(best-goal)))best=m;
      return [{o:0,d:1,m:from},{o:1,d:1,m:best===null?from:best},{o:2,d:1,m:ap}];}
    function holdLine(from,to,c){var ap=approach(from,to,c);return ap===from?[{o:0,d:3,m:from}]:[{o:0,d:2,m:from},{o:2,d:1,m:ap}];}
    function reconcile(up,lo,c){   /* two notes that sound together for a quarter must agree: move the one that is not the bar's own note */
      var bad=[1,2,6,10,11];
      function clash(x,y){return Math.min(x.o+x.d,y.o+y.d)-Math.max(x.o,y.o)>=.55&&bad.indexOf(((x.m-y.m)%12+12)%12)>=0;}
      function fix(z,others,lo2,hi2){var best=null,m;for(m=lo2;m<=hi2;m++){if(!has(c.pc,m))continue;var w={o:z.o,d:z.d,m:m};
          if(others.every(function(q){return !clash(z===q?w:q,w)&&!(z.up?clash(w,q):clash(q,w));})&&(best===null||Math.abs(m-z.m)<Math.abs(best-z.m)))best=m;}
        if(best!==null)z.m=best;}
      up.forEach(function(x){x.up=1;lo.forEach(function(y){if(!clash(x,y))return;
        if(y.o>0)fix(y,up.map(function(q){return q;}),y.m-7,y.m+7);else if(x.o>0){var keep=x.m;x.m=near(c.pc,keep,keep-5,keep+5);if(clash(x,y))x.m=keep;}});});
    }
    function minuet(){
      var q=.44,A=pick(MA),B=pick(MB),sub=pick(SHAPES),sub2=pick(SHAPES),plan=[],parts=[[A,"open",0],[A,"open",1],[B,"home",0]],pi;
      var ROLE={A:{u:["run","walk","run","walk","run","run","run","cad"],l:["hold","run","walk","walk","walk","walk","walk","cad"]},
                B:{u:["hold","run","walk","run","run","walk","run","cad"],l:["run","walk","run","walk","walk","run","walk","cad"]}};
      var built={};
      for(pi=0;pi<parts.length;pi++){(function(names,end,rep,last){
        var key=names.join(),S=built[key]||(built[key]=structure(names,end)),R=names===A?ROLE.A:ROLE.B,b;
        for(b=0;b<8;b++){var st=S[b],nx=b<7?S[b+1]:(last?null:{S:S[0].S,B:S[0].B}),c=st.c,up,lo2;
          if(R.u[b]==="cad"){up=[{o:0,d:3,m:st.S}];lo2=[{o:0,d:1,m:st.B},{o:1,d:1,m:st.B-12}];}
          else{
            up=R.u[b]==="run"?runLine(st.S,nx.S,b%2?sub2:sub,c,64,90):R.u[b]==="walk"?walkLine(st.S,nx.S,c,66,88):holdLine(st.S,nx.S,c);
            lo2=R.l[b]==="run"?runLine(st.B,nx.B,b===1||names===B&&b===0?sub:sub2,c,40,64):R.l[b]==="walk"?walkLine(st.B,nx.B,c,40,62):holdLine(st.B,nx.B,c);
            reconcile(up,lo2,c);}
          if(b===6&&up[0].d>=.5){var Lc=ladder(c.sc);up[0].orn=Lc[at(Lc,up[0].m)+1];}
          for(var beat=0;beat<3;beat++){var ev=[],slow=last&&b===7?[1.15,1.35,1.8][beat]:last&&b===6?1+.05*beat:1;
            up.forEach(function(x){if(x.o>=beat&&x.o<beat+1){ev.push({k:"x",n:"up",o:(x.o-beat)*q,m:x.m,v:.074,d:x.d*q*.92,orn:x.orn});if(rep)ev.push({k:"x",n:"up8",o:(x.o-beat)*q,m:x.m+12,v:.027,d:x.d*q*.9});}});
            lo2.forEach(function(x){if(x.o>=beat&&x.o<beat+1)ev.push({k:"x",n:"lo",o:(x.o-beat)*q,m:x.m,v:.068,d:x.d*q*.92});});
            plan.push({dur:q*slow,ev:ev,bar:pi*8+b,ch:c});}
        }})(parts[pi][0],parts[pi][1],parts[pi][2],pi===parts.length-1);}
      return plan;
    }

    /* ============ Debussy: mist ============ */
    function mist(nextK){
      var q=.5,rel=(((nextK-K)%12)+12)%12,last=[0,2,4,7,9].map(function(x){return (x+rel)%12;}),f0="P1",f1=pick(NEXTF[f0]),f2=pick(NEXTF[f1].filter(function(x){return x!==f0;}).concat(NEXTF[f1])),
          fields=[FIELDS[f0],FIELDS[f1],FIELDS[f2],last],names=["I","пливе","пливе","→"],plan=[],plane=0,g=0,wave=[0,2,4,6,5,3,1,3,2,4,6,7];
      fields.forEach(function(F,fi){var L=ladder(F),ped=near([F[0]],36,31,43),ci=at(L,60);
        for(var j=0;j<3;j++,g++){plane+=pick([1,1,-1,2,-1]);if(plane>4)plane-=3;if(plane<-3)plane+=3;
          for(var beat=0;beat<4;beat++){var ev=[],k;
            if(beat===0){ev.push({k:"b",m:ped,v:.05,d:j===2?1.5:1.9});
              [0,2,4,7].forEach(function(o2,x){ev.push({k:"s",n:"pad",o:x*.05,m:L[ci+plane+o2],v:.03,d:j===2?1.45:1.8});});}     /* the same shape, slid along the field */
            for(k=0;k<4;k++)ev.push({k:"h",o:k*.09,m:L[at(L,60)+wave[(g*4+beat)%12]+k],v:.045});                              /* the harp rises and falls like a wave */
            if(beat%2===1&&rnd()<.85)ev.push({k:"c",o:.2,m:L[at(L,84)+pick([-2,-1,0,1,2,3])],v:.05});
            plan.push({dur:q*(fi===3&&j===2&&beat===3?1.5:1),ev:ev,bar:g,ch:{n:names[fi],sc:F}});}
        }});
      return plan;
    }

    /* ============ Tchaikovsky: the waltz ============ */
    function chain(start,n,ok){for(var t=0;t<300;t++){var a=[start],i,still=false;for(i=1;i<n;i++)a.push(wpick(GO[a[i-1]]));
        for(i=2;i<n;i++)if(a[i]===a[i-1]&&a[i]===a[i-2])still=true;if(!still&&ok(a))return a;}return null;}
    function isD(x){return x==="V"||x==="V7";}
    function voicing(c,prev){var pcs=c.pc.length===4?[c.pc[1],c.pc[3],c.pc[0]]:c.pc,best=null,bc=1e9,s,m,v,i,cost;
      for(s=50;s<=62;s++){if(!has(pcs,s))continue;v=[s];for(m=s+1;m<=s+14&&v.length<3;m++)if(has(pcs,m)&&v.every(function(x){return pcOf(x)!==pcOf(m);}))v.push(m);
        if(v.length<3||v[2]>67)continue;                                                                                          /* the «два-три» stays under the tune */cost=0;for(i=0;i<3;i++)cost+=Math.abs(v[i]-prev[i]);if(cost<bc){bc=cost;best=v;}}
      return best||prev;}
    function phrase(names,shape,cells,start,endHome){   /* eight bars of melody: a note for each bar along a contour, then the notes between */
      var cs=names.map(function(x){return CH[x];}),S=[],b,prev=null,o=[];
      for(b=0;b<8;b++){var c=cs[b],tg=start+shape[b],m=b===7&&endHome?near([0],tg,72,86):near(c.pc.slice(0,3),tg,72,88,prev!==null&&S.length>1&&S[S.length-2]===prev?prev:undefined);S.push(m);prev=m;}
      for(b=0;b<8;b++){c=cs[b];var L=ladder(c.sc),s=S[b],nx=b<7?S[b+1]:s,ci=at(L,s),dir=nx>s?1:nx<s?-1:(rnd()<.5?1:-1),cell=cells[b],ns;
        var okn=function(j){var m2=L[ci+j];return c.avoid.indexOf(pcOf(m2))<0?m2:L[ci+j+(j>0?1:-1)];};                                  /* a held note never sits a semitone above the chord */
        var good=function(m2){return m2>=69&&c.avoid.indexOf(pcOf(m2))<0;};
        var ap=function(){var Ln=ladder(cs[Math.min(7,b+1)].sc),it=at(Ln,nx),m2=L[at(L,Ln[it+(s>nx?1:-1)])];
          if(m2===s){m2=L[at(L,Ln[it+(s>nx?-1:1)])];if(!good(m2)||Math.abs(m2-s)>5)m2=near(c.pc,s+(nx>=s?4:-3),69,90,s);}                 /* not the same note again: come round from the other side */
          return good(m2)?m2:near(c.pc,Math.round((s+nx)/2),69,90);};
        if(cell==="long")ns=[[0,3,s]];
        else if(cell==="sigh"&&L[ci+1]-s<=2&&c.pc.indexOf(pcOf(s))>=0)ns=[[0,1,L[ci+1],1],[1,2,s]];                               /* a suspension on «раз» that resolves down while the chord comes in */
        else if(cell==="sigh"||cell==="lift")ns=[[0,2,s],[2,1,ap()]];
        else if(cell==="steps"&&good(okn(dir))&&good(okn(2*dir)))ns=[[0,1,s],[1,1,okn(dir)],[2,1,okn(2*dir)]];
        else if(cell==="dotted"&&good(L[ci+dir])&&good(okn(2*dir)))ns=[[0,1.5,s],[1.5,.5,L[ci+dir]],[2,1,okn(2*dir)]];
        else if(cell==="run"&&good(L[at(L,nx)-2*dir])&&good(L[at(L,nx)-dir]))ns=[[0,2,s],[2,.5,L[at(L,nx)-2*dir]],[2.5,.5,L[at(L,nx)-dir]]];   /* two eighths running into the next bar */
        else ns=[[0,2,s],[2,1,ap()]];
        o.push({c:c,S:s,ns:ns,long:cell==="long"||cell==="lift"});}
      return o;
    }
    function waltz(){
      var q=.37,ant=chain("I",8,function(a){return isD(a[7]);})||["I","I","ii","V7","I","vi","ii","V"],
          tail=chain(ant[3],5,function(a){return a[3]==="V7"&&a[4]==="I";})||[ant[3],"IV","ii","V7","I"],con=ant.slice(0,4).concat(tail.slice(1)),
          b1=chain(wpick([["vi",3],["IV",3],["V",2],["iii",1]]),8,function(a){return isD(a[7])||a[7]==="I";})||["vi","ii","V7","I","IV","ii","V","V"],
          b2=chain(wpick([["ii",2],["IV",2],["vi",2]]),8,function(a){return a[7]==="V7"&&isD(a[6])===false;})||["ii","V7","I","vi","ii","IV","ii","V7"];
      var seq=pick([2,-2,3]),cA=pick(["lift","dotted","sigh"]),cB=pick(["sigh","lift","steps"]),start=near([4,7],76,72,81);
      var shA=[0,2,seq,2+seq,4,7,3,0].map(function(x){return x+Math.round(rnd()*2-1);}),shB=[5,3,5-seq,3-seq,0,4,7,2];
      var cellsA=[cA,cB,cA,cB,"steps","steps","lift","long"],cellsC=[cA,cB,cA,cB,"steps","run","lift","long"],cellsB=["long",cB,"long",cB,"dotted","steps","lift","long"];
      var A1=phrase(ant,shA,cellsA,start,false),A2=phrase(con,shA.slice(0,4).concat([5,9,2,0]),cellsC,start,true),
          B1=phrase(b1,shB,cellsB,start,false),B2=phrase(b2,shB.map(function(x){return x+2;}),cellsB,start,false);
      var intro=[{c:CH.I,S:0,ns:[],long:false},{c:CH.I,S:0,ns:[],long:false}],bars=intro.concat(A1,A2,B1,B2,A1,A2),plan=[],vo=[60,64,67],lastRoot=-1,lastBass=0,n=bars.length;
      bars.forEach(function(B,bi){var c=B.c,root=near([c.pc[0]],41,36,47),bs=root,tutti=bi>=34;
        if(c.pc[0]===lastRoot&&lastBass===root)bs=near([c.pc[2]],root-5,31,43);lastRoot=c.pc[0];lastBass=bs;vo=voicing(c,vo);                 /* the same harmony twice: the bass takes the fifth */
        var pad=near([c.pc[0],c.pc[2]],59,52,64),left=n-bi,slow=left<=2?1+.1*(3-left):((bi-2)%16>=14&&bi>2?1.05:1);
        var free=function(m,from){return !B.ns.some(function(x){return x[0]<from+.8&&x[0]+x[1]>from&&(rubs(m,x[2])||rubs(m,x[2]+12));});};   /* decorations keep clear of the tune, suspensions included */
        for(var beat=0;beat<3;beat++){var ev=[];
          if(beat===0){ev.push({k:"b",m:bs,v:.13,d:.45});if(bi>=2)ev.push({k:"s",n:"pad",m:pad,v:.03,d:q*2.7});
            if(bi===1||bi===34)c.pc.concat(c.pc).forEach(function(x,j){var gm=near([x],62+j*4,55,96);if(free(gm,0))ev.push({k:"h",n:"gliss",o:j*.06,m:gm,v:.035});});}      /* the harp opens the door */
          else vo.forEach(function(m,j){ev.push({k:"h",o:j*.012,m:m,v:beat===1?.05:.042});});
          B.ns.forEach(function(x){if(x[0]>=beat&&x[0]<beat+1){var m=x[2],dd=x[1]*q;
            if(x[3]&&(rubs(m,bs)||rubs(m,pad))){m=B.S;}                                                                          /* the suspension must not rub the bass or the held voice */
            ev.push({k:"s",n:"mel",o:(x[0]-beat)*q,m:m,v:x[1]<1?.085:.12,d:Math.max(.3,dd*.96)});if(tutti)ev.push({k:"s",n:"mel8",o:(x[0]-beat)*q,m:m+12,v:.04,d:Math.max(.3,dd*.9)});}});
          if(B.long&&beat>0&&bi>=2){var cl=ladder(c.pc),ci2=at(cl,Math.min(B.S+7,86))+(beat===1?0:2),c2=cl[ci2+(beat===1?1:-1)];if(free(cl[ci2],beat))ev.push({k:"c",o:0,m:cl[ci2],v:.04});if(free(c2,beat+.5))ev.push({k:"c",o:q/2,m:c2,v:.034});}   /* the celesta answers a long note with the chord */
          plan.push({dur:q*[1.04,.95,1.01][beat]*slow*(left===1&&beat===2?1.7:1),ev:ev,bar:bi,ch:c});}
      });
      return plan;
    }

    /* ---- the conductor: Bach, then mist that drifts into a new key, then the waltz there; then a related key and round again ---- */
    function related(k,not){var o=[];[[7,3],[5,3],[2,1],[10,1],[3,1.5],[4,1.5],[8,1.5],[9,1.5]].forEach(function(p){var x=(k+p[0])%12;if(KEYS.indexOf(x)>=0&&x!==not)o.push([x,p[1]]);});return o.length?wpick(o):pick(KEYS);}
    var plan=[],pos=0,nextK=related(K),next=ctx.currentTime+.2,stopped=false;
    sec=opts.section!=null?((opts.section|0)%3+3)%3:0;
    function compose(){plan=sec===0?minuet():sec===1?mist(nextK):waltz();pos=0;}
    compose();
    function step(t){
      var p=plan[pos];barNo=p.bar;chordName=p.ch.n;scaleNow=p.ch.sc;
      p.ev.forEach(function(e){if(e.m!=null&&isFinite(e.m))sound(t,e);});
      pos++;
      if(pos>=plan.length){if(sec===1){K=nextK;}else if(sec===2){var was=K;K=related(K);nextK=related(K,was);}   /* the next waltz is never in the key of the last one */
        sec=(sec+1)%3;compose();}
      return p.dur;
    }
    return {
      schedule:function(now){sweepBins(ctx.currentTime);var bin=made={end:0,ns:[],open:[]};try{(function(){if(stopped)return;if(next<now)next=now+.05;while(next<now+.3)next+=step(next);}).call(this);}finally{made=null;if(bin.ns.length)bins.push(bin);}},
      stop:function(){bins.forEach(unplug);bins=[];stopped=true;try{bus.disconnect();}catch(e){}},
      info:function(){return {section:SECTIONS[sec],key:(NAMES[K]||"")+"-мажор",bar:barNo+1,chord:chordName,tonic:K};}
    };
  }};
})();
