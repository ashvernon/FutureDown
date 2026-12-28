// Presentation state stays outside the experiment and its checkpoint key.
const controlTabs = Array.from(document.querySelectorAll('.tabs button'))
function showPane(tab) {
  for (const button of controlTabs) {
    const active = button === tab
    button.tabIndex = active ? 0 : -1
    button.setAttribute('aria-selected', String(active))
    $(button.getAttribute('aria-controls')).hidden = !active
  }
  if (tab === $('trainingTab')) graph()
}
for (const [index, tab] of controlTabs.entries()) {
  tab.onclick = () => showPane(tab)
  tab.onkeydown = event => {
    const n = controlTabs.length
    const nextIndex = {ArrowLeft:(index+n-1)%n, ArrowRight:(index+1)%n, Home:0, End:n-1}[event.key]
    if (nextIndex == null) return
    event.preventDefault()
    controlTabs[nextIndex].focus()
    showPane(controlTabs[nextIndex])
  }
}
// On shorter displays keep the just-opened controls in the visible part of Setup.
for (const group of document.querySelectorAll('.groups details')) {
  group.addEventListener('toggle',()=>{
    const pane = $('setup')
    if (!group.open || pane.hidden || pane.scrollHeight <= pane.clientHeight) return
    const bottom = group.getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom
    if (bottom > 0) pane.scrollTop += bottom
  })
}
function expandMonitor(expand) {
  document.body.classList.toggle('expanded', expand)
  $('expand').setAttribute('aria-pressed', String(expand))
  $('expand').title = expand ? 'Restore controls' : 'Expand flight monitor'
  $('expand').setAttribute('aria-label', $('expand').title)
  if (expand) window.scrollTo(0, 0)
}
$('expand').onclick = () => expandMonitor(!document.body.classList.contains('expanded'))

let currentMenu
function hideMenu(restoreFocus=false) {
  if (!currentMenu) return
  const {trigger, panel} = currentMenu
  currentMenu = null
  panel.hidden = true
  trigger.setAttribute('aria-expanded','false')
  if (restoreFocus) trigger.focus()
}
for (const trigger of [$('displayBtn'), $('soundBtn')]) {
  const panel = $(trigger.getAttribute('aria-controls'))
  trigger.onclick = () => {
    const open = panel.hidden
    hideMenu()
    if (!open) return
    currentMenu = {trigger, panel}
    panel.hidden = false
    trigger.setAttribute('aria-expanded','true')
    panel.querySelector('input:enabled, #flightSound').focus({preventScroll:true})
  }
  panel.querySelector('[data-close]').onclick = () => hideMenu(true)
}
for (const event of ['pointerdown','focusin']) {
  document.addEventListener(event, e => {
    if (currentMenu && !currentMenu.panel.contains(e.target) && !currentMenu.trigger.contains(e.target)) hideMenu()
  })
}
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]') || event.key !== 'Escape') return
  if (currentMenu) hideMenu(true)
  else if (document.body.classList.contains('expanded')) expandMonitor(false)
})
new MutationObserver(() => {
  $('soundBtn').classList.toggle('on', $('flightSound').getAttribute('aria-pressed') === 'true')
}).observe($('flightSound'), {attributes:true,attributeFilter:['aria-pressed']})

function fillRange(input) {
  const percent = 100 * (+input.value - +input.min) / (+input.max - +input.min || 1)
  input.style.setProperty('--pos',percent+'%')
}
document.addEventListener('input', event => {
  if (event.target.type === 'range') fillRange(event.target)
})
document.querySelectorAll('input[type=range]').forEach(fillRange)

function syncSetup() {
  const help = {
    bay:'The car launches from the opposite tower after the camera confirms a fall.',
    roof:'Start on the release tower and overtake the falling adult.',
    free:'Each agent starts airborne at a random position and acquires its own visual track.'
  }
  $('weatherHint').textContent=o.wind+' m/s · '+o.temp+' °C'
  $('modeHelp').textContent = help[$('mode').value]
  $('trainHelp').textContent = 'Fitness averages six shared cases. Each agent also flies a separate trial under the conditions shown.'
  $('agentOutcomes').hidden = replaying
  $('advance').disabled = !!(o.covered || replaying)
  const alerts = []
  if (o.covered) alerts.push('Lens covered')
  if (o.failure) alerts.push((concept ? 'Pod '+(o.faultPod+1)+' failure' : 'Motor loss')+' at '+o.failure+' s')
  if (o.outage) alerts.push('Radar outage at '+o.outage+' s')
  const customised = labFields.some(([key,,,,,value])=>{
    if (o[key]==null || key==='failure' || key==='outage') return false
    if (key==='energy' && concept && o.energy===concept.battery) return false
    return customFall.includes(key) || o[key]!==value
  })
  if (customised) alerts.push('Custom flight settings')
  $('activeConditions').hidden = !alerts.length
  $('activeConditions').textContent = alerts.join(' · ')
}
function updateClock(time) {
  const end = +$('seek').max
  const state = !playing ? (time>=end?'Ended':'Paused') : replaying?'Replay':'Live'
  if ($('liveState').textContent !== state) {
    $('liveState').textContent = state
    $('liveState').classList.toggle('paused', !playing)
  }
  $('releaseTime').textContent = 'T'+(frame<0?'−':'+')+(Math.abs(frame)/60).toFixed(2)+' s'
  $('timer').textContent = ((frame-beginning())/60).toFixed(2)+' s'
  $('endTime').textContent = '/ '+((end-beginning())/60).toFixed(1)+' s'
  $('seek').value = time
  $('seek').setAttribute('aria-valuetext', $('timer').textContent+' elapsed')
  fillRange($('seek'))
}
function metric(id, value, unit) {
  const el = $(id)
  if (value == null) {el.textContent='—';return}
  if (el.textContent === value+' '+unit) return
  const suffix = document.createElement('span')
  suffix.textContent = unit
  el.replaceChildren(value+' ',suffix)
}

// Wrap the existing model notes without duplicating the technical content.
for (const heading of Array.from($('help').querySelectorAll('h3'))) {
  const section = document.createElement('details')
  const summary = document.createElement('summary')
  summary.textContent = heading.textContent
  section.append(summary)
  heading.replaceWith(section)
  while (section.nextSibling && section.nextSibling.nodeName!=='H3') section.append(section.nextSibling)
}
$('cancelLab').onclick=()=>$('conditions').close()
