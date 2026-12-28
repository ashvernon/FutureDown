// Redraw nearby architecture in world units so close-ups retain sharp edges.
function detailView(scale,midY){
 const px=1/scale,lower=(ground-midY-h/scale)/ppm,upper=(ground-midY+h/scale)/ppm
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(X(x),Y(y),w*ppm,h*ppm)}
 const seg=(x,y,a,b,col,width)=>strokePath(c,[[X(x),Y(y)],[X(a),Y(b)]],col,width*ppm)
 const sky=c.createLinearGradient(0,Y(o.height+20),0,Y(0))
 ;['#0b1631','#263e67','#716b8c','#ef9a74'].forEach((v,j)=>sky.addColorStop(j/3,v))
 c.save();c.fillStyle=sky;c.fillRect(0,0,w,h)
 const step=ppm*scale>16?5:ppm*scale>6?10:25
 for(let y=Math.max(0,Math.floor(lower/step)*step);y<upper;y+=step){
   c.fillStyle='#dce8ff22';c.fillRect(0,Y(y),w,px)
   c.save();c.translate(X(-17),Y(y));c.scale(px,px)
   c.fillStyle='#c3d8ed';c.font='11px Consolas';c.fillText(y+' m',0,-6);c.restore()
 }
 for(let j=0;j<400;j++){
   c.fillStyle='#ddebff88'
   c.fillRect(X(j*67.77%470-30),Y(j*131.71%(o.height+70)),px*1.5,px*1.5)
 }
 for(let j=-6;j<28;j++){
   const x=j*20,top=o.height*(.07+.29*(.5+.5*Math.sin(j*77+4)))
   if(lower>top)continue
   rect(x,top,19,top,'#3546669c')
   for(let y=top-2;y>Math.max(0,lower);y-=4){
     if(y>upper)continue
     for(let k=1;k<18;k+=3)rect(x+k,y,1.5,1.4,Math.sin(j*7+y+k)>0.55?'#ffd2a177':'#8298bc55')
   }
 }
 const pad=station(o)
 function wall(edge,top,dir){
   const x0=dir===1?edge:edge-120
   rect(x0,top,120,top,'#101c31')
   for(let y=top-1;y>Math.max(lower,0);y-=3.6){
     if(y>upper+4)continue
     for(let k=0;k<35;k++){
       const x=edge+dir*(.65+2.8*k)
       const lit=Math.cos(y*6+17*k)>.72
       rect(x,y,2.56*dir,2.8,lit?'#957d6b':'#19314a')
       rect(x,y-.2,2.56*dir,.1,'#a8c2d633')
       rect(x+dir*1.25,y,.08*dir,2.8,'#101c31')
       rect(x,y-2.7,2.56*dir,.1,lit?'#ffcd89':'#577495')
     }
   }
   rect(edge,top,.35*dir,top,'#587087')
   rect(edge,top,.08*dir,top,dir<0?'#fac697':'#73dace')
   rect(x0,top,120,.25,'#86a1b6')
 }
 wall(-18,o.height,-1)
 if(o.dock)wall(pad.x+6.4,o.bayHeight,1)
 const roof=o.height
 rect(-18,roof,18,.4,'#8899a9')
 rect(-18,roof-.4,18,.85,'#102037')
 for(let i=-18;i<0;i+=1.5)seg(i,roof-.4,i+.75,roof-1.22,'#485e7a',.12)
 rect(-18,roof-1.22,18,.12,'#536e86')
 rect(-1,roof,1,.22,'#ffc267')
 if(onRail(o)){
   rect(-7,roof+6.2,20,.5,'#607895')
   rect(-7,roof+6.2,20,.1,'#bfd2e2')
   for(const x of [-6.7,-2]){
     rect(x,roof+5.8,.43,5.8,'#7c8ca4')
     seg(x,roof+.1,x+3,roof+5.7,'#465a74',.22)
   }
   for(const x of [7.25,12.75]){
     rect(x-.14,roof+5.8,.28,12.6,'#536880')
     rect(x-.06,roof+3.2,.12,10,'#64e6ca')
     for(let i=0;i<=10;i++)rect(x-.17,roof+3.2-i,.34,.09,i%5?'#dde7f1':'#ffba66')
   }
 }else if(o.roof){
   rect(-6.5,roof+2.5,6,.24,'#6ed8c4')
   rect(-6.5,roof+2.26,6,.24,'#25435b')
   for(const x of [-6.15,-1.05]){
     rect(x,roof+2.05,.28,2.05,'#708ba0')
     rect(x-.2,roof+.18,.68,.18,'#8ea5b6')
   }
   seg(-6,roof,-3.5,roof+2.1,'#587689',.15)
   seg(-3.5,roof+2.1,-.9,roof,'#587689',.15)
   for(let j=0;j<7;j++)rect(-6.35+j*.87,roof+2.18,.42,.1,'#c1fff3')
 }else if(o.dock){
   rect(pad.x+6.4,pad.y+4,25,8,'#071323')
   rect(pad.x-2.6,pad.y-.7,30,.3,'#65bbae')
   for(let j=0;j<12;j++)rect(pad.x+6.6+j,pad.y-3.5,.5,.18,'#81fbd8')
 }
 for(const a of currentWorld().town)rect(a.x-a.r,a.y+a.b,2*a.r,2*a.b,'#d4a882')
 rect(-200,0,900,1000,'#0a1423')
 c.restore()
}
