// Specialized rooftop guidance. The bay controller and tall-roof pilot are unchanged.
const longPursuit=pursuit
const shortStart=[.63,4.6,5.2,1.15,1.9,8,.86,5,.14,3.2,.85,.68,1.2,14]
pursuit=function(inner,weights,mass){
 const original=longPursuit(inner,weights,mass)
 let selected
 return packet=>{
   if(!selected){
     const altitude=Math.round(packet.nav.y-3.2)
     const params=weights.short??(typeof roofModels!=='undefined'&&roofModels[altitude]?.genes)
     selected=params?shortPursuit(inner,weights,mass,params):original
   }
   return selected(packet)
 }
}
function shortPursuit(inner,weights,mass,params){
 const [pulse,lift,offset,kp,kd,brake,lag,passSpeed,merge,tracking,closing,slope,margin]=params
 let start,last,stage=0,escape,locked=false,prev,unsafeTrack=false
 let targetAccel=-2
 return packet=>{
   const cmd=inner(packet)
   const {nav:n,clock:t,radar:r,system,weather:{rho,wind,cross}}=packet
   if(packet.latch.closed||system.failed||cmd.aborted)return cmd
   start??=t
   if(r&&system.disagreement<3){
     last=r
     prev??=r
     if(r.stamp-prev.stamp>.21){
       targetAccel=Math.max(-9.8,Math.min(1,(r.v-prev.v)/(r.stamp-prev.stamp)))
       prev=r
     }
   }
   const elapsed=t-start
   if(elapsed<pulse)return {...cmd,horizontal:mass*23,vertical:mass*lift,depth:0,deploy:false}
   if(!last)return cmd
   const age=t-last.stamp
   const x=last.x+last.u*age-n.x,z=last.z+last.w*age-n.z
   const gap=last.y+last.v*age+.5*targetAccel*age*age-n.y-.7-last.span/2
   const diff=last.v+targetAccel*age-n.v
   const descent=Math.max(0,-n.v)
   const limit=Math.max(1,Math.min(11,(weights[6]-1)*9.8))
   if(!stage&&gap>-.5)stage=1
   const reserve=stage?24+.35*descent+descent*descent/(2*limit):47+.75*descent+descent*descent/(2*limit)
   // The camera watches one known edge. Reject distant radar associations
   // and leave room to stop before the lip when returning toward the tower.
   if((t<2&&Math.abs(last.x)>12)||(n.u< -1&&n.x<5.4-.5*n.u+n.u*n.u/16))unsafeTrack=true
   if(unsafeTrack||n.y<reserve)escape??=n.z+(z>=0?-9:9)
   const approach=stage||diff>3&&gap+diff*merge>0&&gap> -3
   let ax=approach?4*x+3.4*(last.u-n.u):kp*(x+offset)+kd*(last.u-n.u)
   let az=3*z+3*(last.w-n.w)
   let ay=-9.81
   const brakePoint=(diff*diff-passSpeed*passSpeed)/(2*brake)+diff*lag
   if(diff>passSpeed&&gap+brakePoint>0)locked=true
   if(locked||stage){
     const desired=gap<0?Math.sqrt(passSpeed*passSpeed-2*brake*gap):Math.max(-closing,passSpeed-gap*margin)
     if(stage&&diff<.6)stage=2
     ay=targetAccel+(stage===2?tracking*(diff+Math.min(5,closing+slope*gap)):brake+tracking*(diff-desired))
     ay=Math.min(12,ay)
   }
   // Start matching the descent before reaching the original abort surface.
   // The speed envelope slopes down as altitude decreases.
   if(!stage&&descent>22){
     const headroom=n.y-reserve
     const follow=descent/(.75+descent/limit)
     if(headroom<params[13]+12)ay=Math.max(ay,Math.min(13,follow+(params[13]-headroom)*1.2))
   }
   if(escape!==undefined){
     ax=-1.5*n.u;ay=Math.min(14,-2*n.v);az=Math.max(-6,Math.min(6,2*(escape-n.z)-2.6*n.w))
   }
   const d=.5*rho*1.62*Math.hypot(n.u-wind,n.v,n.w-cross)
   const horizontal=mass*ax+d*(n.u-wind),vertical=Math.max(0,mass*(9.80665+ay)+d*n.v)
   const delta=Math.abs(Math.atan2(horizontal,vertical)-system.tilt)
   const throttle=escape!==undefined?1:delta>.22?.001:1
   return {...cmd,horizontal:horizontal*throttle,vertical:vertical*throttle,depth:throttle*(mass*az+d*(n.w-cross)),deploy:escape===undefined&&elapsed>1,aborted:unsafeTrack?'Approach unsafe':escape!==undefined?'Brake reserve':''}
 }
}

// Powered rooftop departure, followed by the trained outboard merge.
function poweredPursuit(inner,genes,mass){
 let start,cleared,departed=false
 // Evolve the pulse length and attitude with the live timing and flare genes.
 const duration=clamp(1.18+.42*(genes[0]-.65),1.08,1.27)
 const pitch=clamp(1.02+.22*(genes[8]-2),.90,1.18)
 // Brake earlier and settle onto the cradle sooner to leave room for hover.
 const approach=trainedRail[300].genes.slice()
 approach[2]=.69
 approach[9]=.85
 const intercept=railControl(inner,genes,mass,approach)
 return packet=>{
   const {nav:n,clock:t,system}=packet
   start??=t
   const elapsed=t-start
   if(n.x>2.65)cleared??=elapsed
   const launch=cleared===undefined
   const diving=!launch&&elapsed-cleared<duration&&n.y>95+n.v*n.v/18
   if(!launch&&!diving||system.failed)departed=true
   const cmd=intercept({...packet,system:{...system,departure:!departed}})
   // Finish clearing the platform before handing a bad track to the abort controller.
   if(launch&&!system.failed&&!departed)return {...cmd,aborted:'',horizontal:23*mass,vertical:4.6*mass,depth:0,deploy:false}
   if(cmd.aborted)departed=true
   // Ignore the position of a rejected target. Stop in the clear corridor.
   if(cmd.aborted==='Association'&&!system.failed){
     const horizontal=mass*clamp(-2*n.u,-14,14)
     const vertical=mass*clamp(G-2*n.v,0,22)
     const throttle=Math.abs(Math.atan2(horizontal,vertical)-system.tilt)>.22?.001:1
     return {...cmd,horizontal:horizontal*throttle,vertical:vertical*throttle,depth:-mass*n.w,deploy:false}
   }
   if(departed)return cmd
   return {...cmd,horizontal:-16*mass,vertical:-20*mass,depth:0,dive:pitch,deploy:false}
 }
}
