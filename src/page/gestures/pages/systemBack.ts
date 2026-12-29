import { callNative, hasPlugin } from '@/page/native/native'
import { openThings } from './openThings'
import { pageHistory } from './PageHistory'

export interface HeldBack {
  /** 0 to 1 */
  move: (progress: number) => void
  /** true: go back. false: the finger went back to the edge. */
  end: (go: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Android asks whether Back has something left to do in the app: when not, it shows the way home itself.
class SystemBack {
  private told: boolean | null = null

  readonly tell = (): void => {
    const inside = openThings.isAny || pageHistory.canGoBack()
    if (inside === this.told || !hasPlugin('Touch')) return
    this.told = inside
    void callNative('Touch', 'back', { inside }).catch(() => {
      this.told = null
    })
  }
}

// To be called when another page came. What opens and closes on a page is followed here.
export const tellSystemBack = new SystemBack().tell

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Android takes the edge of the screen before the page sees the finger, but says how far the finger is. `begin` takes
// hold of the page, or answers null when there is nothing under it to show.
export function followSystemBack(begin: () => HeldBack | null): () => void {
  let held: { back: HeldBack; off: () => void } | null = null
  const end = (go: boolean): void => {
    const ended = held
    held = null
    ended?.off()
    ended?.back.end(go)
  }
  window.__appBackMove = (what, progress) => {
    if (what === 'move') return held?.back.move(progress)
    end(false)
    const back = what === 'start' && !openThings.isAny ? begin() : null
    // on top of what is open, so that the Back which ends the gesture comes here
    if (back) held = { back, off: openThings.add(() => end(true)) }
  }
  const unfollow = openThings.changes.subscribe(tellSystemBack)
  tellSystemBack()
  return () => {
    end(false)
    unfollow()
    delete window.__appBackMove
  }
}
