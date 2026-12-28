import { within } from './Screen.mjs'

const MOST = 5

// What leaves the screen at the side, unless a box around it scrolls or cuts it.
export function tooWide() {
  const width = document.documentElement.clientWidth
  return [...document.querySelectorAll('body *')]
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width && (r.right > width + 1 || r.left < -1))
    .filter(({ e }) => within(e.parentElement).every((x) => getComputedStyle(x).overflowX === 'visible'))
    .slice(0, MOST)
    .map(({ e, r }) => {
      const classes = String(e.className?.baseVal ?? e.className).slice(0, 60)
      return `${e.tagName.toLowerCase()}.${classes} ${Math.round(r.right)}/${width}`
    })
}
