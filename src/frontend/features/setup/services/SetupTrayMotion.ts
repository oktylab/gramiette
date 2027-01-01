import {
  SETUP_TRAY,
  SETUP_TRAY_FEEL,
  SETUP_TRAY_FILMS,
  SETUP_TRAY_LOGO,
  SETUP_TRAY_THINGS,
} from '@/frontend/features/setup/config/setupTray'
import { setupTrayTick, setupTrayTurn } from '@/frontend/features/setup/utils/setupTrayPose'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { capturePointer } from '@/frontend/services/gestures/gestureFollowFinger'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { SetupTilt } from './SetupTilt'
import { SetupTrayBalance } from './SetupTrayBalance'
import { SetupTrayFilm } from './SetupTrayFilm'
import { SetupTrayFood } from './SetupTrayFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Touch {
  pointer: number
  from: UiPoint
  since: number
  food: SetupTrayFood | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SetupTrayMotion {
  private readonly world: HTMLElement
  private readonly balance: SetupTrayBalance
  private readonly tray: HTMLElement
  private readonly needle: HTMLElement
  private readonly ticks: HTMLElement[]
  private readonly tilt = new SetupTilt((down) => this.tip(down))
  private listening: AbortController | null = null
  private touch: Touch | null = null
  private tipped: UiPoint = { x: 0, y: 0 }
  private frame = 0
  private last = 0
  private clock = 0
  private late = 0
  private movedAt = 0
  private filmAt = 0
  private busyUntil = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(world: HTMLElement) {
    this.world = world
    this.tray = this.part('[data-tray]')
    this.needle = this.part('[data-needle]')
    this.ticks = [...world.querySelectorAll<HTMLElement>('[data-tick]')]
    this.balance = new SetupTrayBalance(
      SETUP_TRAY_THINGS.map((thing) => {
        const picture = this.part(`[data-food='${thing.name}']`)
        const shade = this.part(`[data-shade='${thing.name}']`)
        return new SetupTrayFood(thing, { picture, shade, film: new SetupTrayFilm(picture, thing.name, thing.filmMs) })
      }),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start(): void {
    this.listening = new AbortController()
    const { signal } = this.listening
    document.addEventListener('visibilitychange', this.look, { signal })
    document.addEventListener('pointerdown', this.elsewhere, { signal })
    this.world.addEventListener('pointerdown', this.down, { signal })
    this.world.addEventListener('pointerup', this.up, { signal })
    this.world.addEventListener('pointercancel', this.up, { signal })
    this.look()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.listening?.abort()
    this.rest()
  }

  private readonly look = (): void => {
    this.rest()
    if (document.hidden || reducedMotion()) return
    this.tilt.start()
    this.wake()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rest(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.tilt.stop()
    this.balance.letGo()
    this.touch = null
    for (const { film } of this.balance.foods) film.stop()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wake(): void {
    this.movedAt = this.clock
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.next)
  }

  private readonly next = (now: number): void => {
    const { stepSeconds, mostFrameSeconds } = SETUP_TRAY_FEEL
    this.late += Math.min(mostFrameSeconds, Math.max(0, now - this.last) / 1000)
    this.last = now
    for (; this.late >= stepSeconds; this.late -= stepSeconds) {
      this.clock += stepSeconds
      this.balance.step(stepSeconds)
    }
    this.playNext()
    this.draw()
    const isOver = this.clock - this.movedAt > SETUP_TRAY_FILMS.until + SETUP_TRAY_FILMS.settles
    this.frame = isOver ? 0 : requestAnimationFrame(this.next)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private draw(): void {
    const { at, needle, foods } = this.balance
    this.tray.style.transform = setupTrayTurn(at)
    for (const food of foods) food.draw(at)
    this.needle.style.transform = `rotate(${needle.toFixed(3)}deg)`
    const { ticks } = SETUP_TRAY_LOGO
    this.ticks.forEach((tick, i) => {
      const angle = (i % 2 ? 1 : -1) * (ticks[Math.floor(i / 2)] ?? 0)
      tick.style.opacity = setupTrayTick(angle, needle).toFixed(3)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private playNext(): void {
    const { firstAfter, twoAfter, threeAfter, most, nextInRow, until } = SETUP_TRAY_FILMS
    const { clock } = this
    if (clock < firstAfter || clock < this.busyUntil || clock - this.movedAt > until) return
    const resting = this.balance.foods.filter(({ film }) => !film.isOn)
    const on = this.balance.foods.length - resting.length
    if (on >= most || clock - this.filmAt < (on < most - 1 ? twoAfter : threeAfter)) return
    const longest = resting.sort((one, other) => one.restsSince - other.restsSince)
    const food = longest[Math.random() < nextInRow ? 0 : 1]
    if (food) this.play(food)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private play(food: SetupTrayFood): void {
    if (food.film.isOn) return
    this.filmAt = this.clock
    food.restsSince = this.clock
    void food.film.play()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private tip(down: UiPoint): void {
    this.balance.tip(down)
    if (Math.hypot(down.x - this.tipped.x, down.y - this.tipped.y) < SETUP_TRAY_FEEL.phone.wakes) return
    this.tipped = down
    this.wake()
  }

  private readonly elsewhere = ({ target }: PointerEvent): void => {
    if (target instanceof Node && this.world.contains(target)) return
    this.busyUntil = this.clock + SETUP_TRAY_FILMS.waits
  }

  private readonly down = (event: PointerEvent): void => {
    if (this.touch || reducedMotion()) return
    const from = this.at(event)
    capturePointer(this.world, event.pointerId)
    this.wake()
    this.touch = { pointer: event.pointerId, from, since: event.timeStamp, food: this.balance.press(from) }
  }

  private readonly up = (event: PointerEvent): void => {
    const { touch } = this
    if (touch?.pointer !== event.pointerId) return
    const { tapMs, tapPx } = SETUP_TRAY_FEEL.finger
    const to = this.at(event)
    const isTap =
      event.type === 'pointerup' &&
      event.timeStamp - touch.since < tapMs &&
      Math.hypot(to.x - touch.from.x, to.y - touch.from.y) < tapPx
    this.touch = null
    this.balance.letGo()
    this.wake()
    if (isTap && touch.food) this.play(touch.food)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private at({ clientX, clientY }: PointerEvent): UiPoint {
    const { left, top, width } = this.world.getBoundingClientRect()
    const scale = SETUP_TRAY.wide / (width || SETUP_TRAY.wide)
    return { x: (clientX - left) * scale, y: (clientY - top) * scale }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private part(name: string): HTMLElement {
    const found = this.world.querySelector<HTMLElement>(name)
    if (!found) throw new Error(`the tray has no ${name}`)
    return found
  }
}
