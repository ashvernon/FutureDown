const {scene}=require('./shortlab.cjs')
const fs=require('fs'),assert=require('assert/strict')
const params=Function(fs.readFileSync('specialists.js','utf8')+';return roofModels')()
const original=fs.readFileSync('Short-roof-trials.csv','utf8').trim().split('\n').slice(1)
const gaps=[],speeds=[],heights=[]
for(const line of original){
 const [h,seed,v,id,,outcome]=line.split(',')
 if(h!=='300'||v!=='1')continue
 const r=scene(+h,+seed)(params[h].genes,true,+id)
 assert.equal(r.reason,outcome)
 const i=r.track.findIndex(p=>p.abort)
 if(r.abort!=='Brake reserve')continue
 gaps.push(r.track[i].y-r.ownPath[i].y)
 heights.push(r.track[i].y)
 speeds.push(-r.track[i].v)
}
for(const a of [gaps,heights,speeds]){
 a.sort((x,y)=>x-y)
 console.log(a.length,a[0],a[a.length>>1],a.at(-1))
}
for(const h of [300,500]){
 for(const extra of [{covered:true},{empty:true}]){
  const r=scene(h,403345,extra)(params[h].genes,true)
  assert.equal(r.reason,'Docked')
 }
}
console.log('Covered lenses and decoy-only scenes stayed docked')
