const assert=require('node:assert/strict')
const fs=require('fs'), lab=require('./lab.cjs')
const model=Function([...lab.modules,'railmodels','specialists','short','gentle'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+';return {environment,launchPad,gentleSeeds,meetsGoal}')()
const models=model.gentleSeeds(require('./policies.json').models)
const count=Number(process.argv[2]||100)
for(const height of [300,500,750])for(const dive of [false,true]){
 const stats={}
 let gentle=0,descending=0
 for(let j=0;j<count;j++){
   lab.seed(4920381+j*227)
   const o={...lab.base,gTraining:2,roof:true,dive,guard:true,bayFraction:.8,drive:true,mass:1825,height}
   const r=model.environment(o).fly(models[j%2].genes,model.launchPad(o),true)
   stats[r.reason]=(stats[r.reason]||0)+1
   gentle+=Number(model.meetsGoal(r))
   descending-=r.track[180]?.v||0
   assert(r.peakPower<=3800.01)
   if(dive){
     const first=r.track.find(p=>p.dive)
     if(!first){assert(r.reason.startsWith("Abort"));continue}
     assert(first.x>2.4)
     assert(r.track.some(p=>p.dive>.8&&p.fy<0&&!p.net))
     if(r.caught)assert.equal(r.track[r.caught].dive,0)
   }else assert(!r.track.some(p=>p.dive))
 }
 console.log({height,dive,stats,gentle,descentAt3s:descending/count})
 if(dive)assert(stats['Stable hover']>=count*.65)
}
