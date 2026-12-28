import { within } from './Screen.mjs'

const TAPPED = 'button, a[href], [role="button"], input:not([type="hidden"]), select, textarea'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A target too small for a finger, a thing off the middle of its box, a corner that does not follow the one around it.
export function boxes(screen) {
  for (const e of screen.all) {
    const r = e.getBoundingClientRect()
    if (!r.width || !r.height) continue
    const isTapped = e.matches(TAPPED)
    if (isTapped && !screen.css(e).display.startsWith('inline')) target(screen, e, r)
    if (!screen.isPainted(e)) continue
    if (r.width < 260 && r.height < 90 && !e.querySelector('.bar')) middle(screen, e, r, isTapped)
    if (r.width > 24) corners(screen, e, r)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function target(screen, e, r) {
  const grows = [getComputedStyle(e, '::before'), getComputedStyle(e, '::after')].some(
    ({ content, position, top }) => content !== 'none' && position === 'absolute' && /^-/.test(top),
  )
  const label = e.closest('label')?.getBoundingClientRect()
  const { width, height } = label && label.height > r.height ? label : r
  // seven days across a small phone can only be 37 px wide; they are taller instead
  const isTall = width > 36 && height > 50
  if (!grows && !isTall && (width < 39.5 || height < 39.5))
    screen.say('SMALL TARGET', e, `${Math.round(width)} x ${Math.round(height)}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One thing alone in a painted box sits in its middle.
function middle(screen, e, r, isTapped) {
  const words = screen.texts.filter((text) => e.contains(text.e))
  const pictures = [...e.querySelectorAll('svg, img')].map((x) => x.getBoundingClientRect())
  const things = [...words.map((text) => text.r), ...pictures].filter(({ width }) => width)
  // half scrolled out of sight, its middle says nothing
  if (!things.length || words.some(({ isCut }) => isCut) || !(isTapped || things.length === 1)) return
  const dx = middleOf(things, 'left', 'right') - (r.left + r.right) / 2
  const dy = middleOf(things, 'top', 'bottom') - (r.top + r.bottom) / 2
  const { justifyContent, textAlign, placeItems } = screen.css(e)
  const isCentred = justifyContent === 'center' || textAlign === 'center' || placeItems.includes('center')
  const isIcon = pictures.length === 1 && !words.length
  if ((isCentred || isIcon) && Math.abs(dx) > 1.6) screen.say('OFF CENTRE', e, `${dx.toFixed(1)} px sideways`)
  if (Math.abs(dy) > 2.1) screen.say('OFF CENTRE', e, `${dy.toFixed(1)} px up or down`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(things, from, to) {
  return (Math.min(...things.map((x) => x[from])) + Math.max(...things.map((x) => x[to]))) / 2
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A corner inside a corner: the inner one is rounder by no more, and less by about the gap.
// Not where the outer box clips it, or where it is a whole row of the box.
function corners(screen, e, r) {
  const around = e.parentElement && !isClipped(screen, e) && screen.paintedAround(e.parentElement)
  if (!around) return
  const outer = around.getBoundingClientRect()
  const gaps = [r.left - outer.left, r.top - outer.top]
  const gap = Math.max(...gaps)
  if (Math.min(...gaps) < 0 || gap > 12 || Math.abs(gaps[0] - gaps[1]) >= 3) return
  const [wide, mine] = [screen.radius(around, outer), screen.radius(e, r)]
  if (wide <= 6 || mine >= r.height / 2 - 1 || Math.abs(wide - gap - mine) <= 5) return
  const wants = Math.max(0, wide - gap).toFixed(0)
  const now = `radius ${mine.toFixed(0)} inside ${wide.toFixed(0)} with a gap of ${gap.toFixed(0)}`
  screen.say('CORNERS', e, `${now}, wants ${wants}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// By a box up to and with the first painted one.
function isClipped(screen, e) {
  const around = within(e.parentElement, screen.root)
  const painted = around.findIndex((x) => screen.isPainted(x))
  return (painted < 0 ? around : around.slice(0, painted + 1)).some((x) => /hidden|clip/.test(screen.css(x).overflowX))
}
