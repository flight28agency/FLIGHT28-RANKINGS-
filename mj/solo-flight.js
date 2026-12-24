// One three-second pass, with a separate camera framing for each orientation.
(() => {
  'use strict';
  const video=document.querySelector('#departure'), alternate=document.querySelector('#alternate');
  let serial=0,deadline,source;
  function stop(){
    serial++;
    clearTimeout(deadline);
    video.onplaying=video.onerror=alternate.onload=alternate.onerror=null;
    video.pause?.();
    video.hidden=true;
    alternate.hidden=true;
    alternate.removeAttribute?.('src');
  }
  function play(onCue,onSkip=onCue){
    const ticket=++serial;
    const shot=innerWidth/innerHeight<1.3?'solo-tall':'solo-wide';
    const clip=shot+'.mp4';
    let pending='video';
    function cue(kind){
      if(ticket!==serial||pending!==kind)return;
      pending=null;
      clearTimeout(deadline);
      if(kind==='image')alternate.hidden=false;
      onCue();
    }
    function skip(){
      if(ticket===serial&&pending==='image')onSkip();
    }
    function fallback(){
      if(ticket!==serial||pending!=='video')return;
      pending='image';
      clearTimeout(deadline);
      video.onplaying=video.onerror=null;
      video.pause?.();
      video.hidden=true;
      alternate.onload=()=>cue('image');
      alternate.onerror=skip;
      deadline=setTimeout(skip,1550);
      alternate.src=shot+'.webp';
    }
    // The page stays skippable even when an embedded browser blocks autoplay.
    deadline=setTimeout(fallback,1350);
    try{
      if(!video.play){fallback();return;}
      video.hidden=false;
      video.muted=true;
      video.playsInline=true;
      video.onplaying=()=>cue('video');
      video.onerror=fallback;
      if(source!==clip||!video.readyState){video.src=clip;source=clip;}
      else video.currentTime=0;
      video.play()?.then(()=>cue('video'),fallback);
    }catch{fallback();}
  }
  window.flightScene={play,stop};
  // A restrained reflection runs across the mark during the dissolve.
  window.jetFlyover=(ctx,w,h,progress)=>{
    if(progress<=0||progress>=1)return;
    const opacity=Math.sin(Math.PI*progress)**2;
    const x=w*.5,y=h*.455;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.translate(x,y);
    for(const [width,height,power] of [[w*.68,h*.016,.56],[Math.min(w*.78,h*.59),h*.26,.28]]){
      ctx.save();ctx.scale(width,height);ctx.globalAlpha=opacity*power;
      const glow=ctx.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,'#fffce7');glow.addColorStop(.19,'#ffd685b3');
      glow.addColorStop(.51,'#ffb04341');glow.addColorStop(1,'#d3630000');
      ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    ctx.restore();
  };
})();
