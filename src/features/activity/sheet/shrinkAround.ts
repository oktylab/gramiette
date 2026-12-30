const MOST_SHRUNK = 0.2

const SHRINK_PX = 140

const APART_FAR = 0.8

const APART_NEAR = 0.7

const APART_PX = 80

interface Seen {
  scale: number
  push: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lensAt(away: number): Seen {
  const far = Math.abs(away)
  const seenAt = APART_FAR * far + APART_NEAR * APART_PX * (1 - Math.exp(-far / APART_PX))
  return {
    scale: 1 - MOST_SHRUNK * (1 - Math.exp(-far / SHRINK_PX)),
    push: Math.sign(away) * (seenAt - far),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function restOf(one: Element): number {
  const { top, height } = one.getBoundingClientRect()
  const pushed = Number.parseFloat(getComputedStyle(one).translate.split(' ')[1] ?? '0')
  return top + height / 2 - pushed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shrinkAround(list: HTMLElement, held: HTMLElement): void {
  const from = restOf(held)
  const all = [...(list.closest('.sheet')?.querySelectorAll<HTMLElement>('.sheet-hd, .seg, h4, .fine-row') ?? [])]
  const seen = all.map((one) => lensAt(restOf(one) - from))
  all.forEach((one, i) => {
    const { scale = 1, push = 0 } = seen[i] ?? {}
    const down = one.matches('.sheet-hd') ? Math.max(0, push) : push
    one.style.setProperty('--shrink', scale.toFixed(3))
    one.style.setProperty('--push', `${down.toFixed(1)}px`)
  })
}
