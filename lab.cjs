const fs=require('fs')
const modules=['vision','sensor','pilot','guard','rail','roof','dynamics','body','physics']
// Fingerprints must survive checkouts with different line endings.
function modelFingerprint(){
 const source=modules.map(n=>fs.readFileSync(n+'.js','utf8').replace(/\r\n/g,'\n')).join('\n')
 return Array.from(source).reduce((a,c)=>Math.imul(31,a)+c.charCodeAt(0)|0,0)
}
const model=Function(fs.readFileSync("pilot-v7.js","utf8").replace("function pilot(","function pilotV7(")+"\n"+modules.map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+';return {adult,environment,experiment,station,launchPad,downwash,proximity,engineStep,captureBody,verticalResponse,pilot,pixelTracker,cameraOptics,streetObjects,fallStep}')()
function seed(s){Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const base={height:300,mass:1760,thrust:51,pressure:1013,temp:15,wind:5,gust:2,dock:true}
const g=[.85,6.03,1.95,6.04,2.4,1.45,2.53,.19,2.12,2.3,.78,1]
module.exports={...model,seed,base,g,modules,modelFingerprint}
if(require.main===module){
 seed(8021)
 const next=model.experiment(base)
 for(let j=0;j<6;j++){
 const r=next()
 console.log(j,r.champ.fitness,r.runs.map(a=>a.reason).join(', '))
 let a=r.runs[0];console.log(a.peakJet,a.maxShift,a.impact,a.near,a.used,a.track.at(-1).y,a.closest)
 }
}
