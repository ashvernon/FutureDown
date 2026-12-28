// Run with node verify.cjs. Use repeatable starting pads and wind phases.
const assert=require('node:assert/strict')
const fs=require('node:fs')
let seed=8721
Math.random=()=>((seed=seed*16807%2147483647)/2147483647)
const {experiment,adult,environment,pilot,loadPenalty,verticalResponse,leafSpec,pixelTracker,cameraOptics}=Function(['vision.js','sensor.js','pilot.js','guard.js','rail.js','roof.js','dynamics.js','body.js','physics.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')+'\nreturn {experiment,adult,environment,pilot,loadPenalty,verticalResponse,leafSpec,pixelTracker,cameraOptics}')()
const {engineStep,fallStep,proximity,station,seed:setSeed,g:oldGuide}=require('./lab.cjs')
const guide=require('./policies.json').models[0].genes
const base={dock:true,height:300,mass:1760,thrust:51,pressure:1013,temp:15,wind:5,gust:2}
for(const changes of [{},{mass:2200,thrust:20},{wind:-15,gust:10,height:500},{pressure:750,temp:45,wind:20,height:150}]){
 const o={...base,guard:true,bayFraction:.8,...changes}
 let next=experiment(o,require('./policies.json').models)
 let best=0,saves=0
 const count=Object.keys(changes).length?12:48
 for(let k=0;k<count;k++){
   if(k>0&&k%12===0){next=experiment(o,require('./policies.json').models);best=0}
   let b=next()
   assert(b.champ.fitness>=best)
   best=b.champ.fitness
   for(let r of b.runs){
     let lastBattery=36
     for(let p of r.track.slice(1)){
       if(!p.reading)continue
       assert(Math.hypot(p.fx,p.fy,p.fz)<=o.thrust*1.04+1e-8)
       assert(p.battery>=0&&p.battery<=lastBattery&&p.kw<=3800.00001)
       assert(Math.abs(Math.hypot(p.nx,p.ny,p.nz)-1)<1e-10)
       lastBattery=p.battery
     }
     if(r.save){
       saves++
       assert(r.caught&&r.impact<=3&&r.save>=r.caught+60)
       assert(r.track.slice(-60).every(p=>p.y>.7&&Math.hypot(p.u,p.v,p.w)<.25))
     }
   }
 }
 if(o.mass===2200)assert.equal(saves,0)
 if(o.wind===5&&o.mass===1760)assert(saves>0)
 console.log(changes,saves,'rescues in',count*16,'attempts')
}
for(const empty of [true,false]){
 const {runs,world}=experiment({...base,dock:true,empty})()
 const {launch,lock,frames}=world.scan
 assert(world.scan.imageAt(-120).rgb.length===256*160)
 if(empty)assert.equal(launch,Infinity)
 else {
   assert(lock>0&&launch<world.last&&launch===lock+12)
   assert.equal(world.scan.imageAt(lock).boxes.find(t=>t.label==='Person').count,3)
 }
 for(const {track} of runs){
   assert(track.slice(0,launch+1).every(p=>p.fy===0&&p.u===0&&p.v===0))
   if(!empty)assert(track[launch+1].fy>0)
 }
 console.log(empty?'No false launch':'Launch at '+launch/60+' seconds')
}
const cases=Array.from({length:10000},(_,i)=>adult(1+97*i))
for(const p of cases){
 assert(p.height>1.49&&p.height<1.88&&p.bmi>=19.7&&p.bmi<=44.9)
 assert(Math.abs(p.mass/p.height**2-p.bmi)<1e-10)
 assert.equal(adult(p.id).dragArea(2.4),p.dragArea(2.4))
}
console.log('10,000 reproducible profiles checked')
// Compare the vertical integrator with the analytic solution for constant-density quadratic drag.
const ref=adult(70)
const noWind={...base,wind:0,gust:0,side:0,spin:0}
const rho=environment(noWind,ref).density
const g=9.80665,vt=Math.sqrt(2*ref.mass*g/(rho(0)*ref.area))
const fixed={...ref,speed:0,dragArea:t=>ref.area*rho(0)/rho(base.height-vt*vt/g*Math.log(Math.cosh(g*t/vt)))}
// Hold the projected area constant and disable rotation for this comparison.
const path=[{x:0,y:base.height,z:0,u:0,v:0,w:0,tilt:0,spin:0,yaw:0}]
while(path.at(-1).y>ref.extent)path.push(fallStep({...path.at(-1),tilt:0,spin:0},null,path.length-1,noWind,fixed,()=>0,rho))
let maxError=0
path.forEach(({v,y},i)=>{
 const t=i/60
 assert(Math.abs(v+vt*Math.tanh(g*t/vt))<.04)
 maxError=Math.max(maxError,Math.abs(y-base.height+vt*vt/g*Math.log(Math.cosh(g*t/vt))))
})
assert(maxError<.22)
console.log('Reference fall max altitude error (m)',maxError)
const poses=new Set()
for(const person of cases.filter((_,i)=>i%250===0)){
 const trial=environment({...base,dock:true},person)
 assert(trial.scan.launch>0&&trial.scan.launch<trial.last)
 poses.add(person.pose)
}
assert.equal(poses.size,3)
console.log('40 detection cases passed across all postures')
const visionOptions={...base,dock:true,wind:0,gust:0}
const eye=cameraOptics({x:108,y:183},300)
const subject=adult(93001)
const sight=environment(visionOptions,subject).scan
const black=environment({...visionOptions,covered:true},subject).scan
assert.equal(black.launch,Infinity)
assert.equal(black.radar.length,0)
const normal=pixelTracker(eye.bg),masked=pixelTracker(eye.bg),frozen=pixelTracker(eye.bg)
const still=sight.imageAt(0).rgb
let found=false
for(let i=-180;i<=sight.lock;i+=6){
 const raw=sight.imageAt(i).rgb
 found ||=normal(raw).some(b=>b.count>=3)
 const patch=raw.slice()
 for(let y=0;y<160;y++)patch.set(eye.bg.subarray(256*y+109,256*y+147),256*y+109)
 assert(!masked(patch).some(b=>b.count>=3))
 assert(!frozen(still).some(b=>b.count>=3))
}
assert(found)
const drawing=p=>eye.expose([{sprite:'human',x:0,y:300}],p,0)
const original=drawing(subject)
for(const change of [{coat:!subject.coat},{bmi:subject.bmi*1.8},{height:subject.height*.8},{pose:(subject.pose+1)%3},{extent:subject.extent*.8}]){
 assert(drawing({...subject,...change}).some((v,i)=>original[i]!==v))
}
console.log('Pixel replay, lens cover, masking, frozen image and profile appearance passed')
// Replay a frozen V8 controller on an independent stream of adults.
setSeed(445341)
const preset=require('./policies.json').models[1].genes
const packet={clock:0,nav:{x:0,y:50,u:0,v:0},weather:{rho:1.2,wind:0},imu:{vertical:9.8},
 lidar:{left:null,right:null},latch:{closed:false,force:0},radar:undefined}
