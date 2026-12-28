/* SKYFALL MORPHOLOGY LAB — hypothetical concept screening, not a human-rated aircraft design.
   SI units. Independent from the V8 and Navigation physics. No external dependencies. */
(function(root){
'use strict';
const G=9.80665,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),norm=(...v)=>Math.hypot(...v);
const families=[
 {key:'car',name:'Car-derived twin',n:2,ratio:1.24,frame:1.27,drag:1.22,shape:'twin',desc:'Cabin-derived body with two side-mounted ducted fans.'},
 {key:'sled',name:'Twin-pod rescue sled',n:2,ratio:1.10,frame:.86,drag:.84,shape:'twin',desc:'Discard the cabin; keep two large separated propulsion pods and a suspended cradle.'},
 {key:'quad',name:'Open-frame quad',n:4,ratio:1.08,frame:.86,drag:.74,shape:'corners',desc:'Wide, open centre with four guarded lift pods and a compliant capture bed.'},
 {key:'ring',name:'Annular octopod',n:8,ratio:1.00,frame:1.18,drag:.93,shape:'ring',desc:'Radially distributed propulsion outside a round, direction-independent catch area.'},
 {key:'hex',name:'Hexagonal petal raft',n:6,ratio:1.00,frame:.94,drag:.80,shape:'ring',desc:'Six pods around a folding open centre; no cabin, with low-profile peripheral modules.'},
 {key:'beam',name:'Twin-boom six',n:6,ratio:1.38,frame:1.02,drag:.88,shape:'booms',desc:'Long capture hammock between two propulsion rails, useful for directional alignment.'},
 {key:'tri',name:'Triangular triframe',n:3,ratio:1.03,frame:.77,drag:.72,shape:'ring',desc:'Three perimeter modules, low empty mass and relatively little redundancy.'},
];
const family=k=>families.find(f=>f.key===k);
function rng(seed){let s=(seed^0x9e3779b9)>>>0;s=Math.imul(s^(s>>>16),0x85ebca6b)>>>0;s=Math.imul(s^(s>>>13),0xc2b2ae35)>>>0;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const baseline={id:'V8',fam:'car',net:2.5,netL:3.3,r:Math.sqrt(2.32/Math.PI),stroke:.52,battery:36,ratio:51e3/(1760*G),peak:3800,delay:.65,eff:.74,empty:1760,reference:true};
function detail(d){
 const f=family(d.fam),n=f.n,r=d.r,net=d.net,netL=d.netL??net*f.ratio,span0=net+4*r+.44,length0=f.shape==='booms'?Math.max(netL+.45,6*r+.3):f.shape==='twin'?Math.max(netL+.4,2*r+.4):netL+4*r+.44;
 const ringMin=f.shape==="ring"?2*(r/Math.sin(Math.PI/n)+.12+r):0;const span=d.reference?3.1:Math.max(span0,ringMin),length=d.reference?4.8:Math.max(length0,ringMin); const disk=n*Math.PI*r*r;
 // Annular density and compact geometry reduce useful area; not CFD data.
 const flow=cl(.92-(n>4?.032*(n-4):0)+(net-2.6)*.025,.74,.95),area=d.reference?4.64:disk*flow;
 const empty=d.empty??(145+f.frame*(26*(span+length)+10*net*netL)+n*(18+18*r*r)+d.battery*4.5+d.peak*.06+14*d.stroke*net);
 const rated=d.ratio*empty*G,eff=d.eff??.70;
 const footprint=span*length,deploy=d.delay;
 const downwash=Math.sqrt(empty*G/(2*1.225*area));
 // An illustrative drag area proxy; shape factor is a transparent study assumption.
 const porosity=d.porosity??.8,cdArea=d.reference?1.55:f.drag*(.40+.07*(span+length)),cdVert=d.reference?1.55:f.drag*(.60+.70*(1-porosity)*net*netL+.06*disk);
 return {...d,f,n,netL,span,length,disk,area,empty,rated,eff,footprint,deploy,downwash,cdArea,cdVert,porosity};
}
function generate(r,k,id){
 const f=family(k),b=(a,b)=>a+(b-a)*r();
 const net=b(2.2,4.2),diskRadius=b(.58,1.16),bat=b(20,64),peak=b(1050,3500);
 return {id,fam:k,net,netL:net*f.ratio*b(.88,1.12),r:diskRadius,stroke:b(.42,1.65),battery:bat,ratio:b(2.05,3.35),peak,delay:b(.35,1.05),eff:b(.65,.77),porosity:b(.65,.94)};
}
function mutate(parent,r,id){
 const t={...parent,id,reference:false};delete t.empty;
 const b=(v,delta,min,max)=>cl(v+(r()*2-1)*delta,min,max);
 if(r()<.13){const f=families[1+Math.floor(r()*(families.length-1))];t.fam=f.key;t.netL=t.net*f.ratio}
 t.net=b(t.net,.38,2.1,4.5);t.netL=b(t.netL,.45,2.1,5.4);t.r=b(t.r,.12,.55,1.23);t.stroke=b(t.stroke,.23,.38,1.8);t.battery=b(t.battery,7,18,70);t.ratio=b(t.ratio,.25,1.85,3.5);t.peak=b(t.peak,350,950,3850);t.delay=b(t.delay,.13,.3,1.1);t.eff=b(t.eff,.018,.63,.78);t.porosity=b(t.porosity??.8,.04,.65,.94);return t;
}
function scenario(seed){
 const r=rng(seed),b=(a,z)=>a+(z-a)*r();
 const height=b(135,300),rho=b(.98,1.23),mass=b(55,108),wind=b(-7,7),cross=b(-5,5),gust=b(.05,.85),delay=b(.28,.72),angle=b(0,Math.PI*2),dist=b(5,25),start={x:Math.cos(angle)*dist,y:height-b(12,40),z:Math.sin(angle)*dist,u:0,v:b(-8,-1),w:0};
 const track=[{x:0,y:height,z:0,u:b(-1.6,1.6),v:0,w:b(-1.4,1.4),t:0}];const drag=b(.28,.70),step=.05;
 while(track.at(-1).y>1&&track.length<240){
  const q=track.at(-1),u=q.u-wind,v=q.v,w=q.w-cross,k=.5*rho*drag/mass*norm(u,v,w),ax=-k*u,ay=-G-k*v,az=-k*w;
  track.push({x:q.x+q.u*step+.5*ax*step*step,y:q.y+q.v*step+.5*ay*step*step,z:q.z+q.w*step+.5*az*step*step,u:q.u+ax*step,v:q.v+ay*step,w:q.w+az*step,t:q.t+step});
 }
 return {seed,height,rho,mass,wind,cross,gust,delay,start,track,noiseX:b(-1,1),noiseZ:b(-1,1),closure:b(.45,1.5),degraded:r()<.12,corridor:b(6.6,12.5)};
}
function cubic(x0,v0,x1,v1,T){
 return {x0,v0,a:6*(x1-x0)/(T*T)-(4*v0+2*v1)/T,j:12*(x0-x1)/(T*T*T)+6*(v0+v1)/(T*T)};
}
function piece(x0,v0,x1,v1,T,f){const t1=T*f,t2=T-t1,dv=v1-v0,a0=(x1-x0-v0*T-.5*dv*t2)/(.5*t1*T),a1=(dv-a0*t1)/t2;return{x0,v0,t1,a0,a1}} function at(c,t){if(c.t1){const a=Math.min(t,c.t1),b=Math.max(0,t-c.t1),x=c.x0+c.v0*a+.5*c.a0*a*a,v=c.v0+c.a0*a;return{x:x+v*b+.5*c.a1*b*b,v:v+c.a1*b,a:b>0?c.a1:c.a0}} return {x:c.x0+c.v0*t+.5*c.a*t*t+c.j*t*t*t/6,v:c.v0+c.a*t+.5*c.j*t*t,a:c.a+c.j*t}}
function ceiling(d,s,mass,failed=false){
 const frac=failed?(d.n-1)/d.n:1,area=d.area*frac;
 return {area,power:d.peak*1000*frac,thrust:Math.min(d.rated*frac*s.rho/1.225,(d.peak*1000*frac*d.eff*Math.sqrt(2*s.rho*area))**(2/3)),mass};
}
function powerFor(T,s,area,eff){return T**1.5/(Math.sqrt(2*s.rho*area)*eff)}
function mission(raw,s,trace=false){
 const d=raw.f?raw:detail(raw),loss=s.degraded;
 const cap=ceiling(d,s,d.empty,loss),loaded=ceiling(d,s,d.empty+s.mass,loss);
 let best=null,closest=null;
 // Bidirectional failure screen is a capacity proxy only: no control authority guarantee.
 if(Math.max(d.span,d.length)>s.corridor)return {ok:false,reason:'Footprint',quality:0};
 if(loaded.thrust/(loaded.mass*G)<1.08)return {ok:false,reason:'Lift reserve',quality:0};
 if(loss&&d.n===2)return {ok:false,reason:'Rotor-out control unknown',quality:0};
 const capA=cap.thrust/d.empty,brake=Math.min(1.2*G,loaded.thrust/loaded.mass-G);
 if(brake<1)return {ok:false,reason:'Brake reserve',quality:0};
 const start=s.start;
 for(let i=36;i<s.track.length;i+=4){
  const q=s.track[i],T=q.t-s.delay;
  if(T<d.deploy+.4||q.y<4)continue;
  const aim={x:q.x,y:q.y-1.3,z:q.z,u:q.u,v:q.v+s.closure,w:q.w};
  for(const profile of [0,.35,.55,.75]){const plan=profile?(a,b,c,d,t)=>piece(a,b,c,d,t,profile):cubic;const C=[plan(start.x,start.u,aim.x,aim.u,T),plan(start.y,start.v,aim.y,aim.v,T),plan(start.z,start.w,aim.z,aim.w,T)];
  let excess=0,maxThrust=0,energy=0,maxSpeed=0,lowAlt=Infinity,maxTilt=0,accelDemand=0;
  const points=trace?[]:null;
  for(let j=0;j<=12;j++){
    const t=T*j/12,[x,y,z]=C.map(c=>at(c,t));const u=x.v-s.wind,v=y.v,w=z.v-s.cross;
    const speed=norm(u,v,w),drag=.5*s.rho*d.cdArea/d.empty*speed;
    const ax=x.a+drag*u,ay=y.a+G+drag*v*d.cdVert/d.cdArea,az=z.a+drag*w;
    const req=norm(ax,ay,az),thrust=req*d.empty,tilt=Math.atan2(norm(ax,az),Math.max(0,ay));
    maxTilt=Math.max(maxTilt,tilt);accelDemand=Math.max(accelDemand,norm(x.a,y.a,z.a));
    maxThrust=Math.max(maxThrust,thrust);maxSpeed=Math.max(maxSpeed,norm(x.v,y.v,z.v));lowAlt=Math.min(lowAlt,y.x);
    // Vertical lift cannot point below horizontal; no instantaneous inverted thrust.
    excess=Math.max(excess,req/capA-1,Math.max(0,-ay)/G,Math.max(0,tilt-1.45),Math.max(0,3-y.x)/8);
    energy+=powerFor(thrust,s,cap.area,d.eff)*T/12/3.6e6*(j===0||j===12?.5:1);
    if(trace)points.push({x:x.x,y:y.x,z:z.x,t:t+s.delay});
  }
  const vxError=.25+s.gust*.35+maxTilt*.18,ez=s.noiseZ*(.32+s.gust*.55+d.deploy*.24),ex=s.noiseX*(.32+s.gust*.55+d.deploy*.24);
  // Simple uncertainty/closure sensitivity; not measured nav or wake performance.
  const wakeFactor=(d.fam==='car'||d.fam==='sled')?1.12:.85;
  const residual=norm(s.closure,vxError, s.gust*.45+Math.sqrt(d.empty*G/(2*s.rho*d.area))*.026*wakeFactor);
  const support=1+residual*residual/(2*G*d.stroke); // ideal CONSTANT deceleration; real peak can exceed this.
  const roomX=d.netL/2-.46,roomZ=d.net/2-.46;
  const coverage=Math.min(roomX-Math.abs(ex),roomZ-Math.abs(ez));
  const loadedSpeed=Math.max(0,-aim.v),stop=loadedSpeed*loadedSpeed/(2*brake)+loadedSpeed*.25;
  const margin=aim.y-stop-4;
  const post=powerFor((G+brake)*loaded.mass,s,loaded.area,d.eff)*(loadedSpeed/brake+2)/3.6e6;
  const reserve=d.battery*.65-energy-post;
  const misses=[['Thrust / trajectory',excess],['Cradle proxy',Math.max(0,(support-2.25)/1.25)],['Capture aperture',Math.max(0,-coverage)],['Stopping altitude',Math.max(0,-margin)/12],['Energy reserve',Math.max(0,-reserve)/5]];
  const worst=misses.sort((a,b)=>b[1]-a[1])[0];
  const ok=worst[1]<1e-8,quality=(ok?100:Math.max(0,60-worst[1]*28))-(energy+post)*.42-support*2.2-Math.max(0,12-margin)*.15;
  const result={ok,reason:ok?'Screen passed':worst[0],quality,energy:energy+post,forceRatio:maxThrust/cap.thrust,support,margin,coverage,residual,maxSpeed,maxTilt,accelDemand,t:q.t,stop,points};
  result.profile=profile?'Two-stage '+Math.round(profile*100)+'%':'Cubic'; if(!closest||result.quality>closest.quality)closest=result;if(ok&&(!best||result.quality>best.quality))best=result;}
 }
 return best||closest||{ok:false,reason:'No intercept window',quality:0};
}
function summarize(raw,cases){
 const d=detail(raw),runs=cases.map(s=>mission(d,s));const pass=runs.filter(x=>x.ok),num=pass.length,avg=k=>pass.length?pass.reduce((a,b)=>a+(b[k]??0),0)/pass.length:null;
 const reasons={};runs.filter(r=>!r.ok).forEach(r=>reasons[r.reason]=(reasons[r.reason]||0)+1);
 return {design:d,pass:num,total:cases.length,rate:num/cases.length,quality:runs.reduce((a,b)=>a+Math.max(0,b.quality??0),0)/cases.length,energy:avg('energy'),support:avg('support'),margin:avg('margin'),reasons};
}
function rank(r,mode='balanced'){
 const d=r.design,penalty=mode==='compact'?.58:mode==='gentle'?.16:.24;
 return r.rate*100+r.quality*.16-penalty*d.footprint-d.empty/450-(mode==='gentle'?(r.support??3)*3.5:0)+(mode==='redundant'?Math.min(8,d.n)*.8:0);
}
const trainSeeds=Array.from({length:30},(_,i)=>61038+i*7349),validationSeeds=Array.from({length:16},(_,i)=>820371+i*10561);
const training=trainSeeds.map(scenario),validation=validationSeeds.map(scenario);
function batch(seed,count,previous=[],mode='balanced'){
 const r=rng(seed),parents=previous.slice(0,24),out=[];for(let i=0;i<count;i++){const k=families[1+Math.floor(r()*(families.length-1))].key;const d=parents.length&&r()<.76?mutate(parents[Math.floor(r()*parents.length)].raw,r,'E'+seed+'-'+i):generate(r,k,'C'+seed+'-'+i);const s=summarize(d,training);out.push({...s,raw:d,score:rank(s,mode)})}
 return out;
}
function sorted(list,mode){return list.map(r=>({...r,score:rank(r,mode)})).sort((a,b)=>b.score-a.score)}
function frontier(list){
 const ordered=[...list].sort((a,b)=>a.design.footprint-b.design.footprint||b.rate-a.rate);let best=-1;return ordered.filter(r=>{if(r.rate<=best)return false;best=r.rate;return true});
}
const api={families,family,baseline,detail,rng,generate,mutate,scenario,cubic,at,mission,summarize,rank,sorted,frontier,batch,training,validation,trainSeeds,validationSeeds};
root.SkyEngineering=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);