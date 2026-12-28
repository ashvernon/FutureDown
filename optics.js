let opticalSource,lastFrame
function paintPixels(canvas,image,boxes){
 const ctx=canvas.getContext('2d')
 const raw=ctx.createImageData(filmW,filmH)
 new Uint32Array(raw.data.buffer).set(image.rgb)
 ctx.putImageData(raw,0,0)
 if(!boxes)return
 for(const b of image.boxes){
   const hue=b.label==='Person'?'#ffca69':'#9effea'
   ctx.strokeStyle=hue;ctx.lineWidth=1
   ctx.strokeRect(b.left-2.5,b.top-2.5,b.w+5,b.h+5)
   const x=Math.max(0,Math.min(212,b.left-3)),y=b.top<15?b.top+b.h+4:b.top-14
   ctx.fillStyle='#091320df';ctx.fillRect(x,y,42,10)
   ctx.fillStyle=hue;ctx.font='bold 9px Consolas';ctx.fillText(b.label,x+3,y+8)
 }
}
function showOptics(source,time,person){
 $('optic').hidden=!$('camera').checked
 const ctx=$('portrait').getContext('2d')
 ctx.clearRect(0,0,148,160)
 ctx.save();ctx.translate(74,81);drawAdult(ctx,person,Math.max(time,0)/60,75);ctx.restore()
 if(!source)return
 const held=time>=source.lock
 const at=Math.min(source.lock,Math.floor(time/6)*6)
 if(source===opticalSource&&lastFrame?.k===at)return
 opticalSource=source;lastFrame=source.imageAt(time)
 paintPixels($('livePixels'),lastFrame,true)
 $('optState').textContent=o.covered?'BLOCKED':held?'LOCK FRAME':'10 Hz'
 const personBox=lastFrame.boxes.find(b=>b.label==='Person')
 $('optRead').textContent=personBox?personBox.votes+'/15 votes  ·  '+personBox.count+'/3 falling':'Inspect pixels  ↗'
}
function inspectFrame(){
 fillRange($('sample'))
 const image=opticalSource.imageAt(+$('sample').value)
 paintPixels($('magnify'),image,$('boxes').checked)
 $('stamp').textContent=(image.k/60).toFixed(2)+' s relative to release'
 $('boxList').textContent=image.boxes.map(b=>b.label+'  ·  '+b.w+' × '+b.h+' px  ·  '+b.votes+'/15 person votes  ·  '+b.count+'/3 descending').join('\n')||'No foreground objects classified'
}
$('sample').oninput=inspectFrame
$('boxes').onchange=inspectFrame
$('optic').onclick=()=>{
 if(!opticalSource)return
 resume=playing;play(false)
 $('sample').min=o.dock?-preRoll:0
 $('sample').max=Math.min(opticalSource.lock,o.dock?Math.floor(currentWorld().last/6)*6:90)
 $('sample').value=lastFrame.k
 inspectFrame();$('inspector').showModal()
}
$('inspector').onclose=()=>play(resume)
$('cover').onchange=()=>{o.covered=$('cover').checked;restart();play(true)}
