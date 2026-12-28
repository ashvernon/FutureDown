const $=id=>document.getElementById(id)
const concept=readConcept()
applyConcept(concept)
let o={guard:true,dock:true,bayFraction:.8,drive:true},next,batch,record,frame=0,playing=true,solo=false,replaying=false,dirty=true
if(concept){
 const d=concept
 o.design=d
 o.energy=d.battery
 o.drive=$('drive').checked=false
 $('conceptPanel').hidden=false
 $('conceptName').textContent=d.f.name+' · '+d.id
 $('conceptStats').textContent=d.n+' pods · '+d.empty.toFixed(0)+' kg · '+(d.rated/1000).toFixed(1)+' kN · '+d.battery.toFixed(1)+' kWh'
 $('tests').textContent='Stock V8 results'
 $('drive').parentElement.style.display='none'
 $('driveAlert').style.display='none'
 o.faultPod=0
 d.layout.forEach((_,j)=>$('faultPod').add(new Option('Pod '+(j+1),j)))
 $('faultPod').onchange=()=>{
   o.faultPod=+$('faultPod').value
   if(o.failure){restart();play(true)}
 }
 $('faultTime').onchange=()=>{
   $('faultTime').value=clamp(+$('faultTime').value||3.5,.1,20).toFixed(1)
   if(o.failure){o.failure=+$('faultTime').value;restart();play(true)}
 }
 $('podReplay').onclick=()=>$('inspect3d').click()
 $('podFault').onclick=()=>$('faultRun').click()
 $('podFocusLabel').hidden=false
 $('quickConcept').onclick=()=>{$('learnOpen').click();$('examQuick').click();$('examStatus').scrollIntoView({block:'center'})}
}
const beginning=()=>o.dock?-preRoll:0
$('mode').onchange=()=>{
 o.roof=$('mode').value==='roof';o.dock=$('mode').value!=='free'
 o.dive=o.roof&&!concept&&!o.rail&&$('dive').checked
 if(o.roof){$('follow').value='both';setZoom(4)}else setZoom(0)
 solo=false;restart();play(true)
}
const settings=[
 ['height','Tower height',150,1000,10,300,'m'],
 ['bayHeight','Bay tower height',100,1000,1,264,'m'],
 ['wind','Wind speed',-15,20,1,5,'m/s'],
 ['gust','Gust amplitude',0,10,1,2,'m/s'],
 ['temp','Air temperature',-20,45,1,15,'°C'],
 ['pressure','Surface pressure',750,1050,1,1013,'hPa'],
 concept?['mass','Base mass',400,4000,.1,+concept.empty.toFixed(1),'kg']:['mass','Base car mass',900,2200,10,1760,'kg'],
 concept?['thrust','Total thrust',5,150,.01,+(concept.rated/1000).toFixed(2),'kN']:['thrust','Total thrust',20,65,1,51,'kN']]
