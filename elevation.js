// Static elevation artwork. Use a local seed so changing the view never
// consumes the simulation's random samples. All obstacles use X and Y below.
function drawSkyline(b,w,ground,random) {
 const rect=(x,y,a,d,color)=>{b.fillStyle=color;b.fillRect(x,y,a,d)}
 const sky=b.createLinearGradient(0,0,0,ground)
 ;['#091429','#172e55','#395888','#867396','#ed9979','#ffc68a','#ac6878'].forEach((v,i)=>sky.addColorStop([0,.25,.45,.60,.71,.79,1][i],v))
 rect(0,0,w,ground,sky)
 for(let i=0;i<w*.23;i++){
   const a=random()*1.25
   rect(random()*w,random()*ground*.52,a,a,'#cde3ff66')
 }
 const sx=w*.805,sy=ground*.685,r=Math.min(ground*.048,w*.03)
 const halo=b.createRadialGradient(sx,sy,r*.5,sx,sy,w*.29)
 halo.addColorStop(0,'#ffde97c4');halo.addColorStop(.24,'#ffb86d70');halo.addColorStop(1,'#e9817700')
 rect(0,0,w,ground,halo)
 b.fillStyle='#ffedbb';b.beginPath();b.arc(sx,sy,r,0,7);b.fill()
 for(let k=0;k<42;k++){
   const x=random()*w,y=ground*(.32+random()*.46),len=random()*w*.14
   const light=b.createLinearGradient(x-len,y,x+len,y)
   light.addColorStop(0,'#ffd8c000');light.addColorStop(.5,'#ffd8c020');light.addColorStop(1,'#ffd8c000')
   for(let j=0;j<6;j++)rect(x-len*random(),y+random()*7,len*1.4,random()*1.4+.4,light)
 }
 // Progressively darker façades and larger windows give depth cues.
 const layers=['#9c7081aa','#67567acc','#343659f0','#1a2844','#0e192e']
 for(let k=0;k<layers.length;k++){
   const color=layers[k],step=3+k
   for(let x=-25;x<w;){
     const a=(9+random()*15)*(1+.27*k)
     const tall=random()**3*(.15+.04*k)
     const y=Math.floor(ground*(.81+.044*k-tall))
     rect(x,y,a,ground-y,color)
     rect(x+a*.2,y-4,a*.5,4,color)
     if(random()<.30){
       const mast=6+random()*18
       rect(x+a*.4,y-mast,1,mast,color)
       rect(x+a*.4,y-mast,1.6,1.6,'#ff7c71')
     }
     rect(x,y,a*.26,ground-y,'#050e242a')
     rect(x+(x<sx?a-1:0),y,1,ground-y,'#ffcaa948')
     if(k>1&&random()<.25)rect(x,y+3,a,1,'#ffbc7588')
     for(let u=x+3;u<x+a-3;u+=step-1){
       const shade=random()<.5?'#b4d6ff55':'#ffc584aa'
       for(let v=y+7;v<ground;v+=step)if(random()<.27)
         rect(u,v,step*.45,step*.3,random()<.5?shade:'#acbfee36')
     }
     x+=a+random()*3
   }
 }
}
function drawTower(b,edge,top,dir,width,ground,random) {
 const release=dir===-1
 const rect=(x,y,a,d,color)=>{b.fillStyle=color;b.fillRect(x,y,a,d)}
 b.save()
 b.translate(edge,top);b.scale(dir,1)
 const height=ground-top,trim=release?'#ffb978':'#6eead7'
 const gradient=b.createLinearGradient(0,0,width,0)
 gradient.addColorStop(0,release?'#172740':'#193c50')
 gradient.addColorStop(.7,'#101f37')
 gradient.addColorStop(.72,'#0a1325')
 gradient.addColorStop(1,'#15263c')
 rect(0,0,width,height,gradient)
 for(let x=6;x<width-6;x+=9){
   rect(x-1,0,1,height,'#6f9ac633')
   for(let y=6;y<height-6;y+=10){
     const value=random()
     const tint=value<.06?'#ffca8d99':value<.23?release?'#769fca77':'#77cadd77':'#07132b99'
     rect(x,y,6,6,tint)
     rect(x,y+5,6,1,'#9ad7ff33')
   }
 }
 for(let y=40;y<height;y+=50) {
   rect(0,y,width,4,'#07162ade');rect(0,y,width,1,'#7190ac77')
 }
 for(const x of [1,width*.7,width-4])rect(x,0,3,height,'#3c5570')
 rect(0,0,1.5,height,trim)
 rect(0,0,width,2,'#a2b2c3')
 rect(width*.46,-6,width*.32,6,'#112239')
 rect(width*.6,-10,width*.08,4,'#263954')
 for(const x of [width*.46,width-5]){
   rect(x,-9,1,9,'#89a1b5')
   b.shadowColor='#ff6150';b.shadowBlur=5;rect(x-1,-10,3,2,'#ff806a');b.shadowBlur=0
 }
 b.restore()
}
function drawDistanceScale(zoom){
 const unit=ppm*zoom
 const metres=[100,50,25,10,5,2,1,.5,.2,.1].find(v=>v*unit<=Math.min(w*.17,95))??.1
 const width=metres*unit
 const right=w-(w<680?10:18),y=w<660?84:62
 c.save()
 c.font='11px Consolas, monospace'
 c.textAlign='right';c.fillStyle='#dce8fa'
 c.shadowColor='#06152c';c.shadowBlur=4
 c.fillText(metres+' m  ·  '+($('trueScale').checked?'True scale':'Enlarged icons'),right-width-9,y+3)
 c.fillRect(right-width,y,width,1)
 for(let i=0;i<5;i++)c.fillRect(right-i*width/4,y-3,1,7)
 c.restore()
}
