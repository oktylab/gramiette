import { nameOf } from './Screen.mjs'

// Large text may break: from this size of the page on.
const LARGE_PX = 20

const NAMES =
  '.lrow-t, .btn, .chip, .seg > button, .sect-t > :first-child, .card-h > :first-child, h1, .tag, .menu button'
const CONTROLS = '.seg, .chip, .btn, .iconbtn:not(.bare), .field, .fsearch-f'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A name that breaks in two, or whose value had to go under it, wants a shorter word.
export function names(screen) {
  if (parseFloat(getComputedStyle(document.documentElement).fontSize) > LARGE_PX) return
  for (const e of screen.all.filter((x) => x.matches(NAMES))) {
    if (e.querySelector('.clamp') || e.closest('.clamp, .prose')) continue
    const words = screen.texts.filter((text) => e.contains(text.e))
    if (words.some((text) => text.r.height > parseFloat(screen.css(text.e).fontSize) * 2))
      screen.say('BREAKS', e, `in ${Math.round(e.getBoundingClientRect().width)} px`)
  }
  for (const value of screen.all.filter((x) => x.matches('.lrow-b > .lrow-v'))) {
    const before = value.previousElementSibling
    if (before?.querySelector('.clamp')) continue
    if (value.getBoundingClientRect().top > before.getBoundingClientRect().bottom - 2)
      screen.say('VALUE UNDER', value.parentElement, 'the name and its value do not fit on one line')
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Controls side by side are equally high.
export function controls(screen) {
  const all = screen.all.filter(
    (e) => e.matches(CONTROLS) && !e.parentElement.matches('.seg') && screen.css(e).position !== 'absolute',
  )
  for (const e of all) {
    const siblings = [...e.parentElement.children]
    const next = siblings.slice(siblings.indexOf(e) + 1).find((x) => all.includes(x))
    if (!next) continue
    const a = e.getBoundingClientRect()
    const b = next.getBoundingClientRect()
    if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 8 && Math.abs(a.height - b.height) > 1.5)
      screen.say('NOT EQUALLY HIGH', e, `${a.height.toFixed(0)} beside ${b.height.toFixed(0)} of ${nameOf(next)}`)
  }
}