for(let [k,label,min,max,step,d,unit] of settings){
 let el=document.createElement('label')
 el.innerHTML=label+'<output></output><input type="range" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+d+'">'
 const target=['mass','thrust'].includes(k)?'vehicleSettings':['height','bayHeight'].includes(k)?'sliders':'weatherSettings'
 $(target).append(el)
 let input=el.lastChild
 input.id='control-'+k
 input.oninput=()=>{el.querySelector('output').value=input.value+' '+unit;fillRange(input)}
 input.onchange=()=>{
   o[k]=+input.value+(k==='mass'&&o.drive?65:0);el.querySelector('output').value=input.value+' '+unit
   if(k==='bayHeight')o.customBay=true
   if(k==='height'&&!o.customBay){
     const bayControl=$('control-bayHeight').parentElement
     o.bayHeight=Math.round(o.height*.88)
     bayControl.lastChild.value=o.bayHeight
     bayControl.lastChild.oninput()
   }
   restart()
 }
 o[k]=d+(k==='mass'&&o.drive?65:0);el.querySelector('output').value=d+' '+unit
}
$('dive').parentElement.hidden=!!concept
$('dive').onchange=()=>{
 o.dive=$('dive').checked
 if(o.dive)o.rail=$('rail').checked=false
 restart();play(true)
}
$('rail').onchange=()=>{
 o.rail=$('rail').checked
 o.dive=!concept&&!o.rail&&$('dive').checked
 restart();play(true)
}
$('drive').onchange=()=>{o.drive=$('drive').checked;o.mass=+$('control-mass').value+(o.drive?65:0);restart();play(true)}
$('highBay').onchange=()=>{o.bayFraction=$('highBay').checked?.8:.61;restart();play(true)}
$('faultRun').onclick=()=>{o.failure=o.failure?0:concept?+$('faultTime').value:3.5;restart();play(true)}
for(const button of document.querySelectorAll('[data-roof]'))button.onclick=()=>{
 const slider=$('control-height')
 slider.value=button.dataset.roof;slider.oninput();slider.onchange();setZoom(5);$('follow').value='both';play(true)
}
function currentWorld(){return replaying?record.world:batch.world}
function profilePanel(){
 $('roofPanel').hidden=!o.roof
 if(o.roof){
   $('dive').disabled=!!o.rail
   $('dive').parentElement.hidden=!!concept||!!o.rail
   $('diveState').hidden=!o.dive
   for(const button of document.querySelectorAll('[data-roof]'))button.setAttribute('aria-pressed',String(+button.dataset.roof===o.height))
   const trial=railResults[o.height+(o.rail?'_1':'_0')]
   $('railState').hidden=!o.rail
   $('roofLabel').textContent=trial?o.height+' m · Trained pursuit':'Rooftop pursuit'
   $('roofText').textContent=o.rail&&!trial?'Transferred rail pilot · untested height. Use 300 or 500 m for benchmark results.':trial?(trial.passes+' / '+trial.n+' passes in default-condition tests. '+(trial.passes?'Compare under Analysis → V8 results.':'The pilot ran out of room to pass and brake.')):'Original rooftop guidance. Choose 300 or 500 m for the trained pilots.'
 }
 if(o.roof&&o.dive){
   $('roofLabel').textContent=o.height+' m · Powered pursuit'
   $('roofText').textContent='Experimental reversible fans drive the car down past the adult. Training adjusts dive duration and nose angle.'
 }
 if(concept&&o.roof)$('roofText').textContent='Stock pursuit pilot transferred to '+concept.id+'. Run flights for design-specific results.'
 $('highBay').parentElement.hidden=!!o.roof||!o.dock
 $('highBay').disabled=!o.dock||!!o.roof
 $('bayAlert').hidden=o.roof||!o.dock||station(o).y>=.79*o.height
 $('driveAlert').hidden=o.drive
 $('faultRun').textContent=o.failure?'Clear motor loss · '+o.failure+' s':'Test motor loss at 3.5 s'
 $('faultRun').style.color=o.failure?'#ffc275':''
 if(concept){
   if(o.failure)$('faultTime').value=o.failure
   $('podFault').textContent=o.failure?'Clear fault':'Fail motor'
   $('faultRun').textContent=o.failure?'Clear pod '+(o.faultPod+1)+' fault':'Fail pod '+(o.faultPod+1)+' at '+$('faultTime').value+' s'
 }

 const world=currentWorld(),p=world.person
 $('profile').value=p.id
 $('pin').checked=!!o.profile
 $('profile').disabled=$('pin').disabled=replaying
 syncSetup()
 $('stature').textContent=(p.height*100).toFixed(1)+' cm'
 $('payload').textContent=p.mass.toFixed(1)+' kg'
 $('pose').textContent=p.stance
 let terminal=Math.sqrt(2*p.mass*G/(world.density(0)*p.area))
 let loaded=o.mass+p.mass
 $('spec').innerHTML=o.mass+' kg · '+(concept?concept.n+' pods':'Twin thrusters')+' · '+(o.thrust/(concept?.n??2)).toFixed(2)+' kN each · Air '+world.density(0).toFixed(2)+' kg/m³'+
   '<br>'+(p.coat?'Jacket':'Light clothing')+' · Release '+(o.release??p.speed).toFixed(2)+' m/s'+
   '<br>Terminal speed ≈ '+terminal.toFixed(1)+' m/s · Loaded '+loaded.toFixed(0)+' kg'+
   '<br>Loaded thrust / weight '+(o.thrust*1000/loaded/G).toFixed(2)+
   (o.thrust*1000<loaded*G?' · <span style="color:#ffba66">Cannot hover</span>':'')
}
$('pin').onchange=()=>{o.profile=$('pin').checked?batch.world.person.id:undefined}
let editingWhilePlaying=false
$('profile').onfocus=()=>{editingWhilePlaying=playing;play(false)}
$('profile').onblur=()=>{if(editingWhilePlaying)play(true)}
$('profile').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
$('profile').onchange=e=>{
 if(!e.target.value||!e.target.validity.valid){e.target.value=batch.world.person.id;return}
 o.profile=Number(e.target.value);generation();play(true)
}
$('another').onclick=()=>{
 o.profile=$('pin').checked?adult().id:undefined
 generation();play(true)
}
function generation(n=1){
 for(let j=0;j<n;j++){
  batch=next()
  for(let r of batch.runs)if(!record||r.score>record.score)record={...r,gen:batch.gen,world:batch.world}
 }
 replaying=false;frame=beginning();dirty=true
 saveLearning()
 $('seek').min=frame
 focusMode()
 profilePanel()
 $('seek').max=batch.frames
 $('gen').textContent=String(batch.gen).padStart(3,'0')
 let [a,b]=batch.history.at(-1)
 $('best').textContent=a.toFixed(1);$('mean').textContent=b.toFixed(1)
 $('trainingGen').textContent=$('gen').textContent
}
function restart(fresh=false){
 $('control-bayHeight').parentElement.hidden=!o.dock
 o.gTraining=2
 next=experiment(o,gentleSeeds(evaluation.models),loadLearning(fresh));record=null;generation()
}
function play(v){
 playing=v
 if(!v)SkyfallSound.silence()
 $('play').dataset.playing=String(v)
 $('play').title=v?'Pause flight':'Play flight'
 $('play').setAttribute('aria-label',$('play').title)
}
function focusMode(){
 $('flightKey').lastElementChild.hidden=solo||replaying
 $('focus').textContent=replaying?'Exit replay':solo?'Lead only':'All agents'
 $('focus').setAttribute('aria-pressed',String(replaying||solo))
 $('focus').title=replaying?'Return to current generation':solo?'Show all agents':'Show only the lead agent'
}
$('play').onclick=()=>{if(frame>=+$('seek').max)frame=beginning();play(!playing)}
$('seek').oninput=e=>{frame=+e.target.value;play(false)}
$('redo').onclick=()=>{frame=beginning();play(true)}
$('focus').onclick=()=>{if(replaying){frame=beginning();replaying=false;$('seek').max=batch.frames;profilePanel()}else solo=!solo;focusMode()}
$('replay').onclick=()=>{replaying=true;frame=beginning();$('seek').max=record.track.length-1;profilePanel();focusMode();play(true)}
$('train').onclick=()=>{generation(10);play(true)}
$('skip').onclick=()=>{generation();play(true)}
$('restart').onclick=()=>{restart(true);play(true)}
$('reset').onclick=()=>{
 resetLab()
 o.rail=$('rail').checked=false
 $('dive').checked=true
 o.dive=o.roof&&!concept
 o.covered=$('cover').checked=false
 o.customBay=false
 o.drive=$('drive').checked=!concept
 o.bayFraction=.8
 $('highBay').checked=true
 if(concept){o.faultPod=0;$('faultPod').value=0;$('faultTime').value='3.5'}
 for(const [k,,,,,d] of settings){
   o[k]=d+(k==='mass'&&o.drive?65:0)
   const input=$('control-'+k)
   input.value=d
   input.oninput()
 }
 restart()
 play(true)
}
let resume
$('help').onclose=()=>play(resume)
function fit(canvas){
 let w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio
 canvas.width=w*d;canvas.height=h*d
 let c=canvas.getContext('2d');c.scale(d,d);return [c,w,h]
}
function graph(){
 if($('training').hidden||$('chart').hidden||!batch)return
 let [c,w,h]=fit($('chart')),data=batch.history.slice(-100)
 c.font='10px Consolas'
 for(let v of [0,50,100]){
  let y=8+(100-v)*.78
  c.fillStyle='#74849d';c.fillText(v,0,y+3);c.fillStyle='#273143';c.fillRect(26,y,w-26,1)
 }
 for(let j of [1,0]){
  c.beginPath();let x,y
  data.forEach((p,i)=>{x=28+i*(w-32)/Math.max(9,data.length-1);y=86-p[j]*.78;c.lineTo(x,y)})
  c.strokeStyle=c.fillStyle=j?'#83baff':'#83fada';c.lineWidth=2;c.stroke()
  c.beginPath();c.arc(x,y,3,0,7);c.fill()
 }
 $('chart').title='Generations '+(batch.gen-data.length+1)+' – '+batch.gen
}
let c,w,h,bg,X,Y,ground,ppm,viewScale=1
$('trueScale').onchange=()=>dirty=true
function scenery(){
 ;[c,w,h]=fit($('sky'));graph();focusMode()
 bg=document.createElement('canvas');bg.width=$('sky').width;bg.height=$('sky').height
 let b=bg.getContext('2d');b.scale(devicePixelRatio,devicePixelRatio)
 let seed=237,r=()=>((seed=seed*16807%2147483647)/2147483647)
 ground=h-24
 const right=o.dock?station(o).x+6.4:o.height*.96
 ppm=Math.min((ground-98)/Math.max(o.height,o.dock?o.bayHeight:0),(w-100)/(right+18))
 X=x=>w/2+(x-(right-18)/2)*ppm
 Y=y=>ground-y*ppm
 const rect=(x,y,a,d,color)=>{b.fillStyle=color;b.fillRect(x,y,a,d)}
 const wall=X(-18),roof=Y(o.height)
 const width=Math.min(Math.max(78,ppm*81),wall)
 drawSkyline(b,w,ground,r)
 rect(0,ground,w,100,'#080f1d')
 drawTower(b,wall,roof,-1,width,ground,r)
 rect(wall,roof,X(0)-wall,Math.max(1,ppm*.42),'#b1c2d5')
 rect(wall,roof+Math.max(1,ppm*.42),X(0)-wall,Math.max(1,ppm*.28),'#121b30')
 rect(X(0)-2,roof-1,3,2,'#ffba66')
 b.shadowColor='#081021';b.shadowBlur=4
 for(let i=0;i<=o.height;i+=o.height>=400?100:50){
  let y=Y(i);rect(wall,y,7,1,'#bed7ffbb')
  b.font='11px Consolas';b.textAlign='right';b.fillStyle='#d4e1f8';b.fillText(i+' m',wall-9,y-4)
  for(let x=wall+12;x<w;x+=10)rect(x,y,3,1,'#cfe8ff26')
 }
 if(o.dock){
   const pad=station(o),x=X(pad.x),y=Y(pad.y),edge=X(pad.x+6.4),top=Y(o.bayHeight)
   b.shadowBlur=0
   drawTower(b,edge,top,1,width,ground,r)
   b.shadowColor='#081021';b.shadowBlur=4
   b.textAlign='left';b.font='11px Consolas';b.fillStyle='#d4e1f8';b.fillText(o.bayHeight+' m',edge+8,top-5)
   if(onRail(o)){
     rect(X(-7),Y(o.height+6),20*ppm,Math.max(1,ppm*.42),'#83a0bc')
     rect(X(-6),Y(o.height+6),Math.max(1,.45*ppm),6*ppm,'#83a0bc')
     for(const x of [7.25,12.75])rect(X(x),Y(o.height+6),Math.max(1,.22*ppm),12.8*ppm,'#76efd2')
   }else if(o.roof){
     rect(X(-6.4),Y(o.height+2.5),ppm*5.8,Math.max(1,.3*ppm),'#78edd8')
     for(const off of [-6,-1])rect(X(off),Y(o.height+2.5),Math.max(.5,ppm*.25),2.5*ppm,'#557785')
     b.textAlign='right';b.fillStyle='#83fada';b.fillText('ROOF  /  01',wall-8,roof-18)
   }else{
   const bayHalf=$('trueScale').checked?ppm*4:34
   rect(edge,y-bayHalf,width,2*bayHalf,'#061122')
   rect(edge,y-bayHalf,width,1,'#64c7c0')
   rect(edge,y+bayHalf,width,1,'#64c7c0')
   b.textAlign='center';b.font='bold 11px Consolas';b.fillStyle='#83fada'
   b.fillText(width>118?'RESCUE  /  01':'BAY 01',edge+width/2,y-bayHalf-7)
   for(let j=edge+9;j<edge+width;j+=10)rect(j,y+bayHalf*.64,5,2,'#4ec8b2')
   rect(x+ppm*2.4,y+ppm*.7,edge+width-x-ppm*2.4,2,'#58778d')
   }
 }
 for(const a of currentWorld().town){
   const y=Y(a.y)
   if(a.kind==='Balcony'){
     rect(X(a.x-a.r),y-1,2*a.r*ppm,Math.max(2,1.2*ppm),'#8996af')
     rect(X(a.x-a.r),y-4,2*a.r*ppm,1,'#ffc684')
   }else rect(X(a.x)-2,y-2,4,4,'#ffb771')
 }
 dirty=false
}
function line(points,color,width=1){strokePath(c,points,color,width)}
function strokePath(c,points,color,width=1){
 c.beginPath();for(let [a,b] of points)c.lineTo(a,b)
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function flightOpacity(run,i){
 if(run.save)return 1
 const remaining=run.track.length-1-i
 if(remaining<=0)return 0
 return /strike|contact|bottomed/i.test(run.reason)?Math.min(1,remaining/6):1
}
function fallingOpacity(fleet,world,i){
 if(i>=world.last)return 0
 let fade=0
 for(const r of fleet){
   if(r.caught&&i>=r.caught)continue
   const end=/contact/i.test(r.reason)?r.track.length-1:world.last
   fade=Math.max(fade,Math.min(1,(end-i)/5))
 }
 return fade
}
function car(p,top,i,r,s=w<550?.65:top?1.32:.92,x0=X(p.x),y0=Y(p.y),target=c,drawRider=true){
 if(concept){
   const unit=s*35/concept.length
   const project=(x,y,z)=>[x0+unit*x,y0+unit*(.28*z-.96*y),.96*z+.28*y]
   drawFlightFrame(target,concept,p,i,project,unit,false,unit<14)
   if(drawRider&&r.caught&&i>=r.caught){
     target.save();target.translate(x0+r.contactX*unit,y0-unit);target.rotate(-1.35)
     drawAdult(target,currentWorld().person,i*dt,unit);target.restore()
   }
   return
 }
 const c=target
 const line=(points,color,width)=>strokePath(c,points,color,width)
 const color=top?'#77ffe0':'#88bdff'
 c.save();c.translate(x0,y0);c.rotate((p.dive||0)-(p.roll||0));c.scale(s,s)
 c.lineJoin='round'
 function shape(points,fill,edge){
   c.beginPath();for(let [x,y] of points)c.lineTo(x,y)
   c.closePath();c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=.6;c.stroke()}
 }
 for(let x of [-11,11]){
  c.save();c.translate(x,3);c.rotate(Math.atan2(p.fx||0,p.fy||1)+(p.roll||0)-(p.dive||0))
  let f=((x<0?p.left:p.right)||0)/(500*o.thrust)
  let length=4+f*(22+2*Math.sin(i*1.77+x))
  let glow=c.createLinearGradient(0,3,0,length)
  glow.addColorStop(0,'#ffffff');glow.addColorStop(.25,color);glow.addColorStop(1,'#4f86ff00')
  c.shadowBlur=top?8:3;c.shadowColor=color
  if(f>.001)shape([[-2.4,3],[-1.6,length*.69],[0,length],[1.6,length*.69],[2.4,3]],glow)
  if(f>.05)line([[0,3],[0,3+f*10]],'#ffffff',.85)
  c.shadowBlur=0
  shape([[-3,-2],[-2.4,3],[2.4,3],[3,-2]],'#1b293e','#8198ac')
  line([[-2.5,3],[2.5,3]],color,1);c.restore()
 }
 if(o.dive)c.scale(-1,1)
 let metal=c.createLinearGradient(0,-4,0,4)
 metal.addColorStop(0,'#f8ffff');metal.addColorStop(.48,top?'#9de5da':'#a6bbde');metal.addColorStop(.52,'#50667e');metal.addColorStop(1,'#111c30')
 shape([[-18,0],[-14,-2.4],[-9,-3],[-5,-6],[6,-6],[11,-3],[17,-4],[16,1],[12,3],[-13,3]],metal,top?color:'#789bbc')
 shape([[-8,-2.6],[-4.6,-5.5],[5,-5.5],[9,-2.6]],'#10233d')
 line([[-2,-5.5],[-3,-2.5]],'#668099',.8)
 line([[-16,1],[5,1],[12,-.5]],'#0a1d32',1.4)
 line([[-16,0],[-11,0]],'#ffffff',1.3);line([[13,-1],[16,-1]],'#ff5745',1.6)
 if(o.dive)c.scale(-1,1)
 if(p.net){
   let a=13*p.net
   line([[-a,-9],[-a*.8,-6],[a*.8,-6],[a,-9]],p.strap?'#ffcc83':color,.9)
   for(let j=-3;j<=3;j++)line([[a*j/4,-8],[a*(j+.5)/4,-6]],color,.45)
 }
 if(drawRider&&r.caught&&i>=r.caught){
   const body=currentWorld().person
   c.save();c.translate(r.contactX*6,-12);c.rotate(-1.35)
   drawAdult(c,body,i*dt,6.4);c.restore()
 }
 c.restore()
}
function tracking(r,i,q){
 const {person,last}=currentWorld()
 if(!$('camera').checked||w<480)return
 let n=Math.min(i,r.track.length-1),p=r.track[n],done=i>=r.track.length-1
 let aboard=r.caught&&i>=r.caught
 let scale=Math.min(1,w/875,h/460)
 c.save();c.translate(w-18-283*scale,h-18-133*scale);c.scale(scale,scale)
 c.beginPath();c.roundRect(0,0,283,133,12);c.fillStyle='#071326eb';c.fill();c.strokeStyle='#708da977';c.stroke();c.clip()
 c.fillStyle='#84fbdc';c.font='bold 11px Arial'
 c.fillText(replaying?'BEST FLIGHT':'LEAD CAR',13,21)
 c.textAlign='right';c.fillStyle=done&&!r.save?'#ffaf7b':'#e6f7ff'
 c.fillText(done?r.reason:p.abort?'Abort · '+p.abort:p.avoiding?'Avoiding obstacle':aboard?'Braking':p.reading?.radar?'Intercept':'Searching',269,21)
 c.font='12px Consolas'
 const packet=p.reading
 const wall=Math.min(packet?.lidar.left??Infinity,packet?.lidar.right??Infinity)
 const rows=[['Speed',speed3(p).toFixed(1)+' m/s'],['Thrust',Math.hypot(p.fx||0,p.fy||0,p.fz||0).toFixed(1)+' kN'],[aboard?'Contact':'Gap',aboard?r.impact.toFixed(2)+' m/s':Math.hypot(q.x-p.x,q.y-p.y-person.cradle,q.z-p.z).toFixed(1)+' m'],['Lidar',isFinite(wall)?wall.toFixed(1)+' m':'—']]
 rows.forEach(([key,v],j)=>{c.textAlign='left';c.fillStyle='#91a6c5';c.fillText(key,145,47+j*23);c.textAlign='right';c.fillStyle='#ffffff';c.fillText(v,269,47+j*23)})
 c.beginPath();c.rect(3,26,135,107);c.clip()
 for(let k=0;k<6;k++)line([[0,30+k*20],[138,30+k*20]],'#42546b44')
 c.globalAlpha=flightOpacity(r,i)
 if(c.globalAlpha>0)car(p,true,n,r,3.05,70,83)
 if(!aboard&&i<last&&c.globalAlpha>0){
   c.globalAlpha=fallingOpacity([r],currentWorld(),i)
   c.translate(70+(q.x-p.x)*22-X(q.x),51-(q.y-p.y-person.cradle)*22-Y(q.y));human(q,i)
 }
 c.restore()
}
function human(q,i,overview=false){
 c.save();c.translate(X(q.x),Y(q.y));
 c.strokeStyle='#ffba66';c.lineWidth=overview?1.2/viewScale:1.2;c.beginPath();c.arc(0,0,overview?Math.max(1.35*ppm,17/viewScale):17,0,7);c.stroke()
 const p=currentWorld().person
 c.rotate(q.tilt||0);drawAdult(c,p,i/60,overview?($('trueScale').checked?ppm:Math.max(ppm,14/viewScale)):14)
 c.restore()
}
function surveillance(time,scan){
 const objects=scan.frames[time+preRoll]||[]
 const pad=launchPad(o),sx=X(pad.x),sy=Y(pad.y)
 const active=time>=scan.launch,locked=time>=scan.lock
 const detections=lastFrame?.boxes||[]
 const candidate=detections.find(b=>b.votes>=12)
 const message=o.covered?'Lens covered  ·  No visual lock':active?'Visual lock  ·  Launch at '+(scan.launch/60).toFixed(2)+' s  ·  Radar guidance':
 locked?'Person confirmed  ·  Releasing clamp':candidate?'Person votes '+candidate.votes+'/15  ·  Fall checks '+candidate.count+'/3':
 'Camera  ·  '+detections.length+' regions  ·  No launch'
 const notice=o.roof&&!o.covered&&!active&&!locked?'Roof camera · Watching edge · '+(candidate?candidate.count:0)+'/3 falling':message
 c.save()
 if(!active){
   if(!o.covered){
     let y=Y(o.height-2)
     let light=c.createLinearGradient(sx,0,X(0),0)
     light.addColorStop(0,'#69fede06');light.addColorStop(1,'#69fede35')
     c.fillStyle=light;c.beginPath();c.moveTo(sx,sy);c.lineTo(X(0),y-5*ppm);c.lineTo(X(0),y+5*ppm);c.fill()
   }
   if(!o.roof&&!$('trueScale').checked)line([[sx-10,sy+8],[sx+12,sy+8],[sx+18,sy+4]],'#9caec5',3)
 }else if(!o.roof&&!$('trueScale').checked){
   line([[sx+13,sy+4],[sx+26,sy+4]],'#83fada',2)
 }
 for(let p of objects){
   let x=X(p.x),y=Y(p.y)
   if(p.sprite==='human'&&active)continue
   if(p.sprite==='shadow')x=Math.max(27,X(-18)-Math.max(34,6*ppm))
   c.save();c.translate(x,y)
   if(p.sprite!=='human'){
     if($('trueScale').checked){
       c.fillStyle=p.sprite==='leaf'?'#ffb353':p.sprite==='bird'?'#ffffff':'#000000'
       c.fillRect(-p.width*ppm/2,-p.height*ppm/2,p.width*ppm,p.height*ppm)
     }else drawObject(c,p,p.sprite==='leaf'?.88:1.08)
   }
   c.restore()
 }
 c.restore()
 return notice
}
// Use the person's velocity before capture and all four body samples per
// frame afterwards. Cache cumulative values so seeking works in either direction.
const personHistory=new WeakMap()
function personLoads(r){
 if(personHistory.has(r))return personHistory.get(r)
 const rows=[],path=r.ownPath
 let peak=0,stretch=0,longest=0
 function sample(total,vertical,h){
   peak=Math.max(peak,total)
   stretch=vertical>=2?stretch+h:0
   longest=Math.max(longest,stretch)
   return {total,vertical,peak,longest}
 }
 rows.push(sample(0,0,0))
 for(let k=1;k<path.length&&(!r.caught||k<=r.caught);k++){
   const a=path[k-1],b=path[k],step=G*dt
   if(!a||!b||a===b)break
   const y=1+(b.v-a.v)/step
   rows[k]=sample(Math.hypot((b.u-a.u)/step,y,(b.w-a.w)/step),y,dt)
 }
 if(r.caught)r.trace.forEach((s,j)=>{
   rows[r.caught+1+Math.floor(j/4)]=sample(s[3],s[2],dt/4)
 })
 personHistory.set(r,rows)
 return rows
}
function displayPersonG(r,time,person){
 const ended=r.caught&&time>=r.track.length-1
 const row=time<0?(o.roof?{total:1,vertical:1,peak:1,longest:0}:null):
   personLoads(r)[ended?r.track.length-1:time]
 const q=r.ownPath[time]
 const impact=!r.caught&&((r.contactFailure&&time>=r.track.length-1)||(q&&(q.y<=person.extent||q.x<=-18)))
 const live=row&&!impact&&(!ended||r.save)
 const fmt=x=>x.toFixed(2)+' g'
 $('gPhase').textContent=time<0?'Before release':impact?'Impact unmodeled':ended?'Final sample':
   !row?'No sample':!r.caught||time<r.caught?'Falling':time-r.caught<=21?'Catch':'Braking'
 metric('personG',live?row.total.toFixed(2):null,'g')
 $('gPeak').textContent=row?fmt(row.peak):'—'
 $('gVertical').textContent=live?(row.vertical>0?'+':'')+fmt(row.vertical):'—'
 $('gDuration').textContent=row?row.longest.toFixed(3)+' s':'—'
 const p=r.track[Math.min(Math.max(time,0),r.track.length-1)]
 const goal=$('gObjective'),overCatch=p.catchPeak>passengerGoal,overBrake=p.brakePeak>passengerGoal
 goal.textContent=overCatch||overBrake?
   (overCatch&&overBrake?'Catch and braking':overCatch?'Catch':'Braking')+' above target':
   ended&&r.save?'Rescued within target':time>=r.track.length-1?'No rescue':
   p.catchPeak!=null?'Within target so far':'Awaiting catch'
 goal.style.color=overCatch||overBrake?'#ffba66':''
 $('gPointer').hidden=!live
 if(live)$('gPointer').style.left=Math.min(100,row.total*25)+'%'
}
function telemetry(r,i,docked){
 const n=Math.min(i,r.track.length-1),p=r.track[n],end=i>=r.track.length-1
 const aboard=r.caught&&i>=r.caught
 const fmt=(x,s,d=2)=>Number.isFinite(x)?x.toFixed(d)+s:'—'
 $('sensorState').textContent=docked?'Scanning':end?r.reason:p.abort?'Abort · '+p.abort:p.avoiding?'Avoiding obstacle':aboard?'Cradle latched':p.reading?.radar?'Radar locked':'Searching'
 $('sensorState').style.color=end&&!r.save||p.avoiding?'#ffb779':'#83fada'
 $('impact').textContent=aboard||end&&r.impact?fmt(r.energy,' J',0):'—'
 $('force').textContent=fmt(p.peakForce/1000,' kN')
 $('catchLoad').textContent=fmt(p.catchPeak,' g')
 $('brakeLoad').textContent=fmt(p.brakePeak,' g')
 $('catchLoad').style.color=p.catchPeak>passengerGoal?'#ff9677':''
 $('brakeLoad').style.color=p.brakePeak>passengerGoal?'#ff9677':''
 let graph=$('loadGraph'),g=graph.getContext('2d')
 g.clearRect(0,0,300,78)
 let ceiling=Math.max(5,p.catchPeak||0,p.brakePeak||0)
 let y=v=>74-70*v/ceiling
 for(let v of [1,3.35,4]){g.fillStyle=v===1?'#53708b':'#a45d45';g.fillRect(0,y(v),300,1)}
 g.fillStyle='#eee';g.fillRect(0,y(passengerGoal),300,2)
 if(!aboard)return
 g.lineWidth=3
 for(let k=r.caught+1;k<=n;k++){
   let x=(k-r.caught)*300/Math.max(300,n-r.caught)
   g.beginPath();g.strokeStyle=k-r.caught<=21?'#ffba66':'#83fada'
   g.moveTo(x-1,y(k===r.caught+1?0:r.track[k-1].load))
   g.lineTo(x,y(r.track[k].load));g.stroke()
 }
}
function setZoom(value){$('zoom').value=clamp(value,0,6);fillRange($('zoom'))}
$('less').onclick=()=>setZoom(+$('zoom').value-1)
$('more').onclick=()=>setZoom(+$('zoom').value+1)
$('fitView').onclick=()=>setZoom(0)
$('sky').addEventListener('wheel',e=>{if(!e.deltaY||e.ctrlKey)return;e.preventDefault();setZoom(+$('zoom').value-Math.sign(e.deltaY)*.35)},{passive:false})
function draw(){
 if(dirty)scenery()

 let time=Math.floor(frame),i=Math.max(0,time),reference=currentWorld(),runs=batch.runs,leader=replaying?record:runs[0],fleet=solo||replaying?[leader]:runs
 const world={...reference,path:leader.ownPath,last:leader.ownPath.length-1}
 const pilotFrame=leader.track[Math.min(i,leader.track.length-1)]
 if(o.dive){
   const p=pilotFrame
   const phase=p.abort?'Abort':p.latched?'Captured':p.dive?(p.fy<0?'Diving':'Pulling out'):p.net?'Intercept':p.x>2.65?'Clearing roof':'Launch'
   $('diveState').textContent=phase+' · '+Math.round((p.dive||0)*180/Math.PI)+'° nose down · '+Math.max(0,-p.v).toFixed(1)+' m/s ↓'
 }
 if(onRail(o)){
   const state=leader.reason==='Held at rail'&&i>=leader.track.length-1?'Launch inhibited':pilotFrame.guide?'Accelerating':pilotFrame.external?leader.guide.exit.toFixed(1)+' m/s exit':'Ready · 10 m stroke'
   $('railState').textContent=state+' · '+(pilotFrame.external||0).toFixed(3)+' kWh'
 }
 const adultFrame=pilotFrame.passenger||world.path[Math.min(i,world.last)]
 const follow=$('follow').value
 const ratio=follow==='car'?0:follow==='adult'?1:.5
 const centreX=X(pilotFrame.x+(adultFrame.x-pilotFrame.x)*ratio)
 const centreY=Y(pilotFrame.y+(adultFrame.y-pilotFrame.y)*ratio)
 const requested=2**(+$('zoom').value)
 const zoom=ratio===.5?Math.max(1,Math.min(requested,w*.7/Math.max(1,Math.abs(X(pilotFrame.x)-X(adultFrame.x))),h*.62/Math.max(1,Math.abs(Y(pilotFrame.y)-Y(adultFrame.y))))):requested
 viewScale=zoom
 $('factor').value=Number(zoom.toFixed(1))+'×'
 $('factor').title='Requested '+requested.toFixed(1)+'× · Action keeps both subjects visible'
 c.save()
 c.translate(clamp(w/2-centreX*zoom,w*(1-zoom),0),clamp(h*.45-centreY*zoom,h*(1-zoom),0))
 c.scale(zoom,zoom)
 if(zoom>3)detailView(zoom,centreY)
 else c.drawImage(bg,0,0,w,h)
 flightReadings(leader,i)
 $('area').textContent=(world.person.dragArea(Math.min(i,world.last)*dt)*(1+.13*Math.sin(world.path[Math.min(i,world.last)].tilt)**2)).toFixed(2)+' m²'
 if(!reference.drift)reference.drift=Array.from({length:46},(_,j)=>{
   let d=new Float32Array(world.last+481)
   for(let k=1;k<d.length;k++)d[k]=d[k-1]+dt*world.wind((j*.618%1)*o.height,k*dt)
   return d
 })
 const docked=world.scan&&time<world.scan.launch,falling=time>=0
 if(!$('space').open)SkyfallSound.update({run:leader,frame:time,p:pilotFrame,q:adultFrame,follow,playing:playing&&time<leader.track.length-1,docked:!!docked,caught:!!leader.caught&&i>=leader.caught,rho:world.density(pilotFrame.y),temp:o.temp,wind:world.wind(pilotFrame.y,time*dt),cross:pilotFrame.reading?.weather?.cross})
 const freeAlpha=falling?fallingOpacity([leader],world,i):0
 boulevard(c,w,ground,ppm,(frame-beginning())*dt,world,fleet,i,freeAlpha)
 SkyTraffic.draw2d(c,(frame-beginning())*dt,SkyTraffic.config(o.height,o.dock?station(o).x+6.4:o.height*.96,o.dock?o.bayHeight:0),{X,Y,w,ground,ppm},zoom,$('trueScale').checked)
 showOptics(world.scan||leader.optical,time,world.person)
 telemetry(leader,i,docked)
 let notice=world.scan?surveillance(time,world.scan):'Airborne training · Independent random starts'
 let saved=fleet.filter(r=>r.save&&r.save<=i),caught=fleet.find(r=>r.caught&&r.caught<=i&&i<=r.track.length-1)
 let q=world.path[Math.min(world.last,i)]
 for(let j=1;j<=45;j++){
   let y=(j*.618%1)*o.height,v=world.wind(y,i*dt)
   let x=((j*133.7+reference.drift[j][i]*w/o.height)%w+w)%w
   if(x>X(-18)+35&&Math.abs(v)>.4)line([[x,Y(y)],[x+v*1.6,Y(y)]],'#d5efff47',1/zoom)
 }
 if($('trail').checked){
  for(let r of [...fleet].reverse()){
   let pts=[]
   for(let j=0;j<=Math.min(i,r.track.length-1);j+=3)pts.push([X(r.track[j].x),Y(r.track[j].y)])
   line(pts,r===leader?'#83fada':'#9ed4ff70',(r===leader?2.4:1.2)/zoom)
  }
  let end=leader.caught?Math.min(leader.caught,i):i
  if(falling){c.setLineDash([4/zoom,6/zoom]);line(world.path.slice(0,end+1).map(p=>[X(p.x),Y(p.y)]),'#ffc173',2/zoom);c.setLineDash([])}
 }
 for(let r of [...fleet].reverse()){
  if(docked&&r!==leader)continue
  let p=r.track[Math.min(i,r.track.length-1)]
  const alpha=flightOpacity(r,i)
  if(!alpha)continue
  if(r===leader&&p.avoiding&&p.reading&&!(p.risk>.18)){
    const toward=p.reading.lidar.left!==null&&(p.reading.lidar.right===null||p.reading.lidar.left<p.reading.lidar.right)?-18:station(o).x+6.4
    c.setLineDash([3,3]);line([[X(p.x),Y(p.y)],[X(toward),Y(p.y)]],'#ff905b',2);c.setLineDash([])
  }
  c.globalAlpha=alpha*(r===leader?1:.72)
  if($('trueScale').checked&&ppm*zoom>3){
    car(p,r===leader,i,r,vehicle.length*ppm/35)
  }else if($('trueScale').checked){
    c.fillStyle=r===leader?'#83fada':'#bfdaff'
    c.fillRect(X(p.x-vehicle.length/2),Y(p.y+vehicle.height/2),vehicle.length*ppm,vehicle.height*ppm)
    if(p.passenger){
      const v=p.passenger,d=world.person
      c.save();c.translate(X(v.x),Y(v.y));drawAdult(c,d,i*dt,ppm);c.restore()
    }
    if(r===leader){c.strokeStyle='#82f9de';c.lineWidth=1;c.beginPath();c.arc(X(p.x),Y(p.y),Math.max(9/zoom,ppm*3),0,7);c.stroke()}
  }else car(p,r===leader,i,r,Math.max(ppm*vehicle.length/35,(r===leader?1.32:.92)/zoom))
  c.globalAlpha=1
 }
 if(o.roof&&time<0)human({...world.path[0],x:-.18,y:o.height+world.person.extent},0,true)
 if(freeAlpha){c.globalAlpha=freeAlpha;human(q,i,true);c.globalAlpha=1}
 c.restore()
 drawDistanceScale(zoom)
 if(!docked)tracking(leader,i,q)
 const state=pilotFrame
 if(concept)drawPodPanel(state,i)
 if(state.failed)notice=(concept?'Pod '+(state.failedPod+1)+' offline':'Motor loss · '+(state.clutch>=1?'Cross-drive engaged':o.drive?'Clutch transfer':'Single fan'))+' · '+(i>=leader.track.length-1?leader.reason:state.abort?'Emergency braking':state.latched?'Passenger aboard':'In flight')
 if(leader.caught&&i>=leader.caught){let p=leader.track[Math.min(i,leader.track.length-1)];q=p.passenger||q}
 const complete=time>=+$('seek').max
 let phase=saved.length?'RESCUED':caught?'BRAKING':i>=world.last?'MISSED':'IN FLIGHT'
 if(docked){
   phase=o.covered?'BLOCKED':time>=world.scan.lock?'LOCKED':'SCANNING'
   $('sensorState').textContent=o.covered?'Lens covered':time>=world.scan.lock?'Visual lock':'Scanning'
 }
 if(complete){
   phase=saved.length?'RESCUED':'NO RESCUE'
   notice='Lead car · '+leader.reason
 }
 if(replaying)phase='REPLAY G'+record.gen
 if($('verdict').textContent!==notice)$('verdict').textContent=notice
 if($('status').textContent!==phase)$('status').textContent=phase
 updateClock(time)
 metric('alt',falling?Math.max(0,q.y).toFixed(1):null,'m')
 displayPersonG(leader,time,world.person)
 metric('vel',falling?Math.max(0,-q.v).toFixed(1):null,'m/s')
 metric('wind',world.wind(q.y,frame/60).toFixed(1),'m/s')
 $('saves').textContent=saved.length+' / '+fleet.length
}
let then=performance.now(),hold=0
function loop(now,first){
 let elapsed=first?0:clamp((now-then)/1000,0,.1);then=now
 if(playing){
  let end=+$('seek').max
  frame=Math.min(end,frame+elapsed*60*parseFloat($('speed').value))
  if(frame>=end){
   hold+=elapsed
   if(replaying||o.covered||!$('advance').checked)play(false)
   else if(hold>.95)generation()
  }else hold=0
 }
 draw()
}
window.onresize=()=>dirty=true
new ResizeObserver(()=>{
 const sky=$('sky')
 if(sky.clientWidth!==w||sky.clientHeight!==h)dirty=true
}).observe($('sky'))
window.addEventListener("DOMContentLoaded",()=>{restart();play(true);if(!SkyfallView.embedded)draw();SkyfallView.run(loop)})
