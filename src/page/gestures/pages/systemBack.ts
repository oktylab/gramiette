import { callNative, hasPlugin } from '@/page/native/bridge'
import { openThings } from './openThings'
import { pageHistory } from './PageHistory'

export interface HeldBack {
  move: (progress: number) => void
  end: (go: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

export const tellSystemBack = new SystemBack().tell

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
