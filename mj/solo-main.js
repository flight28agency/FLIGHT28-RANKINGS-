(()=>{
  'use strict';
  const $=s=>document.querySelector(s);
  const root=document.documentElement;
  const motion=$('#motion'), share=$('#share'), replay=$('#replay');
  const skip=$('#skip');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const layer=$('#sparks'), ctx=layer.getContext('2d');
  const shareBox=$('#shareBox'), urlBox=$('#pageUrl'), copyBtn=$('#copyLink');
  const local=location.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  // Start this clock at the first playable frame, alongside the CSS reveal.
  const dissolve=2770,flightEnd=3000,sparkStart=2910,introEnd=3910;
  let moving=root.classList.contains('opening');
  let W,H,pixels,field=[],blast=[],start=0,finish=0,hideSkip=0,request=0,last=0,playing=false;
  const reset=()=>{
    W=innerWidth;H=innerHeight;pixels=Math.min(2,devicePixelRatio||1);
    if(!ctx)return;
    layer.width=Math.round(W*pixels);layer.height=Math.round(H*pixels);
    ctx.setTransform(pixels,0,0,pixels,0,0);
    field=Array.from({length:Math.min(145,Math.ceil(W*H/8300))},()=>({
      x:Math.random()*W,y:Math.random()*H,speed:8+Math.random()*21,
      size:Math.random()**3*1.65+.35,phase:Math.random()*Math.PI*2
    }));
  };
  function burst(){
    const mark=$('h1').getBoundingClientRect();
    const x=W/2,y=.455*H;
    root.style.setProperty('--rise',(y-mark.top-$('.mark').offsetHeight/2)+'px');
    blast=Array.from({length:W>640?85:52},()=>{
      const angle=Math.random()*Math.PI*2;
      return {x,y,dx:Math.cos(angle),dy:Math.sin(angle),length:(.14+Math.random()*.37)*Math.min(W,800),t:Math.random()*.15};
    });
    start=performance.now();
  }
  function render(time){
    if(!moving||!ctx||document.hidden){request=0;return;}
    request=requestAnimationFrame(render);
    const gap=time-last;
    if((gap<30&&!playing)||(playing&&time-start<dissolve))return;
    const dt=Math.max(0,Math.min(gap,65))/1000;
    last=time;
    ctx.clearRect(0,0,W,H);
    const elapsed=time-start;
    ctx.fillStyle='#ffdf96';
    for(const p of field){
      p.y-=dt*p.speed;
      p.x+=dt*Math.cos(p.phase+time/1800)*6;
      if(p.y<-8){p.y=H+6;p.x=Math.random()*W;}
      ctx.globalAlpha=(.38+.3*Math.sin(p.phase+time/1080))*(playing?Math.min(1,(elapsed-dissolve)/720):1);
      ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,2*Math.PI);ctx.fill();
    }
    ctx.globalAlpha=1;
    if(!playing)return;
    if(elapsed<dissolve+460 && window.jetFlyover)window.jetFlyover(ctx,W,H,(elapsed-dissolve)/460);
    if(blast.length && elapsed>sparkStart){
      const progress=(elapsed-sparkStart)/710;
      if(progress>1.2){blast=[];return;}
      ctx.strokeStyle='#ffd06a';
      ctx.lineCap='round';
      for(const s of blast){
        const elapsed=progress-s.t;
        if(elapsed<=0||elapsed>=1)continue;
        const r=1-(1-elapsed)**3;
        const lead=s.length*r;
        const trail=Math.max(0,lead-1-s.length*.14*(1-r));
        ctx.globalAlpha=.79*(1-elapsed)**1.4;ctx.lineWidth=1+(1-r)*1.8;
        ctx.beginPath();ctx.moveTo(s.x+trail*s.dx,s.y+trail*s.dy);
        ctx.lineTo(s.x+lead*s.dx,s.y+lead*s.dy);ctx.stroke();
      }
    }
  }
  function run(){if(!request&&moving&&!document.hidden&&ctx)request=requestAnimationFrame(render);}
  function clearIntro(){
    clearTimeout(finish);
    clearTimeout(hideSkip);
    window.flightScene?.stop();
    root.classList.remove('opening','waiting');
    skip.hidden=true;playing=false;
    blast=[];
    ctx?.clearRect(0,0,W,H);
  }
  function intro(){
    clearIntro();
    if(!moving)return;
    void root.offsetWidth;
    playing=true;
    start=Infinity;
    skip.hidden=false;
    root.classList.add('opening','waiting');
    function cue(){
      if(!playing)return;
      if(!root.classList.contains('waiting')){clearIntro();return;}
      burst();
      root.classList.remove('waiting');
      run();
      hideSkip=setTimeout(()=>{skip.hidden=true;},flightEnd);
      finish=setTimeout(clearIntro,introEnd);
    }
    if(window.flightScene)window.flightScene.play(cue,clearIntro);
    else clearIntro();
  }
  function setMotion(enabled,preference=false){
    moving=enabled;
    root.classList.toggle('still',!moving);
    root.classList.toggle('manual',enabled&&reduced.matches);
    motion.title=enabled?'Pause effects':'Play effects';
    motion.setAttribute('aria-label',motion.title);
    if(preference){try{localStorage.setItem('mjMotion',enabled?'on':'off');}catch{}}
    if(enabled)run();
    else{
      clearIntro();
      cancelAnimationFrame(request);request=0;
      ctx?.clearRect(0,0,W,H);
      root.style.setProperty('--px','0px');root.style.setProperty('--py','0px');
    }
  }
  reset();
  motion.hidden=replay.hidden=false;
  setMotion(moving);
  if(moving)intro();
  skip.onclick=clearIntro;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playing)clearIntro();});
  motion.onclick=()=>setMotion(!moving,true);
  replay.onclick=()=>{
    if(!moving)setMotion(true);
    if(window.scrollY)window.scrollTo(0,0);
    intro();
  };
  reduced.addEventListener?.('change',event=>{if(event.matches)setMotion(false);});
  document.addEventListener('visibilitychange',run);
  window.addEventListener('resize',reset,{passive:true});
  window.addEventListener('pageshow',e=>{if(e.persisted){clearIntro();run();}});
  window.addEventListener('pointermove',e=>{
    if(!moving||e.pointerType!=='mouse')return;
    root.style.setProperty('--px',((W/2-e.clientX)/W*14).toFixed(1)+'px');
    root.style.setProperty('--py',((H/2-e.clientY)/H*11).toFixed(1)+'px');
    let link=e.target.closest?.('.link');
    if(!link)return;
    const r=link.getBoundingClientRect();
    link.style.setProperty('--spot-x',(e.clientX-r.left)+'px');
    link.style.setProperty('--spot-y',(e.clientY-r.top)+'px');
  },{passive:true});
  document.querySelector('nav').addEventListener('focusin',clearIntro);
  document.querySelector('nav').addEventListener('pointerdown',clearIntro);
  const pageURL=location.origin+location.pathname;
  const status=$('#copyStatus');
  const urls=Array.from(document.querySelectorAll('nav a'));
  const cleanTitle=a=>a.querySelector('strong').textContent;
  function setCopyTarget(link){
    status.textContent='';
    copyBtn.textContent='Copy link';
    urlBox.value=link?link.href:pageURL;
  }
  // On offline copies, share individual public destinations, never the local file path.
  let targetList;
  if(local){
    targetList=document.createElement('div');
    targetList.className='targets';
    targetList.setAttribute('aria-label','Choose a destination');
    for(const link of urls){
      const b=document.createElement('button');
      b.type='button';b.textContent=cleanTitle(link);
      b.onclick=()=>{
        for(const other of targetList.children)other.setAttribute('aria-pressed',String(b===other));
        setCopyTarget(link);
      };
      targetList.append(b);
    }
    $('.copyLine').before(targetList);
    $('#shareTitle').textContent='Share a link';
    share.setAttribute('aria-label','Share a link');share.title='Share a link';
  }
  share.hidden=false;
  share.onclick=async()=>{
    clearIntro();
    if(!local&&navigator.share&&matchMedia('(pointer:coarse)').matches){
      try{await navigator.share({url:pageURL,title:document.title});return;}
      catch(e){if(e.name==='AbortError')return;}
    }
    if(local)targetList.firstElementChild.click();
    else setCopyTarget(null);
    shareBox.showModal();
  };
  shareBox.onclick=e=>{
    if(e.target!==shareBox)return;
    const r=shareBox.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shareBox.close();
  };
  urlBox.onclick=()=>urlBox.select();
  copyBtn.onclick=async()=>{
    const value=urlBox.value;
    let ok=false;
    try{await navigator.clipboard.writeText(value);ok=true;}
    catch{
      urlBox.focus();urlBox.select();
      try{ok=document.execCommand('copy');}catch{}
    }
    if(value!==urlBox.value)return;
    copyBtn.textContent=ok?'Copied':'Copy link';
    status.textContent=ok?'Link copied.':'Select the link and copy it to share.';
  };
})();
