const dt=1/60,G=9.80665,N=16,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const rand=(a,b)=>a+Math.random()*(b-a)
const vehicle={length:4.8,height:1.4,opening:3.3,travel:.52,stiffness:12000,damping:950}
const limits={catchPeak:4,brakePeak:3.35,dose:9,stroke:vehicle.travel}
// Exact constant-input update for the vertical response oscillator, NASA/TP-2003-212641.
// The passenger support is approximated by the translating mass. No anatomical forces inferred.
function insideBed(x,z){
 const d=vehicle.design
 if(d?.f.shape==='ring')return (2*x/d.netL)**2+(2*z/d.net)**2<=1
 return Math.abs(x)<=vehicle.opening/2&&Math.abs(z)<=(d?.net??2.5)/2
}
function verticalResponse(step){
 const w=52.9,z=.224,a=z*w,b=Math.sqrt(w*w-a*a),e=Math.exp(-a*step)
 const C=e*Math.cos(b*step),S=e*Math.sin(b*step)/b
 let x=0,v=0
 return acceleration=>{
   const rest=acceleration/(w*w),d=x-rest
   x=rest+(C+a*S)*d+S*v
   v=(C-a*S)*v-w*w*S*d
   return x*w*w/G
 }
}
// CDC/NCHS Series 3 no. 50, tables 8 and 10, adults 20+, 5th–95th percentiles.
function adult(id=Math.floor(rand(1,1000000))){
 let state=id
 const sample=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const p=[5,10,15,25,50,75,85,90,95]
 function quantile(data){
   const v=5+90*sample(),k=p.findIndex(a=>a>v)
   return data[k-1]+(data[k]-data[k-1])*(v-p[k-1])/(p[k]-p[k-1])
 }
 const group=sample()<.5
 const height=quantile(group?[63.9,65,65.9,66.9,69,70.9,72.1,72.7,73.7]:[58.9,59.8,60.6,61.6,63.5,65.4,66.4,67.1,67.9])*.0254
 const bmi=quantile(group?[20.9,22.3,23.4,24.9,28.2,32.6,35.1,37.8,42.1]:[19.7,21.5,22.4,24.1,28.3,34.4,38.4,40.9,44.9])
 const mass=bmi*height*height
 const size=Math.sqrt(height*mass/(1.75*75))
 const pose=Math.floor(sample()*3),coat=sample()<.35
 const area=size*[.39,.57,.71][pose]*(coat?1.1:1)
 const phase=sample()*Math.PI*2,rate=1.2+sample()*1.3
 const motion=t=>Math.sin(phase+t*rate)
 const dragArea=t=>area*(1+.08*motion(t))
 const width=t=>height*[.32,.48,.68][pose]*(1+.07*motion(t))*(bmi/25)**.14
 const extent=height*[.50,.46,.41][pose]
 return {id,height,mass,bmi,size,pose,coat,area,motion,dragArea,width,extent,
   cradle:.7+extent,speed:.35+sample()*1.5,stance:['Arms close','Bent limbs','Arms wide'][pose]}
}
function environment(o,person=adult()){
 const {mass:payload,cradle,extent,dragArea}=person
 const density=h=>o.pressure*100/(287.05*(273.15+o.temp))*Math.pow(1-.0065*Math.max(h,0)/(273.15+o.temp),G/(287.05*.0065)-1)
 const meanWind=h=>o.wind*Math.pow(Math.max(h,5)/100,.14)
 const phase=rand(0,Math.PI*2)
 const wind=(h,t)=>meanWind(h)+o.gust*(.55*Math.sin(t*1.7+h*.015+phase)+.3*Math.sin(t*3.1+2*phase)+.15*Math.sin(t*.61-h*.04+phase))
 const town=hazards(o,o.height)
 const seedAngle=rand(-1,1)
 const start={x:0,y:o.height,z:0,u:o.release??person.speed,v:0,w:o.side??seedAngle*.8,tilt:0,spin:o.spin??seedAngle*.45,yaw:0,jet:0}
 const path=[start]
 while(path.at(-1).y>extent&&path.at(-1).x> -18&&path.length<6000)
   path.push(fallStep(path.at(-1),null,path.length-1,o,person,wind,density))
 const centre=path.at(-1).x
 const traffic=[]
 const trafficAt=i=>traffic[i]??=streetObjects((i+(o.dock?180:0))*dt,centre)
 const last=path.length-1
 const cover=o.covered?rgb=>rgb.fill(0xff080808):null
 const scan=o.dock?watch(path,o.height,o.empty,person,wind,density,launchPad(o),false,cover,o):null
 const cameras=new WeakMap()
 const noise=Float64Array.from({length:2003},()=>rand(-1,1))
 const facades={left:-18+vehicle.length/2,right:o.dock?station(o).x+6.4-vehicle.length/2:Infinity,height:o.height,bayHeight:o.bayHeight??o.height*.88}
 function fly(g,start,show=false){
   let camera=scan||cameras.get(start)
   if(!camera){
     camera=watch(path,o.height,false,person,wind,density,start,true,cover,o)
     cameras.set(start,camera)
   }
   let p={...start,u:0,v:0,z:start.z||0,w:0},track=show?[p]:null, caught=0,save=0,best=Infinity,near=Infinity,impact=0
   const primary=o.legacy?pilotV7(g,o.mass,o.thrust):pilot(g,o.mass,o.thrust,o.roof)
   const guide=o.roof&&o.rail?{distance:0,y:p.y,joules:0,exit:0,loss:0,peak:0}:null
   const powered=o.roof&&o.dive&&!guide&&!o.design
   const command=powered?poweredPursuit(primary,g,o.mass):guide?railControl(primary,g,o.mass,g.rail):o.roof?pursuit(primary,g,o.mass):o.guard?protectedPilot(primary,g,o.mass,o.thrust):primary
   let radar,passenger,body,net=0,abort='',dropouts=0,conflicts=0
   const engine={a:guide?0:o.roof?1.14:0,b:0,roll:0,rate:0,left:scan?0:o.mass*G/2,right:scan?0:o.mass*G/2,battery:o.energy??36}
   const failAt=o.failure>0?Math.round(o.failure*60):Infinity
   const pending=[]
   let peakJet=0,maxShift=0,peakPublic=0,closest=Infinity,anticipated=0,riskEvents=0,publicHit=false
   let rebound=0,maxLink=0,peakPower=0
   const ownPath=show?path.slice():null
   let catchPeak=0,brakePeak=0,dose=0,peakForce=0,stroke=0,peakRate=0,energy=0
   const loads=[],trace=[],response=verticalResponse(dt/4)
   let verticalPeak=0,lateralPeak=0,indexPeak=0,above2=0,impulse=0
   let wallHit=false,contactFailure
   let clearance=Infinity,avoidance=0
   let held=0;let stable=0,peak=0,reason='Missed',contactX=0
   const startFrame=scan?Math.max(0,scan.launch):0
   if(scan){
     p.fy=0
     if(show)while(track.length<=Math.min(last,startFrame))track.push(p)
     if(startFrame>=last)return {track,caught,save,score:0,near,impact,peak,reason:'Docked',contactX,trace,clearance,energy,ownPath,used:0,peakJet:0,maxShift:0,closest,dropouts,conflicts,peakPublic}
   }else p.fy=o.mass*G/1000
   let q=path[startFrame]
   for(let i=startFrame;i<last+480;i++){
     const prev=p,prior=q
     const air=canyon(p,i*dt,o,wind)
     const hazard=proximity(p,town,p.y<95?trafficAt(i):[],noise[i%2003])
     const error=o.interference??.12
     const n=noise[(i+201)%2003],nb=noise[(i+452)%2003]
     if(!caught&&i%3===0&&i>=camera.lock){
       const echo=camera.echo(i,q)
       const blind=q.y<p.y&&Math.abs(q.x-p.x)<1.3&&Math.abs(q.z-p.z)<1.5
       const outage=o.outage&&i*dt>=o.outage&&i*dt<o.outage+1.2
       if(!echo||blind||outage||n< -1+error*.9)dropouts++
       else{
         const spike=nb>1-error*.6?7:0
         if(spike)conflicts++
         pending[i+3]={stamp:i*dt,x:echo.x+n*.04+spike,rangeX:echo.x+nb*.23,y:echo.y+nb*.04,z:echo.z+nb*.03,u:echo.u+.05*nb,v:echo.v+.05*n,w:echo.w+.04*n,span:echo.span+.035*n}
       }
     }
     if(pending[i])radar=pending[i]
     if(radar&&i*dt-radar.stamp>.21)radar=undefined
     const packet=instruments(p,i,wind,density,radar,noise,facades)
     packet.nav.z=p.z+n*.018;packet.nav.w=p.w+nb*.024
     packet.weather.wind=air[0]+n*.22;packet.weather.cross=air[2]+nb*.21
     packet.system={battery:Math.round(engine.battery*100)/100,failed:i>=failAt,risk:hazard.risk,heading:hazard.heading,disagreement:radar?Math.abs(radar.x-radar.rangeX):0}
     packet.system.tilt=Math.round((engine.a+engine.roll+(engine.dive||0))*100)/100
     const attached=guide&&!guide.exit
     if(guide)packet.system.guide=!!attached
     const cmd=command(packet)
     if(attached&&!guide.distance&&cmd.hold){reason='Held at rail';break}
     if(cmd.avoiding)avoidance++
     if(cmd.aborted)abort=cmd.aborted
     if(hazard.risk>.25)riskEvents++
     if(cmd.deploy||caught)net=Math.min(1,net+dt/(vehicle.design?.delay??.65))
     const rho=density(p.y)
     const thrust=engineStep(engine,cmd,p,o,rho,i,failAt)
     peakPower=Math.max(peakPower,thrust.kw)
     anticipated=Math.max(anticipated,cmd.anticipation)
     const total=thrust.total??(thrust.left+thrust.right),fx=total*thrust.nx,fy=total*thrust.ny,fz=total*thrust.nz,m=o.mass
     const du=p.u-air[0],dv=p.v-air[1],dw=p.w-air[2]
     const area=powered?1.55-.8*Math.sin(thrust.dive)**2:vehicle.design?.cdArea??1.55
     const drag=-.5*rho*(area+.07*net)/m*Math.hypot(du,dv,dw)
     const ax0=fx/m+du*drag,ay0=fy/m+dv*drag*(vehicle.design?vehicle.design.cdVert/vehicle.design.cdArea:1),az0=fz/m+dw*drag
     let a=ax0,b=ay0,c=az0
     if(!passenger){
       if(q.y>extent&&q.x> -18)q=fallStep(q,{...p,...thrust},i,o,person,wind,density)
       if(ownPath)ownPath[i+1]=q
       peakJet=Math.max(peakJet,q.jet)
       const ref=path[i+1]
       if(ref)maxShift=Math.max(maxShift,Math.hypot(q.x-ref.x,q.y-ref.y,q.z-ref.z))
       if(attached){p=railStep(guide,p,cmd.railForce,m,air,rho);a=0;b=(p.v-prev.v)/dt+G;c=0}else p=move3(p,a,b-G,c)
     }else{
       let tension=0,load=0,result
       for(let sub=0;sub<4;sub++){
         result=body.step(p,air,rho)
         const {fx:hx,fy:hy,fz:hz,sum:[ax,ay,az],stroke:travel}=result
         a=ax0-hx/m;b=ay0-hy/m;c=az0-hz/m
         p=move3(p,a,b-G,c,dt/4)
         passenger=result.passenger
         load=Math.hypot(ax,ay,az)/G;tension=Math.hypot(hx,hy,hz)
         stroke=Math.max(stroke,travel)
         if(show){
           const index=response(ay-G)
           indexPeak=Math.max(indexPeak,index)
           verticalPeak=Math.max(verticalPeak,Math.abs(ay/G))
           lateralPeak=Math.max(lateralPeak,Math.hypot(ax,az)/G)
           if(load>2)above2+=dt/4
           impulse+=hy*dt/4
           trace.push([(i-caught+sub/4)*dt,ax/G,ay/G,load,hx,hy,tension,travel,index,az/G,hz])
         }
         peak=Math.max(peak,load);peakForce=Math.max(peakForce,tension)
         if(i-caught<21)catchPeak=Math.max(catchPeak,load)
         else brakePeak=Math.max(brakePeak,load)
         dose+=Math.max(0,load-1.6)**2*dt/4
         loads.push(load)
         peakRate=Math.max(peakRate,Math.abs(load-(loads.at(-25)??0))/.1)
       }
       rebound=result.rebound;maxLink=result.maxLink
       Object.assign(p,{latched:true,tension,load,passenger,catchPeak,brakePeak,peakForce,stroke,dose,peakRate,strap:result.strap})
     }
     Object.assign(p,thrust,{washGain:o.wash??1,net})
     if(guide){
       p.guide=!!attached;p.external=guide.joules/3.6e6
       // Two fixed guide tracks stand outside the hull. Check the free vehicle and adult.
       if(!passenger&&q.y+extent>guide.y-10&&q.y-extent<guide.y+1&&Math.abs(q.x-10)<3.3&&Math.abs(q.z)<2.2){reason='Guide strike';break}
       if(!attached&&p.y+.7>guide.y-10&&Math.abs(p.x-10)<5.4&&Math.abs(p.z)<3.4&&Math.abs(p.x-10)>.25){reason='Guide strike';break}
     }
     p.vertical=b
     if(show){
       p.fx=fx/1000
       p.fy=fy/1000
       p.load??=Math.hypot(a,b,c)/G; p.fz=fz/1000;p.abort=abort;p.jet=q.jet;p.anticipation=cmd.anticipation;p.risk=hazard.risk;p.threat=hazard.threat;p.lost=!radar&&!caught;p.depth=q.z
       p.reading=packet
       p.avoiding=cmd.avoiding
       track.push(p)
     }
     closest=Math.min(closest,hazard.closest)
     peakPublic=Math.max(peakPublic,hazard.washRisk)
     if(hazard.hit){reason=hazard.hit;publicHit=true;break}
     held=abort&&!caught&&speed3(p)<.35&&p.y>5&&Math.abs(engine.roll)<.05&&Math.abs(engine.rate)<.08&&Math.abs(engine.pitch||0)<.05&&Math.abs(engine.pitchRate||0)<.08?held+1:0
     if(o.legacy?abort&&!caught&&speed3(p)<.35&&p.y>5&&!thrust.failed:held>=60){reason='Abort · '+abort;break}
     const extra=powered?vehicle.length/2*Math.abs(Math.sin(thrust.dive)):0
     if(o.roof&&p.x<vehicle.length/2+(extra ? .1 : 0)&&p.y<o.height+.7+extra){reason="Roof strike";break}
     if(o.design&&Math.cos(engine.roll)*Math.cos(engine.pitch)<.5){reason='Attitude lost';break}
     if(p.y<=vehicle.height/2+extra+(o.design?thrust.drop:1.9*Math.abs(Math.sin(engine.roll)))){reason='Ground strike';break}
     if(passenger&&((passenger.x-person.width(i*dt)/2<=-18&&passenger.y-extent<=o.height)||
       (scan&&passenger.x+person.width(i*dt)/2>=facades.right+vehicle.length/2&&passenger.y-extent<=facades.bayHeight))){
       wallHit=true;reason='Passenger strike';break
     }
     if(p.y<facades.bayHeight+.7)clearance=Math.min(clearance,facades.right-p.x)
     if(p.y<o.height+.7)clearance=Math.min(clearance,p.x-facades.left)
     if(scan&&p.x>=facades.right&&p.y<facades.bayHeight+.7){reason='Bay strike';break}
     if(p.x<=facades.left&&p.y<o.height+.7){reason='Tower strike';break}
     if(caught){
       stable=speed3(p)<.25?stable+1:0
       if(stroke>limits.stroke){reason='Cradle bottomed';break}
       if(stable>=60&&G*(m+payload)<=o.thrust*1000){
         if(catchPeak>limits.catchPeak||brakePeak>limits.brakePeak||dose>limits.dose){reason='Load exceeded';break}
         save=i+1;reason='Stable hover';break
       }
       continue
     }
     const x=q.x-p.x,y=q.y-p.y-cradle,z=q.z-p.z,d=Math.hypot(x,y,z),s=Math.hypot(q.u-p.u,q.v-p.v,q.w-p.w)
     near=Math.min(near,d)
     best=Math.min(best,d+1.1*s)
     if(!o.legacy&&abort&&(q.y<=extent||q.x<=-18)){reason="Unresolved abort";continue}
     if(q.y<=extent||q.x<=-18){reason=q.x<=-18?'Fall into wall':'Missed';break}
     let above=prior.y-prev.y-cradle
     if(above>=0&&y<=0&&!extra&&net>=.99&&insideBed(x,z)&&s<=3&&Math.hypot(q.u-p.u,q.w-p.w)<=1.5){
       contactX=x;reason='Unstable hover'
       caught=i+1;impact=s;body=captureBody(person,q,p)
       energy=.5*(m*payload/(m+payload))*s*s
       passenger={...q};p.latched=true;p.passenger=passenger
     }else if(Math.abs(x)<vehicle.length/2+(extra ? .1 : 0)&&Math.abs(z)<(vehicle.design?.span??2.9)/2&&y<=extra&&y>-2*cradle-extra){
       impact=s;energy=.5*(m*payload/(m+payload))*s*s
       contactFailure={above,x,z,net,lateral:Math.hypot(q.u-p.u,q.w-p.w)}
       reason=above>=0?'Hard contact':'Side contact';break
     }
   }
   const penalty=loadPenalty({energy,catchPeak,brakePeak,dose,peakRate,stroke})
   let score=save?96+4*clamp(p.y/o.height,0,1)-Math.min(34,penalty):
     caught?Math.max(18,46+14/(1+Math.hypot(p.u,p.v)/15)-penalty*.32):
     42/(1+best/12)*(impact ? .8 : 1)
   if(publicHit||wallHit||clearance<=0||reason==='Ground strike')score=0
   else if(reason.startsWith('Abort'))score=riskEvents||failAt<Infinity?31:8
   score=Math.max(0,score-peakJet*.23-peakPublic*.4-((o.energy??36)-engine.battery)*.18-Math.max(0,(body?.nodes[0].peak||0)-3)*1.8)
   score=wallHit||clearance<=0?0:Math.max(0,score-12*Math.max(0,1-clearance/3))
   if(ownPath&&!caught){
     let j=track.length-1
     while(q.y>extent&&q.x> -18&&j<last+480){
       q=fallStep(q,null,j,o,person,wind,density)
       ownPath[++j]=q
     }
     ownPath.length=j+1
     const stop=ownPath.findIndex(v=>v.y<=extent||v.x<=-18)
     if(stop>=0)ownPath.length=stop+1
   }
   return {contactFailure,endAltitude:p.y,endSpeed:speed3(p),guide,ownPath,peakJet,maxShift,anticipated,publicHit,peakPublic,closest,used:(o.energy??36)-engine.battery,peakPower,rebound,maxLink,segments:body?.nodes.map(n=>n.peak),abort,dropouts,conflicts,track,caught,save,score,near,impact,peak,reason,contactX,energy,catchPeak,brakePeak,peakForce,dose,peakRate,stroke,clearance,avoidance,trace,verticalPeak,lateralPeak,indexPeak,above2,impulse,optical:show?camera:null}
 }
 return {fly,path,last,wind,density,scan,person,town,centre,trafficAt}
}
function loadPenalty({energy,catchPeak,brakePeak,dose,peakRate,stroke}){
 return 8*energy/(energy+90)+3*Math.max(0,catchPeak-1)+5*Math.max(0,brakePeak-1)+dose+peakRate*.09+stroke*5
}
const ranges=[[.43,.86],[10,30],[1.45,2.65],[1.6,5],[.65,2.2],[.4,1.9],[2,2.85],[.12,.62],[1.5,3],[1.5,4],[.55,.84],[.25,1.5],[.06,.21],[.58,1.14]]
function experiment(o,prior=[],saved=null){
 const pad=()=>o.dock?launchPad(o):({x:rand(.27,.91)*o.height,y:rand(.46,1.05)*o.height})
 // Reconstruct the same fitness panel after a reload. Visible flights use fresh randomness.
 const seed=saved?.seed??Math.floor(Math.random()*4294967296)
 let state=seed,tests
 const random=Math.random
 try{
   Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
   tests=Array.from({length:6},(_,i)=>({start:pad(),weather:environment({...o,failure:o.failure||(i===5?4:0),outage:o.outage||(i===4?3:0)})}))
 }finally{Math.random=random}
 let genes=Array.from({length:N},()=>ranges.map(([a,b])=>rand(a,b))),history=[],champ
 // Three cubic guidance starting points alongside random controllers.
 for(let j=0;j<3;j++)genes[j]=[.65+.03*j,18+j*2,2,3,.86+.05*j,1,2.45,.32,2,2,.76,.45,.12,.91]
 // The live simulator can seed two slots with frozen policies. Benchmark training starts cold.
 prior.slice(0,2).forEach((m,j)=>genes[j+3]=m.genes.slice())
 let gen=saved?.gen||0,tree=saved?.tree||{},line=saved?.line||genes.map((_,i)=>({key:1+i,parents:[]}))
 if(saved){genes=saved.genes;history=saved.history;champ=saved.champ}
 function next(){
   const world=environment(o,adult(o.profile))
   let runs=genes.map((g,id)=>{
     let trials=tests.map(p=>p.weather.fly(g,p.start))
     let fitness=trials.reduce((s,r)=>s+r.score,0)/tests.length
     return {...world.fly(g,pad(),true),g,id,fitness}
   }).sort((a,b)=>b.fitness-a.fitness)
   gen++
   for(const r of runs){
     const node=line[r.id]
     r.key=node.key
     tree[r.key]??={...node,born:gen,fitness:r.fitness,g:r.g}
     if(r.save)tree[r.key].rescued=true
   }
   if(!champ||runs[0].fitness>champ.fitness)champ={...runs[0],gen}
   history.push([champ.fitness,runs.reduce((s,r)=>s+r.fitness,0)/N])
   if(history.length>100)history.shift()
   const offspring=[]
   genes=runs.map((r,i)=>{
     const child={key:gen*N+i+1,parents:[]}
     offspring.push(i<3?line[r.id]:child)
     if(i<3)return r.g.slice()
     if(i===N-1)return ranges.map(([a,b])=>rand(a,b))
     const parents=[runs[Math.floor(rand(0,4))],runs[Math.floor(rand(0,4))]]
     child.parents=[...new Set(parents.map(p=>p.key))]
     let [a,b]=parents.map(p=>p.g)
     return ranges.map(([lo,hi],j)=>clamp((Math.random()<.7?a:b)[j]+(Math.random()+Math.random()-1)*(hi-lo)*(i%3?.07:.23),lo,hi))
   })
   line=offspring
   const cutoff=(gen-80)*N
   for(const k in tree)if(+k<=cutoff&&!runs.some(r=>r.key===+k))delete tree[k]
   const checkpoint={seed,gen,genes,line,history,tree,champ:{fitness:champ.fitness,key:champ.key,gen:champ.gen,g:champ.g}}
   return {runs,gen,champ,history,world,checkpoint,frames:Math.max(world.last,...runs.map(r=>Math.max(r.ownPath.length,r.track.length)-1))}
 }
 return next
}
