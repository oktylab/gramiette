import { lensAt } from './lensAt'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The middle of something where it stands at rest: it may be on its way already, because of the row that was moved before.
function restOf(one: Element): number {
  const { top, height } = one.getBoundingClientRect()
  const pushed = Number.parseFloat(getComputedStyle(one).translate.split(' ')[1] ?? '0')
  return top + height / 2 - pushed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Tells everything on the sheet how small it gets and where it goes while one row is moved.
export function shrinkAround(list: HTMLElement, held: HTMLElement): void {
  const from = restOf(held)
  const all = [...(list.closest('.sheet')?.querySelectorAll<HTMLElement>('.sheet-hd, .seg, h4, .fine-row') ?? [])]
  const seen = all.map((one) => lensAt(restOf(one) - from))
  all.forEach((one, i) => {
    const { scale = 1, push = 0 } = seen[i] ?? {}
    // the head is at the edge of the sheet already
    const down = one.matches('.sheet-hd') ? Math.max(0, push) : push
    one.style.setProperty('--shrink', scale.toFixed(3))
    one.style.setProperty('--push', `${down.toFixed(1)}px`)
  })
}
