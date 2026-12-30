// Origin: openGym, AGPL-3.0. How pages move.
import { reducedMotion } from '@/page/app/look/LessMotion'
import { EdgeSwipe } from './EdgeSwipe'
import { type Kind, motionOf, pageHistory } from './PageHistory'
import { copyOf, layerOf, SHOWN_PAGE } from './pageCopy'
import { snapshots } from './Snapshots'
import { isRoot } from './tabs'

const PUSH_MS = 380
const POP_MS = 340
// The end of a slide is drawn before its classes go.
const LAST_FRAME_MS = 20
const COVER_MOST_MS = 3000
const GROW_MOST_MS = 1000

interface Cover {
  element: HTMLElement
  path: string
  /** when it was laid over the page, or began to slide */
  since: number
}

// Where a step back lands.
interface Landing {
  path: string
  y: number
  isAnimated: boolean
}

interface Arrival {
  path: string
  from: string | null
  kind: Kind
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How one page follows another. A push slides the new page in over a copy of the old one. A step back shows a copy of
// the page it returns to at once, where it was scrolled to, until the real one is drawn at the same spot. The copies
// cannot be touched and are hidden from a screen reader.
class PageLayers {
  private host: HTMLElement | null = null
  private shownPath: string | null = null
  private cover: Cover | null = null
  private landing: Landing | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // From now on the copies lie in this element.
  start(host: HTMLElement): () => void {
    this.host = host
    const listening = new AbortController()
    window.addEventListener('scroll', () => this.rememberScroll(), { passive: true, signal: listening.signal })
    const offMoves = pageHistory.moves.subscribe(() => this.step())
    const swipe = new EdgeSwipe({
      backPath: (otherwise) => pageHistory.backPath(otherwise),
      preview: (path) => this.addKept('under', path),
      land: (copy, path) => this.landSwiped(copy, path),
    })
    return () => {
      listening.abort()
      offMoves()
      swipe.stop()
      this.host = null
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(page: HTMLElement, path: string): void {
    pageHistory.follow(window)
    pageHistory.catchUp()
    const { last } = pageHistory
    const from = this.shownPath
    this.shownPath = path
    page.dataset.shown = ''
    // The same page set up again, as React does while developing: its slide is already under way.
    if (from !== path) this.arrive(page, { path, from, kind: last.path === path ? last.kind : 'load' })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Keeps a copy as it looks now, for a step back to it.
  leave(page: HTMLElement, path: string): void {
    snapshots.set({ path, node: copyOf(page), y: window.scrollY })
    delete page.dataset.shown
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private rememberScroll(): void {
    // A sheet holds the page still, and while a step back lands the old page's end is no position.
    if (this.landing || document.body.style.overflow === 'hidden') return
    pageHistory.rememberScroll(window.scrollY)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private step(): void {
    const { index, previousIndex, last, drawnBySystem } = pageHistory
    const { path } = last
    // Only the query changed, or the swipe's copy is there already.
    if (path === this.shownPath || this.landing?.path === path) return
    const y = pageHistory.scrollAt(index) ?? snapshots.get(path)?.y ?? 0
    const isBack = index < previousIndex && motionOf(this.shownPath, path, 'pop') === 'pop'
    const landing = { path, y, isAnimated: isBack && !drawnBySystem && !reducedMotion() }
    this.landing = landing
    // Often the page is drawn in this same task. Only one that is still on its way needs its copy.
    requestAnimationFrame(() => {
      if (this.landing?.path === path && this.shownPath !== path) this.showCover(landing)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private showCover({ path, y, isAnimated }: Landing): void {
    if (this.cover?.path === path) return
    this.dropCover()
    const copy = this.addKept('cover', path, y)
    if (!copy) return
    this.coverWith({ element: copy, path, since: performance.now() })
    const page = document.querySelector<HTMLElement>(SHOWN_PAGE)
    if (!isAnimated || !page) return
    copy.classList.add('slide-in')
    const leaving = this.add('leaving', this.shownPath ?? '', { node: copyOf(page), y: window.scrollY })
    window.setTimeout(() => leaving?.remove(), POP_MS + LAST_FRAME_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private landSwiped(copy: HTMLElement | null, path: string | null): void {
    if (!path) return
    this.landing = { path, y: snapshots.get(path)?.y ?? 0, isAnimated: false }
    if (!copy) return
    copy.classList.replace('under', 'cover')
    copy.style.transform = ''
    copy.style.transition = ''
    this.dropCover()
    // The finger brought it all the way.
    this.coverWith({ element: copy, path, since: performance.now() - POP_MS })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A page that never comes must not leave its copy on the screen.
  private coverWith(cover: Cover): void {
    this.cover = cover
    window.setTimeout(() => {
      if (this.cover?.element !== cover.element) return
      this.landing = null
      this.dropCover()
    }, COVER_MOST_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Never before it has arrived.
  private dropCover(): void {
    const { cover } = this
    this.cover = null
    if (!cover) return
    const left = POP_MS - (performance.now() - cover.since)
    if (left > 0 && cover.element.classList.contains('slide-in')) {
      window.setTimeout(() => cover.element.remove(), left)
    } else {
      cover.element.remove()
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private arrive(page: HTMLElement, { path, from, kind }: Arrival): void {
    this.clearLast(page)
    if (this.landing?.path === path) return this.land(page, this.landing, from)
    if (kind !== 'load') this.scrollToStart(path, kind)
    if (kind !== 'load' && isRoot(path) && from && isRoot(from)) return
    const motion = reducedMotion() ? 'fade' : motionOf(from, path, kind)
    if (motion === 'push' && from) this.slide(page, 'vpush', this.addKept('under drift', from), PUSH_MS)
    else page.classList.add(motion === 'pop' ? 'vpop' : 'vfade')
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A tab opens where it was left, and a new page at its top. From the first frame on: the router says so only later.
  private scrollToStart(path: string, kind: Arrival['kind']): void {
    if (isRoot(path) || kind !== 'pop') window.scrollTo(0, (isRoot(path) && snapshots.get(path)?.y) || 0)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Under a cover nothing moves, else the old page slides off and this one comes in from the left.
  private land(page: HTMLElement, { y, isAnimated }: Landing, from: string | null): void {
    const isCovered = this.cover !== null
    this.scrollBack(y)
    if (!isCovered && isAnimated && from) this.slide(page, 'vpop', this.addKept('leaving', from), POP_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private slide(page: HTMLElement, way: 'vpush' | 'vpop', other: HTMLElement | null, ms: number): void {
    page.classList.add(way)
    window.setTimeout(() => {
      page.classList.remove(way)
      other?.remove()
    }, ms + LAST_FRAME_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A tap can come before the last slide is over: nothing of it may lie over the page that is next.
  private clearLast(page: HTMLElement): void {
    page.classList.remove('vpush', 'vpop', 'vfade')
    const old = this.landing ? '.under' : '.under, .leaving, .cover'
    this.host?.querySelectorAll(old).forEach((layer) => layer.remove())
    if (!this.landing) this.cover = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A page that still loads can be shorter than where it was left, so it gets a moment to grow.
  private scrollBack(y: number, until = performance.now() + GROW_MOST_MS): void {
    const lowest = document.documentElement.scrollHeight - window.innerHeight
    if (lowest + 2 < y && performance.now() < until) {
      requestAnimationFrame(() => this.scrollBack(y, until))
      return
    }
    window.scrollTo(0, Math.min(y, Math.max(0, lowest)))
    pageHistory.rememberScroll(window.scrollY)
    this.landing = null
    this.dropCover()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private addKept(kind: string, path: string, y?: number): HTMLElement | null {
    const kept = snapshots.get(path)
    return kept ? this.add(kind, path, { node: copyOf(kept.node), y: y ?? kept.y }) : null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private add(kind: string, path: string, page: { node: HTMLElement; y: number }): HTMLElement | null {
    if (!this.host) return null
    const layer = layerOf(kind, path, page)
    this.host.appendChild(layer)
    return layer
  }
}

export const pageLayers = new PageLayers()
