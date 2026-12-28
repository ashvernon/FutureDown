// Post-flight analysis only. None of these measurements are pilot inputs.
function inventory(){
 const p=currentWorld().person
 const weight=m=>m<.01?(m*G*1000).toFixed(2)+' mN':(m*G).toFixed(2)+' N'
 const list=[['Car',o.mass],['Adult',p.mass],['Loaded car',o.mass+p.mass],['Gull',gullSpec.mass],['Leaf',leafSpec.mass]]
 return list.map(([k,m])=>k+' · '+(m<1?(m*1000).toFixed(3)+' g':m.toFixed(1)+' kg')+' · '+weight(m)).join('<br>')
}
$('info').onclick=()=>{resume=playing;play(false);$('inventory').innerHTML=inventory();$('help').showModal()}
$('safety').onclose=()=>play(resume)
const reviewRuns=()=>replaying?[record]:batch.runs
const selection=()=>reviewRuns()[Number($('agent').value)]
$('review').onclick=()=>{
 resume=playing;play(false)
 $('agent').replaceChildren(...reviewRuns().map((r,j)=>new Option('Agent '+(r.id+1)+' · '+r.reason,j)))
 $('reviewTitle').textContent='Full trial  /  Generation '+(replaying?record.gen:batch.gen)+'  /  Adult '+currentWorld().person.id
 $('safety').showModal();$('safety').scrollTop=0
 assess()
}
$('agent').onchange=assess
function assess(){
 const r=selection(),world=currentWorld(),p=world.person
 const end=r.track.at(-1),free=r.ownPath.at(-1),load=r.trace.length>0
 $('download').disabled=!load
 const struck=/strike/.test(r.reason)
 const collision=r.caught&&struck
 const impact=r.impact>0
 let explanation
 if(!r.caught){
   if(impact)explanation='Unrestrained contact at '+r.impact.toFixed(2)+' m/s relative speed. Stopping distance and contact site are unknown. The model ends here.'
   else explanation='No capture. The separate fall trajectory reaches the '+(free.x<=-18?'tower wall':'ground')+' at '+speed3(free).toFixed(1)+' m/s. The impact pulse is unresolved.'
 }else if(collision)explanation='Collision with the passenger aboard. Values below end before the collision impulse. Structural crush and secondary impacts are unknown.'
 else if(r.save)explanation='Hover held for at least one second. The modeled exposure stayed inside the selected design limits.'
 else explanation='The flight failed the rescue criteria. Review passenger loads and the final vehicle state.'
 const tag=(title,body)=>'<div><span>'+title+'</span><b>'+body+'</b></div>'
 let html='<h3 class="'+(r.save?'':'warning')+'">'+r.reason+'</h3><p>'+explanation+'</p>'
 html+='<div class="summary">'+tag('Adult',p.mass.toFixed(1)+' kg')+tag('Contact energy',impact?r.energy.toFixed(1)+' J':'—')+tag('Min. wall gap',Number.isFinite(r.clearance)?Math.max(0,r.clearance).toFixed(2)+' m':'—')+tag('Final car speed',speed3(end).toFixed(1)+' m/s')+'</div>'
 if(r.guide)html+='<h3>Launch rail</h3><div class="summary">'+tag('Exit speed',r.guide.exit.toFixed(1)+' m/s')+tag('External energy',(r.guide.joules/36e5).toFixed(3)+' kWh')+tag('Motor peak',(r.guide.peak/1000).toFixed(1)+' kW')+'</div>'
 html+='<h3>Flight and public exposure</h3><div class="summary">'+tag('Energy used',r.used.toFixed(2)+' kWh')+tag('Peak jet at adult',r.peakJet.toFixed(2)+' m/s')+tag('Fall shift',r.maxShift.toFixed(3)+' m')+tag('Jet at pedestrians',r.peakPublic.toFixed(2)+' m/s')+tag('Obstacle gap',isFinite(r.closest)?r.closest.toFixed(1)+' m':'—')+tag('Lost samples',r.dropouts)+tag('Range spikes',r.conflicts)+tag('Abort order',r.abort||'—')+'</div>'
 if(load)html+='<h3>Segment peaks · specific acceleration</h3><div class="summary">'+r.segments.map((v,j)=>tag(regions7[j],v.toFixed(2)+' g')).join('')+'</div><p>Peak rebound '+r.rebound.toFixed(2)+' m/s · Maximum link force '+r.maxLink.toFixed(0)+' N. These values describe the simplified linked masses.</p>'
 html+='<h3>Potential injuries by seriousness</h3><p>Review priorities for this mechanism. Injury occurrence is unknown.</p>'
 let uncontrolled=!r.caught||collision||r.reason==='Cradle bottomed'
 const row=(priority,title,why)=>'<div class="hazard"><b>'+priority+'</b><div><strong>'+title+'</strong>'+why+'</div></div>'
 html+=row('01','Severe head or cervical spine injury',uncontrolled?'Uncontrolled contact warrants review. Head impact and neck bending are unresolved.':'Segment acceleration leaves neck bending and head contact unresolved. A restrained torso does not rule out head contact.')
 html+=row('02','Chest or abdominal trauma with internal bleeding',load?'Peak cradle force '+(r.peakForce/1000).toFixed(2)+' kN. Local pressure and organ loading are unknown.':'No restraint force history. The site and duration of impact are unknown.')
 html+=row('03','Vertebral, pelvic or limb fractures',load?'Vertical peak '+r.verticalPeak.toFixed(2)+' g · lateral peak '+r.lateralPeak.toFixed(2)+' g. Bone and joint loads remain unknown.':'No local compression, bending or joint forces were resolved.')
 html+=row('04','Bruising, abrasions or muscle strain',load?'Cradle travel reached '+(r.stroke*100).toFixed(1)+' cm. Contact area and skin shear are not modeled.':'Surface friction and soft tissue deformation are not modeled.')
 if(load){
   html+='<h3>Exposure against design limits</h3>'
   const tests=[['Catch peak','catchPeak','g'],['Braking peak','brakePeak','g'],['Load dose','dose','g²·s'],['Cradle travel','stroke','m']]
   const measured=tests.filter(t=>t[1]!=='brakePeak'||r.trace.length>84)
   for(const [name,k,unit] of measured.sort((a,b)=>r[b[1]]/limits[b[1]]-r[a[1]]/limits[a[1]])){
     let ratio=r[k]/limits[k]
     html+='<div class="exposure"><span>'+name+'</span><i><u style="width:'+Math.min(100,ratio*100)+'%;background:'+(ratio>1?'#ff9c79':'#83fada')+'"></u></i><b>'+r[k].toFixed(2)+' / '+limits[k]+' '+unit+'</b></div>'
   }
   html+='<div class="summary">'+tag('Time above 2 g',r.above2.toFixed(3)+' s')+tag('Vertical impulse',r.impulse.toFixed(0)+' N·s')+tag('Vertical response',r.indexPeak.toFixed(2))+tag('Load samples',r.trace.length)+'</div>'
   html+='<p>Values cover the simulated cradle phase only. The vertical response is an experimental proxy. CSV samples start at capture, 240 per second. Positive axes point right, up and along the facade.</p>'
 }else html+='<p>Cradle loads and vertical response are unavailable. Missing values do not indicate zero exposure.</p>'
 $('assessment').innerHTML=html
}
$('download').onclick=()=>{
 const r=selection(),p=currentWorld().person
 const header='agent,profile,adult_kg,car_kg,time_since_catch_s,lateral_specific_g,vertical_specific_g,resultant_g,force_x_N,force_y_N,force_N,travel_m,vertical_response,depth_specific_g,force_z_N'
 const csv=[header,...r.trace.map(row=>[r.id+1,p.id,p.mass,o.mass,...row].join(','))].join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
 a.download='Skyfall-V8-'+p.id+'-agent-'+(r.id+1)+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
