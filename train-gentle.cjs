const fs=require('fs'),{base,modules,seed}=require('./lab.cjs')
const {evaluation,environment,station,adult,meetsGoal,gentleSeeds,ranges}=Function([...modules,'benchmark','gentle'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+';return {evaluation,environment,station,adult,meetsGoal,gentleSeeds,ranges}')()
const o={...base,mass:1825,guard:true,bayFraction:.8,drive:true,bayHeight:264,gTraining:true}
function panel(start,n){
 return Array.from({length:n},(_,i)=>{
  seed(start+i*17397)
  return environment(o,adult(start+i*13781))
 })
}
const tests=panel(371902,24)
let parents=gentleSeeds(evaluation.models).map(m=>m.genes)
// Starting point from an earlier eight-generation live training run.
parents[0]=[.840187,27.963768,1.878147,3.702788,1.61715,.486733,2.33343,.304858,2.317485,2.127099,.738841,.520783,.104656,1.094706]
seed(735)
for(let j=0;j<12;j++){
 const candidates=parents.slice()
 while(candidates.length<12){
  const p=parents[Math.floor(Math.random()*parents.length)]
  candidates.push(ranges.map(([a,b],k)=>Math.max(a,Math.min(b,p[k]+(Math.random()+Math.random()-1)*(b-a)*(j%3===0?.09:.035)))))
 }
 const scored=candidates.map(g=>{
  let score=0,saves=0,goals=0
  for(const world of tests){
   const r=world.fly(g,station(o))
   saves+=+!!r.save;goals+=+meetsGoal(r)
   score+=1.6*r.score-100*(/strike/i.test(r.reason))
  }
  return {g,score,goals,saves}
 }).sort((a,b)=>b.score-a.score)
 parents=scored.slice(0,3).map(r=>r.g)
 console.log(j+1,scored[0].score,scored[0].goals,scored[0].saves)
}
console.log(JSON.stringify(parents[0]))
