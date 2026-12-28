// Same local coordinates in the studio, flight integrator and replay.
function podLayout(d){
 const x=d.length/2-d.r,z=d.span/2-d.r
 if(d.reference)return [[-1.45,0],[1.45,0]]
 if(d.f.shape==='twin')return [[0,z],[0,-z]]
 if(d.f.shape!=='ring')return (d.f.shape==='corners'?[-x,x]:[-x,0,x]).flatMap(u=>[[u,-z],[u,z]])
 return Array.from({length:d.n},(_,j)=>{
   const a=j*2*Math.PI/d.n+(d.n===3?Math.PI/2:0)
   return [x*Math.cos(a),z*Math.sin(a)]
 })
}

// Rz(-roll) Rx(pitch). Both positive tilts point the lift vector
// toward the positive corresponding horizontal world axis.
function podRotation(roll=0,pitch=0){
 const a=Math.cos(roll),b=Math.sin(roll),c=Math.cos(pitch),s=Math.sin(pitch)
 return (x,y,z)=>[a*x+b*(c*y-s*z),a*(c*y-s*z)-b*x,s*y+c*z]
}

function podStep(e,cmd,o,rho,i,failAt){
 const d=o.design,layout=d.layout,n=d.n
 const lost=i>=failAt?(o.faultPod??0):-1
 if(!e.motors){
   e.motors=Array(n).fill((e.left+e.right)/n)
   e.pitch=e.pitchRate=0
 }
 const demand=Math.hypot(cmd.horizontal,cmd.vertical,cmd.depth)
 const cap=o.thrust*1000/n*clamp(rho/1.225,.6,1.04)*clamp(e.battery/.3,0,1)
 const slew=2.79*dt
 const angle=Math.atan2(cmd.horizontal,cmd.vertical)-e.roll
 const lateral=Math.atan2(cmd.depth,Math.hypot(cmd.vertical,cmd.horizontal))-e.pitch
 e.a=clamp(e.a+clamp(angle-e.a,-slew,slew),-1.57,1.57)
 e.b=clamp(e.b+clamp(lateral-e.b,-slew,slew),-1.4,1.4)
 // Estimate inertias from a uniformly distributed frame and the actual pod arms.
 const ix=o.mass*d.ix,iz=o.mass*d.iz
 const mx=iz*(12*e.roll+4.8*e.rate),mz=ix*(12*e.pitch+4.8*e.pitchRate)
 const target=Array(n).fill(Math.min(cap,demand/(n-(lost>=0?1:0))))
 if(lost>=0)target[lost]=0
 // Bounded least squares over collective and two first moments. A failed
 // triframe cannot balance while maintaining positive lift on both survivors.
 if(lost>=0||Math.abs(mx)+Math.abs(mz)>.001){
   const weight=4/Math.max(d.length,d.span)**2
   for(let k=0;k<10;k++){
     let sum=-demand,x=-mx,z=-mz
     for(let j=0;j<n;j++){
       sum+=target[j];x+=target[j]*layout[j][0];z+=target[j]*layout[j][1]
     }
     for(let j=0;j<n;j++)if(j!==lost){
       target[j]=clamp(target[j]-.8/n*(sum+weight*(layout[j][0]*x+layout[j][1]*z)),0,cap)
     }
   }
 }
 const spool=1-Math.exp(-dt/.12),area=d.area/n
 const motors=target.map((v,j)=>j===lost?0:e.motors[j]+spool*(v-e.motors[j]))
 const watts=motors.map(f=>f*Math.sqrt(f/(2*rho*area))/d.eff)
 const need=watts.reduce((a,b)=>a+b,0)+4800
 const supply=Math.min(1,e.battery*3.6e6/(need*dt),d.peak*1000/need)
 const scale=supply**(2/3)
 let total=0,x=0,z=0,left=0
 for(let j=0;j<n;j++){
   const f=motors[j]*=scale
   watts[j]*=supply
   total+=f;x+=layout[j][0]*f;z+=layout[j][1]*f
   // Compatibility only for V8's stereo sound and legacy readouts.
   left+=f*clamp(.5-layout[j][0]/d.length,0,1)
 }
 e.motors=motors
 e.battery=Math.max(0,e.battery-need*supply*dt/3.6e6)
 const axial=Math.cos(e.a)*Math.cos(e.b)
 e.rate+=dt*(-x*axial/iz-.8*e.rate)
 e.pitchRate+=dt*(-z*axial/ix-.8*e.pitchRate)
 e.roll+=dt*e.rate;e.pitch+=dt*e.pitchRate
 const rotate=podRotation(e.roll,e.pitch)
 const [nx,ny,nz]=rotate(Math.sin(e.a)*Math.cos(e.b),axial,Math.sin(e.b))
 const offsets=layout.map(([u,v])=>rotate(u,.02,v))
 const drop=Math.max(0,...offsets.map(v=>-v[1]))+d.r*Math.hypot(Math.sin(e.roll),Math.cos(e.roll)*Math.sin(e.pitch))
 return {motors,watts,offsets,drop,total,left,right:total-left,roll:e.roll,pitch:e.pitch,
   nx,ny,nz,failed:lost>=0,failedPod:lost,clutch:0,battery:e.battery,kw:need*supply/1000}
}

function podWash(p,q,rho,gain){
 const d=vehicle.design,area=d.area/d.n
 let speed=0
 for(let j=0;j<d.n;j++){
   if(!p.motors[j])continue
   const v=p.offsets[j],x=q.x-p.x-v[0],y=q.y-p.y-v[1],z=q.z-p.z-v[2]
   const t=-(x*p.nx+y*p.ny+z*p.nz)
   if(t< -7||t>55)continue
   const r=d.r+.135*Math.abs(t),r2=Math.max(0,x*x+y*y+z*z-t*t)
   speed+=Math.sqrt(2*p.motors[j]/(rho*area))*d.r/r*Math.exp(-r2/(r*r))*(t<0?.32*Math.exp(t/1.7):1)
 }
 return [-p.nx*speed*gain,-p.ny*speed*gain,-p.nz*speed*gain]
}
