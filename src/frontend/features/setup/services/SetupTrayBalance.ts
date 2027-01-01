import { SETUP_TRAY, SETUP_TRAY_FEEL } from '@/frontend/features/setup/config/setupTray'
import type { SetupTrayAt } from '@/frontend/features/setup/utils/setupTrayPose'
import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { clamp } from '@/shared/utils/numbers'
import type { SetupTrayFood } from './SetupTrayFood'
import { SetupTraySpring } from './SetupTraySpring'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class SetupTrayBalance {
  readonly at: SetupTrayAt = { rise: { x: 0, y: 0 }, shift: { x: 0, y: 0 } }
  readonly foods: readonly SetupTrayFood[]
  private readonly hand = new SetupTraySpring(0, SETUP_TRAY_FEEL.hand)
  private readonly sink = new SetupTraySpring(0, SETUP_TRAY_FEEL.sink)
  private readonly speed: UiPoint = { x: SETUP_TRAY_FEEL.tray.first, y: 0 }
  private phone: UiPoint = { x: 0, y: 0 }
  private finger: UiPoint | null = null
  private touched: SetupTrayFood | null = null
  private nudge = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(foods: readonly SetupTrayFood[]) {
    this.foods = foods
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get needle(): number {
    const { shown } = SETUP_TRAY_FEEL.hand
    return clamp(this.hand.value, -shown, shown)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  tip(down: UiPoint): void {
    const { half, x, y } = SETUP_TRAY_FEEL.phone
    this.phone = { x: Math.tanh(down.x / half) * x, y: Math.tanh(down.y / half) * y }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  step(seconds: number): void {
    const { foods, at } = this
    for (const food of foods) food.work()
    this.lean(seconds)
    for (const food of foods) food.slide(at.rise, seconds)
    foods.forEach((food, i) => foods.slice(i + 1).forEach((other) => food.meet(other, seconds)))
    this.carry(seconds)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  press(at: UiPoint): SetupTrayFood | null {
    const { logo, finger } = SETUP_TRAY_FEEL
    const { middle, radius, flat, logoFrom } = SETUP_TRAY
    const { shift } = this.at
    const food = this.foodAt(at)
    const x = at.x - middle.x - shift.x
    const y = (at.y - middle.y - shift.y) / flat
    this.touched = food
    if (food) {
      this.finger = { x: food.x, y: food.y }
      food.press(at, this.at)
    } else if (at.y > logoFrom) this.nudge = at.x < middle.x ? logo.by : -logo.by
    else if (Math.hypot(x, y) <= radius + finger.beside)
      this.finger = { x: clamp(x, -radius, radius), y: clamp(y, -radius, radius) }
    return food
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  letGo(): void {
    this.touched?.letGo()
    this.touched = null
    this.finger = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private foodAt(at: UiPoint): SetupTrayFood | null {
    const near = this.foods.map((food) => ({ food, far: food.distance(at, this.at) })).filter(({ far }) => far < 1)
    return near.sort((one, other) => one.far - other.far)[0]?.food ?? null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private lean(seconds: number): void {
    const { load, tray, finger, logo } = SETUP_TRAY_FEEL
    const { radius } = SETUP_TRAY
    const { rise } = this.at
    const heavy = { x: 0, y: 0 }
    for (const { x, y, weight, pull, thing } of this.foods) {
      heavy.x += x * weight - thing.x * thing.weight + pull * load.pull
      heavy.y += y * weight - thing.y * thing.weight
    }
    const { x = 0, y = 0 } = this.finger ?? {}
    const toX = -heavy.x * load.x - this.phone.x - (x / radius) * finger.tips
    const toY = -heavy.y * load.y - this.phone.y - (y / radius) * finger.tips
    const awayX = clamp(toX, -tray.most.x, tray.most.x) - rise.x
    const awayY = clamp(toY, -tray.most.y, tray.most.y) - rise.y
    this.speed.x += (awayX * tray.stiffness - this.speed.x * tray.damping + this.nudge) * seconds
    this.speed.y += (awayY * tray.stiffness - this.speed.y * tray.damping) * seconds
    rise.x += this.speed.x * seconds
    rise.y += this.speed.y * seconds
    this.nudge *= Math.exp(-seconds * logo.fades)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private carry(seconds: number): void {
    const { hand, finger } = SETUP_TRAY_FEEL
    const { flat, up, radius } = SETUP_TRAY
    const { rise, shift } = this.at
    this.sink.to = this.finger ? finger.sinks : 0
    this.hand.to = clamp(-rise.x * hand.leans, -hand.most, hand.most)
    shift.x = this.hand.step(seconds) * hand.takes
    shift.y = this.sink.step(seconds) - (Math.hypot(flat - rise.y * up, rise.x * up) - flat) * radius * up
  }
}
