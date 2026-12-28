// Optional supervisory check. Only navigation and track history are used.
function protectedPilot(inner,weights,mass,kn){
 let start,deadline,divert=0,last
 const samples=[]
 return packet=>{
   const cmd=inner(packet)
   const {nav:n,clock:t,radar:r,system:sys,latch,weather}=packet
   if(sys.failed||latch.closed)return cmd
   if(!divert&&r&&sys.disagreement<3&&last!==r){
     last=r
     if(start===undefined){
       start=t
       const gap=r.y-n.y-.7-r.span/2
       deadline=t+Math.max(3,Math.sqrt(Math.max(0,Math.min(gap,.215*r.y)))*weights[0])
     }
     samples.push(r)
     if(samples.length>18)samples.shift()
     const prev=samples[0],delta=r.stamp-prev.stamp
     if(delta>.48&&t-start>2.5&&r.v< -16&&r.y>n.y+4&&!cmd.aborted){
       // Forecast capture height and a braking reserve above the pedestrian zone.
       const speed=-(prev.v+r.v)/2
       const k=Math.max(.0015,Math.min(.012,(9.80665+(r.v-prev.v)/delta)/(speed*speed)))
       let v=r.v,y=r.y
       for(let s=r.stamp;s<deadline;s+=.1){
         const h=Math.min(.1,deadline-s),acc=k*v*v-9.80665
         y+=v*h+.5*acc*h*h;v+=acc*h
       }
       const decel=Math.max(2,Math.min(13,(weights[6]-1)*9.8,kn*920/(mass+120)-9.81))
       if(y<39+v*v/(2*decel)-.27*v&&Math.abs(n.x-r.x)>8){
         divert=n.z+(n.z>r.z?9:-9)
       }
     }
   }
   if(!divert)return cmd
   const drag=.5*weather.rho*1.55*Math.hypot(n.u-weather.wind,n.v,n.w)
   const ax=Math.max(-13,Math.min(13,-2*n.u))
   const ay=Math.max(-7,Math.min(12,-2*n.v))
   const az=Math.max(-7,Math.min(7,2*(divert-n.z)-2.6*n.w))
   return {...cmd,aborted:'Street reserve',deploy:false,horizontal:mass*ax+drag*(n.u-weather.wind),vertical:mass*(9.80665+ay)+drag*n.v,depth:mass*az+drag*(n.w-weather.cross)}
 }
}
