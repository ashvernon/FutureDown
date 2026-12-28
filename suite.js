// The simulator and each mounted tool own one animation clock. A workspace
// switch suspends that clock, including the elapsed time to the next frame.
const SkyfallView = (() => {
 const embedded = window.parent !== window && new URLSearchParams(location.search).has('skyfallPane')
 // Local files have opaque origins. Always verify the exact window as well.
 const origin = location.protocol === 'file:' ? '*' : location.origin
 let active = !embedded, paint, task, first
 function tick(now) {
   paint(now, first)
   first = false
   if (active) task = requestAnimationFrame(tick)
 }
 function start() {
   first = true
   task = requestAnimationFrame(tick)
 }
 function activate(visible) {
   if (active === visible) return
   active = visible
   if (!active) {
     cancelAnimationFrame(task)
     window.SkyfallSound?.silence()
   }
   window.dispatchEvent(new CustomEvent('skyfall-activity', {detail:active}))
   if (active && paint) start()
 }
 function send(type, payload) {
   if (embedded) parent.postMessage({type,payload}, origin)
 }
 if (embedded) {
   document.body.classList.add('mounted')
   window.addEventListener('message', event => {
     if (event.source !== parent || (origin !== '*' && event.origin !== origin)) return
     if (event.data?.type === 'skyfall:visible') activate(event.data.visible === true)
   })
   window.addEventListener('load', () => send('skyfall:ready'), {once:true})
 }
 return {embedded, activate, send, run(fn) { paint = fn; if (active) start() }}
})()

// Shared workspace navigation and line icons, also bundled into the offline simulator.
;(()=>{
 const paths={
  flight:'M2 12h5l3-8 4 16 3-8h5',
  navigation:'m4 10 16-6-6 16-2.7-7.3z',
  design:'M12 3v18M3 12h18M5 5l14 14M5 19 19 5M8 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  tower:'M2 21h20M4 21V3h9v18m0-12h7v12M8 7h1m-1 4h1m-1 4h1m7-2h1m-1 4h1',
  street:'M8 3 3 21M16 3l5 18M12 4v2m0 4v3m0 4v4',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  fit:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M8 9h8v6H8z',
  setup:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4v4h4V4zm7 6v4h4v-4zm-7 6v4h4v-4z',
  training:'M3 20h18M5 16l5-6 4 3 6-9m-5 0h5v5',
  analysis:'M3 3v17h18M8 15v-4m5 4V6m5 9V9',
  person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2',
  wind:'M3 8h9a3 3 0 1 0-3-3m-7 7h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3',
  weather:'M8 18H6a4 4 0 0 1 0-8 6 6 0 0 1 12-1 4.5 4.5 0 1 1 0 9z',
  sensor:'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16',
  reset:'M4 11a8 8 0 1 1 1 6M4 4v7h7',
  next:'m5 5 11 7-11 7zM19 5v14',
  play:'M6 4v16l13-8z',pause:'M6 4h3v16H6zm9 0h3v16h-3z',
  altitude:'m3 15 9-9 9 9M3 20l9-9 9 9',
  descent:'M12 3v13m-5-5 5 5 5-5M4 21h16',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12',
  right:'m9 6 6 6-6 6', arrow:'M5 12h14m-6-6 6 6-6 6',
  scope:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5',
  shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
 }
 function icon(name){
   return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="'+paths[name]+'"/></svg>'
 }
 const head=document.querySelector('.suite')
 const links=[['flight','Simulation','Skyfall'],['navigation','Navigation lab','Skyfall-Navigation'],['design','Design studio','Skyfall-Engineering'],['box','Vehicle anatomy','Skyfall-vehicle']]
 head.insertAdjacentHTML('afterbegin','<div class="brand"><svg width="35" height="35" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M2 9h36L20 36l-4-6 10-15H6zM8 19h12l-6 9z"/></svg><h1>SKYFALL</h1><span>V8</span></div>'+
  '<nav aria-label="Workspaces">'+links.map(([id,name,path])=>'<a data-view="'+id+'" href="'+path+'.html" '+(head.dataset.page===id?'aria-current="page"':'')+'>'+icon(id)+name+'</a>').join('')+'</nav>')
 for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
})()
