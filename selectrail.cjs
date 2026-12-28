const fs=require('fs'),{scene}=require('./shortlab.cjs')
const runs=require('./rail-training.json')
const current=Function(fs.readFileSync('railmodels.js','utf8')+';return trainedRail')()
const cases=Array.from({length:120},(_,j)=>scene(300,5912877+j*5041,{rail:true}))
const result=runs.map(({seed,best:{g}})=>{
 let score=0,pass=0,harm=0,wash=0,low=Infinity
 for(let j=0;j<cases.length;j++){
   const r=cases[j](g,false,j%2)
   if(r.save)pass++
   if(r.caught&&!r.save||/contact|strike/.test(r.reason))harm++
   if(r.peakPublic>10)wash++
   score+=r.save?r.score:0
   low=Math.min(low,r.endAltitude)
 }
 return {seed,pass,harm,wash,low,score:score-5000*(harm+wash)}
}).sort((a,b)=>b.score-a.score)
console.table(result)
fs.writeFileSync('rail-selection.json',JSON.stringify(result,null,2))
const top=result[0]
current[300]={seed:top.seed,genes:runs.find(r=>r.seed===top.seed).best.g}
fs.writeFileSync('railmodels.js','const trainedRail='+JSON.stringify(current,null,2)+';\n')
