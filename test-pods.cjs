const fs=require('node:fs')
const assert=require('node:assert/strict')
const E=require('./engineering')
const core=['pods','concept','dynamics','physics'].map(name=>fs.readFileSync(name+'.js','utf8')).join('\n')
const {applyConcept,engineStep,downwash,insideBed}=Function(core+';return {applyConcept,engineStep,downwash,insideBed}')()
let tested=0
for(const family of E.families){
 const d=E.detail(E.generate(E.rng(12031),family.key,'test'))
 applyConcept(d)
 assert.equal(d.layout.length,d.n)
 assert.equal(insideBed(.49*d.netL,.49*d.net),family.shape!=='ring')
 const o={mass:d.empty,thrust:d.rated/1000,design:d}
 const cmd={horizontal:0,vertical:d.empty*9.80665,depth:0}
 for(let j=0;j<d.n;j++){
   o.faultPod=j
   const e={roll:0,rate:0,a:0,b:0,left:0,right:0,battery:d.battery}
   let prior,failed
   for(let i=0;i<=120;i++){
     const p=engineStep(e,cmd,{},o,1.225,i,90)
     assert.equal(p.motors.length,d.n)
     assert.ok(Math.abs(p.motors.reduce((a,b)=>a+b)-p.total)<1e-6)
     assert.ok(p.kw<=d.peak+.00001)
     assert.ok(Math.abs(Math.hypot(p.nx,p.ny,p.nz)-1)<1e-8)
     if(i===89)prior=p
     if(i===90)failed=p
     if(i>=90){
       assert.equal(p.failedPod,j)
       assert.equal(p.motors[j],0)
       assert.equal(p.watts[j],0)
       assert.ok(p.motors.some(f=>f>0))
     }
   }
   assert.ok(prior.motors.every(f=>f>0))
   const [x,z]=d.layout[j]
   assert.ok(failed.offsets[j][1]<prior.offsets[j][1])
   const jet=p=>downwash({...p,x:0,y:0,z:0},{x,y:-1,z},1.225)[1]
   assert.ok(Math.abs(jet(prior))>Math.abs(jet(failed)))
   tested++
 }
}
console.log(tested+' single-motor fault positions passed')
