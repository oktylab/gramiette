import { clamp } from '@/domain/numbers'
import { Listeners } from '@/page/Listeners'
import { SPEEDS, TELLS_MS } from './Playing.const'

export interface PlayedTo {
  /** of the way, as the card shows it */
  second: number
  speed: number
  isGoing: boolean
  /** how often it was put to another second */
  leaps: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The clock of a way that goes again: it can stand, go faster, and be put to any second.
export class Playing {
  readonly begin: number
  readonly end: number
  private said: PlayedTo
  private from: number
  private since = 0
  private timer: ReturnType<typeof setInterval> | null = null
  private readonly listeners = new Listeners()
  readonly subscribe = this.listeners.subscribe

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(begin: number, end: number) {
    this.begin = begin
    this.end = end
    this.from = begin
    this.said = { second: begin, speed: 1, isGoing: false, leaps: 0 }
  }

  readonly now = (): PlayedTo => this.said

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The very moment, for each picture of the map.
  get second(): number {
    const { isGoing, speed } = this.said
    const gone = isGoing ? ((performance.now() - this.since) / 1000) * speed : 0
    return Math.min(this.end, this.from + gone)
  }

  // From the beginning again once it is over.
  readonly play = (): void => {
    if (this.second >= this.end) this.goTo(this.begin)
    this.set({ isGoing: true })
  }

  readonly pause = (): void => this.set({ isGoing: false })

  readonly goTo = (second: number): void =>
    this.set({ second: clamp(second, this.begin, this.end), leaps: this.said.leaps + 1 })

  // The next one, and after the fastest the first.
  readonly faster = (): void => this.set({ speed: SPEEDS[(SPEEDS.indexOf(this.said.speed) + 1) % SPEEDS.length] ?? 1 })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private set(to: Partial<PlayedTo>): void {
    const next = { ...this.said, second: this.second, ...to }
    this.from = next.second
    this.since = performance.now()
    this.said = next
    if (this.timer) clearInterval(this.timer)
    this.timer = next.isGoing ? setInterval(this.tell, TELLS_MS) : null
    this.listeners.tell()
  }

  private readonly tell = (): void => {
    const { second } = this
    if (second >= this.end) return this.set({ isGoing: false })
    this.said = { ...this.said, second }
    this.listeners.tell()
  }
}
