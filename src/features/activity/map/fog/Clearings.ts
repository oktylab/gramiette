import type { Area } from '@/page/map/offline/area'
import { Ease } from './Ease'

// How far the fog is open around a place that somebody chose, or that is on its way.
const AROUND = 0.9
const MS = { opens: 1500, begins: 600 }

export type Block = Pick<Area, 'id' | 'x' | 'y' | 'across'>

export interface Clearing extends Block {
  /** 0 to 1 */
  open: number
}

export interface Clear {
  /** what is on the phone */
  whole: Block[]
  /** what was chosen, or is on its way */
  begun: Block[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Where the fog is open. It parts from the middle of a place, a little for one that was chosen and all the way once it is there.
export class Clearings {
  private readonly all = new Map<string, { block: Block; open: Ease }>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // `isSoft`: somebody sees it happen.
  show({ whole, begun }: Clear, isSoft: boolean, now: number): void {
    const goals = new Map([...begun.map(({ id }) => [id, AROUND] as const), ...whole.map(({ id }) => [id, 1] as const)])
    for (const block of [...whole, ...begun])
      if (!this.all.has(block.id)) this.all.set(block.id, { block, open: new Ease(0) })
    for (const [id, { open }] of this.all) {
      const goal = goals.get(id) ?? 0
      const ms = goal === 1 || open.goal === 1 ? MS.opens : MS.begins
      open.go(goal, isSoft ? ms : 0, now)
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Forgets those the fog has closed over.
  at(now: number): Clearing[] {
    return [...this.all].flatMap(([id, { block, open }]) => {
      const clearing = { ...block, open: open.at(now) }
      if (clearing.open || open.goal) return [clearing]
      this.all.delete(id)
      return []
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isMoving(now: number): boolean {
    return [...this.all.values()].some(({ open }) => open.isGoing(now))
  }
}
