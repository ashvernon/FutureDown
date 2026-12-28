// The main experiment stays in this document. Each tool keeps its own DOM,
// controller state, canvases and scroll position until the document closes.
;(() => {
  let priorPlayback = true, priorOrbit = false
  window.addEventListener('skyfall-activity', ({detail:active}) => {
    if (!active) {
      priorPlayback = playing
      priorOrbit = !!orbitTask
      if (priorOrbit) stopOrbit()
      play(false)
    } else {
      dirty = true
      play(priorPlayback && !document.querySelector('dialog[open]'))
      if (priorOrbit && $('space').open) $('runSpace').click()
    }
  })

  if (SkyfallView.embedded) {
    // A design test runs in its own simulator. Keep its model notes accessible
    // without repeating the host's workspace navigation.
    $('modeHelp').after($('info'))
    return
  }

  const nav = document.querySelector('.suite nav')
  const stage = $('workspaces')
  const status = $('workspaceStatus')
  const views = new Map()
  const origin = location.protocol === 'file:' ? '*' : location.origin
  const mainTitle = document.title
  let current = 'flight', mainScroll = 0
  const compactNames = {flight:'Flight', navigation:'Navigation', design:'Design', box:'Vehicle'}
  for (const link of nav.querySelectorAll('a[data-view]')) {
    link.dataset.compact = compactNames[link.dataset.view]
    link.setAttribute('aria-label', link.textContent)
    views.set(link.dataset.view, {link})
  }

  function mount(view) {
    const frame = document.createElement('iframe')
    frame.title = view.link.textContent
    frame.id = 'pane-' + view.link.dataset.view
    const url = new URL(view.link.href)
    url.searchParams.set('skyfallPane', '1')
    frame.src = url.href
    view.frame = frame
    view.link.setAttribute('aria-controls', frame.id)
    stage.append(frame)
    view.timeout = setTimeout(() => {
      view.failed = true
      if (views.get(current) === view) showStatus(view)
    }, 15000)
  }

  function showStatus(view) {
    status.hidden = !view || view.ready
    if (status.hidden) return
    status.textContent = view.failed
      ? 'Still waiting for '+view.link.textContent+'. Check that the Skyfall files are in the same folder.'
      : 'Opening '+view.link.textContent+'…'
  }

  function setVisible(view, visible) {
    view.frame.hidden = !visible
    if (view.ready) view.frame.contentWindow.postMessage({type:'skyfall:visible', visible}, origin)
  }

  function switchTo(id, remember = true) {
    if (current === id || !views.has(id)) return
    const previous = views.get(current)
    const next = views.get(id)
    if (current === 'flight') {
      mainScroll = window.scrollY
      hideMenu()
      SkyfallView.activate(false)
      $('heldTime').querySelector('span').textContent = 'G'+(replaying ? record.gen : $('gen').textContent)+' · '+$('releaseTime').textContent
      $('simulation').hidden = true
    } else {
      setVisible(previous, false)
    }
    previous.link.removeAttribute('aria-current')
    current = id
    next.link.setAttribute('aria-current','page')
    const isFlight = id === 'flight'
    document.body.classList.toggle('in-tool', !isFlight)
    stage.hidden = isFlight
    $('backToFlight').hidden = isFlight
    $('info').hidden = !isFlight
    document.title = isFlight ? mainTitle : 'Skyfall V8 · '+next.link.textContent
    if (isFlight) {
      $('simulation').hidden = false
      SkyfallView.activate(true)
      window.scrollTo(0,mainScroll)
    } else {
      if (!next.frame) mount(next)
      setVisible(next, true)
    }
    showStatus(isFlight ? null : next)
    if (remember) history.pushState({skyfall:id}, '')
  }

  // Testing a design must never overwrite the flight that opened the studio.
  // Reopening the same design returns to its existing test as well.
  function testDesign(raw) {
    const url = new URL(location.href)
    url.hash = raw ? new URLSearchParams({concept:JSON.stringify(raw)}) : ''
    const previous = views.get('test')
    if (previous?.link.href !== url.href) {
      if (previous) {
        clearTimeout(previous.timeout)
        previous.frame.remove()
        previous.link.remove()
      }
      const link = document.createElement('a')
      link.dataset.view = 'test'
      link.textContent = 'Test flight'
      link.title = raw ? 'Design test · '+raw.id : 'Stock V8 test'
      link.href = url.href
      nav.append(link)
      views.set('test', {link})
    }
    switchTo('test')
  }

  window.addEventListener('message', event => {
    if (origin !== '*' && event.origin !== origin) return
    const view = Array.from(views.values()).find(v => v.frame && v.frame.contentWindow === event.source)
    if (!view) return
    if (event.data?.type === 'skyfall:ready') {
      clearTimeout(view.timeout)
      view.ready = true
      const visible = view === views.get(current)
      setVisible(view, visible)
      if (visible) showStatus(view)
    }
    if (event.data?.type === 'skyfall:test' && current === 'design' && view === views.get('design')) {
      testDesign(event.data.payload)
    }
  })
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[data-view]')
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    switchTo(link.dataset.view)
  })
  $('backToFlight').onclick = () => switchTo('flight')
  window.addEventListener('popstate', event => switchTo(event.state?.skyfall || 'flight', false))
})()
