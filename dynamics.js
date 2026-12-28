// Metres, seconds, newtons. x across the street, y up, z along the facade.
const speed3=p=>Math.hypot(p.u,p.v,p.w||0)
function move3(p,a,b,c,h=dt){
 return {x:p.x+h*(p.u+a*h/2),y:p.y+h*(p.v+b*h/2),z:p.z+h*(p.w+c*h/2),u:p.u+a*h,v:p.v+b*h,w:p.w+c*h}
}
function canyon(p,t,o,wind){
 const edge=Math.min(p.x+18,o.dock?station(o).x+6.4-p.x:1e3)
 const wake=Math.exp(-Math.max(0,edge)/24),s=o.urban??1
 const eddy=Math.sin(.15*p.x+.12*p.z+.043*p.y+2.4*t)+.4*Math.cos(4.7*t-.2*p.z)
 const v=wind(p.y,t),speed=Math.abs(v)
 return [v*(1+s*(.18-.25*wake)),s*(o.gust*.37*eddy-speed*.44*wake),s*(.22*v+.52*o.gust*eddy)]
}
// Quasi-steady pair of expanding jets. Above each disk a weaker inflow draws air toward it.
function downwash(car,q,rho,gain=1){
 if(car?.motors)return podWash(car,q,rho,gain)
 const out=[0,0,0]
 if(!car||!gain)return out
 for(let sign of [-1,1]){
   const thrust=sign<0?car.left:car.right
   if(!thrust)continue
   const pitch=car.dive||0
   const x=q.x-car.x-sign*1.45*Math.cos(pitch)+.43*Math.sin(pitch)
   const y=q.y-car.y+.43*Math.cos(pitch)+sign*1.45*Math.sin(pitch),z=q.z-car.z
   const d=-(x*car.nx+y*car.ny+z*car.nz)
   if(d< -7||d>55)continue
   const r2=Math.max(0,x*x+y*y+z*z-d*d),disk=.86,radius=disk+.135*Math.abs(d)
   const jet=Math.sqrt(2*thrust/(rho*2.32))*disk/radius*Math.exp(-r2/(radius*radius))*gain
   const velocity=jet*(d<0?.32*Math.exp(d/1.7):1)
   out[0]-=car.nx*velocity;out[1]-=car.ny*velocity;out[2]-=car.nz*velocity
 }
 return out
}
function fallStep(q,car,i,o,person,wind,density){
 const t=i*dt,air=canyon(q,t,o,wind),rho=density(q.y)
 const jet=downwash(car,q,rho,o.wash??1)
 const u=q.u-air[0]-jet[0],v=q.v-air[1]-jet[1],w=q.w-air[2]-jet[2]
 const k=-.5*rho*person.dragArea(t)*(1+.13*Math.sin(q.tilt)**2)/person.mass*Math.hypot(u,v,w)
 const n=move3(q,k*u,k*v-G,k*w)
 const torque=.035*(air[2]+jet[0])+.28*Math.sin(t*2.2+person.id)
 n.spin=q.spin+dt*(torque-.08*q.spin);n.tilt=q.tilt+dt*n.spin
 n.yaw=q.yaw+dt*(.22*q.spin+.035*air[2]);n.jet=Math.hypot(...jet)
 return n
}
function engineStep(e,cmd,p,o,rho,i,failAt){
 if(o.design)return podStep(e,cmd,o,rho,i,failAt)
 const failed=i>=failAt
 // Experimental variable-pitch fans reverse through zero. The attitude servo
 // pitches the hull independently, with gimbal travel measured in its frame.
 const reverse=cmd.vertical<0&&cmd.dive>0&&!failed
 const sign=reverse?-1:1
 const dive=e.dive=clamp(cmd.dive||0,(e.dive||0)-1.7*dt,(e.dive||0)+1.7*dt)
 const angle=Math.atan2(sign*cmd.horizontal,sign*cmd.vertical)-e.roll-dive
 const lateral=Math.atan2(sign*cmd.depth,Math.hypot(cmd.vertical,cmd.horizontal))
 const slew=2.79*dt
 e.a=clamp(e.a+clamp(angle-e.a,-slew,slew),-1.57,1.57)
 e.b=clamp(e.b+clamp(lateral-e.b,-slew,slew),-1.4,1.4)
 const total=Math.hypot(cmd.horizontal,cmd.vertical,cmd.depth)
 const ceiling=o.thrust*500*clamp(rho/1.225,.6,1.04)*clamp(e.battery/.3,0,1)
 const trim=o.mass*(12*e.roll+3.6*e.rate)
 const spool=1-Math.exp(-dt/.12)
 // Optional clutch connects the remaining motor to both variable-pitch fans.
 const coupled=failed&&o.drive
 const clutch=coupled?clamp(((i-failAt)*dt-.18)/.2,0,1):0
 if(coupled){
   const demand=Math.min(total,ceiling*.94)
   const balance=clamp(trim,-.35*demand,.35*demand)
   e.left+=((demand/2+balance)*clutch-e.left)*spool
   e.right+=((demand/2-balance)*clutch-e.right)*spool
 }else{
 e.left+=(sign*clamp(total/2+sign*trim,0,ceiling)-e.left)*spool
 e.right+=(sign*clamp(total/2-sign*trim,0,failed?0:ceiling)-e.right)*spool
 }
 const power=f=>Math.abs(f)*Math.sqrt(Math.abs(f)/(2*rho*2.32))/.74
 const watts=(power(e.left)+power(e.right))/(coupled?.9:1)+4800
 const supply=Math.min(1,e.battery*3.6e6/(watts*dt),(coupled?1.9e6:3.8e6)/watts)
 e.left*=supply**(2/3);e.right*=supply**(2/3)
 e.battery=Math.max(0,e.battery-watts*supply*dt/3.6e6)
 e.rate+=dt*((e.right-e.left)*1.45*Math.cos(e.a)/(2.2*o.mass)-.8*e.rate)
 e.roll+=dt*e.rate
 const direction=e.left+e.right<0?-1:1
 const nx=direction*Math.sin(e.a+e.roll+dive)*Math.cos(e.b),ny=direction*Math.cos(e.a+e.roll+dive)*Math.cos(e.b),nz=direction*Math.sin(e.b)
 return {dive,left:Math.abs(e.left),right:Math.abs(e.right),roll:e.roll,nx,ny,nz,failed,clutch,battery:e.battery,kw:watts*supply/1000}
}
// Moving occupancy volumes shared with the street renderer. Along-street offsets separate lanes.
function streetObjects(t,centre){
 const wrap=v=>((v+100)%1480+1480)%1480-100
 const list=[]
 for(let j=0;j<14;j++){
   const dir=j%3?-1:1,s=dir*(14+j%6)
   list.push({kind:'Pedestrian',x:centre+((((j*193+s*t)%1280+1280)%1280)-640)*.075,z:-3.2+(j%4)*.34,u:s*.075,r:.32,h:1.8})
 }
 for(let j=0;j<9;j++){
   const far=j<5,s=far?109:-132,u=far?j*296+85:(j-5)*370+256
   list.push({kind:'Traffic',x:centre+(wrap(u+s*t)-640)*.075,z:far?-1.45:1.65,u:s*.075,r:j===1?5:2.35,h:j===1?2.8:1.6})
 }
 return list
}
function hazards(o,h){
 const items=[{kind:'Balcony',x:-15,z:0,y:h*.46,r:3,d:6,b:.6},{kind:'Balcony',x:-15,z:0,y:h*.75,r:3,d:6,b:.6},
 {kind:'Power line',x:Math.min(42,h*.125),z:0,y:12,r:.08,d:15,b:.08}]
 if(o.dock)items.push({kind:'Balcony',x:station(o).x+4,z:0,y:(o.bayHeight??h*.88)*.27,r:2.4,d:5,b:.6})
 return items
}
function proximity(p,items,traffic,noise){
 let hit='',risk=0,heading=0,closest=Infinity,threat='',washRisk=0
 const h=.7+2.4*Math.abs(Math.sin(p.dive||0))+1.9*Math.abs(Math.sin(p.roll||0))
 function visit(item,moving){
   const dx=item.x-p.x,dy=(moving?item.h/2:item.y)-p.y,dz=item.z-p.z
   const rx=vehicle.length/2+item.r,ry=h+(moving?item.h/2:item.b),rz=(vehicle.design?.span??3.1)/2+(moving?(item.kind==='Traffic'?1:.32):item.d)
   const gap=Math.hypot(Math.max(0,Math.abs(dx)-rx),Math.max(0,Math.abs(dy)-ry),Math.max(0,Math.abs(dz)-rz))
   if(!gap)hit=item.kind+' strike'
   closest=Math.min(closest,gap)
   if(gap>90)return
   const horizon=clamp(dy/Math.min(-.5,p.v),0,1.6)
   const away=Math.hypot(Math.max(0,Math.abs(dx+((item.u||0)-p.u)*horizon)-rx),Math.max(0,Math.abs(dz-p.w*horizon)-rz))
   const alert=clamp(1-(away+Math.max(0,Math.abs(dy-p.v*horizon)-ry)*.2)/7+noise*.025,0,1)
   if(alert>risk){risk=alert;heading=dz>=0?-1:1;threat=item.kind}
   if(item.kind==='Pedestrian'&&p.y<35){
     const jet=downwash(p,{x:item.x,y:1.5,z:item.z},1.2,p.washGain)
     washRisk=Math.max(washRisk,Math.hypot(...jet))
   }
 }
 for(const a of items)visit(a,false)
 if(p.y<95)for(const a of traffic)visit(a,true)
 return {hit,risk,heading,closest,threat,washRisk}
}
