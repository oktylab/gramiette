import { SETUP_TILT } from '@/frontend/features/setup/config/setupTray'
import {
  setupTiltApart,
  setupTiltDown,
  setupTiltTowards,
  setupTiltUp,
  type SetupTiltUp,
} from '@/frontend/features/setup/utils/setupTiltUp'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Held {
  level: SetupTiltUp
  now: SetupTiltUp
  rested: SetupTiltUp
  still: number
  speed: number
  isNew: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SetupTilt {
  private readonly tell: (down: UiPoint) => void
  private listening: AbortController | null = null
  private isOriented = false
  private startedAt = 0
  private first: SetupTiltUp[] = []
  private held: Held | null = null
  private last = 0
  private screen = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(tell: (down: UiPoint) => void) {
    this.tell = tell
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start(): void {
    this.stop()
    this.listening = new AbortController()
    this.startedAt = performance.now()
    const { signal } = this.listening
    window.addEventListener('deviceorientation', this.orient, { signal })
    window.addEventListener('devicemotion', this.move, { signal })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.listening?.abort()
    this.listening = null
    this.isOriented = false
    this.again()
  }

  private readonly orient = ({ beta, gamma, timeStamp }: DeviceOrientationEvent): void => {
    if (beta === null || gamma === null) return
    this.isOriented = true
    this.feel(setupTiltUp(beta, gamma), timeStamp / 1000)
  }

  private readonly move = ({ accelerationIncludingGravity: pull, timeStamp }: DeviceMotionEvent): void => {
    if (this.isOriented || performance.now() - this.startedAt < SETUP_TILT.otherAfterMs) return
    const { x = null, y = null, z = null } = pull ?? {}
    if (x === null || y === null || z === null) return
    this.feel(setupTiltTowards([x, y, z], [x, y, z], 1), timeStamp / 1000)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private feel(up: SetupTiltUp, seconds: number): void {
    const { gapSeconds, stepSeconds } = SETUP_TILT
    const screen = 'orientation' in window.screen ? window.screen.orientation.angle : 0
    if (screen !== this.screen || seconds - this.last > gapSeconds) this.again()
    const step = clamp(seconds - this.last, stepSeconds.least, stepSeconds.most)
    this.screen = screen
    this.last = seconds
    this.held = this.held ? this.follow(this.held, up, step) : this.begun(up)
    if (this.held) this.tell(setupTiltDown(this.held.level, this.held.now, screen))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private begun(up: SetupTiltUp): Held | null {
    this.first.push(up)
    if (this.first.length < SETUP_TILT.first) return null
    const level = this.first.reduce((mean, one, before) => setupTiltTowards(mean, one, 1 / (before + 1)))
    return { level, now: level, rested: level, still: 0, speed: 0, isNew: false }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private follow(held: Held, up: SetupTiltUp, step: number): Held {
    const { speed, smooth, still, level } = SETUP_TILT
    const fast = held.speed + (this.pace(held.now, up, step) - held.speed) * (1 - Math.exp(-step * speed.follows))
    const cut = smooth.slow + smooth.perSpeed * fast
    const now = setupTiltTowards(held.now, up, 1 - Math.exp(-step * 2 * Math.PI * cut))
    const isStill = setupTiltApart(held.rested, now) < still.within
    const stillFor = isStill ? held.still + step : 0
    const far = setupTiltApart(held.level, now)
    const isNew = far >= level.reached && (held.isNew || (far > level.near && stillFor > still.seconds))
    return {
      level: setupTiltTowards(held.level, now, 1 - Math.exp(-step / this.levelsIn(isNew, far))),
      now,
      rested: isStill ? held.rested : now,
      still: stillFor,
      speed: fast,
      isNew,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pace(before: SetupTiltUp, up: SetupTiltUp, step: number): number {
    return (setupTiltApart(before, up) / step) * SETUP_TILT.speed.share
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private levelsIn(isNew: boolean, far: number): number {
    const { near, driftSeconds, againSeconds } = SETUP_TILT.level
    if (isNew) return againSeconds
    return far < near ? driftSeconds : Infinity
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private again(): void {
    this.first = []
    this.held = null
  }
}
