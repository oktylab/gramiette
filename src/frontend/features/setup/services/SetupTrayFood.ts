import { SETUP_TRAY_FEEL, type SETUP_TRAY_THINGS } from '@/frontend/features/setup/config/setupTray'
import {
  setupTrayLift,
  setupTrayOver,
  setupTrayShade,
  setupTraySpot,
  setupTrayStand,
  setupTraySway,
  type SetupTrayAt,
} from '@/frontend/features/setup/utils/setupTrayPose'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { clamp } from '@/shared/utils/numbers'
import type { SetupTrayFilm } from './SetupTrayFilm'
import { SetupTraySpring } from './SetupTraySpring'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Drawn {
  picture: HTMLElement
  shade: HTMLElement
  film: SetupTrayFilm
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SetupTrayFood {
  readonly thing: (typeof SETUP_TRAY_THINGS)[number]
  readonly film: SetupTrayFilm
  x: number
  y: number
  restsSince: number
  pull = 0
  weight: number
  private readonly picture: HTMLElement
  private readonly shade: HTMLElement
  private readonly speed = { x: 0, y: 0 }
  private readonly lean: SetupTraySpring
  private readonly bend: SetupTraySpring
  private readonly tall = new SetupTraySpring(1, SETUP_TRAY_FEEL.tall)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(thing: (typeof SETUP_TRAY_THINGS)[number], { picture, shade, film }: Drawn) {
    this.thing = thing
    this.film = film
    this.picture = picture
    this.shade = shade
    this.x = thing.x
    this.y = thing.y
    this.weight = thing.weight
    this.restsSince = -Math.random()
    this.lean = SetupTraySpring.swinging(thing.lean)
    this.bend = SetupTraySpring.swinging(thing.bend)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  work(): void {
    const { weight, loads, pulls } = this.thing
    const { part } = this.film
    this.weight = weight + setupTraySway(loads, part)
    this.pull = setupTraySway(pulls, part)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  slide(rise: UiPoint, seconds: number): void {
    const { slide, sway } = SETUP_TRAY_FEEL
    const { thing, speed } = this
    const before = speed.x
    const down = slide.down * thing.slip
    speed.x += ((thing.x - this.x) * slide.home - rise.x * down - speed.x * thing.drag) * seconds
    speed.y += ((thing.y - this.y) * slide.home - rise.y * down - speed.y * thing.drag) * seconds
    this.x += speed.x * seconds
    this.y += speed.y * seconds
    this.staysOn()
    const jerk = clamp((speed.x - before) / seconds, -sway.most, sway.most)
    this.lean.to = (-rise.x * sway.leansBy - jerk * sway.lean) * thing.lean.by
    this.bend.to = (rise.x * sway.bendsBy + jerk * sway.bend) * thing.bend.by
    for (const spring of [this.lean, this.bend, this.tall]) spring.step(seconds)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  meet(other: SetupTrayFood, seconds: number): void {
    const { slide, sway } = SETUP_TRAY_FEEL
    const far = Math.hypot(other.x - this.x, other.y - this.y) || 1
    const over = (this.thing.size + other.thing.size) * slide.touching - far
    if (over <= 0) return
    const way = { x: (other.x - this.x) / far, y: (other.y - this.y) / far }
    const share = other.thing.weight / (this.thing.weight + other.thing.weight)
    const apart = over * (1 - Math.exp(-seconds * slide.apart))
    const fast = (this.speed.x - other.speed.x) * way.x + (this.speed.y - other.speed.y) * way.y
    const knock = fast > sway.knockFrom ? fast * sway.knock : 0
    this.give(way, { by: -apart * share, fast: -Math.max(0, fast) * share, knock: -knock * share })
    other.give(way, { by: apart * (1 - share), fast: Math.max(0, fast) * (1 - share), knock: knock * (1 - share) })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  distance(at: UiPoint, tray: SetupTrayAt): number {
    const { hit } = SETUP_TRAY_FEEL
    const { x, y, size } = this.spot(tray)
    return Math.hypot(at.x - x, at.y - y + size * hit.up) / (size * hit.wide)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  press(at: UiPoint, tray: SetupTrayAt): void {
    const { hit } = SETUP_TRAY_FEEL
    const { x, size } = this.spot(tray)
    const aside = clamp((at.x - x) / (size * hit.half), -1, 1) || hit.least
    this.tall.to = 1 - this.thing.soft
    this.lean.speed -= aside * hit.lean * this.thing.lean.by
    this.bend.speed += aside * hit.bend * this.thing.bend.by
    if (this.thing.slip > 1) this.speed.x -= aside * hit.rolls
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  letGo(): void {
    this.tall.to = 1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(tray: SetupTrayAt): void {
    const { size, foot, slab, lifts } = this.thing
    const standing = { x: this.x, y: this.y, size, foot, slab }
    const { value: lean } = this.lean
    const { value: bend } = this.bend
    const { value: tall } = this.tall
    const lift = lifts.length ? setupTrayLift(lifts, this.film.part) : 0
    this.picture.style.transform = setupTrayStand(standing, tray, { lean, bend, tall, lift })
    this.shade.style.transform = setupTrayShade(standing, tray)
    const over = String(setupTrayOver(this.y))
    if (this.picture.style.zIndex !== over) this.picture.style.zIndex = over
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private spot(tray: SetupTrayAt): ReturnType<typeof setupTraySpot> {
    return setupTraySpot({ x: this.x, y: this.y, size: this.thing.size }, tray)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private staysOn(): void {
    const { room, wide } = SETUP_TRAY_FEEL.slide
    const far = Math.hypot(this.x, this.y)
    const most = room - this.thing.size * wide
    if (far <= most) return
    const way = { x: this.x / far, y: this.y / far }
    const out = Math.max(0, this.speed.x * way.x + this.speed.y * way.y)
    this.x = way.x * most
    this.y = way.y * most
    this.speed.x -= way.x * out
    this.speed.y -= way.y * out
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private give(way: UiPoint, { by, fast, knock }: { by: number; fast: number; knock: number }): void {
    this.x += way.x * by
    this.y += way.y * by
    this.speed.x += way.x * fast
    this.speed.y += way.y * fast
    this.lean.speed += way.x * knock * this.thing.lean.by
  }
}
