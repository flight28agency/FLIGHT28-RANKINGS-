// MJ flyby. Geometry is in aircraft coordinates, with +z pointing to the nose.
(() => {
  'use strict';
  const {sin,cos,hypot,PI}=Math;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const fade=x=>{const q=clamp(x);return q*q*(3-2*q);};
  const gold='#ffd780', ivory='#fff5d1';
  const lacquer=[[0,'#ffde84'],[.056,'#8b6329'],[.14,'#272420'],[.32,'#070605'],
    [.44,'#050506'],[.52,'#18130d'],[.6,'#423321'],[.725,'#181616'],[.83,'#423b30'],
    [.9,'#8a785f'],[.96,'#e2cda7'],[1,'#fff5d5']];
  const metal=[[0,'#3c1d06'],[.14,'#dea342'],[.26,'#fffcd6'],[.5,'#d79730'],[.7,'#fff6b7'],[1,'#f8bf53']];
  function gradient(c,a,b,stops){
    const g=c.createLinearGradient(...a,...b);
    for(const stop of stops)g.addColorStop(...stop);
    return g;
  }
  function path(c,points,paint,edge,thickness=.013){
    c.beginPath();
    c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(paint){c.closePath();c.fillStyle=paint;c.fill();}
    if(edge){c.lineWidth=thickness;c.strokeStyle=edge;c.stroke();}
  }
  function flare(c,[x,y],w,h,power=1){
    c.save();c.translate(x,y);c.scale(w,h);
    c.globalAlpha*=power;c.globalCompositeOperation='lighter';
    const light=c.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,'#fffbe9');light.addColorStop(.075,'#ffdf8b');
    light.addColorStop(.27,'#ffab2a88');light.addColorStop(.55,'#da72062c');light.addColorStop(1,'#b6420000');
    c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
  }
  function camera(q){
    const yaw=.35+.75*fade(q*1.16),pitch=.16+.15*fade(q*1.43)+.1*sin(q*PI);
    const bank=-.094+.269*fade((q-.32)*1.84);
    const a=cos(yaw),b=sin(yaw),p=cos(pitch),r=sin(pitch),m=cos(bank),n=sin(bank);
    const nx=-b*m-a*r*n,ny=b*n-a*r*m,mag=hypot(nx,ny);
    // Orthogonal vectors on each cross section point to the camera and the upper silhouette.
    const vx=ny/mag, vy=-nx/mag;
    function P(x,y,z){
      const u=x*m-y*n,v=x*n+y*m,d=34/(34+b*u+a*r*v-a*p*z);
      return [(a*u+b*(p*z-r*v))*d,-(p*v+r*z)*d];
    }
    return {P,vx,vy};
  }
  function jet(c,cam){
    const {P,vx,vy}=cam;
    c.lineJoin=c.lineCap='round';
    const poly=(pts,...args)=>path(c,pts.map(v=>P(...v)),...args);
    const shine=(a,b)=>gradient(c,P(...a),P(...b),metal);
    const ring=(x,y,z,r)=>Array.from({length:41},(_,i)=>P(x+r*cos(i*PI/20),y+r*sin(i*PI/20),z));
    // A loft through stations of different radii gives the body its tapered nose and tail.
    function tube(x,y,z,stations){
      const side=(h,t)=>stations.map(([l,r,j=0])=>P(x+r*(h*vx-t*vy),y+j+r*(h*vy+t*vx),z+l));
      const bottom=side(-1,0),top=side(1,0),k=Math.floor(stations.length/2);
      const coating=gradient(c,bottom[k],top[k],lacquer);
      path(c,top.concat(bottom.slice().reverse()),coating,'#090706',.022);
      path(c,top,null,'#ffedba',.025);
      path(c,bottom,null,'#d59b48',.017);
      const band=(h)=>side(h,Math.sqrt(1-h*h));
      path(c,band(-.14).concat(band(-.275).reverse()),gradient(c,top[0],bottom.at(-1),metal));
      path(c,band(-.36),null,'#e7b34c',.019);
      path(c,band(.78),null,'#fff2d86e',.012);
    }
    function wing(s){
      const tips=[[s*5.1,.13,-2.62],[s*5.1,.13,-3.06],[s*5.25,.78,-3.25],[s*5.24,.78,-3.09]];
      const outline=[[s*.25,-.18,.82],[s*2.05,-.15,-.62],tips[0],tips[1],[s*1.5,-.33,-1.96],[s*.22,-.36,-1.85]];
      const reflection=gradient(c,P(...outline[0]),P(...tips[0]),[[0,'#161514'],[.32,'#635642'],[.47,'#302a1f'],[.7,'#090706'],[1,'#a27334']]);
      poly(outline,reflection,'#070607',.037);
      poly([outline[1],outline[2],outline[3],[s*1.5,-.28,-1.54]],'#0908079c');
      poly(outline.slice(0,3),null,'#ffdf9e',.034);
      poly(outline.slice(2),null,'#b58037',.016);
      poly([[s*.25,-.2,.55],[s*2.15,-.19,-.77],tips[0]],null,'#edbb62',.025);
      poly(tips,'#22180e','#ffda7e',.017);
      poly([tips[0],tips[3]],null,ivory,.036);
      const tip=P(...tips[0]);
      flare(c,tip,.38,.34,.87);flare(c,tip,.83,.036);
    }
    function engine(s){
      const x=s*1.01,y=.34,z=-2.72;
      poly([[0,.12,-2.1],[x,y,-2.36],[x,y,-3.37],[0,.19,-3.26]],'#18130f','#c79136');
      tube(x,y,z,[[-1.03,.24],[-.84,.28],[-.57,.36],[-.49,.39],[.24,.43],[.71,.42],[.8,.396]]);
      const front=z+.806;
      path(c,ring(x,y,front,.41),shine([x,y-.4,front],[x,y+.4,front]),'#251b0e',.016);
      path(c,ring(x,y,front+.012,.344),'#0b0907',ivory,.013);
      for(let i=0;i<18;i++){
        const a=i*PI/9;
        poly([[x+.09*cos(a),y+.09*sin(a),front+.017],[x+.31*cos(a+.38),y+.31*sin(a+.38),front+.017]],null,'#534c43',.016);
      }
      path(c,ring(x,y,front+.026,.074),'#d5b273');
      flare(c,P(x,y+.384,front),.26,.15,.76);
    }
    function tail(s){
      const fin=[[0,1.84,-4.36],[s*1.84,1.93,-5.23],[s*1.86,1.93,-5.44],[0,1.82,-5.16]];
      poly(fin,'#27221c','#ecba5f',.028);
      poly(fin.slice(0,2),null,ivory,.037);
    }
    wing(1);engine(1);tail(1);
    const rudder=[[0,.25,-2.88],[0,.72,-3.55],[0,1.94,-4.34],[0,1.94,-4.99],[0,.36,-4.64]];
    poly(rudder,gradient(c,P(0,.5,-3.5),P(0,1.92,-4.7),lacquer),gold,.024);
    poly([[0,.53,-3.37],[0,1.82,-4.35],[0,1.82,-4.48]],'#f5bb53');
    poly([[0,1.52,-4.61],[0,1.25,-4.52],[0,1.4,-4.84]],'#ffe490');
    tail(-1);
    tube(0,0,0,[[-5.08,.024,.34],[-4.8,.12,.28],[-4.45,.19,.22],[-3.85,.29,.15],[-3.35,.36,.095],[-2.5,.457,.035],[-1.56,.5],[-.5,.51],[1.24,.51],[2.67,.505],[3.25,.493],[3.46,.473,-.012],[3.78,.406,-.048],[4.1,.313,-.092],[4.45,.233,-.12],[4.76,.16,-.133],[4.99,.08,-.14],[5.06,.02,-.138]]);
    // Warm cabin windows and a multi-panel smoked windshield.
    for(let i=0;i<10;i++){
      const z=2.67-i*.414;
      const w=Array.from({length:16},(_,j)=>{
        const y=.135+.102*sin(j*PI/8);
        return P(-Math.sqrt(.515**2-y*y),y,z+.072*cos(j*PI/8));
      });
      path(c,w,gradient(c,w[4],w[12],[[0,'#fffade'],[.6,'#e6ac4f'],[1,'#82531d']]),'#ffe3a0',.012);
    }
    const glass=gradient(c,P(0,.42,3.6),P(-.31,.07,4.17),[[0,'#ffe5b7'],[.35,'#493d2e'],[.55,'#1c1916'],[1,'#050406']]);
    poly([[-.42,.28,3.28],[-.24,.402,3.51],[-.18,.33,3.83],[-.35,.145,3.96],[-.451,.17,3.4]],glass,ivory,.021);
    poly([[-.347,.14,3.98],[-.177,.326,3.84],[0,.36,3.81],[.08,.22,4.1],[-.09,.12,4.29]],glass,ivory,.02);
    engine(-1);wing(-1);
    flare(c,P(-.38,.21,3.47),.46,.055,.94);
    flare(c,P(-.43,-.19,.53),.59,.39,.83);
    flare(c,P(-.43,-.19,.53),1.52,.044,.98);
  }
  function pose(w,h,s,t){
    const q=Math.max(0,t-(s===1 ? .083 : 0))/2;
    const d=Math.min(w,h*1.6),rush=q**15,sep=.044*w+d*(.185*q+.22*q*q)+.94*w*rush;
    const size=d*(.04+.43*q+.31*q*q+1.04*rush)/10;
    const x=w/2+s*sep,y=h*(.537-(.2+.095*clamp(1-w/h))*q-.079*q**3-.32*rush+s*(.011+.045*fade(q*1.8)));
    const view=camera(q);
    const exhaust=side=>{
      const [u,v]=view.P(side*1.01,.34,-3.69);
      return [x+s*size*u,y+size*v];
    };
    return {x,y,size,view,exhaust};
  }
  function drawPair(c,w,h,s,time){
    const p=pose(w,h,s,time);
    const [axisX,axisY]=p.view.P(0,0,-1);
    const length=Math.min(w*.37,p.size*7.6)*fade(time*2.6);
    const r=Math.hypot(axisX,axisY);
    const dx=s*axisX*length/r,dy=axisY*length/r;
    c.save();
    c.globalAlpha=fade(time*3.6)*(1-fade((time-1.91)*2.4));
    c.globalCompositeOperation='lighter';
    for(const side of [1,-1]){
      const [x,y]=p.exhaust(side);
      const pts=Array.from({length:16},(_,i)=>{
        const t=i/15;
        return [x+t*dx*(1-.17*t),y+t*dy*(1+.22*t)];
      });
      const line=gradient(c,pts[0],pts.at(-1),[[0,'#fff6cf'],[.22,'#ffbf4fc9'],[.66,'#ff921f55'],[1,'#fc910300']]);
      const a=c.globalAlpha;
      for(const [width,alpha] of [[.47,.065],[.22,.145],[.085,.45],[.028,.92]]){
        c.globalAlpha=a*alpha;
        path(c,pts,null,line,Math.max(.57,p.size*width));
      }
      c.globalAlpha=a;
      flare(c,pts[0],p.size*.98,p.size*.82);
    }
    c.restore();
    if(time<2.13){
      c.save();c.globalAlpha=fade(time*4.1);c.translate(p.x,p.y);c.scale(s*p.size,p.size);
      jet(c,p.view);c.restore();
    }
  }
  window.jetFlyover=(c,w,h,time)=>{
    const pulse=fade(time*3.1)*(1-fade((time-.28)*1.75));
    flare(c,[w/2,h*.537],w*.47,h*.019,pulse*.77);
    flare(c,[w/2,h*.537],w*.16,h*.097,pulse*.87);
    if(time<2.34){drawPair(c,w,h,1,time);drawPair(c,w,h,-1,time);}
    const bloom=fade((time-1.715)*3.42)*(1-fade((time-2)*1.8));
    if(bloom){
      flare(c,[w*.5,h*.455],w*.87,Math.min(30,h*.033),bloom);
      flare(c,[w*.5,h*.455],Math.min(h,w)*.7,h*.34,bloom*.76);
    }
  };
})();
