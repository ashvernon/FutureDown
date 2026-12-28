const {Worker,isMainThread,workerData,parentPort}=require('worker_threads')
const fs=require('fs')
const {seed,base,station,environment,modelFingerprint}=require('./lab.cjs')
const bounds=[[.43,.86],[10,30],[1.45,2.65],[1.6,5],[.65,2.2],[.4,1.9],[2,2.85],[.12,.62],[1.5,3],[1.5,4],[.55,.84],[.25,1.5],[.06,.21],[.58,1.14]]
const start=[.8,20,2,3,.8,1,2.5,.26,2.4,2,.76,.45,.12,.91]
function cases(n){
 return Array.from({length:n},(_,j)=>{
 const h=j%4===0?300:200+Math.random()*400
 const drive=j%3!==1
 const o={...base,drive,mass:drive?1825:1760,wind:Math.random()*16-2,gust:1+Math.random()*3,height:h,release:.25+Math.random()*1.65,side:2*Math.random()-1,outage:j%7===3?2.5:0,failure:j%7===6?2+3*Math.random():0}
 o.bayFraction=.80
 return [environment(o),station(o)]
 })
}
function score(g,set){
 let total=0,ok=0
 for(const [w,p] of set){
 const r=w.fly(g,p)
 ok+=!!r.save
 total+=r.save?280+r.score*.5:r.reason.startsWith('Abort')?0:r.reason.includes('strike')?-150:r.impact&&!r.caught?-90:r.score*.2
 total-=Math.min(35,r.peakJet*.4)+Math.min(30,r.peakPublic)
 if(r.caught)total-=Math.max(0,r.peak-2.6)*7+Math.max(0,r.segments[0]-3)*10
 }
 return {genes:g,fitness:total/set.length,passes:ok}
}
if(isMainThread){
 const all=[]
 for(let i=0;i<6;i++){
 const worker=new Worker(__filename,{workerData:15083+i})
 worker.on('message',m=>{
 if(m.progress)return console.log(i,m.progress)
 all.push(m)
 if(all.length===6){
 all.sort((a,b)=>a.seed-b.seed)
 const models=all.sort((a,b)=>b.trainingFitness-a.trainingFitness).slice(0,2)
 const fingerprint=modelFingerprint()
 fs.writeFileSync('policies.json',JSON.stringify({fingerprint,models},null,2))
 fs.writeFileSync('V8-training.json',JSON.stringify(all,null,2))
 console.log('Frozen',models.map(m=>[m.seed,m.genes,m.trainingFitness]))
 }
 })
 }
}else{
 seed(workerData)
 const pool=cases(70)
 let elite=[start,start,start],archive=[],history=[]
 for(let j=0;j<160;j++){
 const slice=Array.from({length:6},(_,k)=>pool[7*Math.floor(Math.random()*10)+(k+j)%7])
 const candidates=Array.from({length:9},(_,k)=>k<3?elite[k]:elite[k%3].map((x,d)=>{
 const [lo,hi]=bounds[d],step=k===8?.24:.08
 return Math.max(lo,Math.min(hi,x+(hi-lo)*step*(Math.random()+Math.random()-1)))
 }))
 const ranked=candidates.map(g=>score(g,slice)).sort((a,b)=>b.fitness-a.fitness)
 elite=ranked.slice(0,3).map(r=>r.genes)
 if(j%10===9){archive.push(elite[0]);history.push([j+1,ranked[0].fitness])}
 if(j%40===39)parentPort.postMessage({progress:j+1})
 }
 seed(438811)
 const selection=cases(56)
 const best=archive.map(g=>score(g,selection)).sort((a,b)=>b.fitness-a.fitness)[0]
 parentPort.postMessage({seed:workerData,genes:best.genes,trainingFitness:best.fitness,selectionPasses:best.passes,history})
}
