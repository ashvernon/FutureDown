const {Worker,isMainThread,workerData,parentPort}=require('worker_threads')
const {scene}=require('./shortlab.cjs'),fs=require('fs')
const models=['specialists','railmodels'].map((f,i)=>Function(fs.readFileSync(f+'.js','utf8')+';return '+(i?'trainedRail':'roofModels'))())
const tests=[['motor_loss',{failure:3.5}],['outage',{outage:3,interference:.28}],['dim',{light:.21,occlusion:.48}],['gusts',{gust:8,wind:-5}]]
if(isMainThread){
 const rows=[]
 let done=0
 for(let i=0;i<8;i++)new Worker(__filename,{workerData:i}).on('message',data=>{
   rows.push(...data)
   if(++done===8){
     rows.sort()
     fs.writeFileSync('Rail-stress.csv',['height_m,test,rail,seed,result',...rows.map(row=>row.join(','))].join('\n'))
     const count={}
     for(const [h,name,v,s,r] of rows){
       const t=count[[h,name,v]]??={pass:0,abort:0,strike:0,contact:0,other:0}
       t[r==='Stable hover'?'pass':r.startsWith('Abort')?'abort':r.includes('strike')?'strike':r.includes('contact')?'contact':'other']++
     }
     console.table(count)
   }
 })
}else{
 const h=workerData%2?500:300,[name,options]=tests[workerData>>1],rows=[]
 for(let j=0;j<100;j++)for(const v of [0,1]){
   const s=217669189+workerData*130000+j*1093
   const r=scene(h,s,{...options,rail:!!v})(models[v][h].genes,false,j%2)
   rows.push([h,name,v,s,r.reason])
 }
 parentPort.postMessage(rows)
}
