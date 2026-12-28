// The rooftop station sits on a raised rack above the existing release platform.
const launchPad=o=>o.roof?{x:o.rail?10:-3.5,y:o.height+3.2}:station(o)
function pursuit(inner,weights,mass){
 let start,mode='launch',last,braking=false,side
 return packet=>{
   const {nav:n,clock:t,latch,system,weather:{rho,wind,cross}}=packet
   const cmd=inner(packet)
   start??=t
   if(latch.closed||system.failed)return cmd
   if(cmd.aborted&&!braking)return cmd
   if(packet.radar&&system.disagreement<=3)last=packet.radar
   const age=last?t-last.stamp:0,elapsed=t-start
   if(!last&&elapsed>.25)return cmd
   const q=last||{x:0,y:n.y-5,u:1,v:-6,z:0,w:0,span:1.6}
   const gap=q.y+age*q.v-n.y-.7-q.span/2
   const diff=q.v-n.v
   const drag=.5*rho*1.62*Math.hypot(n.u-wind,n.v,n.w-cross)
   let ax,ay,az
   if(mode==='launch'&&n.x>-.5)mode='pursuit'
   if(mode==='launch'){
     ax=19;ay=elapsed<.38?-1:-4
     az=0
   }else{
     const offset=q.x+q.u*age-n.x
     // Overtake outboard, then brake into the track from below.
     if(mode==='pursuit'&&gap>-.5)mode='match'
     if(mode==='match'&&gap>2&&diff<4)mode='capture'
     const out=mode==='pursuit'?6:0
     ax=mode==='pursuit'?Math.max(-17,Math.min(9,.82*(offset+out)+1.95*(q.u-n.u))):Math.max(-15,Math.min(15,3.5*offset+3.2*(q.u-n.u)))
     az=3*(q.z+q.w*age-n.z)+3*(q.w-n.w)
     if(mode==='pursuit'){
       ay=-9.81
       if(diff>5&&gap> -(diff*diff/18+diff*.85))ay=Math.min(13,Math.max(0,8+2*(diff-Math.sqrt(Math.max(0,-gap*16)))))
     }else if(mode==='match'){
       ay=Math.min(12,2.35*diff-1.5)
     }else{
       ay=Math.min(10,3*(diff+Math.min(6,.65+gap*.68))-1.4)
     }
     const limit=Math.max(1,Math.min(11,(weights[6]-1)*9.8))
     const descent=Math.max(0,-n.v)
     const reserve=mode==='pursuit'?47+.75*descent+descent*descent/(2*limit):24+.35*descent+descent*descent/(2*limit)
     if(n.y<reserve)braking=true
     if(braking){
       side??=n.z+(q.z>=n.z?-9:9)
       ay=Math.min(14,-2*n.v);ax=-1.5*n.u;az=Math.max(-6,Math.min(6,2*(side-n.z)-2.6*n.w))
     }
   }
   const horizontal=mass*ax+drag*(n.u-wind),vertical=Math.max(0,mass*(9.80665+ay)+drag*n.v)
   const delta=Math.abs(Math.atan2(horizontal,vertical)-system.tilt)
   const throttle=mode==='launch'||braking?1:delta>.22?.001:1
   return {...cmd,horizontal:horizontal*throttle,vertical:vertical*throttle,depth:throttle*(mass*az+drag*(n.w-cross)),deploy:!braking&&elapsed>1,aborted:braking?'Brake reserve':''}
 }
}
