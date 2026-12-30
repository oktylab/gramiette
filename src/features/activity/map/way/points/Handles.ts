import type { Place } from '@/rules/activity/distance'
import type { Dot } from '@/features/activity/map/way/lines/screenLines'
import { besideDot, type Room } from './besideDot'
import { dotsOn, type Handle } from './dotsOn'
import { drawCross, drawHandle, drawHeld, drawPulled, type Look, type Point } from './drawHandles'

// The line that can be bent, place by place.
export interface Bendable {
  line: { id: number; place: Place }[]
  /** the way begins with it, or ends with it, so that this end can be moved too */
  isStart: boolean
  isEnd: boolean
  /** of the phone's guess nothing is kept: one dot, and the line goes straight there and on */
  isGuess: boolean
  /** the numbers of the dots that somebody put there */
  kept: number[]
}

// What a finger did to the dots.
export type Shaped =
  { did: 'moved'; dot: Handle; to: Place } | { did: 'added'; dot: Handle } | { did: 'removed'; dot: Handle }

type Project = (place: Place) => Point | null

interface Ground {
  project: Project
  room: Room
}

// How far beside a dot, or beside its cross, a finger still means it, in px.
const GRAB = 24

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The dots on the line that is put right, and the one a finger holds.
export class Handles {
  private dots: Handle[] = []
  private held: { dot: Handle; to: Place | null; off: Point } | null = null
  // the number of the one that has a cross, and where that is
  private chosen: number | null = null
  // from the first and to the last number of the line, and whether a finger has chosen on it
  private line = ''
  private isTouched = false
  private cross: Point | null = null
  private isOnCross = false
  // where the dot is on the screen that a finger pulls
  private over: Point | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What a finger on this place would pull. The dot stays as far beside the finger as it was taken.
  take(at: Point): boolean {
    this.held = null
    this.isOnCross = !!this.cross && farOf(this.cross, at) <= GRAB
    if (this.isOnCross) return true
    let least = GRAB
    for (const dot of this.dots) {
      const far = farOf(dot, at)
      if (far > least) continue
      least = far
      this.held = { dot, to: null, off: { x: dot.x - at.x, y: dot.y - at.y } }
    }
    return !!this.held
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get off(): Point {
    return this.held?.off ?? { x: 0, y: 0 }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The numbers between which the line no longer goes where it went; null while nothing is pulled.
  get bent(): { from: number; to: number } | null {
    if (!this.held?.to) return null
    const { id, before, after } = this.held.dot
    return { from: before?.id ?? id, to: after?.id ?? id }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  pull(to: Place): void {
    if (this.held) this.held.to = to
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The finger is gone: what it did. A tap on a dot shows its cross, or hides it.
  letGo(): Shaped | null {
    const { held, isOnCross, chosen } = this
    this.isTouched ||= isOnCross || !!held
    this.held = null
    this.isOnCross = false
    if (isOnCross) {
      const dot = this.dots.find(({ id }) => id === chosen)
      this.chosen = null
      return dot ? { did: 'removed', dot } : null
    }
    if (!held) return null
    this.chosen = held.to || held.dot.isNew || chosen !== held.dot.id ? held.dot.id : null
    if (held.to) return { did: 'moved', dot: held.dot, to: held.to }
    return held.dot.isNew ? { did: 'added', dot: held.dot } : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The finger meant something else after all.
  drop(): void {
    this.held = null
    this.isOnCross = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // True when there was a cross to hide.
  forget(): boolean {
    const had = this.chosen !== null
    this.isTouched = true
    this.chosen = null
    return had
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where everything is in the next picture. The ones beside a finger stay where they are.
  place(shown: Bendable | null, { project, room }: Ground): void {
    if (!this.held) this.dots = shown ? dotsOf(shown, project) : []
    const chosen = this.crossed(shown)
    this.cross = chosen && chosen !== this.held?.dot ? besideDot(chosen, room) : null
    this.over = this.held?.to ? project(this.held.to) : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(pen: CanvasRenderingContext2D, look: Look): void {
    const { held, over: to } = this
    if (held && to) drawPulled(pen, { dot: held.dot, to }, look)
    for (const dot of this.dots) if (dot !== held?.dot) drawHandle(pen, dot, look.ink)
    if (held) drawHeld(pen, to ?? held.dot, look.ink)
    if (this.cross) drawCross(pen, this.cross, look.ink)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The dot that has a cross. Until a finger chooses one, it is one in the middle, so that everybody sees that a dot can go.
  private crossed(shown: Bendable | null): Handle | undefined {
    const line = `${shown?.line[0]?.id} ${shown?.line.at(-1)?.id}`
    if (line !== this.line) this.isTouched = false
    this.line = line
    const all = this.dots.filter(canGo)
    const chosen = all.find(({ id }) => id === this.chosen)
    if (chosen || this.isTouched) return chosen
    const first = all[all.length >> 1]
    this.chosen = first?.id ?? null
    return first
  }
}

// An end of the way is moved, and cut off on the strip.
const canGo = ({ before, after, isNew }: Handle): boolean => !!before && !!after && !isNew
const farOf = (one: Point, other: Point): number => Math.hypot(one.x - other.x, one.y - other.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dotsOf({ line, isStart, isEnd, isGuess, kept }: Bendable, project: Project): Handle[] {
  const dots = line.flatMap(({ id, place }): Dot[] => {
    const at = project(place)
    return at ? [{ id, x: at.x, y: at.y }] : []
  })
  if (!isGuess) return dotsOn(dots, { isStart, isEnd, kept })
  const [first, last, middle] = [dots[0], dots.at(-1), dots[dots.length >> 1]]
  if (!first || !last || !middle || dots.length < 3) return []
  if (isStart) return [{ ...first, before: null, after: last, isNew: false }]
  if (isEnd) return [{ ...last, before: first, after: null, isNew: false }]
  return [{ ...middle, before: first, after: last, isNew: true }]
}
