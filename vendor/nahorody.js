/* Нагороди Мінвайбкету: довідка (бланк ЦНАП), грамота (аркуш у рамці) й медаль (на синьо-жовтій стрічці) для сторінки досягнень.
   Малюються на полотні для друку чи пересилання. Сатира: внизу кожної дрібно сказано, що це не офіційний документ.
   Малюнок той самий при тому самому вході (зерно паперу не випадкове), а ім'я зменшується, доки не вміститься у свою смугу.

   VV_NAHORODY.draw(canvas, {kind:"dovidka"|"hramota"|"medal", name, title, line, date, lang, icon, id}) → {name, fs, width, max}
   VV_NAHORODY.onReady(fn) — коли довантажився підпис, щоб перемалювати */
(function(){
  "use strict";
  if(window.VV_NAHORODY)return;
  var SIZE={dovidka:[1748,2480],hramota:[3508,2480],medal:[2000,2000]},LOC={uk:"uk-UA",en:"en-GB",nl:"nl-NL",de:"de-DE",pl:"pl-PL",ar:"ar",zh:"zh-CN",ru:"ru-RU"};
  var SIG=new Image(),fns=[];SIG.onload=function(){fns.forEach(function(f){try{f();}catch(e){}});};try{SIG.src="img/signature.png";}catch(e){}
  var SERIF="'PT Serif', Georgia, serif",MONO="'PT Mono', ui-monospace, monospace",DISPLAY="'Yeseva One', Georgia, serif",HAND="'Lobster', 'PT Serif', cursive";

  function draw(cv,o){
    o=o||{};var kind=SIZE[o.kind]?o.kind:"dovidka",W=SIZE[kind][0],H=SIZE[kind][1],lang=LOC[o.lang]?o.lang:"uk";
    cv.width=W;cv.height=H;
    var g=cv.getContext("2d");g.setTransform(1,0,0,1,0,0);g.direction=lang==="ar"?"rtl":"ltr";g.textBaseline="alphabetic";g.textAlign="center";
    function w(k,v){var T=(window.VV_ACH&&VV_ACH.TX)||{},s=(T[lang]&&T[lang][k])||(T.en&&T.en[k])||(T.uk&&T.uk[k])||"";
      return String(s).replace(/\{(\w+)\}/g,function(m,n){return v&&v[n]!==undefined?v[n]:m;});}
    var name=String(o.name||"").replace(/\s+/g," ").trim().slice(0,40)||w("anon")||"…",title=String(o.title||""),line=String(o.line||""),icon=String(o.icon||"");
    var date="";try{date=(o.date||new Date()).toLocaleDateString(LOC[lang],{day:"numeric",month:"long",year:"numeric"});}catch(e){}
    var seed=7;function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
    function grain(n,a,b){g.save();g.globalAlpha=.05;for(var i=0;i<n;i++){g.fillStyle=i%2?a:b;g.fillRect(rnd()*W,rnd()*H,2,2);}g.restore();}
    /* the largest size from `from` down to `min` at which the text is no wider than maxW */
    function fit(text,font,from,min,maxW){var fs=from;g.font=font(fs);while(g.measureText(text).width>maxW&&fs>min){fs-=4;g.font=font(fs);}return fs;}
    function text(t,x,y,font,from,min,maxW,color){var fs=fit(t,font,from,min,maxW);g.fillStyle=color;g.fillText(t,x,y,maxW);return fs;}
    function wrap(t,x,y,maxW,lh){var words=t.split(" "),cur="",lines=[];words.forEach(function(wd){var n=cur?cur+" "+wd:wd;if(g.measureText(n).width>maxW&&cur){lines.push(cur);cur=wd;}else cur=n;});if(cur)lines.push(cur);
      lines.forEach(function(l,i){g.fillText(l,x,y+i*lh,maxW);});return lines.length;}
    function sign(x,y,sw){if(SIG.complete&&SIG.naturalWidth){var sh=sw*SIG.naturalHeight/SIG.naturalWidth;g.drawImage(SIG,x-sw,y-sh,sw,sh);}}
    function swallow(cx,cy,s,col){g.save();g.translate(cx,cy);g.scale(s,s);g.fillStyle=col;g.beginPath();
      g.moveTo(0,-40);g.quadraticCurveTo(14,-20,90,-36);g.quadraticCurveTo(36,0,10,4);g.lineTo(26,70);g.lineTo(0,30);g.lineTo(-26,70);g.lineTo(-10,4);g.quadraticCurveTo(-36,0,-90,-36);g.quadraticCurveTo(-14,-20,0,-40);g.fill();g.restore();}
    var nm={fs:0,max:0};
    function nameAt(y,font,from,min,maxW,color){g.direction=/[֐-ࣿ]/.test(name)?"rtl":g.direction;nm.max=maxW;nm.fs=fit(name,font,from,min,maxW);g.fillStyle=color;g.fillText(name,W/2,y,maxW);
      nm.width=Math.min(g.measureText(name).width,maxW);g.direction=lang==="ar"?"rtl":"ltr";}

    if(kind==="dovidka"){
      g.fillStyle="#f7f3e6";g.fillRect(0,0,W,H);grain(2600,"#8a7a5a","#fff");
      g.strokeStyle="#22201c";g.lineWidth=6;g.strokeRect(110,110,W-220,H-220);g.lineWidth=2;g.strokeRect(134,134,W-268,H-268);
      text(w("w_min"),W/2,300,function(s){return "700 "+s+"px "+MONO;},34,20,W-420,"#22201c");
      g.strokeStyle="#22201c";g.lineWidth=2;g.beginPath();g.moveTo(260,340);g.lineTo(W-260,340);g.stroke();
      text(w("lv1").toLocaleUpperCase(LOC[lang]),W/2,600,function(s){return "400 "+s+"px "+DISPLAY;},190,90,W-420,"#22201c");
      var no=0;(String(o.id||"")+name).split("").forEach(function(c){no=(no*31+c.charCodeAt(0))%9000;});
      g.font="400 40px "+MONO;g.fillStyle="#555";g.fillText("№ 4-"+(no+1000)+"/"+(o.date||new Date()).getFullYear(),W/2,690);
      g.font="italic 400 56px "+SERIF;g.fillStyle="#333";g.fillText(w("w_given"),W/2,900,W-420);
      nameAt(1080,function(s){return "400 "+s+"px "+HAND;},150,56,W-460,"#1d3a8a");
      g.strokeStyle="#22201c";g.lineWidth=2;g.beginPath();g.moveTo(240,1120);g.lineTo(W-240,1120);g.stroke();
      g.font="400 52px "+SERIF;g.fillStyle="#222";wrap(w("w_that"),W/2,1270,W-460,70);
      g.font="700 72px "+SERIF;g.fillStyle="#111";wrap(line,W/2,1500,W-460,92);
      text((icon?icon+" ":"")+title,W/2,1790,function(s){return "400 "+s+"px "+DISPLAY;},76,40,W-460,"#8a2a1c");
      g.textAlign="start";g.font="400 40px "+MONO;g.fillStyle="#444";var lx=lang==="ar"?W-250:250;g.fillText(date,lx,2130,W-500);g.fillText(w("w_place"),lx,2190,W-500);
      g.textAlign="end";var rx=lang==="ar"?250:W-250;g.fillText(w("w_sign"),rx,2250,700);g.textAlign="center";
      if(lang!=="ar"){g.strokeStyle="#444";g.lineWidth=2;g.beginPath();g.moveTo(W-760,2195);g.lineTo(W-250,2195);g.stroke();sign(W-290,2200,420);}
      /* the rubber stamp of window No. 4 */
      g.save();g.translate(W/2+70,1985);g.rotate(-.12);g.globalAlpha=.78;g.strokeStyle="#3b3fa8";g.fillStyle="#3b3fa8";g.lineWidth=8;g.strokeRect(-250,-95,500,190);g.lineWidth=3;g.strokeRect(-232,-77,464,154);
      text(w("w_stamp"),0,5,function(s){return "700 "+s+"px "+MONO;},78,30,420,"#3b3fa8");text(w("w_window"),0,58,function(s){return "400 "+s+"px "+MONO;},34,18,420,"#3b3fa8");g.restore();
      text(w("w_foot"),W/2,H-170,function(s){return "400 "+s+"px "+MONO;},28,16,W-360,"#8a8272");
    }else if(kind==="hramota"){
      var bg=g.createRadialGradient(W/2,H/2,200,W/2,H/2,W*.7);bg.addColorStop(0,"#fbf3dc");bg.addColorStop(1,"#efdcae");g.fillStyle=bg;g.fillRect(0,0,W,H);grain(4000,"#7a5a2a","#fff");
      g.strokeStyle="#8a2a1c";g.lineWidth=26;g.strokeRect(90,90,W-180,H-180);g.strokeStyle="#c79a3c";g.lineWidth=8;g.strokeRect(140,140,W-280,H-280);
      g.setLineDash([2,18]);g.lineCap="round";g.lineWidth=10;g.strokeStyle="#8a2a1c";g.strokeRect(175,175,W-350,H-350);g.setLineDash([]);g.lineCap="butt";
      [[175,175,1,1],[W-175,175,-1,1],[175,H-175,1,-1],[W-175,H-175,-1,-1]].forEach(function(c){g.save();g.translate(c[0],c[1]);g.scale(c[2],c[3]);g.strokeStyle="#c79a3c";g.lineWidth=8;
        g.beginPath();g.arc(70,70,60,Math.PI,Math.PI*1.5);g.stroke();g.beginPath();g.arc(70,70,30,0,7);g.stroke();g.fillStyle="#8a2a1c";g.beginPath();g.arc(70,70,12,0,7);g.fill();g.restore();});
      swallow(W/2,430,2.2,"#8a2a1c");
      text(w("w_min"),W/2,720,function(s){return "700 "+s+"px "+MONO;},46,24,W-900,"#8a2a1c");
      text(w("lv2").toLocaleUpperCase(LOC[lang]),W/2,1030,function(s){return "400 "+s+"px "+DISPLAY;},300,120,W-900,"#3a1f10");
      g.font="italic 400 62px "+SERIF;g.fillStyle="#6b4a2a";g.fillText(w("w_award"),W/2,1160,W-900);
      nameAt(1400,function(s){return "400 "+s+"px "+HAND;},230,80,W-1000,"#b3261e");
      g.strokeStyle="#c79a3c";g.lineWidth=5;g.beginPath();g.moveTo(W/2-900,1450);g.lineTo(W/2+900,1450);g.stroke();
      text((icon?icon+" ":"")+title,W/2,1600,function(s){return "400 "+s+"px "+DISPLAY;},100,50,W-1100,"#8a2a1c");
      g.font="400 84px "+SERIF;g.fillStyle="#3a1f10";wrap(line,W/2,1750,W-1100,108);
      g.textAlign="start";g.fillStyle="#6b4a2a";g.font="400 50px "+MONO;var lx2=lang==="ar"?W-330:330;g.fillText(date,lx2,2080,900);g.fillText(w("w_place"),lx2,2150,900);
      g.textAlign="end";g.fillText(w("w_sign"),lang==="ar"?330:W-330,2230,900);g.textAlign="center";
      if(lang!=="ar"){g.strokeStyle="#6b4a2a";g.lineWidth=3;g.beginPath();g.moveTo(W-1000,2160);g.lineTo(W-330,2160);g.stroke();sign(W-370,2170,560);}
      /* the round seal */
      g.save();g.translate(W/2+40,2040);g.rotate(-.18);g.globalAlpha=.82;g.strokeStyle="#b3261e";g.fillStyle="#b3261e";g.lineWidth=10;g.beginPath();g.arc(0,0,190,0,7);g.stroke();g.lineWidth=4;g.beginPath();g.arc(0,0,150,0,7);g.stroke();
      for(var i=0;i<36;i++){g.save();g.rotate(i/36*Math.PI*2);g.fillRect(-3,-178,6,18);g.restore();}
      text(w("w_stamp"),0,16,function(s){return "700 "+s+"px "+MONO;},52,22,250,"#b3261e");g.restore();
      text(w("w_foot"),W/2,H-205,function(s){return "400 "+s+"px "+MONO;},30,18,W-800,"#9a7a52");
    }else{
      var sky=g.createRadialGradient(W/2,H*.45,100,W/2,H/2,W*.8);sky.addColorStop(0,"#27325c");sky.addColorStop(1,"#0c0f20");g.fillStyle=sky;g.fillRect(0,0,W,H);
      g.save();for(var k=0;k<160;k++){g.globalAlpha=.15+rnd()*.5;g.fillStyle="#fff3cf";var r=1+rnd()*2.5;g.beginPath();g.arc(rnd()*W,rnd()*H,r,0,7);g.fill();}g.restore();
      /* the ribbon: blue and yellow, meeting at the ring */
      [["#2c6fd6",-1],["#f2c230",1]].forEach(function(c){g.fillStyle=c[0];g.beginPath();g.moveTo(W/2+c[1]*430,0);g.lineTo(W/2+c[1]*170,0);g.lineTo(W/2+c[1]*10,560);g.lineTo(W/2+c[1]*150,600);g.closePath();g.fill();});
      g.fillStyle="#1c4fa3";g.beginPath();g.moveTo(W/2-170,0);g.lineTo(W/2,0);g.lineTo(W/2,520);g.lineTo(W/2-10,560);g.closePath();g.fill();
      g.fillStyle="#c99b1e";g.beginPath();g.moveTo(W/2+170,0);g.lineTo(W/2,0);g.lineTo(W/2,520);g.lineTo(W/2+10,560);g.closePath();g.fill();
      g.strokeStyle="#e9c766";g.lineWidth=22;g.beginPath();g.arc(W/2,585,58,0,7);g.stroke();
      /* the medal */
      var cy=1010,R=400,gold=g.createRadialGradient(W/2-140,cy-160,40,W/2,cy,R);gold.addColorStop(0,"#fff1b8");gold.addColorStop(.55,"#e9b83a");gold.addColorStop(1,"#a8741a");
      g.fillStyle="#7a5310";g.beginPath();g.arc(W/2+10,cy+14,R+6,0,7);g.fill();
      g.fillStyle=gold;g.beginPath();g.arc(W/2,cy,R,0,7);g.fill();
      g.strokeStyle="#8a5f14";g.lineWidth=10;g.beginPath();g.arc(W/2,cy,R-34,0,7);g.stroke();g.lineWidth=3;g.beginPath();g.arc(W/2,cy,R-58,0,7);g.stroke();
      g.save();g.translate(W/2,cy);g.fillStyle="#8a5f14";for(var j=0;j<48;j++){g.rotate(Math.PI*2/48);g.fillRect(-3,-(R-12),6,16);}g.restore();
      if(icon){g.font="200px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";g.fillStyle="#3a1f10";g.fillText(icon,W/2,cy-60,400);}
      text(title,W/2,cy+110,function(s){return "400 "+s+"px "+DISPLAY;},110,44,R*2-200,"#3a1f10");
      text(w("lv3").toLocaleUpperCase(LOC[lang]),W/2,cy+200,function(s){return "700 "+s+"px "+MONO;},44,22,R*2-260,"#6b4a12");
      nameAt(1600,function(s){return "400 "+s+"px "+HAND;},140,56,W-360,"#fff3cf");
      g.font="400 56px "+SERIF;g.fillStyle="#e6ebff";wrap(line,W/2,1710,W-420,72);
      text(w("w_min"),W/2,1870,function(s){return "700 "+s+"px "+MONO;},30,16,W-360,"#f0a93a");
      text(date+" · "+w("w_foot"),W/2,1930,function(s){return "400 "+s+"px "+MONO;},26,14,W-300,"#8f98bd");
    }
    return {name:name,fs:nm.fs,width:Math.ceil(nm.width||0),max:nm.max,kind:kind};
  }
  window.VV_NAHORODY={draw:draw,SIZE:SIZE,onReady:function(f){if(typeof f==="function")fns.push(f);}};
})();
