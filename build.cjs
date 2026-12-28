const fs=require('node:fs')
const stamp=require('./lab.cjs').modelFingerprint()
const results=Function(fs.readFileSync('benchmark.js','utf8')+';return evaluation')()
if(results.fingerprint!==stamp)throw Error('Flight model changed. Run node bench8.cjs before bundling the report.')
const stress={}
for(const row of fs.readFileSync('Rail-stress.csv','utf8').trim().split(/\r?\n/).slice(1)){
 const [h,test,rail,seed,result]=row.split(',')
 if(rail!=='1')continue
 const tally=stress[h+' '+test]??={n:0,pass:0,abort:0,hold:0,strike:0,contact:0,other:0}
 tally.n++
 tally[result==='Stable hover'?'pass':result.startsWith('Abort')?'abort':result.startsWith('Held')||result==='Docked'?'hold':result.includes('strike')?'strike':result.includes('contact')?'contact':'other']++
}
if(Object.keys(stress).length!==8||Object.values(stress).some(t=>t.n!==100))throw Error('Run node railstress.cjs before building')
fs.writeFileSync('railstress.js','const stressReport='+JSON.stringify(stress,null,2)+';\n')
const html=fs.readFileSync('index.html','utf8')
 .replace(/<link rel="stylesheet" href="([a-z]+\.css)">/g,(_,file)=>'<style>'+fs.readFileSync(file,'utf8')+'</style>')
 .replace(/<script( data-[a-z]+)? src="([a-z]+\.js)"><\/script>/g,(_,attr,f)=>'<script'+(attr||'')+'>'+fs.readFileSync(f,'utf8')+'</script>')
fs.writeFileSync('Skyfall.html',html.replace(/\r\n/g,'\n'))
