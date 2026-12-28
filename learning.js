const learningStore='skyfall.training.2.'
let populationKey,restoredAt,examRows=[],examJob
function loadLearning(fresh){
 const config=Object.fromEntries(Object.keys(o).sort().filter(k=>!['profile','customBay'].includes(k)&&o[k]!==false&&o[k]!=null).map(k=>[k,o[k]]))
 populationKey=learningStore+evaluation.fingerprint+'.'+JSON.stringify(config)
 restoredAt=0
 if(fresh||o.covered)return null
 try{
   const state=JSON.parse(localStorage.getItem(populationKey))
   const valid=g=>Array.isArray(g)&&g.length===ranges.length&&g.every(Number.isFinite)
   if(!state||!Number.isSafeInteger(state.gen)||!Number.isInteger(state.seed)||!valid(state.champ.g)||
     state.genes.length!==N||!state.genes.every(valid)||state.line.length!==N||
     !state.line.every(n=>Number.isInteger(n.key)&&Array.isArray(n.parents))||
     !Array.isArray(state.history)||!state.tree)return null
   restoredAt=state.gen
   return state
 }catch{return null}
}
function saveLearning(){
 const status=$('saveState')
 if(o.covered){status.textContent='Learning paused · no checkpoint written';return}
 try{
   const keys=Object.keys(localStorage).filter(k=>k.startsWith(learningStore)&&k!==populationKey)
   const time=k=>{try{return JSON.parse(localStorage.getItem(k)).time||0}catch{return 0}}
   keys.sort((a,b)=>time(b)-time(a))
   for(const key of keys.slice(2))localStorage.removeItem(key)
   localStorage.setItem(populationKey,JSON.stringify({...batch.checkpoint,time:Date.now()}))
   status.textContent=(restoredAt?'Resumed G'+restoredAt+' · ':'')+'G'+batch.gen+' saved locally'
 }catch{status.textContent='Session only · browser storage unavailable or full'}
}
function learningTable(id,heads,rows){
 const table=document.createElement('table')
 for(const values of [heads,...rows]){
   const row=table.insertRow()
   for(const v of values){
     const cell=document.createElement(values===heads?'th':'td')
     cell.textContent=v;row.append(cell)
   }
 }
 $(id).className='tableWrap'
 $(id).replaceChildren(table)
}
function drawTree(){
 const tree=batch.checkpoint.tree,visited=new Set()
 function branch(key){
   const node=tree[key],li=document.createElement('li')
   if(!node||visited.has(key)){li.textContent='#'+key+(node?' · shared ancestor':' · archived');return li}
   visited.add(key)
   const parents=node.parents.map(id=>tree[id])
   const best=parents.every(Boolean)&&parents.length?parents.sort((a,b)=>b.fitness-a.fitness)[0]:null
   const delta=best?node.fitness-best.fitness:0
   const text=document.createElement('span')
   text.textContent=(node.rescued?'★ ':'')+'#'+key+' · G'+node.born+' · '+node.fitness.toFixed(2)+(best?' ('+(delta>0?'+':'')+delta.toFixed(2)+')':!parents.length?' · founder':'')
   if(delta>0)text.className='gain'
   li.append(text)
   if(best){
     const j=node.g.reduce((a,v,i)=>Math.abs(v-best.g[i])/(ranges[i][1]-ranges[i][0])>Math.abs(node.g[a]-best.g[a])/(ranges[a][1]-ranges[a][0])?i:a,0)
     const change=document.createElement('small')
     change.textContent='  Gene '+(j+1)+'   '+best.g[j].toFixed(3)+' → '+node.g[j].toFixed(3)
     li.append(change)
   }
   if(parents.length){
     const ul=document.createElement('ul')
     ul.append(...node.parents.map(branch));li.append(ul)
   }
   return li
 }
 const root=document.createElement('ul')
 root.append(branch(+$('lineage').value))
 $('ancestry').replaceChildren(root)
}
$('lineage').onchange=drawTree
function learningSection(id){
 for (const button of $('learningSections').children){
   const target=button.getAttribute('aria-controls')
   button.setAttribute('aria-pressed',String(id===target))
   $(target).hidden=id!==target
 }
}
for (const button of $('learningSections').children) button.onclick=()=>learningSection(button.getAttribute('aria-controls'))
$('learnOpen').onclick=()=>openLearning('blindPanel')
$('agentOutcomes').onclick=()=>openLearning('outcomesPanel')
function openLearning(section){
 learningSection(section)
 $('examFaultNote').textContent=concept&&o.failure?
   'Pod '+(o.faultPod+1)+' fails at '+o.failure+' s on every flight. Radar outage has a 20% chance.':
   'Motor loss has a 10% chance and radar outage 20%.'

 const {champ,runs,gen}=batch
 $('learnSummary').textContent=(concept?concept.id+' · ':'')+'Generation '+gen+' · Champion #'+champ.key+' · '+champ.fitness.toFixed(2)+' fitness · '+runs.filter(meetsGoal).length+' of '+runs.length+' agents rescued within 2 g on this flight · '+$('saveState').textContent
 $('lineage').replaceChildren(...runs.map(r=>new Option('Agent '+(r.id+1)+' · #'+r.key+' · '+r.fitness.toFixed(2),r.key)))
 const tree=batch.checkpoint.tree
 const improvements=Object.values(tree).filter(n=>n.parents.length&&n.parents.every(k=>tree[k]?.fitness<n.fitness)&&!runs.some(r=>r.key===n.key))
 for(const n of improvements.reverse().slice(0,60))
   $('lineage').add(new Option('Improved · G'+n.born+' · #'+n.key+' · '+n.fitness.toFixed(2),n.key))
 drawTree()
 learningTable('reviewTable',['Agent','Outcome','Flight evidence'],runs.map(r=>[r.id+1,r.reason,flightDiagnosis(r)]))
 examRows=[];$('examExport').disabled=true;$('examStatus').textContent='';$('examCounts').replaceChildren();$('examBar').hidden=true
 openLab('learning')
}
function finishExam(message){
 examJob?.terminate();examJob=null
 $('examStop').disabled=true
 $('examQuick').disabled=$('examFull').disabled=false
 $('examExport').disabled=!examRows.length
 if(message)$('examStatus').textContent=message
}
$('learning').onclose=()=>{finishExam();play(resume)}
$('examStop').onclick=()=>finishExam('Stopped after '+examRows.length+' flights · partial sample')
function startExam(total){
 const scripts=Array.from(document.scripts)
 const core=scripts.slice(scripts.findIndex(s=>s.hasAttribute('data-model')),scripts.findIndex(s=>s.hasAttribute('data-end'))+1)
 const code=[...core,document.querySelector('script[data-gentle]'),document.querySelector('script[data-exams]')].map(s=>s.src?'importScripts('+JSON.stringify(s.src)+');':s.textContent).join('\n')
 examRows=[]
 $('examQuick').disabled=$('examFull').disabled=$('examExport').disabled=true
 $('examStop').disabled=false
 $('examCounts').replaceChildren()
 Object.assign($('examBar'),{hidden:false,max:total,value:0})
 $('examStatus').textContent='Starting examination…'
 const error=()=>finishExam('Worker unavailable. Open the bundled Skyfall.html or serve index.html over HTTP.')
 try{
   const url=URL.createObjectURL(new Blob([code+'\nexamWorker()'],{type:'text/javascript'}))
   examJob=new Worker(url);URL.revokeObjectURL(url)
   examJob.onerror=error
   examJob.onmessage=({data})=>{
     examRows.push(...data)
     const n=examRows.length,counts={},pct=x=>(100*x).toFixed(1)+'%'
     let passes=0,within=0
     for(const r of examRows){passes+=r.pass;within+=r.withinTarget;counts[r.outcome]=(counts[r.outcome]||0)+1}
     $('examBar').value=n
     $('examStatus').textContent=n+' / '+total+' flights · '+within+' rescues within 2 g · '+passes+' total passes ('+pct(passes/n)+')'+(n===total?' · 95% Wilson interval for passes '+passInterval(passes,n).map(pct).join(' – '):'')
     learningTable('examCounts',['Outcome','Flights','Share'],Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v,pct(v/n)]))
     if(n===total)finishExam()
   }
   examJob.postMessage({config:o,g:batch.champ.g,total})
 }catch{error()}
}
$('examQuick').onclick=()=>startExam(100)
$('examFull').onclick=()=>startExam(2000)
$('examExport').onclick=()=>{
 const keys=Object.keys(examRows[0])
 const csv=[keys,...examRows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 link.download='Skyfall-'+(concept?concept.id+'-':'')+'G'+batch.gen+'-controller-'+batch.champ.key+'.csv'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

// Review-only, constant-velocity projection to the cradle plane.
// Compare independent timestamps at a common target time, without future samples.
function interceptEstimate(track,i){
 const packet=track[i]?.reading
 if(!packet?.radar||track[i].latched||track[i].abort)return null
 const {radar:r,nav,clock,system}=packet
 const age=clock-r.stamp,closing=nav.v-r.v
 if(closing<=0||system.disagreement>3)return null
 const t=(r.y+r.v*age-nav.y-.7-r.span/2)/closing
 if(t<=0||t>2)return null
 const project=s=>{
   const h=clock+t-s.stamp
   return {x:s.x+h*s.u,y:s.y+h*s.v,z:s.z+h*s.w}
 }
 const point=project(r)
 if(point.y<=0)return null
 let spread=0,samples=0,last
 for(let j=i;j>=Math.max(0,i-18);j--){
   const p=track[j].reading,s=p?.radar
   if(!s||s.stamp===last||p.system.disagreement>3)continue
   last=s.stamp
   const q=project(s)
   spread+=Math.hypot(q.x-point.x,q.y-point.y,q.z-point.z)**2
   samples++
 }
 const rms=Math.sqrt(spread/samples)
 const confidence=samples<3||age>.15||rms>1.25||t>1.5?'Low':rms<.45&&t<.75&&age<.1?'High':'Medium'
 const coords=[point.x,point.y,point.z].map(v=>v.toFixed(1)).join(', ')
 return {...point,label:'Predicted crossing in '+t.toFixed(2)+' s · XYZ ('+coords+') m · '+confidence+' confidence · '+samples+' radar samples'+(samples>1?' · '+rms.toFixed(2)+' m RMS spread':'')+' · constant velocity, not a rescue probability.'}
}
