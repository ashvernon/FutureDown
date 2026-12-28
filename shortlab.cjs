const fs=require('fs'),lab=require('./lab.cjs')
const model=Function([...lab.modules,'short'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+';return {environment,shortStart,launchPad}')()
const {models}=require('./policies.json')
function scene(height,id,options={}){
 lab.seed(id)
 const o={...lab.base,roof:true,guard:true,bayFraction:.8,drive:true,mass:1825,height,...options}
 const w=model.environment(o),pad=model.launchPad(o)
 return (params,show=false,which=id%2)=>w.fly(Object.assign(models[which].genes.slice(),{short:params,rail:options.rail?params:undefined}),pad,show)
}
module.exports={scene,start:model.shortStart}
if(require.main===module){
 for(let h of [300,500]){
 let counts={}
 for(let i=0;i<40;i++){
 let r=scene(h,78111+13*i)(model.shortStart,true)
 counts[r.reason]=(counts[r.reason]||0)+1
 if(i===3){
 console.log(h,r.reason)
 for(let j=50;j<r.track.length;j+=15){
 const p=r.track[j],q=r.ownPath[j];if(!q||p.passenger||p.abort)break
 console.log([j/60,p.x,p.y,p.v,q.x-p.x,q.y-p.y-1.5,q.v-p.v,p.fx,p.fy].map(x=>x?.toFixed(1)).join(' '))
 }
 }}
 console.log(counts)
 }
}
