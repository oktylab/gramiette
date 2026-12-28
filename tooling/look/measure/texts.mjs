import { kindOf, nameOf, within } from './Screen.mjs'

const LEAST_FONT = 11

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A text against the edge of its box, cut off, or too small to read.
export function texts(screen) {
  for (const { e, r } of screen.texts) {
    padding(screen, e, r)
    const { overflowX, textOverflow, fontSize } = screen.css(e)
    const isCut = e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(overflowX) && textOverflow === 'ellipsis'
    if (isCut) screen.say('CUT OFF', e, `${e.scrollWidth}/${e.clientWidth} px`)
    if (parseFloat(fontSize) < LEAST_FONT - 0.1) screen.say('TINY TEXT', e, fontSize)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function padding(screen, e, r) {
  const box = screen.paintedAround(e)
  if (!box || screen.scrollsSideways(e)) return
  const b = box.getBoundingClientRect()
  const need = Math.max(6, Math.min(12, screen.radius(box, b) * 0.5))
  const gap = Math.min(r.left - b.left, b.right - r.right)
  if (b.width < screen.width - 1 && gap < need - 0.5)
    screen.say('NO PADDING', e, `${gap.toFixed(1)} px from the edge of ${kindOf(box)}, wants ${need.toFixed(0)}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two texts on top of each other.
export function overlaps(screen) {
  screen.texts.forEach((a, i) => {
    for (const b of screen.texts.slice(i + 1)) {
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue
      if (!a.lines.some((p) => b.lines.some((q) => isOver(p, q)))) continue
      if (!isInBar(screen, a.e) && !isInBar(screen, b.e)) screen.say('OVERLAP', a.e, `with ${nameOf(b.e)}`)
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOver(p, q) {
  return (
    Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 &&
    Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 4
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A bar that stays while the page runs under it.
function isInBar(screen, e) {
  return within(e, screen.root).some((x) => /fixed|sticky/.test(screen.css(x).position))
}
