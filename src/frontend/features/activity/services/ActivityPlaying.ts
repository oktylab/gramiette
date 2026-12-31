import { ACTIVITY_REPLAY } from '@/frontend/features/activity/config/activityGraph'
import { EventTold } from '@/frontend/services/events/EventTold'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface PlayedTo {
  second: number
  speed: number
  isGoing: boolean
  leaps: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityPlaying extends EventTold<PlayedTo> {
  readonly begin: number
  readonly end: number
  private from: number
  private since = 0
  private timer: ReturnType<typeof setInterval> | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(begin: number, end: number) {
    super({ second: begin, speed: 1, isGoing: false, leaps: 0 })
    this.begin = begin
    this.end = end
    this.from = begin
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get second(): number {
    const { isGoing, speed } = this.now()
    const gone = isGoing ? ((performance.now() - this.since) / 1000) * speed : 0
    return Math.min(this.end, this.from + gone)
  }

  readonly play = (): void => {
    if (this.second >= this.end) this.goTo(this.begin)
    this.set({ isGoing: true })
  }

  readonly pause = (): void => this.set({ isGoing: false })

  readonly goTo = (second: number): void =>
    this.set({ second: clamp(second, this.begin, this.end), leaps: this.now().leaps + 1 })

  readonly faster = (): void => {
    const { speeds } = ACTIVITY_REPLAY
    this.set({ speed: speeds[(speeds.indexOf(this.now().speed) + 1) % speeds.length] ?? 1 })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private set(to: Partial<PlayedTo>): void {
    const next = { ...this.now(), second: this.second, ...to }
    this.from = next.second
    this.since = performance.now()
    if (this.timer) clearInterval(this.timer)
    this.timer = next.isGoing ? setInterval(this.tick, 250) : null
    this.tell(next)
  }

  private readonly tick = (): void => {
    const { second } = this
    if (second >= this.end) return this.set({ isGoing: false })
    this.tell({ ...this.now(), second })
  }
}
