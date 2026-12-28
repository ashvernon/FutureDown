const fs=require('fs'),cp=require('child_process'),path=require('path')
const {chromium}=require('playwright')
const ff=process.env.FFMPEG_PATH || 'ffmpeg'
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
 try{
 const page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('pageerror',e=>console.error(e))
 const html=fs.readFileSync('Skyfall.html','utf8').replace(/window.addEventListener\("DOMContentLoaded",.*?SkyfallView\.run\(loop\)\}\)/,'')
 await page.setContent(html)
 const meta=await page.evaluate(()=>{
   Object.assign(o,{height:300,bayHeight:264,mass:1825,thrust:51,pressure:1013,temp:15,wind:5,gust:2,gTraining:2})
   for(let j=0;j<80;j++){
     let s=952083+j*17713
     Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
     const world=environment(o,adult(7180030+j*8191))
     const r=world.fly(gentleChampion,station(o),true)
     if(meetsGoal(r)&&!r.publicHit&&r.clearance>1&&r.peakPublic<10&&r.track.at(-1).y>7){
       record={...r,world,gen:12}
       break
     }
   }
   if(!record)throw Error('No qualifying flight')
   replaying=solo=true
   batch={world:record.world,runs:[record],history:[[record.score,record.score]],gen:12}
   $('sky').style.cssText='width:1280px!important;height:550px!important;position:fixed;left:0;top:0'
   $('camera').checked=false;$('trueScale').checked=true;$('trail').checked=true
   $('zoom').step='any';$('follow').value='both'
   const film=document.createElement('canvas');film.width=1280;film.height=720
   const ctx=film.getContext('2d'),end=record.track.length-1,hit=record.caught
   const mint='#80f4d4',white='#f3f7ff',gray='#a4bad2',gold='#ffc16e'
   function label(t,x,y,size,color=white,align='left',font='Arial'){
     ctx.font='bold '+size+'px '+font;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(t,x,y)
   }
   window.renderShot=(n,slow)=>{
     frame=Math.min(n,end)
     const t=frame-hit,done=frame===end
     const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
     $('zoom').value=4.55+1.35*smooth((t+85)/80)-1.65*smooth((t-35)/230)
     $('trail').checked=t< -95
     draw()
     ctx.fillStyle='#091424';ctx.fillRect(0,0,1280,720)
     ctx.drawImage($('sky'),0,58)
     const p=record.track[frame],q=p.passenger||record.ownPath[frame]
     label('SKYFALL',30,37,23,mint)
     label('SOLO RESCUE   /   SIMULATION',157,36,15,gray)
     label(done?'STABLE HOVER':t<0?'INTERCEPT':t<=21?'CATCH':'BRAKING',640,37,21,done?mint:white,'center')
     if(slow)label('½ SPEED',1070,36,16,gold,'right')
     label((frame/60).toFixed(2)+' s',1248,37,22,white,'right','Consolas')
     const row=personLoads(record)[frame]
     const reading=(name,value,x,color)=>{
       label(name,x,643,14,gray)
       label(value,x,687,31,color,'left','Consolas')
     }
     reading('PERSON ALTITUDE',q.y.toFixed(1)+' m',30,white)
     reading('DESCENT',Math.max(0,-q.v).toFixed(1)+' m/s',215,white)
     reading('PERSON NOW',row.total.toFixed(2)+' g',431,mint)
     reading('CATCH PEAK',p.catchPeak?p.catchPeak.toFixed(2)+' g':'—',619,gold)
     reading('BRAKING PEAK',p.brakePeak?p.brakePeak.toFixed(2)+' g':'—',807,mint)
     label('TRAINING TARGET',1010,643,14,gray)
     label('≤ 2.00 g',1010,682,28,white)
     if(done)label('MET',1248,681,21,mint,'right')
     ctx.fillStyle='#243a50';ctx.fillRect(0,606,1280,4)
     ctx.fillStyle=mint;ctx.fillRect(0,606,1280*frame/end,4)
     return film.toDataURL('image/jpeg',.94).split(',')[1]
   }
   return {hit,end,profile:record.world.person.id,catch:record.catchPeak,brake:record.brakePeak,altitude:record.track.at(-1).y,reason:record.reason,clearance:record.clearance,dose:record.dose,stroke:record.stroke}
 })
 console.log(meta)
 const get=async(n,slow=false)=>Buffer.from(await page.evaluate(([n,s])=>window.renderShot(n,s),[n,slow]),'base64')
 if(!process.argv.includes('--video')){
   fs.mkdirSync('.preview',{recursive:true})
   for(const [key,n] of Object.entries({start:0,near:meta.hit-50,hit:meta.hit,brake:meta.hit+60,end:meta.end}))fs.writeFileSync('.preview/'+key+'.jpg',await get(n))
   return
 }
 const encoder=cp.spawn(ff,['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','Skyfall-Solo.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const finished=new Promise(resolve=>encoder.on('close',resolve))
 let n=0,count=0
 const write=async data=>{count++;if(!encoder.stdin.write(data))await new Promise(resolve=>encoder.stdin.once('drain',resolve))}
 while(n<meta.end){
   const slow=n>=meta.hit-75&&n<meta.hit+45
   const data=await get(n,slow)
   await write(data)
   n+=slow?1:2
 }
 const last=await get(meta.end)
 for(let i=0;i<75;i++)await write(last)
 encoder.stdin.end()
 if(await finished)throw Error('encoding failed')
 console.log(count,'frames')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
