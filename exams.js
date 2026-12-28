function flightDiagnosis(r){
 if(r.reason==='Attitude lost')return 'Vehicle tipped more than 60° from upright.'
 const f=n=>n.toFixed(2),c=r.contactFailure
 if(r.save)return (meetsGoal(r)?'Within target':'Above target')+' · Catch '+f(r.catchPeak)+' g · Braking '+f(r.brakePeak)+' g'
 if(r.reason==='Docked')return 'No launch before the fall ended. Check visibility and detector lock.'
 if(r.reason==='Held at rail')return 'The launch interlock held the car for low wind, motor failure or battery below 1 kWh.'
 if(c)return [
   c.above<0&&'Entered from the side',
   c.net<.99&&'Net only '+(100*c.net).toFixed(1)+'% open',
   vehicle.design?.f.shape==='ring'&&!insideBed(c.x,c.z)&&'Outside elliptical bed',
    Math.abs(c.x)>vehicle.opening/2&&'Across gap '+f(Math.abs(c.x))+' > '+f(vehicle.opening/2)+' m',
    Math.abs(c.z)>(vehicle.design?.net??2.5)/2&&'Depth offset '+f(Math.abs(c.z))+' > '+f((vehicle.design?.net??2.5)/2)+' m',
   r.impact>3&&'Closing speed '+f(r.impact)+' > 3 m/s',
   c.lateral>1.5&&'Lateral speed '+f(c.lateral)+' > 1.5 m/s'
 ].filter(Boolean).join(' · ')
 if(r.reason==='Load exceeded'||r.reason==='Cradle bottomed')
   return [['catchPeak','Capture','g'],['brakePeak','Braking','g'],['dose','Dose','g²·s'],['stroke','Travel','m']]
    .filter(([k])=>r[k]>limits[k]).map(([k,label,u])=>label+' '+f(r[k])+' > '+limits[k]+' '+u).join(' · ')
 if(r.reason==='Unstable hover')return 'Hover criteria unmet at timeout. Final speed '+f(r.endSpeed)+' m/s. Requires <0.25 m/s for 1 s and enough thrust to hover.'
 if(/abort/i.test(r.reason))return (r.abort||'Abort ordered')+' · '+(r.reason==='Unresolved abort'?'Could not stabilize before timeout.':'Stopped without capturing the adult.')
 if(r.publicHit||/strike/i.test(r.reason))return (r.caught?'After capture':r.abort?'During abort for '+r.abort:'Before capture')+' · car at '+f(r.endAltitude)+' m, moving at '+f(r.endSpeed)+' m/s.'
 return (r.reason==='Fall into wall'?'Adult reached the wall':'No capture before the fall ended')+' · closest cradle gap '+(isFinite(r.near)?f(r.near)+' m':'unavailable')+' · '+r.dropouts+' missed radar samples.'
}

// One-way evaluation. Each call gets a fresh profile outside the training ID range.
function examTrial(config,g){
 const profile=Math.floor(rand(1000000000,4000000000))
 const options={...config,wind:rand(-5,18),gust:rand(0,6),release:rand(.2,2.3),
   side:rand(-1.2,1.2),spin:rand(-1,1),light:rand(.15,1),interference:rand(0,.5),
   failure:Math.random()<.1?rand(2,5):0,outage:Math.random()<.2?rand(1,4):0}
 if(config.design){
   if(config.failure)options.failure=config.failure
   else options.faultPod=Math.floor(Math.random()*config.design.n)
 }
 const world=environment(options,adult(profile))
 const start=options.dock?launchPad(options):{x:rand(.27,.91)*options.height,y:rand(.46,1.05)*options.height}
 const r=world.fly(g,start)
 return {profile,...(config.design?{design:config.design.id,scheduledPod:options.failure?options.faultPod+1:''}:{}),wind:options.wind,gust:options.gust,release:options.release,side:options.side,spin:options.spin,
   light:options.light,interference:options.interference,failure:options.failure,outage:options.outage,
   outcome:r.reason,pass:+!!r.save,catch_g:r.caught?r.catchPeak:'',brake_g:r.brakePeak||'',withinTarget:+meetsGoal(r),analysis:flightDiagnosis(r)}
}
function examWorker(){
 self.onmessage=({data:{config,g,total}})=>{
   if(config.design)applyConcept(config.design)
   let rows=[]
   for(let i=1;i<=total;i++){
     rows.push(examTrial(config,g))
     if(i%20===0||i===total){self.postMessage(rows);rows=[]}
   }
 }
}
function passInterval(passes,n){
 const p=passes/n,z=1.96,d=1+z*z/n
 const mid=(p+z*z/(2*n))/d,half=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d
 return [Math.max(0,mid-half),Math.min(1,mid+half)]
}
