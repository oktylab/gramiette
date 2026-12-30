////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page, before anything of the app. Every question reaches the engine later than it was asked, but for those of the start.
export function slowEngine(ms) {
  const send = Worker.prototype.postMessage
  Worker.prototype.postMessage = function late(message, ...rest) {
    if (message?.type !== 'request') return send.call(this, message, ...rest)
    setTimeout(() => send.call(this, message, ...rest), ms)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page, for `film`: whether the real thing is as large as its shape was.
export function places() {
  // Where each shape stood, and its parts, by what they are: the real thing has the same classes.
  const seen = new Map()
  const boxOf = (e) => {
    const { x, y, width, height } = e.getBoundingClientRect()
    return [x, y + window.scrollY, width, height]
  }
  const classOf = (e) => e.className.replace(/ ?ghost$/, '')
  const nthOf = (e, all) => all.filter((other) => classOf(other) === classOf(e)).indexOf(e)
  const remember = (ghosts) => {
    for (const ghost of ghosts) {
      // the days beside the shown one are not seen, and have other meals
      const { left, right } = ghost.getBoundingClientRect()
      if (ghost.offsetHeight === 0 || right <= 0 || left >= innerWidth) continue
      const boxes = [ghost, ...ghost.children].map(boxOf)
      seen.set(`${ghost.tagName}|${classOf(ghost)}|${nthOf(ghost, ghosts)}`, boxes)
    }
  }
  const otherSizes = (page) =>
    [...seen].flatMap(([key, boxes]) => {
      const [tag, className, n] = key.split('|')
      const same = [...page.querySelectorAll(tag)].filter((e) => e.className === className)
      const real = same[Number(n)]
      if (!real) return [`${tag}.${className} is not there afterwards`]
      const parts = [real, ...real.children]
      return boxes.flatMap((box, i) => {
        const now = parts[i] && boxOf(parts[i])
        const px = now ? Math.max(...now.map((value, side) => Math.abs(value - box[side]))) : 0
        return px > 1 ? [`${className} part ${i}: ${box.map(Math.round)} is ${now.map(Math.round)}`] : []
      })
    })
  window.__places = { remember, otherSizes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Runs in the page too, and notes in every frame how it looks.
export function film() {
  const shifts = []
  const seen = { emptyMs: 0, ghosts: 0, words: new Set() }
  const name = (node) => {
    const e = node?.nodeType === 1 ? node : node?.parentElement
    return e ? `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).slice(0, 40)}` : 'gone'
  }
  new PerformanceObserver((list) => {
    for (const { startTime, sources } of list.getEntries())
      for (const { node, previousRect: a, currentRect: b } of sources) {
        const px = Math.round(Math.max(Math.abs(a.y - b.y), Math.abs(a.x - b.x)))
        shifts.push({ ms: Math.round(startTime), px, what: `${name(node)} ${Math.round(a.y)} to ${Math.round(b.y)}` })
      }
  }).observe({ type: 'layout-shift', buffered: true })
  const page = () => document.querySelector('.page[data-shown] > .page-in')
  const isEmpty = (e) => !e.innerText.trim() && !e.querySelector('[data-ghost], canvas, img')
  const wordsOf = (ghost) => {
    const words = document.createTreeWalker(ghost, NodeFilter.SHOW_TEXT)
    const found = []
    while (words.nextNode()) {
      const { data, parentElement } = words.currentNode
      if (data.trim() && !parentElement.closest('wait-block')) found.push(data.trim())
    }
    return found
  }
  let last = performance.now()
  const look = (now) => {
    const e = page()
    if (e) {
      if (isEmpty(e)) seen.emptyMs += now - last
      const ghosts = [...e.querySelectorAll('[data-ghost]')]
      seen.ghosts = Math.max(seen.ghosts, ghosts.length)
      window.__places.remember(ghosts.filter((ghost) => !ghost.matches('.ghost-goes, .ghost-first')))
      for (const ghost of ghosts) for (const word of wordsOf(ghost)) seen.words.add(word)
    }
    last = now
    requestAnimationFrame(look)
  }
  requestAnimationFrame(look)
  window.__seen = () => {
    const sizes = window.__places.otherSizes(page())
    return { ...seen, shifts, sizes, emptyMs: Math.round(seen.emptyMs), words: [...seen.words] }
  }
  window.__tap = (href, most) =>
    new Promise((done) => {
      const start = performance.now()
      document.querySelector(`#bar [href="${href}"]`).click()
      const check = () => {
        const ms = Math.round(performance.now() - start)
        const isOpen = document.querySelector('.page[data-shown]')?.dataset.path === href
        if (isOpen || ms > most) done({ ms, isEmpty: isOpen && isEmpty(page()) })
        else requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
}