// With no track the pilot hovers. Reflect the same obstacle to check both sides.
assert.equal(pilot(preset,1450)(packet).horizontal,0)
for(const side of [-1,1]){
 const danger={...packet,nav:{...packet.nav,u:side*10},lidar:{left:side<0?4:null,right:side>0?4:null}}
 const response=pilot(preset,1450)(danger)
 assert(response.avoiding&&response.horizontal*side<0)
}
const mild={energy:40,catchPeak:2,brakePeak:1.8,dose:.5,peakRate:10,stroke:.1}
for(let key in mild)assert(loadPenalty({...mild,[key]:mild[key]*1.5})>loadPenalty(mild))
let completed=0
for(let i=0;i<32;i++){
 const trial=environment({...base,dock:true,bayFraction:.8,guard:true})
 const r=trial.fly(preset,{x:108,y:240},true)
 const guard=Function(fs.readFileSync('guard.js','utf8')+';return protectedPilot')()
 const replay=guard(pilot(preset,base.mass),preset,base.mass,base.thrust)
 const e={left:0,right:0,a:0,b:0,roll:0,rate:0,battery:36};let previous=r.track[0]
 for(const p of r.track){
   if(!p.reading)continue
   const m=p.reading
   assert.deepEqual(Object.keys(m).sort(),['clock','imu','latch','lidar','nav','radar','system','weather'])
   if(m.radar){
     assert(m.clock-m.radar.stamp>=.0499)
     assert.deepEqual(Object.keys(m.radar).sort(),['rangeX','span','stamp','u','v','w','x','y','z'])
   }
   const act=engineStep(e,replay(m),previous,base,trial.density(previous.y),m.clock*60,Infinity)
   const force=(act.left+act.right)/1000
   assert(Math.abs(p.fx-act.nx*force)<1e-6)
   assert(Math.abs(p.fy-act.ny*force)<1e-6)
   assert(Math.abs(p.fz-act.nz*force)<1e-6)
   previous=p
 }
 if(r.save){
   completed++
   assert(r.clearance>0&&r.catchPeak>0&&r.catchPeak<=4&&r.brakePeak<=3.35&&r.dose<=9&&r.stroke<=.52)
   assert(r.peakForce>0&&r.energy>0)
 }
}
assert(completed>0)
console.log('Both wall directions, passenger scoring and 32 sensor-only replays passed.',completed,'completed rescues')
assert(Math.abs(leafSpec.mass-.0005397)<1e-12)
const response=verticalResponse(1/240),omega=52.9,zeta=.224,wd=omega*Math.sqrt(1-zeta*zeta)
for(let i=1;i<=480;i++){
 const t=i/240
 const analytic=1-Math.exp(-zeta*omega*t)*(Math.cos(wd*t)+zeta*omega/wd*Math.sin(wd*t))
 assert(Math.abs(response(g)-analytic)<1e-10)
}
let hits=0,passes=0
for(let i=0;i<32;i++){
 const world=environment({...base,dock:true,mass:1760,thrust:51})
 const r=world.fly(preset,{x:108,y:240},true)
 if(r.save)passes++
 if(!r.trace.length)continue
 hits++
 let impulse=0,dose=0
 for(const [time,x,y,a,fx,fy,f,,,z,fz] of r.trace){
   assert(Math.abs(a-Math.hypot(x,y,z))<1e-9&&Math.abs(f-Math.hypot(fx,fy,fz))<1e-9)
   impulse+=fy/240;dose+=Math.max(0,a-1.6)**2/240
   assert(a<=(time<.35?r.catchPeak:r.brakePeak)+1e-8)
 }
 assert(Math.abs(r.impulse-impulse)<1e-8&&Math.abs(r.dose-dose)<1e-8)
 assert.equal(r.trace.length,4*(r.track.length-1-r.caught))
}
assert(hits>0&&passes>0)
console.log('V8 step response and all load traces checked.',hits,'captures,',passes,'passes in 32 frozen-policy flights')
for(const bayHeight of [100,880,1000]){
 const options={...base,height:1000,bayHeight,dock:true,mass:1760,thrust:51,wind:0,gust:0}
 const group=experiment(options)()
 assert(group.world.last>1200)
 assert(group.world.path.at(-1).y<=group.world.person.extent)
 for(const r of group.runs){
   assert.equal(r.track[0].y,Math.min(610,bayHeight-10))
   assert(r.track.every(s=>Number.isFinite(s.x+s.y+s.u+s.v)))
 }
 console.log('1000 m trial, bay roof',bayHeight,'m, fall duration',group.world.last/60)
}
// Same release and sensor noise, only the physical jet coupling changes.
function paired(options){
 setSeed(774)
 const config={...base,bayFraction:.8,...options}
 const world=environment(config,adult(93001))
 return world.fly(guide,station(config),true)
}
const quiet=paired({wash:0}),jets=paired({wash:1})
assert.equal(quiet.maxShift,0)
assert.equal(quiet.peakJet,0)
assert(jets.peakJet>0&&jets.maxShift>0)
assert(jets.ownPath.some(p=>Math.abs(p.z)>.1&&Math.abs(p.tilt)>.1))
const outage=paired({outage:2})
assert(outage.track.some(p=>p.lost)&&outage.track.some(p=>p.reading?.clock>3.25&&p.reading.radar))
assert(outage.dropouts>=15)
const fault=paired({failure:2})
assert.equal(fault.abort,'Propulsion')
assert(fault.track.some(p=>p.failed&&Math.abs(p.roll)>.1&&p.left>p.right))
const cone={...packet,nav:{x:0,y:50,z:0,u:0,v:-8,w:0},system:{risk:0,battery:10,disagreement:0},radar:{x:0,y:38,z:0,u:0,v:0,w:0,span:1.7,stamp:0}}
// Isolate wash steering from intercept steering with an initially vertical jet.
const hover=guide.slice(0,12)
hover[1]=20
const tuned=pilot(hover,base.mass)(cone)
const disabled=pilot([...hover.slice(0,11),0],base.mass)(cone)
assert(tuned.anticipation>1&&Math.abs(tuned.depth-disabled.depth)>10)
assert(pilot(hover,base.mass,5)(cone).anticipation<tuned.anticipation)
const danger={...cone,nav:{...cone.nav,v:-7},system:{...cone.system,risk:.98,heading:-1}}
assert.equal(pilot(guide,base.mass)(danger).aborted,'Public risk')
for(const kind of ['Traffic','Pedestrian','Balcony','Power line']){
 const object={x:0,y:1,z:0,b:.3,r:.5,h:2,d:1,kind}
 const moving=['Traffic','Pedestrian'].includes(kind)
 const hazard=proximity({...cone.nav,y:1},moving?[]:[object],moving?[object]:[],0)
 assert.equal(hazard.hit,kind+' strike')
}
const dark=paired({light:.22,occlusion:.2})
assert(dark.optical&&isFinite(dark.optical.lock))
const depleted=paired({energy:.12})
assert(depleted.abort==='Propulsion'&&depleted.track.every(p=>(p.battery??0)>=0))
console.log('Paired wash, jet anticipation, public risk, low light, power and signal faults passed',jets.maxShift)

const driveFault=paired({failure:2,drive:true,mass:1825})
assert(driveFault.track.some(p=>p.clutch===1&&p.right>0))
assert(driveFault.track.every(p=>!p.failed||p.kw<=1900.0001))
assert.equal(driveFault.abort,'Propulsion')
assert(!driveFault.save)
assert(driveFault.reason==='Abort · Propulsion')
console.log('Cross-drive power, clutch and abort verified')
