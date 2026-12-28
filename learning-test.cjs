const fs=require('node:fs'),assert=require('node:assert/strict')
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/src="([a-z]+).js"/g)].map(m=>m[1])
const source=[...scripts.slice(0,scripts.indexOf('short')+1),'gentle','exams','benchmark'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')
const {experiment,examTrial,evaluation,passInterval}=Function(source+';return {experiment,examTrial,evaluation,passInterval}')()
const config={...require('./lab.cjs').base,drive:true,mass:1825,bayFraction:.8,guard:true}
const next=experiment(config,evaluation.models)
const first=next(),copy=JSON.stringify(first.checkpoint)
const resumed=experiment(config,evaluation.models,JSON.parse(copy))(),second=next()
assert.equal(resumed.gen,2)
assert.deepEqual(resumed.runs.map(r=>r.fitness),second.runs.map(r=>r.fitness))
assert.equal(resumed.runs.filter(r=>resumed.checkpoint.tree[r.key].parents.length).length,12)
const before=JSON.stringify(resumed.checkpoint)
const counts={},total=Number(process.argv[2]||20)
let passes=0
for(let i=0;i<total;i++){
 const row=examTrial(config,resumed.champ.g)
 assert.ok(row.profile>=1e9&&row.analysis)
 passes+=row.pass
 counts[row.outcome]=(counts[row.outcome]||0)+1
}
assert.equal(before,JSON.stringify(resumed.checkpoint))
console.log({total,passes,interval:passInterval(passes,total),counts})
