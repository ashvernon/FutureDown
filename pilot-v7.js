// Flight software. Only calibrated vehicle constants, policy weights and sensor messages cross this interface.
function pilot(weights,dryMass,ratedKN=51){
 const [timing,kx,vx,ky,vy,closing,brake,ramp,flare]=weights
 const gravity=9.80665
 let estimate=.005,aim,deadline,prevSample,first,contact,loadError=0
 const history=[]
 function predict(obs,wind,seconds){
   let {x,y,u,v}=obs
   while(seconds>1e-6&&y>0){
     const step=Math.min(seconds,.1),rel=u-wind
     const k=estimate*Math.hypot(rel,v)
     const a=-k*rel,b=-gravity-k*v
     x+=(u+a*step/2)*step;y+=(v+b*step/2)*step
     u+=a*step;v+=b*step;seconds-=step
   }
   return {x,y,u,v,remaining:seconds}
 }
 let lost=0,aborted='',charge=0
 return function control({clock,nav,weather,radar,latch,imu,lidar,system}){
   let {x,y,u,v}=nav
   let az=-2*(nav.w||0),deploy=false,anticipation=0
   if(system){
     if(radar&&system.disagreement>3&&prevSample)radar=undefined
     if(radar)lost=0;else lost+=1/60
     if(!latch.closed&&!aborted){
       if(system.failed||system.battery<.18)aborted='Propulsion'
       else if(lost>.75&&first)aborted='Track lost'
       else if(system.risk>(weights[10]??.79)&&v< -3)aborted='Public risk'
     }
   }
   const {wind,rho}=weather
   let ax=0,ay=0
   if(latch.closed){
     if(contact===undefined)contact=clock
     const since=clock-contact
     // Ramp into the braking load. Altimeter and speed determine the stopping margin.
     const required=v<0?v*v/(2*Math.max(2,y-3+v*.15)):0
     const budget=Math.min(2.35,Math.max(brake-1,required/gravity*1.08))
     const ease=Math.min(1,(since+.02)/ramp)
     ay=Math.min(-v*flare,budget*gravity*(.18+.82*ease))
     ax=-u*2.8
     if(v< -2)ay-=Math.max(0,latch.force/1000-2.3)*1.3
     loadError=Math.min(2,Math.max(-1,loadError+.05*(ay+gravity-imu.vertical)))
     ay+=loadError
   }else if(radar){
     if(!first)first=radar
     if(radar!==prevSample){
       prevSample=radar
       history.push(radar)
       if(history.length>12)history.shift()
       const old=history[0],span=radar.stamp-old.stamp
       if(span>.3&&radar.v< -9){
         const vertical=(old.v+radar.v)/2
         const drag=(radar.v-old.v)/span+gravity
         const k=drag/(-vertical*Math.hypot(vertical,radar.u-wind))
         estimate+=.24*(Math.max(.0015,Math.min(.012,k))-estimate)
       }
       if(deadline===undefined||radar.stamp-first.stamp<3.4){
         const horizon=radar.y>550?65:20
         const eta=radar.stamp+horizon-predict(radar,wind,horizon).remaining
         const planned=first.stamp+(eta-first.stamp)*timing
         deadline=deadline===undefined?planned:.8*deadline+.2*planned
       }
       aim=predict(radar,wind,Math.max(.32+clock-radar.stamp,deadline-radar.stamp))
     }
     const t=Math.max(.32,deadline-clock)
     if(system){
       const s=Math.max(.35,t+clock-radar.stamp)
       az=6*(radar.z-nav.z+(radar.w-nav.w)*s)/(s*s)+2*(nav.w-radar.w)/s
       deploy=t<(weights[9]??2.2)||Math.hypot(radar.x-x,radar.y-y)<24
     }
     ax=kx*(aim.x-x-u*t)/(t*t)+vx*(u-aim.u)/t
     ay=ky*(aim.y-.7-radar.span/2+.12-y-v*t)/(t*t)+vy*(v-aim.v-closing)/t
   }else{
     ax=-u*2;ay=-v*2
   }
   // Keep a stopping reserve for actuator latency. Positive u travels right.
   let avoiding=false
   for(const side of [-1,1]){
     const gap=side<0?lidar.left:lidar.right
     if(gap===null)continue
     const closing=Math.max(0,side*u)
     const reserve=2.5+.25*closing+closing**2/26
     if(gap<reserve){
       const away=Math.min(21,4*(reserve-gap)+closing)
       if(side*ax> -away){ax=-side*away;avoiding=true}
     }
   }
   if(aborted){
     ax=-2*u;ay=-2.7*v;az=-2*nav.w;deploy=false
   }
   if(system){
     if(system.risk>.18){
       az+=system.heading*system.risk*10
       if(v< -3)ay=Math.max(ay,system.risk*14)
       avoiding=true
     }
     // Predict where the requested jet will cross the measured track 0.35 s ahead.
     if(radar&&!latch.closed&&!aborted){
       const up=Math.max(0,ay+gravity)
       const norm=Math.hypot(ax,up,az)||1e-9
       const nx=ax/norm,ny=up/norm,nz=az/norm
       // Estimate equal disk loading at the commanded attitude, using rated
       // motor power, measured air density and the indicated charge reserve.
       const area=2.32,watts=(3.8e6-4800)/2
       const supply=(.74*watts*Math.sqrt(2*rho*area))**(2/3)
       const ceiling=ratedKN*500*Math.max(.6,Math.min(1.04,rho/1.225))*Math.min(1,system.battery/.3)
       const perMotor=Math.min(dryMass*norm/2,ceiling,supply)
       const ahead=.35+Math.max(0,clock-radar.stamp)
       for(const side of [-1,1]){
         const dx=radar.x-x+radar.u*ahead-u*.35-side*1.45,dy=radar.y-y+radar.v*ahead-v*.35+.43,dz=radar.z-nav.z+radar.w*ahead-nav.w*.35
         const d=-dx*nx-dy*ny-dz*nz
         if(d< -7||d>55)continue
         const radius=.86+.135*Math.abs(d)
         const jet=Math.sqrt(2*perMotor/(rho*area))*.86/radius*Math.exp(-Math.max(0,dx*dx+dy*dy+dz*dz-d*d)/(radius*radius))
         anticipation+=jet*(d<0?.32*Math.exp(d/1.7):1)
         if(d<0)continue
         const correction=Math.min(7,jet*.28)*(weights[11]??1)
         az+=(dz>0?1:-1)*correction
         ay-=correction*.45
       }
     }
     charge=system.failed?0:1
   }
   const drag=.5*rho*1.55*Math.hypot(u-wind,v,nav.w||0)
   return {horizontal:dryMass*ax+drag*(u-wind),vertical:Math.max(0,dryMass*(gravity+ay)+drag*v),depth:dryMass*az+drag*((nav.w||0)-(weather.cross||0)),avoiding,aborted,deploy:deploy&&!!charge,anticipation}
 }
}
