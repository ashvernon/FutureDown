const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const T=require('./airtraffic.js');
const c=T.config(300,288,264);
assert.deepEqual(T.traffic(0,c,'off'),[]);
for(const [level,count] of Object.entries({light:8,normal:16,busy:32})){
 let list=T.traffic(3,c,level);assert.equal(list.length,count);assert.equal(new Set(list.map(p=>p.id)).size,count);
 assert.equal(new Set(list.map(p=>p.type.kind)).size,5);
 assert.deepEqual(T.traffic(3,c,level),list);
 const next=T.traffic(3.1,c,level);
 for(const p of list){
  const q=next.find(x=>x.id===p.id),span=c.right+360;
  const dx=((q.x-p.x+span/2)%span+span)%span-span/2;
  assert(Math.abs(dx-p.speed*p.dir*.1)<1e-8);assert.equal(p.y,q.y);assert.equal(p.z,q.z);
 }
 for(const lane of T.lanes.keys()){
  const group=list.filter(p=>p.lane===lane);
  assert(group.every(p=>p.dir===group[0].dir&&p.speed===group[0].speed&&Math.abs(p.z)>=64));
 }
}
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const errs=[];page.on('pageerror',e=>errs.push(e.stack));
  await page.goto(pathToFileURL(path.resolve('Skyfall.html')).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof batch!=='undefined'&&batch?.runs?.length>0);
  assert.equal(await page.locator('#airTraffic').inputValue(),'off');
  assert.equal(await page.locator('#airTrafficLabels').isDisabled(),true);
  await page.evaluate(()=>{play(false);solo=true;frame=90;$('trueScale').checked=false;dirty=true;draw()});
  const worldState=await page.evaluate(()=>JSON.stringify(batch.runs.map(r=>({score:r.score,caught:r.caught,save:r.save,reason:r.reason,track:r.track}))));
  const before=await page.locator('#sky').evaluate(e=>e.toDataURL());
  await page.locator('#displayBtn').click();
  await page.locator('#airTraffic').selectOption('busy');
  await page.waitForFunction(()=>SkyTraffic.settings().density==='busy');
  assert.equal(await page.locator('#airTraffic3d').inputValue(),'busy');
  assert.equal(await page.locator('#airTrafficSummary').innerText(),'32 civilian aircraft · background only');
  assert.equal(await page.locator('#airTrafficLegend').isVisible(),true);
  await page.locator('#airTrafficLabels').check();
  await page.evaluate(()=>draw());
  const after=await page.locator('#sky').evaluate(e=>e.toDataURL());
  assert.notEqual(after,before);
  await page.locator('#sky').screenshot({path:'output/playwright/Traffic-overview.png'});
  // Repeated draw and density changes cannot mutate the flight track.
  assert.equal(await page.evaluate(()=>JSON.stringify(batch.runs.map(r=>({score:r.score,caught:r.caught,save:r.save,reason:r.reason,track:r.track})))),worldState);
  await page.locator('#airTraffic').selectOption('off');
  await page.evaluate(()=>draw());
  assert.equal(await page.locator('#sky').evaluate(e=>e.toDataURL()),before);
  await page.locator('#inspect3d').click();
  await page.evaluate(()=>{orbitZoom=.25;orbitFrame=90;paintOrbit()});
  const orbitBefore=await page.locator('#volume').evaluate(e=>e.toDataURL());
  await page.locator('#airTraffic3d').selectOption('busy');
  assert.equal(await page.locator('#airTraffic').inputValue(),'busy');
  const orbitAfter=await page.locator('#volume').evaluate(e=>e.toDataURL());
  // At a wide enough 3D zoom, regional lanes should enter the scene.
  assert.notEqual(orbitBefore,orbitAfter,'Regional traffic must render at wide 3D zoom'); await page.locator('#volume').screenshot({path:'output/playwright/Traffic-3D.png'}); console.log('3D canvas changed at wide zoom: true');
  await page.locator('#runSpace').click();
  await page.waitForTimeout(180);
  if(await page.locator('#runSpace').innerText()==='Pause')await page.locator('#runSpace').click();
  await page.locator('#airTraffic3d').selectOption('normal');
  assert.equal(await page.locator('#airTraffic').inputValue(),'normal');
  assert.deepEqual(errs,[]);
  console.log('PASS: 8/16/32 civil craft, five classes, deterministic movement, lane spacing, live 2D and 3D controls, unchanged rescue tracks, off restores exact view, no browser errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
