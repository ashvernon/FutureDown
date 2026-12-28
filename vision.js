// A software colour camera, shared by the browser and the headless physics tests.
// Only RGB images enter the detector. All dimensions here are sensor pixels.
const filmW=256,filmH=160
const colour=(r,g,b)=>0xff000000|(b<<16)|(g<<8)|r
const cloth=[0xff5255ce,0xff427bdf,0xff9c8050,0xff8b5597,0xff726738,0xff554652]
const skin=[0xff83addb,0xff578abd,0xff39598c,0xffaac9f0,0xff334e71]
function personModel(p,t,segment){
 // Coordinates in metres, local y points down. Endpoints include the projected pose.
 const L=p.extent,W=p.width(t)/2,M=p.motion(t)
 const bulk=p.height*(p.bmi/25)**.43
 const trunk=bulk*(p.coat?.248:.205),limb=bulk*.068
 const shirt=cloth[p.id%cloth.length],face=skin[Math.floor(p.id/7)%skin.length]
 const hair=0xff27202a,pants=0xff49372e,shoe=0xff201e25
 const tilt=.042*M
 function part(x,y,u,v,d,color){
   segment(x+tilt*y*L,y*L,u+tilt*v*L,v*L,d,color)
 }
 for(const side of [-1,1]){
   const knee=side*L*(.13+.065*p.pose)+M*.04
   const foot=side*L*(.18+.103*p.pose)+M*.052
   const ankle=.91-.065*(1+side*M)*p.pose
   part(side*trunk*.21,.07,knee,.5,limb*1.38,pants)
   part(knee,.5,foot,ankle,limb*.95,pants)
   part(foot,ankle,foot+side*.08,ankle+.02,limb*.82,shoe)
 }
 part(0,-.39,0,.025,trunk,shirt)
 part(0,-.37,0,.07,.014,p.coat?0xffbab1a8:shirt)
 for(const side of [-1,1]){
   const shoulder=trunk*.38*side,hand=side*(W-.04)
   const elbow=side*W*(p.pose===0?.91:.7)
   const bend=[-.14,-.05,-.32][p.pose]+side*M*.09
   const end=[.18,-.35,-.56][p.pose]+side*M*.16
   part(shoulder,-.44,elbow,bend,limb*(p.coat?1.32:1.08),shirt)
   part(elbow,bend,hand,end,limb*.83,p.coat?shirt:face)
   part(hand,end,hand,end,limb*.83,face)
 }
 part(0,-.56,0,-.72,.106,face)
 part(0,-.82,0,-.77,.215*p.height/1.72,face)
 part(-.035,-.86,.03,-.87,.16*p.height/1.72,hair)
 part(-.081,-.85,-.08,-.78,.061,hair)
}
function drawAdult(ctx,p,t,pixels){
 ctx.save();ctx.scale(pixels,pixels);ctx.lineCap='round'
 personModel(p,t,(x,y,u,v,d,col)=>{
   ctx.strokeStyle='rgb('+(col&255)+','+((col>>>8)&255)+','+((col>>>16)&255)+')'
   ctx.lineWidth=d;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u+.0001,v);ctx.stroke()
 })
 ctx.restore()
}
function brush(rgb,x,y,scale){
 return (a,b,u,v,width,col)=>{
   a=x+a*scale;b=y+b*scale;u=x+u*scale;v=y+v*scale
   const r=Math.max(.53,width*scale*.5),dx=u-a,dy=v-b,len=dx*dx+dy*dy||1
   const x0=Math.max(0,Math.floor(Math.min(a,u)-r)),x1=Math.min(filmW-1,Math.ceil(Math.max(a,u)+r))
   const y0=Math.max(0,Math.floor(Math.min(b,v)-r)),y1=Math.min(filmH-1,Math.ceil(Math.max(b,v)+r))
   for(let j=y0;j<=y1;j++)for(let k=x0;k<=x1;k++){
     const f=Math.max(0,Math.min(1,((k-a)*dx+(j-b)*dy)/len))
     if((k-a-dx*f)**2+(j-b-dy*f)**2<=r*r)rgb[j*filmW+k]=col
   }
 }
}
function renderSprite(rgb,body,p,t,x,y,s){
 const line=brush(rgb,x,y,s)
 if(body.sprite==='human'){
   const a=body.tilt||0,C=Math.cos(a),S=Math.sin(a),width=Math.max(.55,Math.abs(Math.cos(body.yaw||0)))
   personModel(p,t,(x,y,u,v,d,col)=>line(C*x*width-S*y,S*x*width+C*y,C*u*width-S*v,S*u*width+C*v,d,col))
 }
 else if(body.sprite==='leaf'){
   const a=.056*Math.cos(body.theta),b=.056*Math.sin(body.theta)
   line(-a,b,a,-b,.062,0xff3484db)
   line(-a*.8,b*.8,a*.8,-b*.8,.022,0xff67caf7)
 }else{
   const shadow=body.sprite==='shadow',wing=shadow?0xff27232a:0xffdecbbb
   for(let j of [-1,1]){
     line(0,0,j*.27,-.16*body.wing,.15,wing)
     line(j*.27,-.16*body.wing,j*.53,-.29*body.bend,.09,wing)
   }
   line(-.19,0,.2,.02,.14,shadow?wing:0xfffcf9f4)
 }
}
function cameraOptics(origin,h){
 // Rectified telephoto image of the release zone, fixed aim. The transverse coordinate
 // is visual depth across the facade, perpendicular to the 2-D flight plane.
 const scale=15
 const bg=new Uint32Array(filmW*filmH)
 for(let y=0;y<filmH;y++)for(let x=0;x<filmW;x++){
   const glass=(x+5)%34,level=(y+31)%57
   let c=colour(159-y*.22,177-y*.21,202-y*.17)
   if(x<70||x>198){
     c=glass<3||level<4?colour(80,101,124):colour(108+glass,142+glass*.4,160+glass*.6)
     if(level===4)c=0xffd6d6c6
   }
   if(y<34&&x>69&&x<199)c=colour(128+y,153+y*.7,201)
   if(y>=34&&y<41&&x>65&&x<205)c=y<36?0xffeae1cf:0xff526079
   bg[y*filmW+x]=c
 }
 function project(b,i){
   const ratio=origin.x<0?-origin.x/Math.max(.1,b.x-origin.x):origin.x/Math.max(.1,origin.x-b.x)
   const u=b.transverse??b.z??0
   return {x:filmW/2+scale*u*ratio,y:52+scale*((h-origin.y)-(b.y-origin.y)*ratio),s:scale*ratio}
 }
 function expose(objects,p,i){
   const rgb=bg.slice()
   for(const b of objects){
     const {x,y,s}=project(b,i)
     if(x< -s||x>filmW+s||y< -s||y>filmH+s||s>200)continue
     renderSprite(rgb,b,p,i/60,x,y,s)
   }
   return rgb
 }
 return {bg,project,expose}
}
// Background subtraction and connected components. No object IDs, boxes or depths supplied.
function regions(rgb,bg,threshold=36){
 if(rgb[0]===rgb[filmW-1]&&rgb[0]===rgb[rgb.length-1]){
   let uniform=true
   for(let i=1;i<rgb.length;i++)if(rgb[i]!==rgb[0]){uniform=false;break}
   if(uniform)return []
 }
 const mask=new Uint8Array(rgb.length),queue=new Int32Array(rgb.length)
 let list=[]
 for(let j=0;j<rgb.length;j++){
   const a=rgb[j],b=bg[j]
   if(a!==b&&Math.abs((a&255)-(b&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a>>16&255)-(b>>16&255))>threshold)mask[j]=1
 }
 for(let j=0;j<rgb.length;j++){
   if(!mask[j])continue
   let left=filmW,right=0,top=filmH,bottom=0,n=1,gray=0,sat=0
   queue[0]=j;mask[j]=0
   for(let a=0;a<n;a++){
     const slot=queue[a],x=slot%filmW,y=slot/filmW|0,c=rgb[slot]
     const r=c&255,g=c>>8&255,b=c>>16&255
     gray+=(r+g+b)/765;sat+=(Math.max(r,g,b)-Math.min(r,g,b))/255
     left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
     for(let yp=Math.max(0,y-1);yp<=Math.min(filmH-1,y+1);yp++)
       for(let xp=Math.max(0,x-1);xp<=Math.min(filmW-1,x+1);xp++){
         let v=yp*filmW+xp
         if(mask[v]){mask[v]=0;queue[n++]=v}
       }
   }
   const w=right-left+1,h=bottom-top+1
   if(w>filmW*.8||h>filmH*.9)continue
   const features=new Float32Array(84)
   for(let i=0;i<n;i++){
     const x=queue[i]%filmW-left,y=(queue[i]/filmW|0)-top
     features[Math.floor(y*10/h)*8+Math.floor(x*8/w)]+=1/n
   }
   features[80]=.22*Math.log(w/h);features[81]=gray/n*.43;features[82]=sat/n*.22
   features[83]=.18*Math.log(n)
   list.push({left,top,w,h,x:(left+right)/2,y:(top+bottom)/2,features,n})
 }
 return list.sort((a,b)=>b.n-a.n)
}
function trainPixels(){
 let seed=6352
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const examples=[],bg=new Uint32Array(filmW*filmH).fill(0xffafa18b)
 for(let k=0;k<4;k++)for(let j=0;j<112;j++){
   const rgb=bg.slice(),p=adult(1+Math.floor(random()*999999))
   const sprite=['human','bird','leaf','shadow'][k]
   renderSprite(rgb,{sprite,theta:random()*6.28,wing:random()*2-1,bend:random()*2-1},p,random()*3,128+random(),80+random(),k===0?13+random()*5:7+random()*43)
   if(j%3===1)for(let y=88;y<filmH;y++)rgb.fill(bg[0],y*filmW,(y+1)*filmW)
   if(j%3===2)for(let y=0;y<filmH;y++)rgb.fill(bg[0],y*filmW,y*filmW+125)
   const region=regions(rgb,bg)[0]
   if(region&&j%2)region.features[81]*=.25
   if(region)examples.push([k,region.features])
 }
 return features=>{
   let nearest=[]
   for(const [k,target] of examples){
     let d=0
     for(let j=0;j<84;j++)d+=(target[j]-features[j])**2
     if(nearest.length===15&&nearest[14].d<d)continue
     nearest.push({d,k});nearest.sort((a,b)=>a.d-b.d);nearest.length=Math.min(15,nearest.length)
   }
   const votes=[0,0,0,0]
   for(const v of nearest)votes[v.k]++
   return {votes:votes[0],label:labels[votes.indexOf(Math.max(...votes))]}
 }
}
let pixelModel
function pixelTracker(background){
 pixelModel??=trainPixels()
 const threshold=Math.max(6,Math.min(36,(background[0]&255)*.34))
 let last=[]
 return rgb=>{
   const boxes=regions(rgb,background,threshold)
   const free=new Set(last)
   for(const b of boxes){
     Object.assign(b,pixelModel(b.features));delete b.features
     let match,dist=36
     for(const a of free){
       const d=Math.hypot(a.x-b.x,a.y-b.y)
       if(d<dist){dist=d;match=a}
     }
     free.delete(match)
     const drop=match?b.y-match.y:0
     b.count=b.votes>=12&&match?.votes>=12&&drop>=1&&Math.abs(b.x-match.x)<8?(match.count||0)+1:0
     b.drop=drop
   }
   last=boxes
   return boxes
 }
}
