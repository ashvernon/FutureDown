// A separate side camera below the flight elevation. Draw the static block just once.
const boulevard=(()=>{
 const panel=document.getElementById('streetView'),screen=document.getElementById('street')
 const toggle=document.getElementById('streetToggle'),expand=document.getElementById('expandStreet')
 const preference='skyfall.street.visible'
 function setVisible(visible){
   panel.hidden=!visible
   toggle.setAttribute('aria-expanded',String(visible))
   toggle.title=visible?'Hide street view':'Show street view'
 }
 function changeVisibility(visible){
   setVisible(visible)
   try{localStorage.setItem(preference,String(visible))}catch{}
   dirty=true
 }
 try{setVisible(localStorage.getItem(preference)==='true')}catch{setVisible(false)}
 toggle.onclick=()=>changeVisibility(panel.hidden)
 document.getElementById('minimizeStreet').onclick=()=>{
   changeVisibility(false)
   toggle.focus({preventScroll:true})
 }
 expand.onclick=()=>{
   const large=panel.classList.toggle('expanded')
   expand.setAttribute('aria-label',large?'Shrink street view':'Enlarge street view')
   expand.textContent=large?'−':'⛶';dirty=true
 }
 const W=1280,H=240,base=document.createElement('canvas'),scene=document.createElement('canvas')
 for(const canvas of [base,scene]){canvas.width=W*2;canvas.height=H*2}
 let g=base.getContext('2d'),seed=1863
 g.scale(2,2)
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 function oval(x,y,a,b,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
 function poly(col,...pts){g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fillStyle=col;g.fill()}
 function shade(y,y2,...colors){
   const grad=g.createLinearGradient(0,y,0,y2)
   colors.forEach((color,k)=>grad.addColorStop(k/(colors.length-1),color));return grad
 }
 function light(x,y,r,rgb,alpha){
   const glow=g.createRadialGradient(x,y,0,x,y,r)
   glow.addColorStop(0,'rgba('+rgb+','+alpha+')');glow.addColorStop(1,'rgba('+rgb+',0)')
   box(x-r,y-r,r*2,r*2,glow)
 }
 function label(text,x,y,size,color){
   g.font='bold '+size+'px Arial';g.textAlign='center';g.fillStyle=color;g.fillText(text,x,y)
 }
 box(0,0,W,H,shade(0,140,'#6f779b','#edac87','#463f5b'))
 for(let layer=0;layer<3;layer++)for(let x=0;x<W;){
   let w=12+38*rnd(),y=rnd()*76-28+layer*29
   box(x,y,w,160,['#6f657e','#4e5169','#303950'][layer])
   box(x+5,y-7,w*.45,8,'#535570')
   for(let i=x+5;i<x+w-4;i+=7)for(let j=y+6;j<153;j+=9)if(rnd()<.45)box(i,j,3.4,4,rnd()<.7?'#ffce9485':'#acccff6b')
   x+=w+3
 }
 // Brick piers, glass mezzanines, shop interiors and recessed doorways.
 function building(x,w,name,accent,warm,style){
   const wall=['#233047','#40333d','#1d2a3d','#363542'][style]
   box(x,0,w,159,wall)
   for(let y=0;y<152;y+=4)box(x,y,w,.6,'#00000026')
   const cols=Math.round(w/34),pitch=(w-14)/cols
   for(let j=0;j<cols;j++){
     let u=x+8+j*pitch
     for(let y=-25;y<71;y+=51){
       box(u-2,y-2,pitch-3,44,'#111a29')
       box(u,y,pitch-7,37,rnd()<.28?shade(y,y+38,'#ffe0ad','#bd845f','#775e62'):shade(y,y+38,'#324366','#1f314b','#516078'))
       for(let k=0;k<5;k++)box(u,y+k*2,pitch-7,1,'#121e3266')
       box(u+pitch*.48-4,y,1.8,38,'#182234')
       box(u,y+20,pitch-7,1.4,'#172032')
       box(u-3,y+39,pitch,2,'#72819b66')
     }
   }
   box(x,72,w,5,'#0c1727');box(x,73,w,1,'#657087')
   box(x+5,79,w-10,77,'#0a1220')
   for(let j=0;j<cols;j++){
     let u=x+8+j*pitch
     box(u,100,pitch-4,51,warm?shade(100,151,'#c37853','#ffe0a8','#9c5848'):shade(100,151,'#33566a','#97cec9','#50798c'))
     for(let k=0;k<4;k++){
       let a=110+k*10
       box(u,a,pitch-4,1,'#241d2799')
       for(let z=0;z<pitch-7;z+=4)if(rnd()<.65)box(u+z,a-rnd()*5,3,5,'#1a243661')
     }
     box(u,135,pitch-4,16,'#1a243596')
     poly('#ddddff25',u,102,u+10,102,u+pitch-4,145,u+pitch-4,151,u+pitch-11,151)
     box(u-2,99,3,55,'#182133')
     if(j%2){box(u+9,100,1,10,'#132035');oval(u+9,110,4,2,'#fff3cf');light(u+9,112,19,'255,182,99',.47)}
   }
   box(x+w*.53-10,109,23,46,'#253245')
   box(x+w*.53-8,111,19,40,'#122132c4');box(x+w*.53+6,128,1,9,'#dde1cc')
   box(x+2,79,w-4,19,'#121b2a');box(x+5,97,w-10,1.4,accent)
   g.shadowColor=accent;g.shadowBlur=10;label(name,x+w/2,92,11,accent);g.shadowBlur=0
   if(style===1)for(let a=x+4,k=0;a<x+w-8;a+=9,k++){
     let col=k%2?'#bc5949':'#f4d8ad'
     poly(col,a,98,a+9,98,a+10,105,a,105);box(a,105,9,3,col)
   }
   for(let u of [x,x+w-5]){box(u,0,5,156,'#111b2b');box(u,0,1,154,'#80879761')}
   box(x,154,w,5,'#192537')
 }
 building(-28,210,'M E T R O   0 7','#a7edff',false,0)
 building(182,175,'C A F É   L U N A','#ffe4b9',true,1)
 building(357,162,'BOOKS   +   PRINT','#afeee2',true,3)
 building(732,161,'N O R T H   /   8','#d5e9ff',false,2)
 building(893,212,'N I G H T   M A R K E T','#ffd2a0',true,1)
 building(1105,185,'T R A N S I T','#75fff0',false,0)
 // Side street receding toward the evening skyline.
 poly('#283045',520,0,584,63,584,149,520,159)
 poly('#212d44',731,0,660,71,660,149,731,159)
 for(let j=0;j<7;j++){
   let x=523+j*10
   for(let k=0;k<4;k++){
     box(x,55+k*22+j*(10-2*k),5,9,rnd()<.5?'#ffc178':'#475375')
     box(726-j*10,50+k*22+j*(10-2*k),5,9,rnd()<.5?'#ffe0ad':'#475375')
   }
 }
 poly('#444357',520,161,592,144,650,144,733,161)
 for(let x of [539,557,573,684,701,716]){box(x,126,1,27,'#101d35');light(x,128,10,'255,167,67',.8);box(x-2,127,5,1,'#ffefb8')}
 box(0,157,W,20,shade(157,177,'#465061','#76747a','#414352'))
 for(let x=0;x<W;x+=24)poly('#28324888',x,157,x+1,157,x+(x-620)*.012,174,x+(x-620)*.012-1,174)
 box(0,172,W,2,'#bcaa94');box(0,174,W,4,'#22283a')
 box(0,178,W,62,shade(178,240,'#2d3444','#414355','#242d40','#151f32'))
 for(let i=0;i<2800;i++)box(rnd()*W,179+rnd()*61,1+rnd()*8,rnd()*.7,rnd()<.4?'#e2eaff23':'#080e233e')
 for(let x=0;x<W;x+=54)box(x,203,28,1.6,'#efe4bdad')
 for(let k=0;k<9;k++)poly('#cdd1c7a8',576+k*12,178,583+k*12,178,577+k*14,240,568+k*14,240)
 for(let x of [33,197,285,454,544,702,782,1000,1165,1250]){
   for(let j=0;j<85;j++){
     let v=rnd()
     box(x+(rnd()-.5)*(10+v*43),178+v*58,rnd()*17,.3+rnd(),x%2?'#83cfff26':'#ffb26d2b')
   }
 }
 function tree(x,y){
   box(x-2,y-48,4,48,'#171b24')
   poly('#161d25',x,y-21,x-14,y-47,x-9,y-45,x,y-26,x+11,y-49,x+15,y-46)
   for(let i=0;i<135;i++){
     let a=rnd()*6.28,r=Math.sqrt(rnd()),dx=Math.cos(a)*r*22,dy=Math.sin(a)*r*25
     oval(x+dx,y-55+dy,3+rnd()*6,3+rnd()*5,dy>6?'#112830':['#2e4944','#233e3c','#39574b','#132e35'][i%4])
   }
   for(let i=0;i<165;i++)oval(x+rnd()*42-21,y-64+rnd()*27,1.7,.8,rnd()<.2?'#ad995899':'#72905e66')
   box(x-14,y-6,28,7,'#182438');box(x-15,y-7,30,2,'#6c726e')
 }
 for(let x of [89,376,825,1158])tree(x,166)
 for(let x of [142,467,758,1050,1250]){
   box(x-2,83,3,86,'#121c2d');box(x-4,156,7,14,'#142030')
   box(x-1,82,19,2,'#1c293d');box(x+7,84,13,2,'#fff2c0')
   light(x+14,86,34,'255,193,108',.56)
   poly('#ffc8700e',x+8,85,x+20,85,x+50,165,x-23,165)
   oval(x+12,167,39,3,'#ffd09c33')
 }
 for(let x of [532,720]){
   box(x,105,3,64,'#131c2c');box(x-5,100,13,29,'#090e17')
   for(let k=0;k<3;k++)oval(x+1,106+k*8,3,3,k===2?'#69ffd0':'#423744')
   light(x+1,122,10,'69,255,160',.48)
   box(x-9,133,21,9,'#245784');label('↔',x+1,141,10,'white')
 }
 for(let x of [58,317,955,1111]){
   box(x,151,32,5,'#432f29');box(x,157,32,2,'#a57351')
   for(let u of [x+3,x+28])box(u,158,2,9,'#0f1927')
 }
 for(let x of [26,127,199,343,412,498,744,919,1062,1193]){
   box(x,158,3,13,'#202839');box(x,159,3,2,'#f4cf89')
 }
 g=scene.getContext('2d');g.scale(2,2)
 function walker(x,y,dir,t,j){
   g.save();g.translate(x,y);g.scale(dir,1)
   let a=Math.sin(t*5+j)*4
   g.lineCap='round'
   function limb(x,y,u,v,col,width){g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
   oval(0,0,6,1.4,'#10172788')
   limb(0,-10,a,-1,'#162136',2.6);limb(0,-10,-a,-1,'#1c2432',2.3)
   const coat=['#c48d52','#39455e','#792f3b','#2c4c55','#172333'][j%5]
   limb(0,-17,0,-10,coat,5.8);limb(0,-16,-a,-10,'#161e2eb0',2)
   oval(.4,-21,2.4,2.8,'#bd9079');oval(-.2,-22,2.8,2,'#131b29')
   g.restore()
 }
 function traffic(x,y,d,size,paint,bus=false){
   g.save();g.translate(x,y);g.scale(d*size,size)
   const a=bus?69:30
   oval(0,1,a+6,3.5,'#060b16bf')
   poly('#fff7c32b',a-2,-6,a+44,1,a+30,4,a-4,1)
   if(bus){
     box(-a,-36,a*2,32,shade(-36,0,'#b9dedf','#285873','#127978','#0f424e'))
     for(let j=-a+4;j<a-14;j+=13)box(j,-32,11,15,shade(-32,-16,'#fed797','#624946','#243746'))
     box(a-13,-33,12,21,'#162736');box(-a+2,-14,a*2-5,2,'#ffcc73')
     box(a-36,-32,16,27,'#132433');box(a-28,-32,1,27,'#79919d')
     label('07',a-6,-24,6,'#fff090')
   }else{
     poly(paint,-30,-6,-28,-14,-18,-15,-11,-21,8,-21,19,-14,28,-12,31,-6,29,-3,-28,-3)
     poly('#101e32',-16,-14,-10,-20,7,-20,16,-14)
     poly('#586984',-13,-15,-9,-19,-2,-19,-8,-15)
     box(-1,-20,2,7,paint)
     box(-26,-12,53,1,'#ffedcc96');box(-28,-7,57,4,'#101b305e')
     box(1,-11,4,1,'#151e30')
   }
   for(let u of [-a*.62,a*.62]){oval(u,-4,5.2,5.2,'#0a101c');oval(u,-4,3.1,3.1,'#657184');oval(u,-4,1.6,1.6,'#1d2434')}
   box(a-5,-10,6,2.3,'#fffddc');box(-a,-11,4,3,'#ff6752')
   light(a,-10,14,'255,238,175',.85);light(-a,-10,11,'255,46,41',.72)
   oval(a+3,5,10,1.7,'#fff2bd55');oval(-a,4,7,2,'#ff574344')
   g.restore()
 }
 let lastTime
 function draw(ctx,w,ground,ppm,t,world,fleet,i,freeAlpha){
   if(t!==lastTime){
     lastTime=t
     g.drawImage(base,0,0,W,H)
     for(let j=0;j<14;j++){
       const dir=j%3?-1:1
       walker(((j*193+dir*t*(14+j%6))%W+W)%W,162+j%6,dir,t,j)
     }
     const wrap=v=>((v+100)%1480+1480)%1480-100
     for(let j=0;j<5;j++)traffic(wrap(j*296+85+t*109),190,1,.89,['#d6af40','#6683a5','#d2d8df','#834b54','#a8c4ce'][j],j===1)
     for(let j=0;j<4;j++)traffic(wrap(j*370+256-t*132),220,-1,1.13,['#b45442','#5e7188','#d0cfbd','#d19e38'][j])
   }
   // The panorama spans approximately 96 m. Repeat blocks in the elevation.
   const span=96*ppm,high=span*H/W
   ctx.save();ctx.beginPath();ctx.rect(0,ground-high,w,high*1.24);ctx.clip()
   const center=w/2-span/2
   ctx.drawImage(scene,center,ground-high*.77,span+.45,high)
   // Only the central junction has a cross street. Continue the shopfronts to either side.
   const block=span*.39
   for(let j=0;j*block<center;j++){
     const src=j%2?0:scene.width*.61
     ctx.drawImage(scene,src,0,scene.width*.39,scene.height,center-(j+1)*block,ground-high*.77,block+.45,high)
     ctx.drawImage(scene,scene.width*.61-src,0,scene.width*.39,scene.height,center+span+j*block,ground-high*.77,block+.45,high)
   }
   ctx.restore()
   if(panel.hidden)return
   const width=screen.clientWidth,height=screen.clientHeight,dpr=devicePixelRatio
   if(!width||!height)return
   if(screen.width!==Math.round(width*dpr)||screen.height!==Math.round(height*dpr)){
     screen.width=Math.round(width*dpr);screen.height=Math.round(height*dpr)
   }
   const k=Math.max(screen.width/scene.width,screen.height/scene.height)
   const street=screen.getContext('2d')
   street.save()
   street.translate((screen.width-scene.width*k)/2,screen.height-scene.height*k)
   street.scale(k*2,k*2)
   street.drawImage(scene,0,0,W,H)
   // Same metre scale on both axes. Centre the crosswalk on the fall corridor.
   const px=W/96,road=202
   const centre=world.centre
   const sx=x=>W/2+(x-centre)*px
   const sy=y=>road-y*px
   const visible=(p)=>sy(p.y)>-42&&sx(p.x)>-50&&sx(p.x)<W+50
   street.beginPath();street.rect(0,0,W,road);street.clip()
   function passenger(p,alpha){
     if(!alpha||!p||!visible(p))return
     street.save()
     street.globalAlpha=alpha
     street.translate(sx(p.x),sy(p.y));street.rotate(p.tilt||0)
     street.shadowBlur=5;street.shadowColor='#ffda91'
     drawAdult(street,world.person,i*dt,px)
     street.restore()
   }
   for(let j=fleet.length-1;j>=0;j--){
     const r=fleet[j],p=r.track[Math.min(i,r.track.length-1)]
     if(!visible(p))continue
     const alpha=flightOpacity(r,i)*(j===0?1:.65)
     if(!alpha)continue
     const x=sx(p.x),y=sy(p.y)
     street.save()
     street.globalAlpha=alpha*Math.max(0,1-p.y/16)
     street.fillStyle='#050e23a6'
     street.beginPath();street.ellipse(x,road-2,34+p.y*.65,2.5,0,0,Math.PI*2);street.fill()
     street.fillStyle=j===0?'#86ffe788':'#82c5ff77'
     street.shadowBlur=9;street.shadowColor=street.fillStyle
     for(let off of [-20,20])street.fillRect(x+off-6,road-3,12,1.5)
     street.shadowBlur=0;street.globalAlpha=alpha
     car(p,j===0,i,r,vehicle.length*px/35,x,y,street,false)
     street.restore()
     passenger(p.passenger,alpha)
   }
   passenger(world.path[i],freeAlpha)
   street.restore()
 }
 return draw
})()
