// Review instrumentation is intentionally outside the controller.
const labFields=[
 ['wash','Jet influence',0,2,.05,1,'×'],['urban','Canyon flow',0,2,.05,1,'×'],
 ['light','Camera light',.1,1,.01,1,'×'],['occlusion','Pillar intrusion',0,.9,.01,0,''],
 ['interference','Radar interference',0,1,.01,.12,''],['outage','Radar loss for 1.2 s',0,20,.1,0,'s'],
 ['energy','Initial battery',.1,concept?+concept.battery.toFixed(1):50,.1,concept?+concept.battery.toFixed(1):36,'kWh'],['failure',concept?'Selected pod failure':'Right motor failure',0,20,.1,0,'s'],
 ['release','Across gap',-4,4,.1,1,'m/s'],['side','Along facade',-3,3,.1,0,'m/s'],['spin','Initial tumble',-2,2,.05,0,'rad/s']
]
const customFall=['release','side','spin']
const labPresets={clear:{},wash:{wash:2,urban:1.4},fog:{light:.21,occlusion:.48},blackout:{outage:3,interference:.28},fault:{failure:3.5}}
function resetLab(){for(const [k] of labFields)delete o[k];if(concept)o.energy=concept.battery}
function labForm(values){
 for(const preset of document.querySelectorAll('[data-case]'))preset.removeAttribute('aria-pressed')
 $('labInputs').replaceChildren()
 for(const [key,name,min,max,step,d,unit] of labFields){
   const group={wash:'Airflow',light:'Optical camera',interference:'Radar',energy:'Propulsion',release:'Release motion'}[key]
   if(group){
     const heading=document.createElement('h3')
     heading.textContent=group
     $('labInputs').append(heading)
   }
   const field=document.createElement('div')
   const auto=customFall.includes(key)
   field.innerHTML='<label>'+name+'<output></output><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(values[key]??d)+'"></label>'+(auto?'<label class="auto"><input type="checkbox"> Random</label>':'')
   const slider=field.querySelector('input'),random=field.querySelector('[type=checkbox]')
   slider.id='set-'+key
   slider.setAttribute('aria-label',name)
   function update(){
     fillRange(slider)
     slider.disabled=!!random?.checked
     const reading=slider.disabled?'Auto':!+slider.value&&unit==='s'?'Off':slider.value+' '+unit
     field.querySelector('output').textContent=reading
     slider.setAttribute('aria-valuetext',reading)
   }
   if(auto){random.checked=values[key]==null;random.onchange=update;random.setAttribute('aria-label','Randomise '+name.toLowerCase())}
   slider.oninput=update;update();$('labInputs').append(field)
 }
}
$('labInputs').addEventListener('input',()=>{
 for(const preset of document.querySelectorAll('[data-case]'))preset.setAttribute('aria-pressed','false')
})
for(const button of document.querySelectorAll('[data-case]'))button.onclick=()=>{
 labForm(labPresets[button.dataset.case])
 for (const preset of document.querySelectorAll('[data-case]')) preset.setAttribute('aria-pressed',String(button===preset))
}
function openLab(id){resume=playing;play(false);$(id).showModal();$(id).scrollTop=0}
for(const id of ['conditions','validation','space'])$(id).onclose=()=>{stopOrbit();play(resume)}
$('lab').onclick=()=>{labForm(o);openLab('conditions')}
$('applyLab').onclick=()=>{
 resetLab()
 for(const [key] of labFields){
   const field=$('set-'+key)
   if(!field.disabled)o[key]=+field.value
 }
 resume=true;$('conditions').close();restart();play(true)
}
const readouts=['GUIDANCE','WASH AT ADULT','POWER','BATTERY','ROLL','NET'].map(s=>{
 const box=document.createElement('div')
 box.textContent=s
 const value=document.createElement('b')
 box.append(value);$('flightData').append(box)
 return value
})
function flightReadings(r,i){
 const p=r.track[Math.min(i,r.track.length-1)]
 const values=[i>=r.track.length-1?'Trial complete':p.failed?(p.clutch>=1?'Cross-drive':'Motor failure'):p.abort||(!p.reading?'Standby':p.latched?'Capture':p.lost?'Signal lost':p.reading.system.disagreement>3?'Conflict':'Tracking'),
   p.latched||i>=r.track.length?'—':(p.jet||0).toFixed(2)+' m/s',((p.kw||0)/1000).toFixed(2)+' MW',(p.battery??o.energy??36).toFixed(2)+' kWh',
   ((p.roll||0)*180/Math.PI).toFixed(1)+'°',p.strap?'Restrained':p.net?Math.round(p.net*100)+'%':'Stowed']
 values.forEach((v,j)=>{if(readouts[j].textContent!==v)readouts[j].textContent=v})
}
$('tests').onclick=()=>{

 const reports=[evaluation.baseline,evaluation.software,evaluation.high,evaluation.unguarded,evaluation.tallies]
 const sum=(t,k)=>Object.values(t).reduce((v,r)=>v+r[k],0)
 const table=(heads,rows)=>'<div class="tableWrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
 const names=['V7 · 61%','V8 · 61%','V8 · 80%','V8 · 80% + drive','V8 · drive + reserve']
 const compare=reports.map((t,j)=>[names[j],sum(t,'passes'),(sum(t,'passes')*100/1792).toFixed(1)+'%',sum(t,'hard'),sum(t,'loads'),sum(t,'strikes'),sum(t,'wash'),t['Engine loss'].aborts])
 $('testData').innerHTML='<p>Six populations · 160 generations each · two frozen policies. All five configurations face the same 2,048 unseen releases including 256 decoy scenes. Percentages use all 1,792 rescue attempts.</p>'+
 table(['Setup','Passes','Rate','Hard / side','Over limit','Strikes','Wash','Fault stops'],compare)+
 '<h3>Powered nose dive · stock car, no rail</h3><p>100 paired releases at each height with default weather and the two seeded pilots alternating between releases. At 300 m, mean downward speed three seconds after release rose from 19.0 to 38.7 m/s. A pass requires a stable hover. The last column counts dive passes that also met the 2 g goal.</p>'+
 table(['Height','Glide passes','Dive passes','Dive ≤ 2 g'],[['300 m',0,93,57],['500 m',61,98,79],['750 m',89,98,74]])+
 '<p>At 300 m, four powered runs failed to stabilize, one aborted, and two made hard or side contact. At both taller heights two runs made side contact. These simulation results assume reversible fans and simplified pitch control.</p>'+
 '<h3>Downward launch rail · powered dive off</h3><p>1,000 new falls per height. Each row uses its own trained controller. The rail moves the launch point and camera beyond the edge. Normal light, healthy motors, 5 m/s wind and 2 m/s gusts. Rates include every release.</p><p>Experimental mode. Wind below 2 m/s outward, low charge or a detected motor failure inhibits release. Motor loss during pursuit can still cause a crash. See Rail-stress.csv for separate fault tests.</p>'+
 table(['Tower / rail','Passes','Rate','Stops','Hard / side','Strikes','Over limit','Other'],Object.entries(railResults).map(([k,r])=>[k.slice(0,3)+' m · '+(k.endsWith('1')?'On':'Off'),r.passes,(100*r.passes/r.n).toFixed(1)+'%',r.aborts,r.contacts,r.strikes,r.over,r.other]))+
 '<h3>Rail on · stress tests</h3><p>100 cases per row. Motor failure at 3.5 s, radar outage at 3 s, low light with obstruction, or reversed wind with strong gusts. Held includes no optical lock. Only passes count as rescues.</p>'+
 table(['Height / test','Passes','Stops','Held','Hard / side','Strikes','Other'],Object.entries(stressReport).map(([k,r])=>[k.replace(' ',' m · ').replace('_',' '),r.pass,r.abort,r.hold,r.contact,r.strike,r.other]))+
 '<h3>Rooftop pursuit · powered dive off</h3><p>Four training runs per height, 100 generations each. Each new controller faced the original on 1,000 identical releases per height. Default vehicle, healthy motors, normal lighting, 5 m/s wind and 2 m/s gusts. Live generations are separate.</p>'+
 table(['Tower / pilot','Passes','Stops','Hard / side','Strikes','Over limit','Other'],['300_0','300_1','500_0','500_1'].map(key=>{
 const r=shortResults[key]
 return [key.slice(0,3)+' m · '+(key.endsWith('1')?'Trained':'Original'),r.passes,r.aborts,r.contacts,r.strikes,r.over,r.other]
 }))+
 '<p>Stops are completed aborts. Other outcomes include unstable hover. Without the rail at 300 m neither pilot completed a rescue. The original tower tests at 750 m and 1,000 m passed 87 and 99 out of 100 flights respectively.</p>'+
 '<h3>V8 default · high bay, cross-drive and street reserve</h3>'+
 table(['Scenario','Trials','Locks','Catches','Passes','Aborts','Strikes'],Object.entries(evaluation.tallies).map(([name,r])=>[name,r.n,r.locks,r.contacts,r.passes,r.aborts,r.strikes]))+
 '<p>A pass requires a stable hover within all original load and stroke limits. Hard or side contacts end a trial. Over-limit captures include excess load, dose or net travel. Strikes include buildings, road users and ground. Aborts count completed stops only. Columns can overlap.</p>'+
 '<p>Wash counts trials with simulated jet speeds above 10 m/s at a pedestrian. This is a comparison threshold. Motor aborts count completed stops in fault scenarios. During motor loss, strikes went from '+evaluation.baseline['Engine loss'].strikes+' in V7 to '+evaluation.tallies['Engine loss'].strikes+' in the default V8. Across all trials, road user strikes went from '+sum(evaluation.baseline,'publicHits')+' to '+sum(evaluation.tallies,'publicHits')+'.</p><p class="caution">The trained pilots depend on the higher launch position. An abort leaves the person unrescued. The cross-drive is hypothetical. These simulation results cannot establish human safety.</p><p>Fixed test report · Live training does not change these results. Model '+evaluation.fingerprint+'</p>'
 openLab('validation')
}
let orbitAngle=.64,orbitPitch=.32,orbitTask,orbitFrame=0,orbitLast
const volume=$('volume')
let orbitZoom=1
function scaleReplay(factor){
 orbitZoom=clamp(factor,.25,6)
 $('zoom3').textContent=Number(orbitZoom.toFixed(2))+'×'
 paintOrbit()
}
$('in3').onclick=()=>scaleReplay(orbitZoom*1.5)
$('out3').onclick=()=>scaleReplay(orbitZoom/1.5)
$('zoom3').onclick=()=>scaleReplay(1)
volume.onwheel=e=>{if(!e.ctrlKey){e.preventDefault();scaleReplay(orbitZoom*(e.deltaY<0?1.18:1/1.18))}}
const chosen=()=>reviewRuns()[+$('viewRun').value]
function stopOrbit(){cancelAnimationFrame(orbitTask);orbitTask=0;SkyfallSound.silence();$('runSpace').textContent='Play'}
function orbitSelect(){
 stopOrbit()
 const r=chosen()
 $('spaceTime').max=r.track.length-1
 orbitFrame=Math.max(0,(r.caught||r.track.length-1)-15)
 if(concept&&o.failure)orbitFrame=Math.max(0,r.track.findIndex(p=>p.failed))
 $('peakWash').disabled=!r.peakJet
 paintOrbit()
}
$('inspect3d').onclick=()=>{
 $('viewRun').replaceChildren(...reviewRuns().map((r,i)=>new Option('Agent '+(r.id+1)+' · '+r.reason,i)))
 openLab('space');orbitSelect()
}
$('viewRun').onchange=orbitSelect
$('podFocus').onchange=paintOrbit
$('peakWash').onclick=()=>{
 const r=chosen()
 stopOrbit()
 orbitFrame=Math.max(0,r.track.findIndex(p=>p.jet===r.peakJet))
 paintOrbit()
}
$('washGraph').onpointerdown=e=>{
 const bounds=e.currentTarget.getBoundingClientRect()
 const fraction=clamp(((e.clientX-bounds.left)*900/bounds.width-80)/810,0,1)
 stopOrbit();orbitFrame=Math.round(fraction*(chosen().track.length-1));paintOrbit()
}
function washChart(r,i){
 const graph=$('washGraph').getContext('2d')
 graph.fillStyle='#081221';graph.fillRect(0,0,900,80)
 const top=Math.max(1,Math.ceil(r.peakJet),Math.ceil(r.anticipated||0))
 graph.font='13px Consolas';graph.fillStyle='#b7c9de'
 graph.fillText(top+' m/s',8,18);graph.fillText('0',8,70)
 const x=j=>80+810*j/Math.max(1,r.track.length-1)
 strokePath(graph,[[80,10],[890,10]],'#31425a')
 const end=r.caught||r.track.length-1
 for(const [key,offset,color] of [['anticipation',21,'#83fada'],['jet',0,'#ffc275']]){
   const pts=[]
   for(let j=offset;j<=end;j++)pts.push([x(j),70-60*(r.track[j-offset][key]||0)/top])
   strokePath(graph,pts,color,2)
 }
 strokePath(graph,[[x(i),2],[x(i),78]],'#ffffff')
}
$('spaceTime').oninput=e=>{stopOrbit();orbitFrame=+e.target.value;paintOrbit()}
$('runSpace').onclick=()=>{
 if(orbitTask)return stopOrbit()
 if(orbitFrame>=+$('spaceTime').max)orbitFrame=0
 orbitLast=performance.now();$('runSpace').textContent='Pause'
 function tick(now){
   orbitFrame=clamp(orbitFrame+clamp((now-orbitLast)/1000,0,.1)*60*parseFloat($('speed').value),0,+$('spaceTime').max)
   orbitLast=now;paintOrbit()
   if(orbitFrame>=+$('spaceTime').max)stopOrbit()
   else orbitTask=requestAnimationFrame(tick)
 }
 orbitTask=requestAnimationFrame(tick)
}
volume.onpointerdown=e=>volume.setPointerCapture(e.pointerId)
volume.onpointermove=e=>{
 if(!volume.hasPointerCapture(e.pointerId))return
 orbitAngle+=e.movementX*.012;orbitPitch=clamp(orbitPitch+e.movementY*.009,-1.45,1.45);paintOrbit()
}
function paintOrbit(){
 const r=chosen(),world=currentWorld(),i=clamp(Math.floor(orbitFrame),0,r.track.length-1),p=r.track[i],g=volume.getContext('2d')
 const aboard=r.caught&&i>=r.caught
 const forecast=interceptEstimate(r.track,i)
 $('intercept').textContent=forecast?forecast.label:'Intercept unavailable · requires a closing radar track within 2 seconds of crossing.'
 const q=aboard?p.passenger:r.ownPath[Math.min(i,r.ownPath.length-1)]
 SkyfallSound.update({run:r,frame:i,p,q:q||p,follow:'both',playing:!!orbitTask&&i<r.track.length-1,docked:!!world.scan&&i<world.scan.launch,caught:!!aboard,rho:world.density(p.y),temp:o.temp,wind:world.wind(p.y,i*dt),cross:p.reading?.weather?.cross})
 const close=concept&&$('podFocus').checked
 const centre=close?p:q||p,dx=centre.x-p.x,dy=centre.y-p.y,dz=centre.z-p.z
 const scale=orbitZoom*(close?340/Math.max(concept.length,concept.span):Math.min(15,325/Math.max(1,Math.hypot(dx,dy,dz))))
 if(concept)podReadings($('replayPods'),concept,p)
 const cx=p.x+dx/2,cy=p.y+dy/2,cz=p.z+dz/2
 const a=Math.cos(orbitAngle),b=Math.sin(orbitAngle),cs=Math.cos(orbitPitch),sn=Math.sin(orbitPitch)
 function at({x,y,z}){
   const u=x-cx,v=y-cy,w=z-cz
   return [450+scale*(a*u+b*w),233+scale*(sn*(a*w-b*u)-cs*v)]
 }
 const stroke=(points,col,width=1)=>strokePath(g,points.map(at),col,width)
 const spacing=scale>7?5:scale>2?20:50
 const floor=Math.max(0,cy-140/scale),x0=Math.round(cx/spacing)*spacing,z0=Math.round(cz/spacing)*spacing
 const grid=(j,k)=>({x:x0+j*spacing,y:floor,z:z0+k*spacing})
 g.fillStyle='#071323';g.fillRect(0,0,900,470)
 for(let j=-16;j<=16;j++){
   stroke([grid(-16,j),grid(16,j)],'#19334b')
   stroke([grid(j,-16),grid(j,16)],'#19334b')
 }
 g.font='14px Consolas'
 for(const item of [...world.town,...(floor<5?world.trafficAt(i):[])]){
   const {x,z,r:half,kind}=item,y=item.y??item.h/2,d=item.d??(kind==='Traffic'?1:.32),h=item.b??item.h/2
   const corner=(j,k,l)=>({x:x+j*half,y:y+k*h,z:z+l*d})
   for(const j of [-1,1]){
     stroke([corner(-1,j,-1),corner(1,j,-1),corner(1,j,1),corner(-1,j,1),corner(-1,j,-1)],'#fa987f88')
     for(const k of [-1,1])stroke([corner(j,-1,k),corner(j,1,k)],'#fa987f88')
   }
   if(item.d){g.fillStyle='#ffb18d';g.fillText(kind,...at(item))}
 }
 SkyTraffic.draw3d(g,(i-beginning())*dt,SkyTraffic.config(o.height,o.dock?station(o).x+6.4:o.height*.96,o.dock?o.bayHeight:0),at,scale)
 const gold='#ffc275',mint='#70ffdc'
 const stop=Math.min(i,r.caught||i)
 g.setLineDash([5,5]);stroke(world.path.slice(0,stop+1),'#e3eefe',3.5);g.setLineDash([])
 stroke(r.ownPath.slice(0,stop+1),gold,2)
 if(onRail(o)){
   const point=(x,h)=>({x,y:o.height+h,z:0})
   stroke([point(-6,0),point(-6,6),point(12.75,6)],'#93abc5',3)
   for(const x of [7.25,12.75])stroke([point(x,6),point(x,-6.8)],'#76efd2',2)
 }
 stroke(r.track.slice(0,i+1),mint,2)
 function dot(v,color,label){
   const [x,y]=at(v)
   stroke([v,{...v,y:floor}],color+'77')
   g.fillStyle=color;g.beginPath();g.arc(x,y,4,0,7);g.fill()
   const left=color===gold&&x<=at(p)[0]
   g.textAlign=left?'right':'left'
   g.fillText(label,x+(left?-18:18),y+(color===gold?-23:40))
   g.textAlign='left'
 }
 if(concept){
   const project=(x,y,z)=>[...at({x:p.x+x,y:p.y+y,z:p.z+z}),cs*(a*z-b*x)+sn*y]
   drawFlightFrame(g,concept,p,i,project,scale,close||scale>20,scale<6)
 }else if(flightOpacity(r,i)||r.reason==='Docked'||r.reason.startsWith('Abort')){
   for(const sign of [-1,1]){
     const f=(sign<0?p.left:p.right)||0
     if(!f)continue
     const nozzle={x:p.x+sign*1.45,y:p.y-.43,z:p.z},length=14*Math.sqrt(f/25500)
     for(const j of [-1,0,1]){
       stroke([nozzle,{x:nozzle.x-p.nx*length+j*.13*length,y:nozzle.y-p.ny*length,z:p.z-p.nz*length}],j?'#76c1ff66':'#72f8ffbb',j?1:3)
     }
   }
   dot(p,mint,concept?concept.id:'CAR')
   const [x,y]=at(p)
   car(p,true,i,r,Math.max(.85,scale*vehicle.length/35),x,y,g,false)
 }
 if(q&&!aboard&&fallingOpacity([r],{last:r.ownPath.length-1},i)){
   dot(q,gold,'ADULT')
   g.save();g.translate(...at(q));g.rotate(q.tilt);drawAdult(g,world.person,i*dt,Math.max(10,scale));g.restore()
 }
 if(q&&aboard&&flightOpacity(r,i))dot(q,gold,'ABOARD')
 if(forecast)dot(forecast,'#bbacff','PREDICTED')
 g.fillStyle='#b6cce5';g.fillText('GRID  '+spacing+' m    /    '+floor.toFixed(1)+' m AGL',20,30)
 const axis=(x,y,text,col)=>{strokePath(g,[[78,398],[78+x*40,398+y*40]],col,2);g.fillStyle=col;g.fillText(text,74+x*54,403+y*54)}
 axis(a,-sn*b,'X',mint);axis(0,-cs,'Y',gold);axis(b,sn*a,'Z','#92bbff')
 washChart(r,i)
 $('spaceTime').value=i;fillRange($('spaceTime'))
 $('spaceStatus').textContent=(i*dt).toFixed(2)+' s from release  ·  '+(i===r.track.length-1?r.reason:p.abort?'Abort ordered · '+p.abort:p.lost?'Tracking lost':p.strap?'Restrained':p.reading?'Airborne':'Standby')+'  ·  '+(p.threat?'Obstacle alert · '+p.threat:'Altitude '+p.y.toFixed(1)+' m')
 const shift=r.maxShift>=1?r.maxShift.toFixed(2)+' m':(r.maxShift*100).toFixed(2)+' cm'
 const data=[['Car depth',p.z.toFixed(2)+' m'],['Forecast now',!p.reading||aboard?'—':(p.anticipation||0).toFixed(2)+' m/s'],['Jet at adult',!q||aboard?'—':(p.jet||0).toFixed(2)+' m/s'],['Peak fall shift',shift],['Flight energy',r.used.toFixed(2)+' kWh']]
 $('spaceData').innerHTML=data.map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')
}
