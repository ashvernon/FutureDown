/* Skyfall experimental navigation arena: fictional, simplified 3D dynamics.
   The validated V8 rescue model remains untouched. Units: m, s, m/s. */
(function(root){
'use strict';
const dt=.05, G=9.81, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), norm=(x,y,z)=>Math.hypot(x,y,z), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function rng(seed){let s=(seed^0x9e3779b9)>>>0;s=Math.imul(s^(s>>>16),0x85ebca6b)>>>0;s=Math.imul(s^(s>>>13),0xc2b2ae35)>>>0;s=(s^(s>>>16))>>>0;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
const types=['Private','Air taxi','Delivery','Shuttle','Service'], colors=['#acccdf','#eec375','#82c6a7','#8ca9ee','#c6a0e8'];
const count={off:0,light:8,normal:16,busy:32};
const base={look:1.1,margin:4,avoid:5,lead:.50,close:.65,turn:1.6};
function world(seed,density='normal'){
 const r=rng(seed), between=(a,b)=>a+(b-a)*r();
 const q={x:between(-10,10),y:210,z:between(-10,10),u:between(-2.8,2.8),v:0,w:between(-2.8,2.8)};
 if(Math.hypot(q.u,q.w)<.4)q.u=1.4;
 const a=between(-Math.PI,Math.PI),dist=between(10,25);
 const p={x:q.x+Math.cos(a)*dist,y:between(190,199),z:q.z+Math.sin(a)*dist,u:0,v:-8,w:0,yaw:between(-Math.PI,Math.PI),net:0};
 const obstacles=Array.from({length:count[density]??16},(_,i)=>{
   const angle=between(-Math.PI,Math.PI),speed=between(8,24),type=i%5,rad=[2.2,2.6,3,4.1,2.8][type];
   // Cross the arena in any horizontal direction; some change altitude slowly.
   const cross=between(-24,24),travel=between(-100,75),u=Math.cos(angle)*speed,w=Math.sin(angle)*speed;
   return {id:'A'+String(i+1).padStart(2,'0'),type,rad,x:Math.cos(angle)*travel-Math.sin(angle)*cross,z:Math.sin(angle)*travel+Math.cos(angle)*cross,y:between(48,205),u,w,v:between(-1.2,1.2)};
 });
 return {seed,density,p,q,obstacles};
}
function trafficAt(o,t){return {...o,x:o.x+o.u*t,y:o.y+o.v*t,z:o.z+o.w*t}}
function swept(a,b,o,n,radius){
 const x=a.x-o.x,y=a.y-o.y,z=a.z-o.z,dx=b.x-n.x-x,dy=b.y-n.y-y,dz=b.z-n.z-z;
 const f=clamp(-(x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz||1),0,1);
 return {gap:norm(x+dx*f,y+dy*f,z+dz*f)-radius,f};
}
function limitVector(x,y,z,max){const s=Math.min(1,max/(norm(x,y,z)||1));return [x*s,y*s,z*s]}
function sim(w,policy=base,record=false){
 let p={...w.p},q={...w.q},t=0,caught=false,stable=0,crash=null,result='Missed',near=Infinity,clearance=Infinity,dodge=0,netTime=0,captureSpeed=null,flight=[],travel=0;
 const heading=Math.atan2(q.w,q.u),target=true;
 const frame=(extra={})=>{if(record)flight.push({t,p:{...p},q:{...q},caught,traffic:w.obstacles.map(o=>trafficAt(o,t)),...extra})};
 frame();
 for(let i=0;i<460;i++){
   const old={...p},prior={...q};
   let qdrag=.0035*norm(q.u,q.v,q.w);if(!caught){q.u-=q.u*qdrag*dt;q.v+=(-G-q.v*qdrag)*dt;q.w-=q.w*qdrag*dt;q.x+=q.u*dt;q.y+=q.v*dt;q.z+=q.w*dt}
   const gap=prior.y-p.y-1.4;
   const desiredYaw=caught?(Math.hypot(p.u,p.w)>1?Math.atan2(p.w,p.u):p.yaw):heading;
   const turn=wrap(desiredYaw-p.yaw);
   p.yaw=wrap(p.yaw+clamp(turn,-policy.turn*dt,policy.turn*dt));
   let ax,ay,az;
   if(caught){ax=-p.u*1.5;az=-p.w*1.5;ay=clamp(-p.v*1.05,-5,11.5)}
   else{
     const lead=policy.lead,dx=q.x+q.u*lead-p.x,dz=q.z+q.w*lead-p.z;
     ax=dx*1.1+(q.u-p.u)*1.8;az=dz*1.1+(q.w-p.w)*1.8;
     // Follow the descending target while maintaining a positive closing gap.
     const horizontalGap=Math.hypot(q.x-p.x,q.z-p.z); const targetGap=horizontalGap>2?5:0; const desiredV=clamp(q.v+clamp((gap-targetGap)*policy.close,-8,7)+(horizontalGap<2?1.2:0),-44,15);
     ay=clamp(-G-q.v*qdrag+(desiredV-p.v)*2.6,-8.7,12);
   }
   let avoidance=false;
   if(policy.avoid>0){
    // Look ahead with constant velocities; adjust direction away from projected conflicts.
    for(const o of w.obstacles){
      const v=trafficAt(o,t),rx=v.x-p.x,ry=v.y-p.y,rz=v.z-p.z,ux=v.u-p.u,uy=v.v-p.v,uz=v.w-p.w;
      const horizon=clamp(-(rx*ux+ry*uy+rz*uz)/(norm(ux,uy,uz)**2||1),0,policy.look);
      const dx=rx+ux*horizon,dy=ry+uy*horizon,dz=rz+uz*horizon,d=norm(dx,dy,dz),reserve=o.rad+2.6+policy.margin;
      if(d<reserve&&norm(rx,ry,rz)<48){
       const strength=clamp((reserve-d)/reserve,0,1)*policy.avoid;
       const m=d||1;ax-=strength*dx/m;az-=strength*dz/m;ay-=strength*dy/m;avoidance=true;
       if(d<o.rad+3.5){ax-=p.u*.45;az-=p.w*.45}
      }
    }
   }
   if(avoidance)dodge++;
   // Model constraints: horizontal tilt budget, positive upward thrust and acceleration cap.
   [ax,,az]=limitVector(ax,0,az,8.8);
   if(!caught&&p.v < -5&&p.y < p.v*p.v/23+3)ay=Math.max(ay,12); ay=clamp(ay,-8.7,caught?10:12);
   const thrustLimit=caught?21:24, thrust=norm(ax,ay+G,az);
   if(thrust>thrustLimit){const s=thrustLimit/thrust;ax*=s;az*=s;ay=(ay+G)*s-G}
   p.u+=ax*dt;p.v+=ay*dt;p.w+=az*dt;
   [p.u,,p.w]=limitVector(p.u,0,p.w,30);p.v=clamp(p.v,-45,20);
   p.x+=p.u*dt;p.y+=p.v*dt;p.z+=p.w*dt;travel+=norm(p.x-old.x,p.y-old.y,p.z-old.z);
   p.left=p.right=Math.max(0,norm(ax,ay+G,az)*1760/2);p.roll=Math.atan2(ax,ay+G);p.avoiding=avoidance;
   const aligned=Math.abs(wrap(heading-p.yaw))<.40;
   const deploy=!caught&&aligned&&gap<25&&gap>-.7&&Math.hypot(q.x-p.x,q.z-p.z)<19&&!avoidance;
   netTime=clamp(netTime+(deploy||caught?dt:-dt*2),0,.65);p.net=netTime/.65;
   t=(i+1)*dt;
   for(const o of w.obstacles){
      const prev=trafficAt(o,t-dt),now=trafficAt(o,t),hit=swept(old,p,prev,now,o.rad+2.6);
      clearance=Math.min(clearance,hit.gap);
      if(hit.gap<=0&&!crash){crash={type:types[o.type],id:o.id,speed:norm(p.u-now.u,p.v-now.v,p.w-now.w),t:t-dt+hit.f*dt,point:{x:old.x+(p.x-old.x)*hit.f,y:old.y+(p.y-old.y)*hit.f,z:old.z+(p.z-old.z)*hit.f}}}
   }
   if(p.y<1.2&&!crash)crash={type:'Ground',speed:norm(p.u,p.v,p.w),t,point:{x:p.x,y:1.2,z:p.z}};
   if(Math.abs(p.x)>58||Math.abs(p.z)>58){if(!crash)crash={type:'Building boundary',speed:norm(p.u,p.v,p.w),t,point:{x:p.x,y:p.y,z:p.z}}}
   if(crash){Object.assign(p,crash.point,{crashed:true,left:0,right:0,net:0});result='Collision';frame({crash});break}
   if(!caught){
     const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y-1.4,speed=norm(q.u-p.u,q.v-p.v,q.w-p.w);
     near=Math.min(near,norm(dx,dy,dz));
     // Rectangular, heading-oriented aperture; must be fully opened before crossing.
     const along=dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw),cross=-dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw);
     if(prior.y-old.y-1.4>=0&&dy<=0&&Math.abs(along)<=1.65&&Math.abs(cross)<=1.25&&speed<=3&&p.net>=.999&&aligned){
       caught=true;captureSpeed=speed;const m=1760/(1760+75);p.u=p.u*m+q.u*(1-m);p.v=p.v*m+q.v*(1-m);p.w=p.w*m+q.w*(1-m);
     }else if(dy<0&&dy>-2&&Math.abs(along)<2.4&&Math.abs(cross)<1.6){
       result='Unsafe contact';crash={type:'Unsafe contact',speed,t,point:{x:p.x,y:p.y,z:p.z}};frame({crash});break;
     }
     if(q.y<=1){result='Missed';frame();break}
   }
   if(caught){Object.assign(q,{x:p.x,y:p.y+1.4,z:p.z,u:p.u,v:p.v,w:p.w});stable=norm(p.u,p.v,p.w)<.6?stable+1:0;if(stable>=20){result='Rescued';frame();break}}
   frame();
 }
 const score=result==='Rescued'?100-Math.min(10,travel*.015):result==='Collision'||result==='Unsafe contact'?-65:Math.max(-15,26-Math.min(40,near*1.8));
 return {result,score,near,clearance,dodge,captureSpeed,flight,crash,seed:w.seed,time:t,caught};
}
function evaluate(policy,seeds,density){const runs=seeds.map(s=>sim(world(s,density),policy));return {score:runs.reduce((a,b)=>a+b.score,0)/runs.length,rescued:runs.filter(r=>r.result==='Rescued').length,crashes:runs.filter(r=>r.crash).length,total:runs.length}}
function train(policy,seeds,density,generation){const r=rng(0xabc123+generation*73),pool=[{...policy}];for(let j=0;j<13;j++){const v={...policy};for(const k of Object.keys(base)){const scale={look:.44,margin:2.2,avoid:3.5,lead:.20,close:.15,turn:.35}[k];v[k]+=scale*(2*r()-1);v[k]=clamp(v[k],{look:.45,margin:1,avoid:0,lead:.2,close:.12,turn:.8}[k],{look:2.6,margin:12,avoid:20,lead:1.1,close:1.35,turn:2.0}[k])}pool.push(v)}
 return pool.map(p=>({policy:p,...evaluate(p,seeds,density)})).sort((a,b)=>b.score-a.score)[0];
}
const api={world,sim,evaluate,train,rng,swept,trafficAt,types,colors,base,count};
root.SkyNav=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);