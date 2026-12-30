// What stands in the list, from top to bottom: the head of a group, or a row in it.
export interface Block {
  el: HTMLElement
  group: HTMLElement
  isHead: boolean
  top: number
  height: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `groups` are the parts of the list that a row can go to; the first child of each is its head.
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
// Where a lifted row would land after a block, once it no longer takes a place itself.
export function landingAfter(blocks: Block[], lifted: number, after: number): number {
  const { top, height } = blocks[after] ?? { top: 0, height: 0 }
  return top + height - (after > lifted ? (blocks[lifted]?.height ?? 0) : 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The block it lands after when it is let go with its upper edge at `top`.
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
