// Orthographic renderer shared by the design studio and V8.
function drawFlightFrame(ctx,d,p,i,project,scale,labels=false,small=false){
 const rotate=podRotation(p.roll,p.pitch)
 const P=(x,y,z)=>project(...rotate(x,y,z))
 ctx.save()
 for(let j=0;j<d.n;j++){
   const thrust=p.motors?.[j]||0
   if(!thrust)continue
   const [x,y,z]=p.offsets[j],length=Math.sqrt(thrust*d.n/d.rated)*(small?2:3)
   const u=project(x,y,z),v=project(x-length*p.nx,y-length*p.ny,z-length*p.nz)
   const grad=ctx.createLinearGradient(u[0],u[1],v[0],v[1])
   grad.addColorStop(0,'#a2fffdee');grad.addColorStop(1,'#50cfff00')
   ctx.lineWidth=Math.max(1,scale*d.r*.48);ctx.strokeStyle=grad
   ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.stroke()
 }
 const angle=j=>p.motors?.[j]?i*.21*(j%2?1:-1):0
 renderAirframe(ctx,d,P,p.net||0,0,p.failedPod,angle,small)
 if(labels){
   const size=ctx.canvas.width===600?17:11
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px system-ui'
   d.layout.forEach(([x,z],j)=>{
     const [u,v]=P(x,.30,z)
     ctx.beginPath();ctx.arc(u,v,size*.88,0,Math.PI*2)
     ctx.fillStyle=p.failedPod===j?'#ff6855':'#071925';ctx.fill()
     ctx.lineWidth=1.5;ctx.strokeStyle='#d0fff2';ctx.stroke()
     ctx.fillStyle='white';ctx.fillText(String(j+1),u,v)
   })
 }
 ctx.restore()
}

function podReadings(el,d,p){
 if(!el.children.length)d.layout.forEach(()=>el.append(document.createElement('span')))
 d.layout.forEach((_,j)=>{
   const row=el.children[j],lost=p.failedPod===j
   row.classList.toggle('lost',lost)
   const text=(j+1)+' · '+(lost?'OFFLINE':((p.motors?.[j]||0)/1000).toFixed(2)+' kN · '+Math.round((p.watts?.[j]||0)/1000)+' kW')
   if(row.textContent!==text)row.textContent=text
 })
}

function drawPodPanel(p,i){
 const ctx=$('podView').getContext('2d'),d=concept,s=Math.min(530/d.length,380/d.span)
 ctx.clearRect(0,0,600,350)
 drawFlightFrame(ctx,d,p,i,(x,y,z)=>[300+s*x,168+s*(.78*z-.626*y),.626*z+.78*y],s,true)
 podReadings($('podData'),d,p)
}

