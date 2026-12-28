// Loaded once per page and once per examination worker, before any flights.
function applyConcept(d) {
  if (!d) return
  d.layout=podLayout(d)
  d.ix=d.span**2/24+d.layout.reduce((a,v)=>a+v[1]**2,0)/(2*d.n)
  d.iz=d.length**2/24+d.layout.reduce((a,v)=>a+v[0]**2,0)/(2*d.n)
  Object.assign(vehicle, {design:d, length:d.length, opening:d.netL, travel:d.stroke})
  limits.stroke=d.stroke
}

function readConcept() {
  const raw=new URLSearchParams(location.hash.slice(1)).get('concept')
  if (raw===null) return
  try {
    const item=JSON.parse(raw)
    const ranges={net:[2,5],netL:[2,6],r:[.5,1.3],stroke:[.3,2],battery:[15,75],
      ratio:[1.8,3.6],peak:[900,4000],delay:[.25,1.2],eff:[.6,.8],porosity:[.6,1]}
    if(typeof item.id!=='string'||!/^[-.\w]{1,64}$/.test(item.id)||!SkyEngineering.family(item.fam)) throw Error()
    const candidate={id:item.id,fam:item.fam}
    for(const [key,[min,max]] of Object.entries(ranges)){
      const value=item[key]
      if(!Number.isFinite(value)||value<min||value>max) throw Error()
      candidate[key]=value
    }
    return SkyEngineering.detail(candidate)
  } catch {
    alert('This design link is incomplete. V8 will use the stock car. Select the design again in Engineering.')
  }
}
