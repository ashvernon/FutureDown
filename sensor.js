// Scene generation, optical acquisition and radar handoff.
const preRoll=180
const bay=(h,roof=.88*h)=>({x:.36*h,y:Math.min(.61*h,roof-10)})
const station=o=>({...bay(o.height,o.bayHeight),y:Math.min((o.bayFraction??.61)*o.height,(o.bayHeight??.88*o.height)-10)})
const labels=['Person','Bird','Leaf','Shadow']
const gullSpec={mass:.50,length:.49,span:1.11}
const leafSpec={area:.010,length:.155,width:.117,mass:.010*53.97/1000}
function watch(path,h,empty=false,person,wind,density,origin,airborne=false,filter=null,settings={}){
 const phase=rand(0,6.28)
 function gull(i){
   let t=i/60,f=phase+t*24,stroke=Math.max(0,Math.min(1,.35+1.6*Math.sin(t*1.9+phase)))
   const wing=stroke*Math.sin(f),bend=stroke*Math.sin(f-.84)
   return {x:h*.215-i*Math.min(.156,h*.00063)+2*Math.sin(t*.7),y:h*.77+3*Math.sin(t*.91+phase)+.045*wing,transverse:-1.8+Math.sin(t*2),
     wing,bend,bank:.29*Math.sin(t*1.15+phase),height:.34+.16*Math.abs(wing),width:gullSpec.span-.25*Math.abs(wing),contrast:.74,depth:.88}
 }
 const leaves=new Map()
 let lx=h*.095,ly=h*.9-3,lu=wind(ly,-3),lv=-1
 for(let i=-preRoll-12;i<path.length;i++){
   const t=i/60,theta=phase+t*5.2+.65*Math.sin(t*3.1),roll=Math.sin(t*6+phase)
   leaves.set(i,{x:lx,y:ly,theta,roll,transverse:3+.5*Math.sin(t),height:leafSpec.length,width:leafSpec.width*(.25+.75*Math.abs(roll))})
   for(let k=0;k<4;k++){
     const u=lu-wind(ly,t+k/240)
     const area=leafSpec.area*(.24+.76*Math.abs(roll))
     const drag=.5*density(ly)*1.1*area*Math.hypot(u,lv)/leafSpec.mass
     lu-=drag*u/240;lv-=(9.80665+drag*lv)/240
     lx+=lu/240;ly+=lv/240
   }
 }
 const tracks=[
   {sprite:'bird',at:gull},
   {sprite:'leaf',at:i=>leaves.get(i)},
   {sprite:'shadow',at:i=>({...gull(i),x:-3,y:h-6-i*.043,transverse:-6+Math.sin(i*.02),height:.8,width:1.67})}
 ]
 if(!empty)tracks.push({sprite:'human',at:i=>i<0?settings.roof?{...path[0],x:-.18,y:h+person.extent,height:person.extent*2}:null:{...path[i],height:person.extent*2}})
 let launch=Infinity,lock=Infinity,frames=[],selected
 const optics=cameraOptics(origin,h),captures=new Map()
 const light=settings.light??1,cover=settings.occlusion??0
 function process(rgb){
   if(light<1)for(let j=0;j<rgb.length;j++){
     if(rgb!==reference&&rgb[j]===optics.bg[j]){rgb[j]=reference[j];continue}
     const c=rgb[j],noise=(j*37%9)-4
     const channel=x=>Math.max(0,Math.round((x*light+noise)/4)*4)
     rgb[j]=colour(channel(c&255),channel(c>>8&255),channel(c>>16&255))
   }
   if(cover)for(let y=0;y<filmH;y++)rgb.fill(0xff524233,y*filmW+84,y*filmW+Math.floor(120+16*cover))
 }
 const reference=optics.bg.slice();process(reference)
 const detect=pixelTracker(reference)
 const first=airborne?0:-preRoll
 for(let i=first;i<path.length;i++){
   let visible=[]
   for(let t of tracks){
     let p=t.at(i)
     if(!p||p.y<0||p.x< -30)continue
     visible.push({...p,sprite:t.sprite})
   }
   frames[i+preRoll]=visible
   if(i%6===0&&i<=lock){
     const rgb=optics.expose(visible,person,i)
     process(rgb)
     if(filter)filter(rgb,optics.bg)
     const boxes=detect(rgb)
     captures.set(i,boxes)
     const winner=boxes.find(b=>b.count>=3)
     if(winner){
       lock=i;launch=i+12
       // Associate the winning pixel centroid to the nearest projected radar return.
       let best=12
       for(let t of tracks){
         const v=t.at(i)
         if(!v)continue
         const projected=optics.project(v,i)
         const d=Math.hypot(projected.x-winner.x,projected.y-winner.y)
         if(d<best){best=d;selected=t}
       }
     }
   }
   if(airborne&&(i>=lock||i>=90))break
 }
 // Radar measurements are sampled later from each flight's disturbed trajectory.
 const radar=[]
 function imageAt(i){
   const k=Math.max(first,Math.min(lock,Math.floor(Math.min(path.length-1,i)/6)*6))
   const rgb=optics.expose(frames[k+preRoll],person,k)
   process(rgb)
   if(filter)filter(rgb,optics.bg)
   return {rgb,boxes:captures.get(k)||[],k}
 }
 return {frames,launch,lock,radar,imageAt,echo(i,q){
   if(!selected||i<lock)return
   const b=selected.sprite==='human'?q:selected.at(i)
   if(!b)return
   return {x:b.x,y:b.y,z:b.z??b.transverse??0,u:b.u??0,v:b.v??0,w:b.w??0,span:b===q?2*person.extent:b.height}
 }}
}

// Sensor transducers are part of the simulator, outside the controller.
function instruments(p,i,wind,density,sample,noise,facades){
 const n=noise[i%noise.length],b=noise[(i+113)%noise.length]
 const range=(distance,top)=>distance>120||p.y>top+Math.max(6,-p.v*1.5)?null:
   Math.max(0,Math.round((distance+.06*b)*20)/20)
 return {clock:i/60,radar:sample,
   lidar:{left:range(p.x-facades.left,facades.height),
     right:range(facades.right-p.x,facades.bayHeight)},
   nav:{x:p.x+.018*n,y:p.y+.018*b,u:p.u+.024*b,v:p.v+.024*n},
   weather:{wind:wind(p.y,i/60)+.28*n,rho:density(p.y)+.005*b},
   latch:{closed:!!p.latched,force:Math.max(0,Math.round((p.tension||0)+5*b))},
   imu:{vertical:(p.vertical??9.80665)+.025*n}}
}
