const fs=require('fs'),assert=require('node:assert/strict'),{base,modules,seed}=require('./lab.cjs')
// Compare both frozen bay controllers, both starting policies and the learned
// champion in identical environments outside the six training examples.
const source=[...modules,'benchmark','gentle'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')
const {experiment,evaluation,gentleSeeds,meetsGoal,environment,station,adult}=Function(source+';return {experiment,evaluation,gentleSeeds,meetsGoal,environment,station,adult}')()
const o={...base,mass:1825,guard:true,bayFraction:.8,drive:true,bayHeight:264}
const models=evaluation.models
assert(meetsGoal({save:1,catchPeak:2,brakePeak:2}))
assert(!meetsGoal({save:0,catchPeak:0,brakePeak:0}))
assert(!meetsGoal({save:1,catchPeak:2.01,brakePeak:1.5}))
assert(!meetsGoal({save:1,catchPeak:1.5,brakePeak:2.01}))
seed(473)
const next=experiment({...o,gTraining:true},gentleSeeds(models))
let batch
for(let i=0;i<8;i++){
 batch=next()
 console.log(batch.gen,batch.champ.fitness,batch.champ.g.slice(5,9),batch.runs.filter(meetsGoal).length)
}
const list=[models[0].genes,models[1].genes,...gentleSeeds(models).map(m=>m.genes),batch.champ.g]
console.log(JSON.stringify(list.at(-1)))
const stats=list.map(()=>({save:0,goal:0,catch:0,brake:0,peak:0,strikes:0}))
for(let i=0;i<80;i++){
 function scenario(gTraining){
   seed(952083+i*17713)
   return environment({...o,gTraining},adult(7180030+i*8191))
 }
 const baseline=scenario(false),world=scenario(true)
 list.forEach((g,j)=>{
  const r=(j<2?baseline:world).fly(g,station(o)),s=stats[j]
  assert(Number.isFinite(r.score))
  if(r.save){s.save++;s.goal+=+meetsGoal(r);s.catch+=r.catchPeak;s.brake+=r.brakePeak;s.peak=Math.max(s.peak,r.peak)}
  if(/strike/i.test(r.reason))s.strikes++
 })
}
const names=['V8 A','V8 B','Trained seed','Alternate seed','Live G8']
console.table(stats.map((s,i)=>({policy:names[i],...s,catch:s.catch/s.save,brake:s.brake/s.save})))
