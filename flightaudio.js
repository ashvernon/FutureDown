/* Skyfall flight audio: presentation-only procedural twin-fan sound.
   No recorded samples, no model mutation, no external calls or shared RNG. */
(function(root){
'use strict';
const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
const val=(n,d=0)=>Number.isFinite(n)?n:d;
const point=(p={})=>({x:val(p.x),y:val(p.y),z:val(p.z),u:val(p.u),v:val(p.v),w:val(p.w)});
function listener(p,q,follow,mode){
 p=point(p);q=point(q||p);
 if(mode==='street')return {x:20,y:1.7,z:20,u:0,v:0,w:0};
 const ratio=follow==='adult'?1:follow==='both'?.5:0;
 return {x:p.x+(q.x-p.x)*ratio,y:p.y+(q.y-p.y)*ratio+3,z:p.z+(q.z-p.z)*ratio+14,
 u:p.u+(q.u-p.u)*ratio,v:p.v+(q.v-p.v)*ratio,w:p.w+(q.w-p.w)*ratio};
}
function spatial(p,l,temp=15){
 const x=p.x-l.x,y=p.y-l.y,z=p.z-l.z;
 const distance=Math.max(1,Math.hypot(x,y,z));
 const approach=-((p.u-l.u)*x+(p.v-l.v)*y+(p.w-l.w)*z)/distance;
 const c=331.3+.606*limit(temp,-30,50);
 return {distance,pan:limit(x/Math.max(8,Math.hypot(x,z)),-.9,.9),
  doppler:limit(c/(c-limit(approach,-100,100)),.78,1.33),
  attenuation:limit(13/(13+distance),.008,1),
  airCut:limit(14500/(1+distance*.025),550,14500)};
}
function parameters(input){
 const p=input.p||{},q=input.q||p,l=listener(p,q,input.follow,input.mode);
 const rho=limit(val(input.rho,1.225),.38,1.5),temp=val(input.temp,15);
 const thrusts=[Math.max(0,val(p.left)),Math.max(0,val(p.right))];
 // Initial airborne frame predates the recorded per-fan fields.
 if(!input.docked&&p.left==null&&p.right==null&&val(p.fy)>0)thrusts.fill(Math.max(0,p.fy*500));
 const main=spatial(point(p),l,temp),roll=val(p.roll);
 const fans=thrusts.map((t,j)=>{
   const sign=j===0?-1:1,pos={...point(p),x:val(p.x)+sign*1.45*Math.cos(roll),y:val(p.y)+sign*1.45*Math.sin(roll)-.43};
   const s=spatial(pos,l,temp);
   // Fixed reference for assumed fan acoustics; not a measured motor RPM.
   const fraction=limit(t/25500,0,1.6),load=limit(Math.sqrt(fraction*1.225/rho),0,1.45);
   const running=input.docked?0:limit(fraction/.055,0,1);
   const frequency=(78+154*load)*(1+sign*.013)*s.doppler;
   return {...s,fraction,frequency,tonal:running*.24*load*s.attenuation,
    broad:running*.24*Math.pow(load,1.45)*s.attenuation,
    cutoff:limit((650+3450*load)*s.doppler,400,s.airCut),
    motor:running*.043*load*s.attenuation};
 });
 const speed=Math.hypot(val(p.u)-val(input.wind),val(p.v),val(p.w)-val(input.cross));
 const airflow=limit(speed/62,0,1.5);
 const turbulence=limit(Math.abs(val(input.wind)-val(p.u))*.016+val(p.jet)*.012,0,1);
 const load=limit(val(p.tension)/34000,0,1.5);
 return {fans,main,air:input.docked?0:limit(.015+airflow*.18+turbulence*.04,0,.25)*Math.sqrt(rho/1.225)*main.attenuation,
   windCut:limit(450+airflow*3200,400,main.airCut),strain:input.docked?0:load*.10*main.attenuation,
   net:limit(val(p.net),0,1),failed:!!p.failed,clutch:limit(val(p.clutch),0,1),guide:!!p.guide,
   crashed:!!p.crashed,impactSpeed:val(p.impactSpeed),caught:!!input.caught,load,kw:val(p.kw),docked:!!input.docked};
}
// One independent seeded broadband texture; no call to simulation Math.random.
function noiseBuffer(ctx){
 const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.7),ctx.sampleRate),d=b.getChannelData(0);
 let seed=0x2afef351;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=(seed/4294967296*2-1)*.77;}
 // Make the seam continuous without a ticking loop.
 const n=Math.min(256,d.length/2|0);for(let i=0;i<n;i++){d[i]*=i/n;d[d.length-1-i]*=i/n;}
 return b;
}
function gain(ctx,v=0){const n=ctx.createGain();n.gain.value=v;return n}
function filter(ctx,type,f,q=.7){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
function followParam(ctx,p,v,t=.075){if(!Number.isFinite(v))return;p.setTargetAtTime(v,ctx.currentTime,t)}
function stereo(ctx){return ctx.createStereoPanner?ctx.createStereoPanner():gain(ctx,1)}
function setPan(ctx,n,v){if(n.pan)followParam(ctx,n.pan,v,.07)}
function createGraph(ctx){
 const bus=gain(ctx,1),gate=gain(ctx,0),master=gain(ctx,.32),compressor=ctx.createDynamicsCompressor();
 compressor.threshold.value=-14;compressor.knee.value=12;compressor.ratio.value=8;compressor.attack.value=.003;compressor.release.value=.19;
 bus.connect(gate).connect(master).connect(compressor).connect(ctx.destination);
 const noise=noiseBuffer(ctx);
 function loopNoise(){const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;n.start();return n}
 function fan(index){
  const g=gain(ctx),out=stereo(ctx),tonal=gain(ctx),low=filter(ctx,'lowpass',6000),broad=gain(ctx),band=filter(ctx,'bandpass',900,.45),motor=gain(ctx);
  let harmonics=[1,2,3,4,6].map((h,i)=>{
   const o=ctx.createOscillator();o.type='sine';o.frequency.value=100*h;
   o.connect(gainBridge([.58,.42,.25,.11,.075][i],tonal));o.start();return {o,h};
  });
  function gainBridge(weight,target){const n=gain(ctx,weight);n.connect(target);return n}
  const m=ctx.createOscillator();m.type='sine';m.frequency.value=380;m.connect(motor);m.start();
  tonal.connect(low).connect(g);motor.connect(low);
  const n=loopNoise();n.connect(band).connect(broad).connect(g);g.connect(out).connect(bus);
  g.gain.value=1;
  return {harmonics,m,tonal,low,broad,band,motor,out};
 }
 const fans=[fan(0),fan(1)];
 const air=loopNoise(),windBand=filter(ctx,'lowpass',1000,.45),windHigh=filter(ctx,'highpass',65,.55),airGain=gain(ctx),airPan=stereo(ctx);
 air.connect(windHigh).connect(windBand).connect(airGain).connect(airPan).connect(bus);
 const strapNoise=loopNoise(),strapBand=filter(ctx,'bandpass',185,.9),strapGain=gain(ctx);
 strapNoise.connect(strapBand).connect(strapGain).connect(airPan);
 return {ctx,bus,gate,master,compressor,noise,fans,windBand,airGain,airPan,strapBand,strapGain};
}
function setGraph(g,m,level,active){
 const c=g.ctx;followParam(c,g.master.gain,limit(level,0,1)*.72,.06);followParam(c,g.gate.gain,active?1:0,.045);
 if(!active||!m)return;
 m.fans.forEach((x,i)=>{
   const f=g.fans[i];
   f.harmonics.forEach(({o,h})=>followParam(c,o.frequency,x.frequency*h,.085));
   followParam(c,f.m.frequency,x.frequency*(i===0?3.38:3.55),.09);
   followParam(c,f.tonal.gain,x.tonal,.08);followParam(c,f.motor.gain,x.motor,.08);
   followParam(c,f.low.frequency,limit(x.airCut,500,15000),.11);
   followParam(c,f.band.frequency,x.cutoff,.12);followParam(c,f.broad.gain,x.broad,.09);setPan(c,f.out,x.pan);
 });
 followParam(c,g.windBand.frequency,m.windCut,.1);followParam(c,g.airGain.gain,m.air,.1);
 followParam(c,g.strapGain.gain,m.strain,.09);setPan(c,g.airPan,m.main.pan);
}
function pulse(g,kind,m){
 const c=g.ctx,t=c.currentTime,profiles={
  deploy:[.17,1100,180,.26],catch:[.24,450,90,.28],fault:[.28,580,90,.2],clutch:[.19,1000,240,.16],rail:[.13,850,120,.18],impact:[.72,1250,65,.45]
 };
 const cfg=profiles[kind];if(!cfg)return;const [duration,hz,end,amount]=cfg;
 const n=c.createBufferSource();n.buffer=g.noise;
 const f=filter(c,'bandpass',hz,.8),v=gain(c),pan=stereo(c);
 n.connect(f).connect(v).connect(pan).connect(g.bus);setPan(c,pan,m.main.pan);
 const a=amount*m.main.attenuation*(kind==='impact'?limit(m.impactSpeed/22,.22,1.35):1);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(a,t+.014);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
 f.frequency.exponentialRampToValueAtTime(end,t+duration);n.start(t,.4,duration+.025);n.onended=()=>{n.disconnect();f.disconnect();v.disconnect();pan.disconnect()};
}
function events(prev,m){
 const out=[];if(!prev)return out;
 if(!m.docked&&prev.net<.08&&m.net>=.08)out.push('deploy');
 if(!prev.caught&&m.caught)out.push('catch');
 if(!prev.crashed&&m.crashed)out.push('impact'); else if(!prev.failed&&m.failed)out.push('fault');
 if(prev.clutch<.8&&m.clutch>=.8)out.push('clutch');
 if(prev.guide&&!m.guide)out.push('rail');
 return out;
}
let g=null,enabled=false,last=null,lastRun=null,lastFrame=-Infinity,lastUpdate=-Infinity,mode='follow',level=.35,latest=null,eventCount=0,epoch=0,audible=false;
const get=id=>typeof document!=='undefined'?document.getElementById(id):null;
function refreshUI(message){
 for(const id of ['flightSound','flightSound3d']){
  const b=get(id);if(b){const t=enabled?'Sound on':'Sound off';if(b.textContent!==t)b.textContent=t;if(b.getAttribute('aria-pressed')!==String(enabled))b.setAttribute('aria-pressed',String(enabled))}
 }
 const label=get('flightAudioState'),t=message||(enabled?'Listening to selected flight':'Muted · select Sound on');if(label&&label.textContent!==t)label.textContent=t;
}
function silence(){
 if(g&&audible){setGraph(g,null,level,false);audible=false;}last=null;lastRun=null;lastFrame=-Infinity;lastUpdate=-Infinity;if(enabled)refreshUI("Paused / waiting for flight");
}
async function toggle(){
 const token=++epoch;
 if(enabled){enabled=false;silence();refreshUI();return}
 try{
  if(!g){
    const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio)throw Error('Web Audio unavailable');
    g=createGraph(new Audio());
  }
  await g.ctx.resume();
  if(token!==epoch)return;
  enabled=true;silence();refreshUI();
 }catch(e){enabled=false;refreshUI('Audio unavailable');console.warn('Flight audio:',e.message)}
}
function update(input){
 if(!enabled||!g)return;
 if(!input.playing||input.hidden||!input.p||typeof document!=='undefined'&&document.hidden){silence();return}
 const now=g.ctx.currentTime;
 if(now-lastUpdate<.035&&input.run===lastRun&&input.frame>=lastFrame)return;
 try{
   const m=parameters({...input,mode});const continuous=input.run===lastRun&&input.frame>=lastFrame&&input.frame-lastFrame<=140;
   if(continuous)for(const e of events(last,m)){pulse(g,e,m);eventCount++}
   latest=m;last=m;lastRun=input.run;lastFrame=input.frame;lastUpdate=now;
   setGraph(g,m,level,true);audible=true;
   refreshUI(m.docked?'Standby · propulsion off':m.crashed?'Collision impact':m.failed?'Drive fault · actual fan load':m.caught?'Net loaded · braking / hover':'Twin fans · live thrust and airflow');
 }catch(e){silence();refreshUI('Audio unavailable');console.warn('Flight audio:',e.message)}
}
function bind(){
 for(const id of ['flightSound','flightSound3d']){const b=get(id);if(b)b.addEventListener('click',()=>void toggle())}
 const v=get('flightVolume'),s=get('flightListener');
 if(v)v.addEventListener('input',()=>{level=limit(Number(v.value)/100,0,1);if(g)followParam(g.ctx,g.master.gain,level*.72,.06);const o=get('flightVolumeValue');if(o)o.value=v.value+'%'});
 if(s)s.addEventListener('change',()=>{mode=s.value;last=null;lastRun=null;lastUpdate=-Infinity});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 root.addEventListener('pagehide',silence);
 refreshUI();
}
const api={parameters,listener,spatial,events,noiseBuffer,createGraph,setGraph,update,silence,toggle,
 status:()=>({enabled,context:g?.ctx.state??'not created',mode,level,eventCount,latest})};
root.SkyfallSound=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof document!=='undefined')bind();
})(typeof window!=='undefined'?window:globalThis);
