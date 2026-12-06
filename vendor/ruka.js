/* Hand tracking for «Безкінечний диригент» and «Маестро» (MediaPipe Hand Landmarker, loaded from the CDN).
   Safari and the iPhone/iPad app run it on the CPU: the GPU path in WebKit often loads and then sees nothing.
   Elsewhere it starts on the GPU and drops to the CPU if the GPU throws or never finds a hand.

   The model answers in fractions of the whole camera frame, but the pages show that frame cropped to fill the screen
   (object-fit: cover). On a phone a third of the frame is off-screen, so the dots sat beside the hand and the chord zones
   did not match what the conductor saw. Every landmark is therefore mapped to fractions of the visible picture:
   0..1 is the screen, less or more is a hand outside it. */
window.VV_HAND=async function(video,numHands,onHands,say){
  var MP="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  var MODEL="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  var ua=navigator.userAgent,C=window.Capacitor;
  var webkit=(/AppleWebKit/.test(ua)&&!/Chrome|CriOS|Chromium|Edg|Android/.test(ua))||(C&&C.getPlatform&&C.getPlatform()==="ios");
  var v=await import(MP+"/vision_bundle.mjs"),fs=await v.FilesetResolver.forVisionTasks(MP+"/wasm");
  async function make(dlg){return v.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:dlg},runningMode:"VIDEO",numHands:numHands,minHandDetectionConfidence:.4,minTrackingConfidence:.4});}
  var dlg=webkit?"CPU":"GPU",lm;
  try{lm=await make(dlg);}catch(e){dlg="CPU";lm=await make(dlg);}
  var frames=0,seen=0,lastTs=0,busy=false,fitMode="cover";
  try{if(getComputedStyle(video).objectFit==="contain")fitMode="contain";}catch(e){}
  function loop(){
    requestAnimationFrame(loop);
    var now=performance.now();if(busy||video.readyState<2||now-lastTs<(dlg==="CPU"?45:30))return;
    lastTs=now;var r;
    try{r=lm.detectForVideo(video,now);}catch(e){if(dlg==="GPU")fallback();return;}
    frames++;var hs=(r&&r.landmarks)||[];if(hs.length)seen++;
    var m=window.VV_HAND.fit(video.videoWidth,video.videoHeight,video.clientWidth||innerWidth,video.clientHeight||innerHeight,fitMode);
    onHands(hs.map(function(L){return L.map(function(p){return {x:m.x(p.x),y:m.y(p.y),z:p.z};});}));
    /* GPU ran for ~5 seconds and never saw a hand: try the CPU once */
    if(dlg==="GPU"&&frames>150&&!seen)fallback();
  }
  async function fallback(){if(busy)return;busy=true;dlg="CPU";try{lm.close();}catch(e){}try{lm=await make("CPU");if(say)say("Перемкнув розпізнавання на процесор. Підніми руку 🖐");}catch(e){}frames=0;busy=false;}
  loop();
  return dlg;
};
/* frame fractions -> fractions of the box the frame is shown in; px is that box in pixels, for true distances */
window.VV_HAND.fit=function(vw,vh,bw,bh,mode){
  if(!(vw>0&&vh>0&&bw>0&&bh>0))return {x:function(v){return v;},y:function(v){return v;},px:[bw||1,bh||1]};
  var k=mode==="contain"?Math.min(bw/vw,bh/vh):Math.max(bw/vw,bh/vh),dw=vw*k,dh=vh*k,ox=(bw-dw)/2,oy=(bh-dh)/2;
  return {x:function(v){return (ox+v*dw)/bw;},y:function(v){return (oy+v*dh)/bh;},px:[bw,bh]};
};
