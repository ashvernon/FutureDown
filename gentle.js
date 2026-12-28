// Live training and its examination share this objective. Frozen benchmark
// flights retain their original policies, physics and pass criteria.
const passengerGoal=2
const baseEnvironment=environment
function meetsGoal(r){
 return !!r.save&&r.catchPeak<=passengerGoal&&r.brakePeak<=passengerGoal
}
function passengerScore(r){
 if(!r.caught)return r.score*.55
 const excess=x=>Math.max(0,x-passengerGoal)
 const over=excess(r.catchPeak)+excess(r.brakePeak)
 // Preserve zero scores for strikes. Prefer a completed rescue to a miss,
 // and reward both phases independently even before the target is reached.
 if(!r.save)return Math.max(0,r.score*.6-6*over)
 return (meetsGoal(r)?80:45)+.2*r.score-Math.min(24,24*over)
}
environment=function(options,...args){
 const world=baseEnvironment(options,...args)
 if(!options.gTraining)return world
 const fly=world.fly
 world.fly=(genes,...params)=>{
   const r=fly(Object.assign(genes.slice(),genes,{gentle:true}),...params)
   // Keep scores on the chart's 0–100 scale, with an extra bonus for
   // completed rescues that satisfy both phase targets.
   r.score=(passengerScore(r)+60*meetsGoal(r))/1.6
   return r
 }
 return world
}
// Keep the emergency braking reserve for approach planning. Use a lower
// nominal demand after capture. The original altitude override still applies.
const reservePilot=pilot
pilot=function(weights,...args){
 if(!weights.gentle)return reservePilot(weights,...args)
 const soft=weights.slice()
 soft[6]=1.81+(weights[6]-2)*.12
 const control=reservePilot(soft,...args),mass=args[0]
 let contact
 return packet=>{
   const cmd=control(packet)
   const {nav,imu,latch,weather}=packet
   if(!latch.closed||nav.v>=-3||cmd.avoiding||packet.system.failed)return cmd
   contact??=packet.clock
   const elapsed=packet.clock-contact
   // Spread lateral braking over the available descent, leaving obstacle
   // avoidance and fast lateral motion to the original controller.
   if(Math.hypot(nav.u,nav.w)<5&&nav.y>25){
     const scale=Math.min(1,mass*3/Math.max(1,Math.hypot(cmd.horizontal,cmd.depth)))
     cmd.horizontal*=scale
     cmd.depth*=scale
   }
   // Limit overshoot during the ramp using measured airspeed and vertical
   // acceleration. Release the cap if the remaining descent needs more thrust.
   const speed=-nav.v
   const need=speed*speed/(2*Math.max(1,nav.y-3-.12*speed))
   const target=Math.max((1.78+.12*clamp((elapsed-.35)/.35,0,1))*G,G+1.04*need)
   const drag=.5*weather.rho*1.62*Math.hypot(nav.u-weather.wind,speed,nav.w)*speed
   const cap=mass*(target+.32*(target-imu.vertical))-drag+latch.force
   cmd.vertical=Math.min(cmd.vertical,Math.max(0,cap))
   return cmd
 }
}
// Selected over 24 bay scenarios by train-gentle.cjs.
const gentleChampion=[0.8076897727003555,26.979678246891126,1.7808089021155609,3.2283481951891435,1.5095465753941102,0.4799041594297159,2.65568126360455,0.2520543652249035,2.396307918542297,2.3357956682506487,0.8013886351220075,0.34635144533531287,0.06013233698758995,1.0301990366885436]
function gentleSeeds(models){
 return models.map((m,j)=>{
   if(!j)return {genes:gentleChampion.slice()}
   const genes=m.genes.slice()
   genes[0]=.80
   genes[5]=.6
   genes[6]=2.67
   genes[7]=.24
   genes[8]=2.4
   return {...m,genes}
 })
}
