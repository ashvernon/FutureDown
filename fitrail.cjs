const {Worker,isMainThread,parentPort,workerData}=require('worker_threads')
const fs=require('fs')
const {scene}=require('./shortlab.cjs')
const start=Function(fs.readFileSync('rail.js','utf8')+';return firstRail')()
const bounds=[[.6,1],[4,11],[.3,1.25],[3,6],[.7,1.9],[1.3,2.6],[2.6,5.8],[2.4,4.5],[1,5],[.4,1.35],[.42,1.05],[2,4.1],[.04,.5]]
function fitness(g,worlds){
 let sum=0,passes=0,failures=0
 for(const run of worlds){
   const r=run(g)
   const harm=r.reason.includes('strike')||r.reason.includes('contact')||r.caught&&!r.save
   if(harm)failures++
   if(r.save)passes++
   sum+=r.save?300+r.score*.7:harm?-900:r.reason.startsWith('Abort')?35/(1+r.near/6):-40
   sum-=Math.max(0,(r.segments?.[0]||0)-3)*25+(r.guide?.joules||0)/100000+r.peakPublic*3+r.peakJet*.5
 }
 return {g,score:sum/worlds.length,passes,failures}
}
if(isMainThread){
 const all=[]
 for(let j=0;j<8;j++){
   const w=new Worker(__filename,{workerData:j})
   w.on('message',a=>{
     if(a.progress)return console.log(j,a.progress)
     all.push(a)
     console.log(a.height,a.best)
     if(all.length===8){
       all.sort((a,b)=>b.best.score-a.best.score)
       const result={}
       for(const h of [300,500]){
         const b=all.find(a=>a.height===h)
         result[h]={genes:b.best.g,seed:b.seed}
       }
       fs.writeFileSync('rail-training.json',JSON.stringify(all,null,2))
       fs.writeFileSync('railmodels.js','const trainedRail='+JSON.stringify(result,null,2)+';\n')
     }
   })
 }
}else{
 const h=workerData%2?500:300,seed=32870+workerData
 const pool=Array.from({length:84},(_,j)=>scene(h,seed*10000+617*j,{rail:true}))
 let elite=[start,start,start],finalists=[start],history=[]
 for(let i=0;i<100;i++){
   const set=Array.from({length:7},()=>pool[Math.floor(Math.random()*pool.length)])
   const pop=Array.from({length:9},(_,j)=>j<3?elite[j]:elite[j%3].map((v,k)=>{
     const [lo,hi]=bounds[k]
     return Math.min(hi,Math.max(lo,v+(hi-lo)*(Math.random()+Math.random()-1)*(j<7?.13:.34)))
   }))
   const rank=pop.map(g=>fitness(g,set)).sort((a,b)=>b.score-a.score)
   elite=rank.slice(0,3).map(r=>r.g)
   if(i%10===9){finalists.push(elite[0]);history.push(rank[0].score)}
   if(i%50===49)parentPort.postMessage({progress:i+1})
 }
 const check=Array.from({length:100},(_,i)=>scene(h,33120743+i*5303,{rail:true}))
 const best=finalists.map(g=>fitness(g,check)).sort((a,b)=>b.score-a.score)[0]
 parentPort.postMessage({height:h,seed,best,history})
}