function renderAirframe(ctx,d,P,deploy,ex=0,lost=-1,phase=()=>0,small=false){
const colors={car:'#d5bd90',sled:'#80dbca',quad:'#8dcaff',ring:'#a2e49c',hex:'#efb36f',beam:'#bcb3ff',tri:'#e49dc6'}
function stroke(c,a,b,col,w=1){c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
const faces=[],lines=[];function poly(v,col,edge='#759eab'){const p=v.map(a=>P(...a));faces.push({p,dep:p.reduce((a,b)=>a+b[2],0)/p.length,col,edge})}const seg=(a,b,col,w)=>lines.push({a:P(...a),b:P(...b),col,w});
function cuboid(x,y,z,l,h,w,col){const X=x-l/2,Y=y-h/2,Z=z-w/2,A=x+l/2,B=y+h/2,C=z+w/2;poly([[X,Y,Z],[A,Y,Z],[A,B,Z],[X,B,Z]],'#385869');poly([[A,Y,Z],[A,Y,C],[A,B,C],[A,B,Z]],'#29495a');poly([[X,Y,C],[X,Y,Z],[X,B,Z],[X,B,C]],'#395a69');poly([[A,Y,C],[X,Y,C],[X,B,C],[A,B,C]],'#375566');poly([[X,B,Z],[A,B,Z],[A,B,C],[X,B,C]],col)}
function strut(x,z,a,b,y,width=.12,col='#648494'){const dx=a-x,dz=b-z,m=Math.hypot(dx,dz)||1,u=-dz/m*width,v=dx/m*width;poly([[x+u,y,z+v],[a+u,y,b+v],[a-u,y,b-v],[x-u,y,z-v]],col);seg([x,y-.1,z],[a,y-.1,b],'#294b60',2)}
function rotor(x,y,z,r,col,jPod){const pt=(a,rr,yy)=>[x+Math.cos(a)*rr,yy,z+Math.sin(a)*rr],h=.24,n=small?8:32,inn=r*.73;for(let j=0;j<n;j++){const a=j/n*2*Math.PI,b=(j+1)/n*2*Math.PI;poly([pt(a,r,y),pt(b,r,y),pt(b,r,y+h),pt(a,r,y+h)],j%4===0?'#4b6874':'#34545f','#537780');poly([pt(a,inn,y+h),pt(b,inn,y+h),pt(b,r,y+h),pt(a,r,y+h)],col,'#8cbdc7');poly([pt(a,inn,y),pt(b,inn,y),pt(b,inn,y+h),pt(a,inn,y+h)],'#142f3f','#41616b')}
cuboid(x,y+.09,z,r*.35,.16,r*.35,'#ccb890');for(let j=0;j<6;j++){const a=phase(jPod)+j/6*2*Math.PI,b=a+.25;poly([pt(a,r*.16,y+.14),pt(a,r*.67,y+.14),pt(b+.15,r*.67,y+.14),pt(b,r*.17,y+.14)],'#87acb8','#3a5967')}}
const col=colors[d.fam],nl=d.netL/2,nw=d.net/2,pods=d.layout||podLayout(d),baseY=-.18-ex*.38,ny=.45+ex*.85,bed=.20+deploy*.40,scale=.38+.62*deploy;
if(d.reference)cuboid(0,baseY,0,nl*1.66,.3,nw*1.45,'#66899c');else{for(let z of [-nw*.9,nw*.9])strut(-nl*.85,z,nl*.85,z,baseY,.10);for(let x of [-nl*.85,nl*.85])strut(x,-nw*.9,x,nw*.9,baseY,.10)}
for(let [x,z] of [[-nl*.7,-nw*.7],[nl*.7,nw*.7]])cuboid(x,baseY-.10,z,nl*.55,.30,nw*.40,'#d7b778');
for(const [jPod,[x,z]] of pods.entries()){const a=x*(1+ex*.35),b=z*(1+ex*.35);strut(x*.36,z*.36,a,b,baseY,.14);rotor(a,.02+ex*.32,b,d.r,jPod===lost?"#ff4e44":col,jPod);seg([a,baseY,b],[a,.02+ex*.32,b],'#c3d4d5',2)}
const round=d.f.shape==='ring',edge=round?Array.from({length:32},(_,i)=>[nl*Math.cos(i/32*Math.PI*2)*scale,nw*Math.sin(i/32*Math.PI*2)*scale]):[[-nl*scale,-nw*scale],[nl*scale,-nw*scale],[nl*scale,nw*scale],[-nl*scale,nw*scale]];
for(let i=0;i<edge.length;i++){const [x,z]=edge[i],[a,b]=edge[(i+1)%edge.length];seg([x,ny,z],[a,ny,b],col,small?1:4);if(i%(round?8:1)===0){seg([x*.8,baseY,z*.8],[x,ny,z],'#d4d0b2',3);cuboid(x*.8,(baseY+ny)*.5,z*.8,.12,.34,.12,'#cbb381')}}
const steps=small?3:14;const meshY=(x,z)=>ny-bed*Math.max(0,1-(x/nl/scale)**2-(z/nw/scale)**2);
for(let j=0;j<=steps;j++){let x=(-1+2*j/steps)*nl*scale,lim=round?nw*scale*Math.sqrt(Math.max(0,1-(x/nl/scale)**2)):nw*scale;for(let k=0;k<steps;k++){let a=-lim+2*k*lim/steps,b=-lim+2*(k+1)*lim/steps;seg([x,meshY(x,a),a],[x,meshY(x,b),b],'#e3dc9ea9',.8)}}
for(let j=0;j<=steps;j++){let z=(-1+2*j/steps)*nw*scale,lim=round?nl*scale*Math.sqrt(Math.max(0,1-(z/nw/scale)**2)):nl*scale;for(let k=0;k<steps;k++){let a=-lim+2*k*lim/steps,b=-lim+2*(k+1)*lim/steps;seg([a,meshY(a,z),z],[b,meshY(b,z),z],'#e3dc9ea9',.8)}}
faces.sort((a,b)=>a.dep-b.dep);for(const v of faces){ctx.fillStyle=v.col;ctx.strokeStyle=v.edge;ctx.lineWidth=.5;ctx.beginPath();v.p.forEach((a,i)=>i?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1]));ctx.closePath();ctx.fill();ctx.stroke()}for(const l of lines)stroke(ctx,l.a,l.b,l.col,l.w);

}
