// Vector field marks and wing articulation are purely visual.
function drawObject(c,p,scale=1){
 c.save()
 c.scale(scale,scale)
 c.lineCap='round'
 function shape(path,color,edge,width=.32){
   const d=new Path2D(path)
   c.fillStyle=color;c.fill(d)
   if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(d)}
 }
 function oval(x,y,a,b,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
 }
 function fade(y1,y2,colors){
   const g=c.createLinearGradient(0,y1,0,y2)
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 if(p.sprite==='leaf'){
   c.rotate(p.theta);c.scale(.25+.75*Math.abs(p.roll),1)
   const under=p.roll<0
   const skin=fade(-13,11,under?['#f8dc81','#bd9244','#986333']:['#ffd16b','#e79827','#b44620'])
   shape('M0 8 Q1 12 -2 16 L-1 16 Q2 12 1 8Z','#86512e','#ffdb87')
   shape('M0 10 Q-7 8 -9 3 L-7 3 -11 -2 -8 -2 -9 -7 -4 -5 -4 -9 -2 -8 0 -14 2 -9 4 -10 4 -5 9 -7 8 -3 11 -3 8 2 10 2 Q7 9 0 10Z',skin,'#ffe1a8',.48)
   shape('M0 10 Q2 7 8 4 L5 4 9 0 6 0 8 -5 4 -3 3 -7 0 -12Z','#80351d36')
   shape('M0 10 Q-1 4 0 -12 M0 6 L-7 2 M0 6 L7 2 M0 2 L-7 -3 M0 2 L7 -3 M0 -3 L-3 -7 M0 -3 L3 -7','transparent','#ffe4a0',.54)
   oval(-3,4,.73,.42,'#995334');oval(4,-1,.47,.59,'#ae5921')
 }else{
   const dark=p.sprite==='shadow'
   if(dark){c.filter='blur(1.35px)';c.transform(1,.16,-.44,1.2,0,0)}
   const ink=v=>dark?'#010713':v
   c.rotate(p.bank*.47)
   function wing(side){
     c.save()
     const reach=side*(.8-.23*Math.abs(p.wing))+.2
     c.transform(reach,.05,0,1,0,-1)
     const elbow=-5-7*p.wing,tip=-4-13*p.bend
     const spread=22+2*Math.cos(p.bank*4)
     let shade=fade(-16,10,side===1?['#ecfcff','#b2c5da','#526078']:['#cbd9eb','#687b98','#35435d'])
     shape('M-3 0 Q1 '+(elbow-4)+' 8 '+elbow+' Q17 '+(tip-2)+' '+spread+' '+tip+' L17 '+(tip+4)+' Q11 '+(elbow+7)+' 4 3 L0 3Z',ink(shade),ink('#32465e'))
     for(let j=0;j<5;j++){
       const x=spread-j*1.45,y=tip+j*1.35
       shape('M9 '+(elbow+j*.65)+' Q16 '+(y-.8)+' '+x+' '+y+' Q'+(x-1)+' '+(y+1.5)+' 9 '+(elbow+j*.65+1.8)+'Z',ink(j<3?'#263346':'#657e98'))
       if(!dark)oval(x-1,y+.28,.74,.38,'#e1eeff')
     }
     shape('M-2 0 Q1 '+(elbow-2)+' 8 '+elbow+' L15 '+tip,'transparent',ink('#e6f0ff'),.68)
     c.restore()
   }
   wing(-1)
   shape('M6 -1 L16 -4 15 -2 17 -1 15 0 16 2 5 2Z',ink('#becde2'),ink('#465778'))
   shape('M-11 0 C-12 -4 -7 -5 -5 -3 Q2 -4 12 0 Q5 5 -3 3 Q-6 2 -8 1Z',ink(fade(-4,4,['#fffffc','#e6edf8','#899bb4'])),ink('#445679'))
   shape('M-10 -1 L-15 .6 -10 .7Z',ink('#ffc364'))
   oval(-8.6,-1.8,.66,.66,ink('#10192a'));oval(-8.8,-2,.18,.18,ink('#ffffff'))
   wing(1)
 }
 c.restore()
}
