const {Worker,isMainThread,workerData,parentPort}=require('worker_threads')
const fs=require('fs'),assert=require('assert/strict')
const {scene}=require('./shortlab.cjs')
const models=Function(fs.readFileSync('specialists.js','utf8')+';return roofModels')()
const rails=Function(fs.readFileSync('railmodels.js','utf8')+';return trainedRail')()
const num=1000
if(isMainThread){
 let done=0,rows=[]
 for(let i=0;i<8;i++)new Worker(__filename,{workerData:i}).on('message',batch=>{
   rows.push(...batch)
   if(++done<8)return
   rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])
   const report={}
   for(const [h,s,v,id,lock,reason,ok,impact,catchG,brakeG,dose,travel,head,jet,publicJet,near] of rows){
     const t=report[h+'_'+v]??={n:0,passes:0,aborts:0,contacts:0,strikes:0,over:0,wash:0,other:0}
     t.n++;t.wash+=+(publicJet>10)
     if(ok){
       assert(impact<=3&&catchG<=4&&brakeG<=3.35&&dose<=9&&travel<=.52)
       t.passes++
     }else if(reason.startsWith('Abort'))t.aborts++
     else if(reason.includes('contact'))t.contacts++
     else if(reason.includes('strike'))t.strikes++
     else if(reason==='Load exceeded'||reason==='Cradle bottomed')t.over++
     else t.other++
   }
   fs.writeFileSync('Rail-trials.csv',['height_m,seed,rail,pilot,lock_s,outcome,pass,impact_mps,catch_g,brake_g,dose,stroke_m,head_g,adult_wash_mps,public_wash_mps,closest_m,exit_mps,rail_kWh,peak_W',...rows.map(r=>r.join(','))].join('\n'))
   fs.writeFileSync('railresults.js','const railResults='+JSON.stringify(report,null,2)+';\n')
   console.table(report)
 })
}else{
 const rows=[]
 for(let i=workerData;i<2*num;i+=8){
   const h=i%2?500:300,s=197000413+i*7013,id=(i>>1)%2

   for(let v=0;v<2;v++){
     const r=scene(h,s,{rail:!!v})((v?rails:models)[h].genes,true,id)
     const a=r.guide
     if(a?.exit){
       assert(Math.abs(.5*1825*a.exit**2-(.85*a.joules+1825*9.80665*10-a.loss))<.01)
       assert(a.peak<=520000.01)
     }
     if(r.save)assert(r.caught&&r.track.slice(-60).every(p=>Math.hypot(p.u,p.v,p.w)<.25))
     rows.push([h,s,v,id,r.optical?.lock/60,r.reason,+!!r.save,r.impact,r.catchPeak,r.brakePeak,r.dose,r.stroke,r.segments?.[0],r.peakJet,r.peakPublic,r.near,a?.exit,a?.joules/3600000||0,a?.peak])
   }
 }
 parentPort.postMessage(rows)
}
