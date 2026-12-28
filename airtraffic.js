// Skyfall civilian air traffic. Visual playback only; deterministic and independent of the flight model.
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const wrap=(x,n)=>(x%n+n)%n;
 const categories=[
  {name:'Private',code:'PV',length:4.6,body:'#c9d9e5',trim:'#90a6b8',window:'#263c59',kind:'private'},
  {name:'Air taxi',code:'TX',length:5.7,body:'#e6b45c',trim:'#f9d77b',window:'#233e50',kind:'taxi'},
  {name:'Delivery',code:'DL',length:6.4,body:'#76a995',trim:'#b9dfbd',window:'#253f53',kind:'delivery'},
  {name:'Shuttle',code:'SH',length:9.4,body:'#7d9ad9',trim:'#c5d5ff',window:'#1d3556',kind:'shuttle'},
  {name:'Service',code:'SV',length:5.8,body:'#af9bc5',trim:'#d5bbf3',window:'#293b50',kind:'service'}
 ];
 const lanes=[
  {alt:.24,depth:-64,dir:1,speed:22,type:2},
  {alt:.34,depth:78,dir:-1,speed:25,type:0},
  {alt:.44,depth:-86,dir:1,speed:29,type:1},
  {alt:.55,depth:100,dir:-1,speed:27,type:0},
  {alt:.64,depth:-108,dir:1,speed:33,type:3},
  {alt:.74,depth:122,dir:-1,speed:31,type:1},
  {alt:.84,depth:-130,dir:1,speed:35,type:4},
  {alt:.93,depth:144,dir:-1,speed:34,type:3}
 ];
 const densities={off:0,light:1,normal:2,busy:4};
 const n=v=>Number.isFinite(v)?v:0;
 function config(height,right,roof){
  const h=Math.max(150,n(height)||300);
  return {height:h,right:Math.max(40,n(right)||h*.96),roof:Math.max(0,n(roof))};
 }
 function traffic(t,c,density){
  const count=densities[density]??0;if(count===0)return [];
  const min=-180,max=c.right+180,span=max-min,vehicles=[];
  for(let k=0;k<lanes.length;k++){
    const l=lanes[k];
    for(let j=0;j<count;j++){
     const type=categories[(l.type+(j===0?0:(j+k+1)%5))%categories.length];
     const phase=wrap((k*.381966+j/count+.12)*span+l.dir*n(t)*l.speed,span);
     // All members of a lane share speed and spacing. Tracks wrap outside the city scene.
     vehicles.push({id:type.code+'-'+String(k+1).padStart(2,'0')+String(j+1),type,
      x:min+phase,y:Math.max(34,c.height*l.alt),z:l.depth,dir:l.dir,speed:l.speed,length:type.length,lane:k,
      fraction:phase/span,fading:clamp(Math.min(phase,span-phase)/18,0,1)});
    }
  }
  return vehicles.sort((a,b)=>Math.abs(b.z)-Math.abs(a.z)||a.lane-b.lane||a.id.localeCompare(b.id));
 }
 // Distinct retro-futuristic civilian bodies, with paired ducted nacelles and nav lights.
 // The art supplies no artificial hazards to vision, radar, or training.
 function craft(ctx,p,x,y,pixels,angle=0,tag=false,alpha=1){
  const k=p.type,scale=pixels/40;
  if(pixels<2||alpha<=0)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.globalAlpha=alpha;
  const poly=(fill,edge,points)=>{
   ctx.beginPath();points.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
   if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.55;ctx.stroke();}
  };
  const line=(color,x1,y1,x2,y2,width=.7)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
  const oval=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
  ctx.scale(p.dir===-1?-1:1,1);
  // Low-level fan wash visible against the skyline, not a smoke trail.
  for(const off of [-12,12]){
   const wash=ctx.createLinearGradient(0,2,0,12);wash.addColorStop(0,'#7dcbf04d');wash.addColorStop(1,'#7dcbf000');
   poly(wash,null,[[off-3,2],[off+3,2],[off+5,12],[off-5,12]]);
   oval(off,3.2,6,2.7,'#152b3f');oval(off,4.2,4.5,1.25,'#78d3ed');oval(off,4.1,1.9,.6,'#ddf7ff');
  }
  const shell=ctx.createLinearGradient(0,-8,0,6);shell.addColorStop(0,k.trim);shell.addColorStop(.55,k.body);shell.addColorStop(1,'#314055');
  if(k.kind==='private'){
    poly(shell,'#59788f',[[-20,1],[-18,-3],[-9,-5],[-6,-9],[4,-10],[11,-6],[18,-3],[20,0],[14,4],[-14,4]]);
    poly(k.window,null,[[-9,-5],[-5,-8],[4,-9],[10,-6],[7,-5]]);
    line('#d6eff9',-4,-8,1,-8);
  }else if(k.kind==='taxi'){
    poly(shell,'#8a693d',[[-20,2],[-19,-4],[-13,-6],[-8,-10],[9,-10],[17,-5],[20,1],[16,4],[-15,4]]);
    poly(k.window,null,[[-11,-5],[-7,-9],[7,-9],[13,-5]]);
    line(k.trim,-15,0,16,0,1.2);ctx.fillStyle='#ffe39b';ctx.fillRect(-3,-12,7,1.9);
  }else if(k.kind==='delivery'){
    poly(shell,'#385d5a',[[-20,2],[-19,-8],[6,-8],[10,-5],[16,-4],[20,1],[16,4],[-16,4]]);
    poly(k.window,null,[[9,-5],[14,-4],[17,-1],[9,-1]]);
    for(const x of [-14,-8,-2,4])line('#364f58',x,-7,x,0,.45);
    ctx.fillStyle='#daedc2';ctx.fillRect(-15,-5,12,2.3);
  }else if(k.kind==='shuttle'){
    poly(shell,'#485f95',[[-20,2],[-19,-8],[-13,-10],[13,-10],[18,-6],[20,1],[15,4],[-16,4]]);
    for(let i=-15;i<=12;i+=6)poly(k.window,null,[[i,-8],[i+4,-8],[i+4,-3],[i,-3]]);
    line('#d3e4ff',-16,-1,17,-1,1.2);
  }else{
    poly(shell,'#6e618b',[[-20,1],[-18,-4],[-12,-6],[-6,-9],[9,-8],[17,-4],[20,1],[14,4],[-16,4]]);
    poly(k.window,null,[[2,-7],[8,-7],[14,-4],[2,-4]]);
    ctx.fillStyle=k.trim;ctx.fillRect(-11,-2,8,2);
  }
  // Tail and nose lamps, plus small white traffic strobe.
  oval(-18,0,1.7,1.15,'#ff6b65');oval(18,-.5,1.8,1.2,'#e5f6ff');
  line('#ffffffa8',-5,-9,5,-9,.65);
  ctx.restore();
  if(tag&&pixels>=13){
    ctx.save();ctx.globalAlpha=alpha*.9;ctx.font='10px Consolas,monospace';ctx.textAlign='center';
    ctx.fillStyle=k.trim;ctx.fillText(k.code+' · '+Math.round(p.speed*3.6)+' km/h',x,y-8-pixels*.15);ctx.restore();
  }
 }
 let density='off',labels=false;
 const get=id=>typeof document==='undefined'?null:document.getElementById(id);
 function settings(){
  return {density,labels};
 }
 function sync(){
  for(const id of ['airTraffic','airTraffic3d']){const e=get(id);if(e)e.value=density}
  const e=get('airTrafficLabels');if(e){e.checked=labels;e.disabled=density==='off'}
  const display=get('airTrafficSummary');
  if(display){
   display.textContent=density==='off'?'Off · rescue-only view':(lanes.length*densities[density])+' civilian aircraft · background only';
  }
  const legend=get('airTrafficLegend');if(legend)legend.hidden=density==='off';
 }
 function bind(){
  for(const id of ['airTraffic','airTraffic3d']){const e=get(id);if(e)e.addEventListener('change',()=>{
   density=Object.hasOwn(densities,e.value)?e.value:'off';sync();
   // Main view redraws on animation frames; a paused 3D view needs a redraw too.
   if(typeof paintOrbit==='function'&&get('space')?.open)paintOrbit();
  })}
  const label=get('airTrafficLabels');if(label)label.addEventListener('change',()=>{labels=label.checked;if(typeof paintOrbit==='function'&&get('space')?.open)paintOrbit()});
  sync();
 }
 function draw2d(ctx,time,worldConfig,project,zoom,actualScale){
  if(density==='off')return;
  const c=worldConfig;
  const list=traffic(time,c,density);
  // The main elevation's foreground walls occlude projected background traffic.
  ctx.save();
  for(const p of list){
    const roofLeft=c.height,roofRight=c.roof;
    const half=p.length/2+.5;
    if(p.x-half<-18&&p.y<roofLeft+3)continue;
    if(c.roof&&p.x+half>c.right&&p.y<roofRight+3)continue;
    const x=project.X(p.x),y=project.Y(p.y);
    if(x<-40||x>project.w+40||y<-32||y>project.ground-15)continue;
    const size=actualScale?p.length*project.ppm:Math.max(p.length*project.ppm*1.85,p.length*3.2/zoom);
    // In true scale retain the physical body. A tiny navigation lamp makes it discoverable.
    if(size*zoom<4.5){
      ctx.fillStyle=p.type.trim;ctx.globalAlpha=.65*p.fading;ctx.beginPath();ctx.arc(x,y,1.3/zoom,0,Math.PI*2);ctx.fill();continue;
    }
    ctx.globalAlpha=1;
    craft(ctx,p,x,y,Math.min(size,65/zoom),0,false,.72*p.fading);
    if(labels){
     ctx.save();ctx.globalAlpha=.85*p.fading;ctx.translate(x,y);ctx.scale(1/zoom,1/zoom);
     ctx.font='10px Consolas';ctx.textAlign='center';ctx.fillStyle=p.type.trim;ctx.fillText(p.type.code+' '+Math.round(p.speed*3.6)+' km/h',0,-7-Math.min(size*zoom,65)*.20);ctx.restore();
    }
  }
  ctx.restore();
 }
 function draw3d(ctx,time,c,at,scale){
  if(density==='off')return;
  for(const p of traffic(time,c,density)){
   const [x,y]=at(p);if(x<-25||x>925||y<-20||y>490)continue;
   const [nx,ny]=at({...p,x:p.x+1});
   const angle=Math.atan2(ny-y,nx-x);
   const size=clamp(p.length*scale*.7,4.5,46);
   craft(ctx,p,x,y,size,angle,labels,.53*p.fading);
  }
 }
 const api={categories,lanes,densities,config,traffic,settings,draw2d,draw3d};
 root.SkyTraffic=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(typeof document!=='undefined')bind();
})(typeof window!=='undefined'?window:globalThis);
