import { GESTURE_SLOP } from '@/frontend/config/gestures/gesture'
import { gestureOpenRow } from '@/frontend/services/gestures/GestureOpenRow'
import { capturePointer, followFinger } from '@/frontend/services/gestures/gestureFollowFinger'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { TODAY_LIFT } from '@/frontend/features/today/config/today'
import { type TodayBlock, blocksOf, landingAfter, makeRoom, nearestLanding } from './todayLiftPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Landing {
  row: HTMLElement
  group: HTMLElement
  place: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Held {
  pointer: number
  row: HTMLElement
  x: number
  y: number
  now: number
  timer: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Lifted {
  row: HTMLElement
  blocks: TodayBlock[]
  index: number
  after: number
  grip: number
  frame: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class TodayLiftedRow {
  private readonly list: HTMLElement
  private readonly onLand: (landing: Landing) => Promise<boolean>
  private readonly listening = new AbortController()
  private held: Held | null = null
  private lifted: Lifted | null = null
  private isLanding = false
  private timer = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(list: HTMLElement, onLand: (landing: Landing) => Promise<boolean>) {
    this.list = list
    this.onLand = onLand
    const { signal } = this.listening
    followFinger(list, { down: (e) => this.down(e), move: (e) => this.move(e), up: (e) => this.up(e) }, { signal })
    const still = (e: Event): void => {
      if (this.lifted && e.cancelable) e.preventDefault()
    }
    list.addEventListener('touchmove', still, { signal, passive: false })
    list.addEventListener('contextmenu', (e) => (this.held ?? this.lifted) && e.preventDefault(), { signal })
    list.addEventListener('dragstart', (e) => e.preventDefault(), { signal })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.listening.abort()
    this.letGo()
    this.settle()
  }

  readonly settle = (): void => {
    if (!this.lifted || (this.held && !this.isLanding)) return
    clearTimeout(this.timer)
    const { blocks, row } = this.lifted
    this.lifted = null
    this.isLanding = false
    delete this.list.dataset.carrying
    delete row.dataset.carried
    for (const { el, group } of blocks) {
      el.style.transform = ''
      group.style.removeProperty('--by')
      delete group.dataset.takes
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private down(e: PointerEvent): void {
    this.letGo()
    if (this.lifted || !e.isPrimary || e.button || !(e.target instanceof Element)) return
    const row = e.target.closest<HTMLElement>(TODAY_LIFT.row)
    if (!row || e.target.closest('[data-pane]')) return
    const { pointerId: pointer, clientX: x, clientY: y } = e
    this.held = { pointer, row, x, y, now: y, timer: window.setTimeout(() => this.lift(), TODAY_LIFT.holdMs) }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private letGo(): void {
    clearTimeout(this.held?.timer)
    this.held = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lift(): void {
    const { held, list } = this
    if (!held) return
    const { row, pointer } = held
    const blocks = blocksOf(list, TODAY_LIFT.row)
    const index = blocks.findIndex(({ el }) => el === row)
    const block = blocks[index]
    if (!block) return this.letGo()
    row.dispatchEvent(new PointerEvent('pointercancel', { pointerId: pointer, bubbles: true }))
    this.held = held
    capturePointer(list, pointer)
    gestureOpenRow.close()
    phoneHaptics.feel('on')
    const grip = held.now - list.getBoundingClientRect().top - block.top
    this.lifted = { row, blocks, index, after: index - 1, grip, frame: 0 }
    list.dataset.carrying = ''
    row.dataset.carried = ''
    this.paint()
    this.lifted.frame = requestAnimationFrame(this.roll)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private move(e: PointerEvent): void {
    const { held } = this
    if (held?.pointer !== e.pointerId) return
    held.now = e.clientY
    if (this.lifted) return this.paint()
    if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > GESTURE_SLOP.fingerPx) this.letGo()
  }

  private readonly roll = (): void => {
    const { held, lifted } = this
    if (!held || !lifted || this.isLanding) return
    const above = TODAY_LIFT.edgeTopPx - held.now
    const below = held.now - (window.innerHeight - TODAY_LIFT.edgeBottomPx)
    const by = above > 0 ? -above / TODAY_LIFT.edgeTopPx : Math.max(0, below) / TODAY_LIFT.edgeBottomPx
    const before = window.scrollY
    if (by) window.scrollBy(0, Math.max(-1, Math.min(1, by)) * TODAY_LIFT.fastestPx)
    if (window.scrollY !== before) this.paint()
    lifted.frame = requestAnimationFrame(this.roll)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private paint(): void {
    const { held, lifted, list } = this
    const block = lifted?.blocks[lifted.index]
    if (!held || !lifted || !block) return
    const top = held.now - list.getBoundingClientRect().top - lifted.grip
    const { height } = list.getBoundingClientRect()
    const kept = Math.max(0, Math.min(top, height - block.height))
    lifted.row.style.transform = `translateY(${kept - block.top}px)`
    const after = nearestLanding(lifted.blocks, lifted.index, kept)
    if (after !== lifted.after) phoneHaptics.feel('step')
    lifted.after = after
    makeRoom(lifted)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private up(e: PointerEvent): void {
    const { held, lifted } = this
    if (held?.pointer !== e.pointerId) return
    if (!lifted) return this.letGo()
    const isCancelled = e.type === 'pointercancel'
    if (isCancelled) lifted.after = lifted.index - 1
    gestureOpenRow.swallowNextClick()
    this.isLanding = true
    this.letGo()
    cancelAnimationFrame(lifted.frame)
    void this.land(lifted)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async land(lifted: Lifted): Promise<void> {
    const { row, blocks, index, after } = lifted
    makeRoom(lifted)
    const from = blocks[index]?.top ?? 0
    row.dataset.lands = ''
    row.style.transform = `translateY(${landingAfter(blocks, index, after) - from}px)`
    phoneHaptics.feel('off')
    await new Promise((done) => setTimeout(done, TODAY_LIFT.glideMs))
    delete row.dataset.lands
    const target = blocks[after]
    if (after === index - 1 || !target) return this.settle()
    const before = blocks.filter((block, i) => i <= after && i !== index && !block.isHead)
    const place = before.filter(({ group }) => group === target.group).length
    const isDone = await this.onLand({ row, group: target.group, place })
    if (!isDone) return this.settle()
    this.timer = window.setTimeout(this.settle, TODAY_LIFT.drawnWithinMs)
  }
}
