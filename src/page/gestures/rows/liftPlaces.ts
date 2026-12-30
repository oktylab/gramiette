export interface Block {
  el: HTMLElement
  group: HTMLElement
  isHead: boolean
  top: number
  height: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blocksOf(list: HTMLElement, rows: string): Block[] {
  const base = list.getBoundingClientRect().top
  return [...list.children].flatMap((group) => {
    if (!(group instanceof HTMLElement)) return []
    const [head] = group.children
    const parts = [head, ...group.querySelectorAll(rows)]
    return parts.flatMap((el) => {
      if (!(el instanceof HTMLElement)) return []
      const { top, height } = el.getBoundingClientRect()
      return { el, group, isHead: el === head, top: top - base, height }
    })
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function landingAfter(blocks: Block[], lifted: number, after: number): number {
  const { top, height } = blocks[after] ?? { top: 0, height: 0 }
  return top + height - (after > lifted ? (blocks[lifted]?.height ?? 0) : 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nearestLanding(blocks: Block[], lifted: number, top: number): number {
  let nearest = lifted - 1
  let least = Infinity
  for (const [after, { group }] of blocks.entries()) {
    if (after === lifted || (group.dataset.closed !== undefined && group !== blocks[lifted]?.group)) continue
    const away = Math.abs(landingAfter(blocks, lifted, after) - top)
    if (away >= least) continue
    least = away
    nearest = after
  }
  return nearest
}
