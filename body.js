// Reduced translating segments about a rotated capture pose. SI units.
const regions7=['Head','Neck','Spine','Torso','Left arm','Right arm','Left leg','Right leg']
function captureBody(person,q,p){
 const fractions=[.07,.02,.12,.37,.05,.05,.16,.16]
 const links=[[0,1,1600,42],[1,3,2300,60],[2,3,5500,190],[4,3,1250,48],[5,3,1250,48],[6,2,2400,88],[7,2,2400,88]]
 const supports=[.055,.015,.14,.43,.04,.04,.14,.14]
 const nodes=fractions.map((f,k)=>{
   const off=[.41,.3,-.06,.16,.02,.02,-.29,-.29][k]*person.height
   return {m:f*person.mass,d:[0,0,0],v:[q.u+off*q.spin*Math.cos(q.tilt),q.v-off*q.spin*Math.sin(q.tilt),q.w],force:[0,0,0],peak:0}
 })
 const anchor=[q.x-p.x,q.y-p.y,q.z-p.z]
 let elapsed=0,strap=false,rebound=0,maxLink=0
 function step(car,air,rho){
   const h=dt/4
   let fx=0,fy=0,fz=0,stroke=0
   if(elapsed>=.095)strap=true
   for(let k=0;k<nodes.length;k++){
     const n=nodes[k],f=supports[k]
     for(let a=0;a<3;a++){
       const speed=n.v[a]-(a===0?car.u:a===1?car.v:car.w)
       const d=n.d[a]
       let push=-vehicle.stiffness*d-vehicle.damping*speed
       if(a===1){
         if(!strap)push=Math.max(0,push)
         if(d<-.28)push+=32000*(-d-.28)
         if(strap&&d>.055)push-=6000*(d-.055)
       }else if(!strap)push*=.34
       push*=f
       n.force[a]=push
       if(!a)fx+=push;else if(a===1)fy+=push;else fz+=push
     }
     stroke=Math.max(stroke,Math.hypot(...n.d))
   }
   for(const [a,b,k,c] of links){
     let force2=0
     for(let j=0;j<3;j++){
       const force=k*(nodes[b].d[j]-nodes[a].d[j])+c*(nodes[b].v[j]-nodes[a].v[j])
       force2+=force*force;nodes[a].force[j]+=force;nodes[b].force[j]-=force
     }
     maxLink=Math.max(maxLink,Math.sqrt(force2))
   }
   const com=[0,0,0],velocity=[0,0,0],sum=[0,0,0]
   for(const n of nodes){
     const drag=-.5*rho*.35*person.size/person.mass*Math.hypot(n.v[0]-air[0],n.v[1]-air[1],n.v[2]-air[2])
     let a2=0
     for(let j=0;j<3;j++){
       const a=n.force[j]/n.m+drag*(n.v[j]-air[j])
       sum[j]+=a*n.m/person.mass;a2+=a*a
       n.v[j]+=(a-(j===1?G:0))*h
       n.d[j]+=(n.v[j]-(j===0?car.u:j===1?car.v:car.w))*h
       com[j]+=n.d[j]*n.m/person.mass;velocity[j]+=n.v[j]*n.m/person.mass
     }
     n.peak=Math.max(n.peak,Math.sqrt(a2)/G)
   }
   elapsed+=h
   rebound=Math.max(rebound,velocity[1]-car.v)
   return {fx,fy,fz,stroke,strap,rebound,maxLink,sum,passenger:{x:car.x+anchor[0]+com[0],y:car.y+anchor[1]+com[1],z:car.z+anchor[2]+com[2],u:velocity[0],v:velocity[1],w:velocity[2]}}
 }
 return {nodes,step}
}
