(()=>{'use strict';const N=SkyNav,$=id=>document.getElementById(id),d=$('density'),seed=$('seed'),grid=$('scores'),log=$('log');let policy={...N.base},g=0,run,elapsed=0,playing=true,stamp=performance.now(),training=false,serial=0,lastFrame=-1;
const trainSeeds=Array.from({length:24},(_,i)=>411+i*19),validation=[876,987,1451,2233,3147,5759,88,99,1509,2391,9431,8687];
const R=v=>Math.round(v*10)/10, row=(name,a)=>'<tr><td>'+name+'</td><td>'+a.rescued+'/'+a.total+'</td><td>'+a.crashes+'/'+a.total+'</td><td>'+a.score.toFixed(1)+'</td></tr>';
function savePolicy(){try{localStorage.setItem('skyfall-nav-v1-'+d.value,JSON.stringify({policy,g}))}catch{}} function loadPolicy(){policy={...N.base};g=0;log.textContent='';try{const a=JSON.parse(localStorage.getItem('skyfall-nav-v1-'+d.value)||'null');if(a&&Number.isInteger(a.g)&&a.g>=0&&Object.keys(N.base).every(k=>Number.isFinite(a.policy[k]))){policy=a.policy;g=a.g;log.textContent='Restored generation '+g;}}catch{}} function panels(){const level=d.value;grid.innerHTML=row('Initial · training',N.evaluate(N.base,trainSeeds,level))+row('Current · training',N.evaluate(policy,trainSeeds,level))+row('Initial · unseen',N.evaluate(N.base,validation,level))+row('Current · unseen',N.evaluate(policy,validation,level));$('gen').textContent='· '+g+' generations'}
function newRun(random){if(random)seed.value=crypto.getRandomValues(new Uint32Array(1))[0];const s=Number(seed.value)>>>0;seed.value=s;run=N.sim(N.world(s,d.value),policy,true);serial++;elapsed=0;lastFrame=-1;playing=true;stamp=performance.now();$('timeline').max=run.time+(run.crash?2:0);$('timeline').value=0;$('play').textContent='Pause';$('status').textContent='Scenario '+s;SkyfallSound.silence()}
const fmt=v=>Number.isFinite(v)?v.toFixed(1):'—';
function drawPassenger(ctx,x,y){
 ctx.save();ctx.translate(x,y);
 ctx.lineCap='round';
 for(const [color,width] of [['#122a3b',5],['#ffb649',3]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;
   ctx.beginPath();ctx.moveTo(-4,-1);ctx.lineTo(1,1);ctx.lineTo(5,-1);ctx.lineTo(8,1);ctx.stroke();
 }
 ctx.fillStyle='#ffe1ab';ctx.strokeStyle='#122a3b';ctx.lineWidth=1;
 ctx.beginPath();ctx.arc(-6,-2,3,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
}
function plot(c,f,top,after){const ctx=c.getContext('2d'),W=c.width,H=c.height,p=f.p,q=f.q,minX=-62,maxX=62;
 const map=(x,y,z)=>[45+(x-minX)/(maxX-minX)*(W-90),H-30-(top?(z+62)/124:y/225)*(H-65)];const X=(v)=>map(v.x,v.y,v.z);
 ctx.fillStyle='#0d1925';ctx.fillRect(0,0,W,H);const grd=ctx.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#172c40');grd.addColorStop(1,'#0b1721');ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
 ctx.lineWidth=1;ctx.strokeStyle='#2d4557';ctx.font='10px Consolas';ctx.fillStyle='#86a2b6';
 for(let i=-60;i<=60;i+=20){const a=map(i,0,-62);ctx.beginPath();ctx.moveTo(a[0],35);ctx.lineTo(a[0],H-30);ctx.stroke();ctx.fillText(i,a[0]+3,H-13)}
 for(let i=top?-60:0;i<=(top?60:220);i+=20){const b=map(0,top?0:i,top?i:0);ctx.beginPath();ctx.moveTo(45,b[1]);ctx.lineTo(W-45,b[1]);ctx.stroke();ctx.fillText(i+'m',7,b[1]+3)}
 const circle=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()};
 function trail(key,color){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=1.7;for(let i=0;i<run.flight.length&&run.flight[i].t<=f.t;i+=3){const a=X(run.flight[i][key]);i?ctx.lineTo(...a):ctx.moveTo(...a)}ctx.stroke()}
 trail('p','#72f7c5b5');trail('q','#ffc66f8c');
 for(const o of f.traffic){const [x,y]=X(o);if(x<27||x>W-27||y<32||y>H-30)continue;const col=N.colors[o.type],a=top?Math.atan2(-o.w,o.u):(o.u<0?Math.PI:0);ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.globalAlpha=top?.88:.65;ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-6,-5);ctx.lineTo(-12,-3);ctx.lineTo(-12,3);ctx.lineTo(-6,5);ctx.closePath();ctx.fill();ctx.fillStyle='#254052';ctx.fillRect(-5,-3,9,6);ctx.restore();ctx.font='10px Consolas';ctx.fillStyle=col;ctx.fillText(o.id,x+11,y-7);if(top){ctx.fillStyle='#8da6b8';ctx.fillText(Math.round(o.y)+'m',x+11,y+5)}}
 const [px,py]=X(p),[qx,qy]=X(q);
 if(!f.crash||after<.11){ctx.save();ctx.translate(px,py);ctx.rotate(top?-p.yaw:-p.roll*.25||0);ctx.fillStyle='#83fada';ctx.shadowColor='#70fac6';ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(8,-7);ctx.lineTo(-11,-7);ctx.lineTo(-15,0);ctx.lineTo(-11,7);ctx.lineTo(8,7);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#25495b';ctx.fillRect(-6,-4,12,8);ctx.fillStyle='#c4f5fd';ctx.fillRect(-12,-9,23,3);ctx.fillRect(-12,6,23,3);
 if(p.net>.02){ctx.strokeStyle='#ffdc9d';ctx.lineWidth=1.5;const a=top?0:-11*p.net;ctx.strokeRect(-12*p.net,a-5,24*p.net,10);for(let k=-8;k<=8;k+=4){ctx.beginPath();ctx.moveTo(k*p.net,a-5);ctx.lineTo(k*p.net,a+5);ctx.stroke()}if(f.caught)drawPassenger(ctx,0,a)}ctx.restore()}
 if(!f.caught){circle(qx,qy,3.5,'#ffc66f');ctx.strokeStyle='#ffc66f';ctx.beginPath();ctx.moveTo(qx-4,qy-2);ctx.lineTo(qx+4,qy+2);ctx.moveTo(qx,qy);ctx.lineTo(qx,qy+8);ctx.stroke()}
 if(f.crash){const a=Math.max(0,after),r=Math.min(38,8+f.crash.speed*.45),rng=N.rng(run.seed+9);ctx.globalAlpha=Math.max(.2,1-a/2);for(let i=0;i<27;i++){const a0=rng()*Math.PI*2,speed=8+rng()*r*2,dx=Math.cos(a0)*speed*a,dy=Math.sin(a0)*speed*a+(top?0:18*a*a);ctx.fillStyle=i%4===0?'#fff0a2':i%3===0?'#cf795c':'#667783';ctx.fillRect(px+dx,py+dy,2+rng()*4,2+rng()*3)}if(f.crash.speed>8&&f.crash.type!=='Unsafe contact'){const fire=ctx.createRadialGradient(px,py,1,px,py,r*(.4+a*.7));fire.addColorStop(0,'#ffef9c');fire.addColorStop(.3,'#ffaf578a');fire.addColorStop(1,'#ff5b2900');ctx.fillStyle=fire;ctx.fillRect(px-r*2,py-r*2,r*4,r*4);}ctx.globalAlpha=1;ctx.fillStyle='#ff9880';ctx.font='bold 13px system-ui';ctx.fillText('IMPACT · '+f.crash.type,Math.max(50,Math.min(W-180,px+18)),Math.max(55,py-20))}
 if(f.crash&&after>.10){const a=Math.min(2,Math.max(0,after)),sev=Math.min(1,f.crash.speed/25),x=px+Math.max(-28,Math.min(28,p.u*a*.35)),y=py+(top?-p.w*a*.32:Math.min(65,-p.v*a*.18+13*a*a));ctx.save();ctx.translate(x,y);ctx.rotate((top?-p.yaw:0)+a*(1.1+sev));ctx.fillStyle='#4d6471';ctx.strokeStyle='#a2c6ce';ctx.beginPath();ctx.moveTo(-15,-6);ctx.lineTo(5,-7);ctx.lineTo(12,1);ctx.lineTo(2,7);ctx.lineTo(-12,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#1f313b';ctx.fillRect(-7,-3,10,5);ctx.restore();if(sev>.35&&f.crash.type!=='Unsafe contact'){for(let i=0;i<6;i++){let sy=py-(i*4+9)*a;ctx.globalAlpha=.19*(1-i/7);circle(x+i*3*a,sy,5+i*2+7*a,'#b0b5b4')}ctx.globalAlpha=1}} const label=(s,x,y,col)=>{ctx.font='bold 11px system-ui';ctx.fillStyle=col;ctx.fillText(s,Math.max(48,Math.min(W-110,x)),Math.max(55,y))};
 if(!f.crash)label(p.avoiding?'RESCUE · AVOIDING':'RESCUE',px+15,py-10,'#83fada');if(!f.caught)label('PERSON',qx+7,qy-8,'#ffc66f');
}
function perspective(f,after){
 const c=$('perspective'),ctx=c.getContext('2d'),W=c.width,H=c.height,p=f.p,focusY=Math.max(35,Math.min(195,p.y)),scale=4.9,cos=.82,sin=.57;
 const P=(x,y,z)=>[W*.5+(x*cos-z*sin)*scale,H*.60-(y-focusY)*scale+(x*sin+z*cos)*scale*.32];
 const path=(v,col,edge)=>{ctx.beginPath();v.forEach((a,i)=>{const b=P(...a);i?ctx.lineTo(...b):ctx.moveTo(...b)});ctx.closePath();ctx.fillStyle=col;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.stroke()}};
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#233b52');sky.addColorStop(.55,'#476174');sky.addColorStop(1,'#15283b');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // City outside the bounded arena. Walls correspond to the simulated +/-58 m boundary.
 function tower(x,z,w,d,h){path([[x,0,z],[x+w,0,z],[x+w,h,z],[x,h,z]],'#1b2f41','#375466');path([[x+w,0,z],[x+w,0,z+d],[x+w,h,z+d],[x+w,h,z]],'#132838','#3a5060');path([[x,h,z],[x+w,h,z],[x+w,h,z+d],[x,h,z+d]],'#344c5d','#5f7a89');for(let y=12;y<h-8;y+=12){for(let j=6;j<w-3;j+=9){let a=P(x+j,y,z-.02);ctx.fillStyle=(Math.round(y+j)%4===0?'#dabb83':'#7799a5');ctx.globalAlpha=.45;ctx.fillRect(a[0],a[1],4,7);ctx.globalAlpha=1}}}
 tower(-88,-55,30,42,228);tower(-87,5,30,40,207);tower(59,-70,26,47,215);tower(-38,-88,52,30,190);tower(23,-87,35,29,232);
 path([[-58,0,-58],[58,0,-58],[58,0,58],[-58,0,58]],'#263741','#69828d');
 const lines=Array.from({length:12},(_,i)=>-55+i*10);ctx.strokeStyle='#58717d88';for(const i of lines){ctx.beginPath();ctx.moveTo(...P(i,0,-58));ctx.lineTo(...P(i,0,58));ctx.stroke();ctx.beginPath();ctx.moveTo(...P(-58,0,i));ctx.lineTo(...P(58,0,i));ctx.stroke()}
 const drawCraft=(a,colour,isRescue)=>{const [x,y]=P(a.x,a.y,a.z),theta=isRescue?a.yaw:Math.atan2(a.w,a.u),dir=P(a.x+Math.cos(theta),a.y,a.z+Math.sin(theta));
 // Yaw changes the horizontal heading. Keep the roof and exhaust aligned with world up/down.
 const forward=(dir[0]-x)/scale,depth=(dir[1]-y)/scale;
 const length=isRescue?30:Math.max(20,a.rad*11);ctx.save();ctx.translate(x,y);ctx.transform((forward<0?-1:1)*(.68+.32*Math.abs(forward)),depth,0,1,0,0);ctx.scale(length/40,length/40);
 const poly=(points,c,e)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();if(e){ctx.strokeStyle=e;ctx.stroke()}};
 for(const x of [-12,12]){const grad=ctx.createLinearGradient(0,4,0,20);grad.addColorStop(0,'#99e9ff88');grad.addColorStop(1,'#7ac4f000');poly([[x-5,3],[x+5,3],[x+8,20],[x-8,20]],grad);ctx.fillStyle='#122a3b';ctx.beginPath();ctx.ellipse(x,5,7,4,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#9ce9ff';ctx.fillRect(x-4,5,8,2)}
 poly([[-20,0],[-15,-6],[-9,-9],[9,-9],[15,-6],[20,0],[13,5],[-16,5]],colour,'#a6c7d1');poly([[-10,-6],[-6,-9],[7,-9],[12,-6],[8,-4],[-8,-4]],'#203c50');ctx.fillStyle='#ff8f7e';ctx.fillRect(-19,0,3,2);ctx.fillStyle='#fff2bb';ctx.fillRect(16,-1,3,2);if(isRescue&&a.net>.02){ctx.strokeStyle='#ffe9b4';ctx.strokeRect(-13*a.net,-16*a.net,26*a.net,11*a.net);for(let k=-10;k<12;k+=4){ctx.beginPath();ctx.moveTo(k*a.net,-16*a.net);ctx.lineTo(k*a.net,-5*a.net);ctx.stroke()}if(f.caught)drawPassenger(ctx,0,-11)}
 ctx.restore();if(isRescue){ctx.font='bold 12px system-ui';ctx.fillStyle='#b9ffdb';ctx.fillText(a.avoiding?'RESCUE / AVOIDING':'RESCUE',x+18,y-12)}};
 const arr=f.traffic.filter(o=>Math.abs(o.x)<60&&Math.abs(o.z)<60).map(o=>({o,main:false}));if(!f.crash||after<.1)arr.push({o:p,main:true});arr.sort((a,b)=>a.o.x*sin+a.o.z*cos-b.o.x*sin-b.o.z*cos);for(const {o,main} of arr)drawCraft(o,main?'#79ebc9':N.colors[o.type],main);
 if(!f.caught){const q=P(f.q.x,f.q.y,f.q.z);ctx.fillStyle='#ffd188';ctx.beginPath();ctx.ellipse(q[0],q[1],3.5,6,.2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffeac6';ctx.font='11px system-ui';ctx.fillText('PERSON',q[0]+8,q[1]-8)}
 if(f.crash){const [x,y]=P(p.x,p.y,p.z),a=Math.min(2,Math.max(0,after)),s=Math.min(1,f.crash.speed/25),r=N.rng(run.seed+13);for(let i=0;i<35;i++){const angle=r()*Math.PI*2,k=5+r()*35*s,dx=Math.cos(angle)*k*a,dy=Math.sin(angle)*k*a+16*a*a;ctx.fillStyle=i%4===0?'#ffdb90':'#607785';ctx.fillRect(x+dx,y+dy,2+r()*6,2+r()*3)}ctx.save();ctx.translate(x+p.u*a*.8,y-p.v*a*.45+8*a*a);ctx.rotate(a*2);ctx.fillStyle='#395363';ctx.strokeStyle='#9ba8ae';ctx.beginPath();ctx.moveTo(-18,-6);ctx.lineTo(2,-8);ctx.lineTo(14,2);ctx.lineTo(4,7);ctx.lineTo(-13,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();if(s>.32){for(let i=0;i<7;i++){ctx.globalAlpha=.12*(1-i/8);ctx.fillStyle='#a0a9af';ctx.beginPath();ctx.arc(x+i*4*a,y-i*7*a,10+i*2+a*9,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}ctx.fillStyle='#ffb5a0';ctx.font='bold 17px system-ui';ctx.fillText('IMPACT · '+f.crash.type,x+24,y-22)}
 ctx.fillStyle='#b3d0df';ctx.font='11px Consolas';ctx.fillText('FOLLOW CAMERA · ELEVATION '+Math.round(focusY)+' m',19,H-17);
} function frame(now,first){const delta=first?0:Math.min(.1,(now-stamp)/1000);stamp=now;if(run){const end=run.time+(run.crash?2:0);if(playing){elapsed=Math.min(end,elapsed+delta*Number($('rate').value));if(elapsed>=end){playing=false;$('play').textContent='Replay'}}
 const k=Math.min(run.flight.length-1,Math.floor(elapsed/.05+1e-5)),f=run.flight[k]||run.flight[0],p=f.p;
 perspective(f,elapsed-run.time);plot($('side'),f,false,elapsed-run.time);plot($('top'),f,true,elapsed-run.time);
 $('timeline').value=elapsed;$('clock').textContent=elapsed.toFixed(1)+' s';$('alt').textContent=fmt(p.y);$('velocity').textContent=Math.round(Math.hypot(p.u,p.v,p.w)*3.6);$('heading').textContent=Math.round((p.yaw*180/Math.PI+360)%360)+'°';$('net').textContent=p.net===1?'Net open':p.net>0?'Deploying '+Math.round(p.net*100)+'%':'Net stowed';
 const near=Math.min(...f.traffic.map(o=>Math.hypot(o.x-p.x,o.y-p.y,o.z-p.z)-o.rad-2.6));$('clearance').textContent=fmt(near);$('avoid').textContent=p.avoiding?'Avoiding conflict':'Surface clearance';$('outcome').textContent=f.crash?'Impact':f.caught?'Captured':elapsed>=run.time?run.result:p.avoiding?'Avoiding':'Intercept';$('outcome').className=f.crash?'red':f.caught?'green':'';
 $('detail').textContent=f.crash?f.crash.type+' · '+fmt(f.crash.speed)+' m/s':elapsed>=run.time?'Flight ended':f.caught?'Stabilising':'Free-direction flight';
 SkyfallSound.update({p:{...p,failed:!!f.crash,crashed:!!f.crash,impactSpeed:f.crash?.speed},q:f.q,run:serial,frame:k,playing,follow:'car',caught:f.caught,docked:false,rho:1.2});lastFrame=k;
 }}
$('legend').innerHTML='<span style="color:#83fada">● Rescue craft</span><span style="color:#ffc66f">● Person</span>'+N.types.map((v,i)=>'<span style="color:'+N.colors[i]+'">● '+v+'</span>').join('');
$('new').onclick=()=>newRun(true);$('run').onclick=()=>newRun(false);d.onchange=()=>{loadPolicy();panels();newRun(false)};$('play').onclick=()=>{if(elapsed>=Number($('timeline').max)){elapsed=0;serial++}playing=!playing;$('play').textContent=playing?'Pause':'Play';if(!playing)SkyfallSound.silence()};$('timeline').oninput=()=>{elapsed=Number($('timeline').value);playing=false;$('play').textContent='Play';SkyfallSound.silence()};
$('learn').onclick=async()=>{if(training)return;training=true;const b=$('learn');b.disabled=true;d.disabled=true;$('reset').disabled=true;playing=false;SkyfallSound.silence();$('play').textContent='Play';for(let i=0;i<5;i++){await new Promise(r=>setTimeout(r,20));const a=N.train(policy,trainSeeds,d.value,g);policy=a.policy;g++;log.insertAdjacentHTML('afterbegin','<div>G'+g+' · fitness '+a.score.toFixed(1)+' · rescued '+a.rescued+'/'+a.total+' · crashes '+a.crashes+'</div>');$('status').textContent='Training '+(i+1)+'/5';}savePolicy();panels();training=false;b.disabled=false;d.disabled=false;$('reset').disabled=false;newRun(false);$('status').textContent='Training complete · generation '+g};
$('reset').onclick=()=>{policy={...N.base};g=0;log.textContent='';savePolicy();panels();newRun(false)};
// Switch projections without changing the replay clock or the policy.
const views=document.querySelectorAll('[data-camera]')
for(const button of views) button.onclick=()=>{
 const selected=button.dataset.camera
 for(const control of views)control.setAttribute('aria-pressed',String(control===button))
 for(const id of ['perspective','side','top'])$(id).parentElement.hidden=selected!=='all'&&id!==selected
 const monitor=document.querySelector('.navMonitor')
 monitor.dataset.camera=selected
 monitor.querySelector('.projections').hidden=selected==='perspective'
}
loadPolicy();panels();newRun(true);SkyfallView.run(frame);
})();
