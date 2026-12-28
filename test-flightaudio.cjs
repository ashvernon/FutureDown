const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const S=require('./flightaudio.js');
const base={p:{x:30,y:150,z:0,u:0,v:0,w:0,left:9500,right:9500,net:0},rho:1.2,temp:15,wind:3,follow:'car',mode:'follow',docked:false};
const low=S.parameters(base),high=S.parameters({...base,p:{...base.p,left:25500,right:24000,u:42,v:-12}});
assert(high.fans[0].frequency>low.fans[0].frequency);
assert(high.fans[0].tonal>low.fans[0].tonal);assert(high.air>low.air);
const dock=S.parameters({...base,docked:true});assert(dock.fans.every(a=>a.tonal===0&&a.broad===0));assert.equal(dock.air,0);
const fault=S.parameters({...base,p:{...base.p,failed:true,right:0}});assert.equal(fault.fans[1].tonal,0);assert.equal(fault.fans[1].broad,0);
assert(S.parameters({...base,mode:'street'}).fans[0].attenuation<low.fans[0].attenuation);
const l={x:0,y:0,z:0,u:0,v:0,w:0};
assert(S.spatial({x:20,y:0,z:0,u:-40,v:0,w:0},l).doppler>1);
assert(S.spatial({x:20,y:0,z:0,u:40,v:0,w:0},l).doppler<1);
assert.deepEqual(S.events(low,{...high,net:.5,caught:true,failed:true,clutch:1}),['deploy','catch','fault','clutch']);
assert.deepEqual(S.events(null,high),[]);
const baseSnapshot=JSON.stringify(base); S.parameters(base);assert.equal(JSON.stringify(base),baseSnapshot);
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--autoplay-policy=user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:1400,height:950}});
  const errors=[];page.on('pageerror',e=>errors.push(e.stack));
  await page.goto(pathToFileURL(path.resolve('Skyfall.html')).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof batch!=='undefined'&&batch?.runs?.length>0,{timeout:60000});
  assert.equal(await page.locator('#flightSound').innerText(),'Sound off');
  assert.equal(await page.evaluate(()=>SkyfallSound.status().context),'not created');
  await page.locator('#soundBtn').click();
  await page.locator('#flightSound').click();
  await page.waitForFunction(()=>SkyfallSound.status().enabled&&SkyfallSound.status().context==='running');
  await page.evaluate(()=>{
    solo=true;frame=Math.min(batch.runs[0].track.length-2,Math.max(0,batch.world.scan?.launch??0)+40);play(true);draw();
  });
  await page.waitForFunction(()=>SkyfallSound.status().latest?.fans.some(f=>f.fraction>0),{timeout:10000});
  const m=await page.evaluate(()=>SkyfallSound.status().latest);
  console.log('Live flight parameters',m.fans.map(f=>[f.frequency.toFixed(1),f.fraction.toFixed(3)]),m.air.toFixed(4));
  await page.locator('#flightListener').selectOption('street');assert.equal(await page.evaluate(()=>SkyfallSound.status().mode),'street');
  await page.evaluate(()=>{play(false);draw()});
  await page.locator('#flightSound').click();
  await page.waitForFunction(()=>!SkyfallSound.status().enabled);assert.equal(await page.locator('#flightSound').innerText(),'Sound off');
  await page.locator('#inspect3d').click();assert.equal(await page.locator('#space').evaluate(e=>e.open),true);
  await page.locator('#flightSound3d').click();await page.waitForFunction(()=>SkyfallSound.status().enabled);
  await page.locator('#runSpace').click();await page.waitForTimeout(220);
  assert.equal(await page.locator('#runSpace').innerText(),'Pause');
  await page.locator('#runSpace').click();
  await page.locator('#flightSound3d').click();
  assert.equal(await page.locator('#flightSound3d').innerText(),'Sound off');
  assert.equal(await page.locator('#flightSound').innerText(),'Sound off');
  const signal=await page.evaluate(async({base})=>{
    const profile=(p,docked=false)=>SkyfallSound.parameters({...base,p,docked});
    const rms=async(m,active=true)=>{
      const c=new OfflineAudioContext(2,48000,48000),g=SkyfallSound.createGraph(c);
      SkyfallSound.setGraph(g,m,.35,active);
      const buf=await c.startRendering();let sum=0,peak=0,n=0;
      for(let channel=0;channel<2;channel++){const d=buf.getChannelData(channel);for(let i=12000;i<d.length;i++){sum+=d[i]*d[i];peak=Math.max(peak,Math.abs(d[i]));n++;}}
      return {rms:Math.sqrt(sum/n),peak};
    };
    return {idle:await rms(profile(base.p)),high:await rms(profile({...base.p,left:25500,right:25500,u:44,v:-10})),dock:await rms(profile(base.p,true)),muted:await rms(profile(base.p),false)};
  },{base});
  console.log('Physical audio graph signal QA',JSON.stringify(signal));
  assert(signal.high.rms>signal.idle.rms*1.25);assert(signal.idle.rms>.001);assert(signal.high.peak<.98);assert(signal.dock.rms<.00001);assert(signal.muted.rms<.00001);
  assert.deepEqual(errors,[]);
  console.log('PASS: source mapping, isolation, mute, 2D, 3D, audio graph, dock silence and peak headroom.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
