const {Worker,isMainThread,workerData,parentPort}=require('worker_threads')
const fs=require('fs')
const {base,station,environment,adult,seed,modelFingerprint}=require('./lab.cjs')
const {models}=require('./policies.json')
const legacy=require('./v7-policies.json').models
const groups=['Nominal','Low light','Occluded','Crosswind','Outage','Engine loss','Decoys','Mixed']
const configs=['V7','V8 original bay','V8 high bay','V8 high bay + cross-drive','V8 guarded']
if(isMainThread){
 const fingerprint=modelFingerprint()
 const all=[],results=[]
 for(let i=0;i<8;i++){
 new Worker(__filename,{workerData:i}).on('message',({band,rows,counts})=>{
 console.log(groups[band],counts.map(r=>[r.passes,r.strikes,r.aborts,r.hard]))
 all.push({band,counts});results.push(...rows)
 if(all.length!==8)return
 all.sort((a,b)=>a.band-b.band)
 const [baseline,software,high,unguarded,tallies]=configs.map((_,j)=>Object.fromEntries(all.map(a=>[groups[a.band],a.counts[j]])))
 fs.writeFileSync('benchmark.js','const evaluation='+JSON.stringify({fingerprint,models,baseline,software,high,unguarded,tallies},null,2)+';\n')
 const header='trial,policy,configuration,group,seed,adult_id,height_m,wind_mps,gust_mps,release_mps,side_mps,spin_radps,mass_kg,failure_s,outage_s,lock_s,outcome,pass,abort_order,impact_mps,catch_g,brake_g,peak_g,dose,stroke_m,peak_head_g,wash_mps,shift_m,public_wash_mps,kwh'
 fs.writeFileSync('V8-trials.csv',[header,...results.sort((a,b)=>a[0]-b[0]).map(row=>row.join(','))].join('\n'))
 for(const t of [baseline,software,high,unguarded,tallies])console.log(Object.fromEntries(Object.keys(t.Nominal).map(k=>[k,Object.values(t).reduce((s,a)=>s+a[k],0)])))
 })
 }
}else{
 const band=workerData, rows=[],counts=configs.map(()=>({n:0,locks:0,passes:0,aborts:0,strikes:0,contacts:0,hard:0,loads:0,publicHits:0,wash:0}))
 for(let id=band;id<2048;id+=8)for(let c=0;c<5;c++){
 const s=351783226+id*7919
 seed(s)
 const unit=Math.random
 const o={...base,legacy:c===0,bayFraction:c>=2?.8:.61,guard:c===4,drive:c>=3,mass:c>=3?1825:1760,profile:5000001+id,height:band===0?300:Math.round(180+unit()*460),wind:band===3?12+unit()*7:unit()*10-2,gust:1+unit()*3,
 light:band===1?.12+unit()*.19:band===7?.35:1,occlusion:band===2?.3+unit()*.42:band===7?.52:0,
 interference:band===7?.49:.12,failure:band===5?2+unit()*3:0,outage:band===4?2+unit()*2:0,empty:band===6,
 release:band===7?unit()*4-2:unit()*1.5+.3,side:unit()*2-1,spin:unit()*1.3-.65}
 const world=environment(o,adult(o.profile)),which=(id>>3)%2
 const r=world.fly((c?models:legacy)[which].genes,station(o))
 if(!isFinite(r.score))throw Error('bad flight')
 const t=counts[c]
 t.n++;t.wash+=+(r.peakPublic>10);t.locks+=+isFinite(world.scan.lock);t.passes+=+!!r.save;t.aborts+=+r.reason.startsWith('Abort')
 t.strikes+=+r.reason.includes('strike');t.contacts+=+!!r.caught;t.hard+=+r.reason.includes('contact');t.loads+=+!!(r.caught&&(r.catchPeak>4||r.brakePeak>3.35||r.dose>9||r.stroke>.52));t.publicHits+=+/Traffic|Pedestrian/.test(r.reason)
 rows.push([id,which,configs[c],groups[band],s,o.profile,o.height,o.wind,o.gust,o.release,o.side,o.spin,o.mass,o.failure,o.outage,isFinite(world.scan.lock)?world.scan.lock/60:'',r.reason,+!!r.save,r.abort,r.impact,r.catchPeak,r.brakePeak,r.peak,r.dose,r.stroke,r.segments?.[0],r.peakJet,r.maxShift,r.peakPublic,r.used])
 }
 parentPort.postMessage({band,rows,counts})
}
