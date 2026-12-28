// SI. Fixed stator, passive reaction surfaces on the vehicle. No moving sled.
const guideSpec={x:10,travel:10,rating:32000,power:520000,eff:.85,resistance:300}
const onRail=o=>o.roof&&o.rail
const firstRail=[.93,6.1,.8,4.7,1.1,1.9,4,3.35,1.9,.68,.76,2.5,.24]
function railStep(s,p,force,mass,air,rho){
 const {travel,rating,power,resistance,eff}=guideSpec
 let v=-p.v,remain=dt
 // Split the step at the guide exit. Only the constrained part receives motor work.
 while(remain>1e-10&&s.distance<travel){
   let h=Math.min(remain,dt/4)
   const f=Math.min(rating*clamp(force,0,1),power/Math.max(1,v+h*(G+rating/mass)))
   const drag=.5*rho*1.55*(v+air[1])*Math.hypot(air[0],v+air[1],air[2])
   const a=G+(f-resistance-drag)/mass
   const left=travel-s.distance
   if(h*(v+.5*h*a)>=left)h=2*left/(v+Math.sqrt(v*v+2*a*left))
   const ds=h*(v+.5*h*a)
   s.distance+=ds;s.joules+=ds*f/eff
   s.loss+=ds*(drag+resistance)
   s.peak=Math.max(s.peak,f*(v+a*h))
   v+=a*h;remain-=h
   if(s.distance>=travel-1e-9){s.distance=travel;s.exit=v}
 }
 const at={x:p.x,y:s.y-s.distance,z:p.z,u:0,v:-v,w:0}
 if(remain<=0)return at
 const k=.5*rho*1.55*Math.hypot(air[0],v+air[1],air[2])/mass
 return move3(at,k*air[0],k*(v+air[1])-G,k*air[2],remain)
}
function railControl(inner,genes,mass,g){
 if(!g){
   let control
   return packet=>{
     control??=railControl(inner,genes,mass,trainedRail[packet.nav.y<403.2?300:500].genes)
     return control(packet)
   }
 }
 const [drive,brake,lead,offset,kp,kd,kx,kv,hold,close,slope,gain,early]=g
 let last,older,acc=-6,abort='',side,stage=0,braking=false
 return packet=>{
   const cmd=inner(packet)
   const {nav:n,radar:r,system,clock:t,weather:{wind,cross,rho}}=packet
   if(packet.latch.closed)return cmd
   if(r&&system.disagreement<3&&r!==last){
     last=r;older??=r
     if(r.stamp-older.stamp>.18){
       const a=(r.v-older.v)/(r.stamp-older.stamp)
       acc=clamp(.3*acc+.7*a,-10,1);older=r
     }
     if(t<2&&Math.abs(r.x)>10)abort='Association'
   }
   // During powered departure, update the radar history before taking over the merge.
   if(system.departure&&!system.failed&&!cmd.aborted&&!abort)return cmd
   if(system.guide)return {...cmd,horizontal:0,vertical:0,depth:0,deploy:false,railForce:system.failed||abort||cmd.aborted?0:drive,hold:wind<2||system.failed||system.battery<1}
   // Do not brake into an overhead target. Open a lateral escape path first.
   if(system.failed||cmd.aborted||!last||t-last.stamp>.32){
     abort||=cmd.aborted||'Track lost'
     return stop()
   }
   if(abort)return stop()
   const age=t-last.stamp
   const dx=last.x+last.u*age-n.x,dz=last.z+last.w*age-n.z
   const gap=last.y+last.v*age+.5*acc*age*age-n.y-.7-last.span/2
   const diff=last.v+age*acc-n.v
   if(!stage&&gap>-.5)stage=1
   const descent=Math.max(0,-n.v),limit=clamp((genes[6]-1)*9.8,1,11)
   const reserve=stage?24+.35*descent+descent*descent/(2*limit):47+.75*descent+descent*descent/(2*limit)
   if(n.y<reserve||n.x<2.85+.25*Math.max(0,-n.u)+Math.min(0,n.u)**2/20){abort='Brake reserve';return stop()}
   const merge=stage||gap+early*Math.max(0,diff)>0
   // Maintain a side corridor during initial acceleration and speed matching.
   const standOff=t<3.45
   const edge=Math.max(standOff?4.15:0,4.45-n.x-dx)
   const ax=merge?kx*(dx+edge)+kv*(last.u-n.u):kp*(dx+offset)+kd*(last.u-n.u)
   const az=3*dz+3*(last.w-n.w)
   if(gap+diff*lead+(diff*diff-hold*hold)/(2*brake)>0&&diff>0)braking=true
   if(stage===1&&diff<.5)stage=2
   let ay=-9.81
   if(braking||stage){
     const target=gap<0?Math.sqrt(hold*hold-2*brake*gap):Math.max(-close,hold-gap*.95)
     ay=acc+(stage===2?gain*(diff+Math.min(5,close+slope*(gap-(standOff?1.25:0)))):brake+gain*(diff-target))
   }
   return steer(ax,Math.min(12,ay),az)
   function stop(){
     if(last&&t-last.stamp<2.5&&n.y>50+n.v*n.v/18){
       const age=t-last.stamp
       const away=n.x-last.x-age*last.u
       // With one motor keep braking while matching lateral drift during transfer.
       if(system.failed&&away<6)return steer(clamp(3*(last.u-n.u)+5-away,-3,5),12,0)
       if(!system.failed&&away<4)return steer(10,-9.8,0)
     }
     if(system.failed||cmd.aborted)return cmd
     side??=n.z+((last?.z??0)>=n.z?-9:9)
     return steer(-1.5*n.u,Math.min(14,-2*n.v),clamp(2*(side-n.z)-2.6*n.w,-6,6))
   }
   function steer(ax,ay,az){
     const drag=.5*rho*1.62*Math.hypot(n.u-wind,n.v,n.w-cross)
     const horizontal=mass*ax+drag*(n.u-wind),vertical=Math.max(0,mass*(G+ay)+drag*n.v)
     const delta=Math.abs(Math.atan2(horizontal,vertical)-system.tilt)
     const throttle=abort||delta<.25?1:.001
     return {...cmd,horizontal:throttle*horizontal,vertical:throttle*vertical,depth:throttle*(mass*az+drag*(n.w-cross)),deploy:!abort,aborted:abort}
   }
 }
}
