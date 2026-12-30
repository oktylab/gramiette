import { clamp } from '@/domain/numbers'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { FRAME_MS, MOST_BEHIND, SETTLED, TURN_MS } from './ReelTurns.const'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One wheel of a counter. Each new sign is put on it as the next one, below when the number grows and above when it falls,
// and the wheel runs after the last of them: one step is a short roll, and a quick finger spins it.
export class ReelTurns {
  private sign: string
  private value: number
  // what stands where on the wheel, from where it is to where it goes
  private readonly signs = new Map<number, string>()
  private goal = 0
  private at = 0
  private frame = 0
  private before = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(sign: string, value: number) {
    this.sign = sign
    this.value = value
    this.signs.set(0, sign)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  turn(box: HTMLElement, sign: string, value: number): void {
    const way = value < this.value ? -1 : 1
    this.value = value
    if (sign !== this.sign) {
      this.sign = sign
      this.goal += way
      this.signs.set(this.goal, sign)
      this.at = reducedMotion() ? this.goal : clamp(this.at, this.goal - MOST_BEHIND, this.goal + MOST_BEHIND)
    }
    this.draw(box)
    if (this.frame || this.at === this.goal) return
    this.before = performance.now()
    this.run(box)
  }

  readonly stop = (): void => {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private run(box: HTMLElement): void {
    this.frame = requestAnimationFrame((now) => {
      const gone = Math.min(FRAME_MS, now - this.before)
      this.before = now
      this.at += (this.goal - this.at) * (1 - Math.exp(-gone / TURN_MS))
      const isThere = Math.abs(this.goal - this.at) < SETTLED
      if (isThere) this.settle()
      this.draw(box)
      this.frame = 0
      if (!isThere) this.run(box)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private settle(): void {
    this.at = this.goal
    this.signs.clear()
    this.signs.set(this.goal, this.sign)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Never more than two are seen, the one that goes and the one that comes.
  private draw(box: HTMLElement): void {
    const upper = Math.floor(this.at)
    for (const [i, face] of [...box.children].entries()) {
      if (!(face instanceof HTMLElement)) continue
      const sign = this.signs.get(upper + i) ?? ''
      if (face.textContent !== sign) face.textContent = sign
      face.style.transform = `translateY(${((upper + i - this.at) * 100).toFixed(2)}%)`
    }
  }
}
