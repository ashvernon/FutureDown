const assert=require('assert/strict')
const {environment,base,seed,launchPad}=require('./lab.cjs')
const {models}=require('./policies.json')
const fs=require('fs')
const data=['tower_m,seed,policy,lock_s,outcome,passed,peak_g,jet_mps']
for(const height of [300,500,750,1000]){
 const tally={}
 for(let j=0;j<100;j++){
   const id=height*20077+j
   seed(id)
   const o={...base,roof:true,guard:true,bayFraction:.8,drive:true,mass:1825,height}
   const w=environment(o),pad=launchPad(o)
   assert(pad.x<0&&pad.y>o.height)
   const r=w.fly(models[j%2].genes,pad,true)
   assert(r.track.slice(0,w.scan.launch+1).every(p=>p.x===pad.x&&p.y===pad.y))
   assert(r.track.every(p=>isFinite(p.x+p.y+p.z)))
   if(r.save)assert(r.caught&&r.impact<=3&&r.catchPeak<=4&&r.brakePeak<=3.35&&r.stroke<=.52&&r.dose<=9)
   tally[r.reason]=(tally[r.reason]||0)+1
   data.push([height,id,j%2,w.scan.lock/60,r.reason,Number(!!r.save),r.peak,r.peakJet].join(','))
 }
 for(const setting of [{empty:true},{covered:true}]){
   const w=environment({...base,roof:true,height,...setting})
   assert.equal(w.scan.launch,Infinity)
 }
 console.log(height,tally)
}
fs.writeFileSync('V8-roof.csv',data.join('\n'))
