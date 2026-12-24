// The clip is rendered twice to preserve the camera framing in both orientations.
(() => {
  'use strict';
  const video=document.querySelector('#departure'), alternate=document.querySelector('#alternate');
  let serial=0,deadline,source;
  function stop(){
    serial++;
    clearTimeout(deadline);
    video.pause?.();
    video.hidden=true;
    alternate.hidden=true;
    alternate.removeAttribute?.('src');
  }
  function play(onCue){
    const ticket=++serial,vertical=innerWidth/innerHeight<1.3;
    const clip=vertical?'ascent.mp4':'horizon.mp4';
    let started=false;
    function cue(){
      if(ticket!==serial||started)return;
      started=true;clearTimeout(deadline);
      onCue();
    }
    function fallback(){
      if(ticket!==serial||started)return;
      video.pause?.();video.hidden=true;
      alternate.hidden=false;
      alternate.src=vertical?'ascent.webp':'horizon.webp';
      cue();
    }
    // Never trap visitors in the opening if in-app video playback is unavailable.
    deadline=setTimeout(fallback,1100);
    try{
      if(!video.play){fallback();return;}
      video.hidden=false;
      video.muted=true;
      video.playsInline=true;
      if(source!==clip){video.src=clip;source=clip;}
      else video.currentTime=0;
      Promise.resolve(video.play()).then(cue,fallback);
    }catch{fallback();}
  }
  window.flightScene={play,stop};
  // Fade the sunset into a thin, horizontal glint as the wordmark resolves.
  window.jetFlyover=(ctx,w,h,t)=>{
    if(t<3.16||t>4.16)return;
    const opacity=Math.sin(Math.PI*(t-3.16))**2;
    const x=w*.5,y=h*.455;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.translate(x,y);
    for(const [width,height,power] of [[w*.74,h*.021,.86],[Math.min(w*.88,h*.65),h*.32,.56]]){
      ctx.save();ctx.scale(width,height);ctx.globalAlpha=opacity*power;
      const glow=ctx.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,'#fffce7');glow.addColorStop(.19,'#ffd685b3');
      glow.addColorStop(.51,'#ffb04341');glow.addColorStop(1,'#d3630000');
      ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    ctx.restore();
  };
})();
