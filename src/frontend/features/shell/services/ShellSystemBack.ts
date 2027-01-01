import { navigationLayers } from '@/frontend/services/navigation/NavigationLayers'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'
import { callNative, hasPlugin } from '@/frontend/services/phone/phoneBridge'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ShellHeldBack {
  move: (progress: number) => void
  end: (go: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ShellSystemBack {
  private told: boolean | null = null

  readonly tell = (): void => {
    const inside = navigationLayers.isAny || navigationPageHistory.canGoBack()
    if (inside === this.told || !hasPlugin('Touch')) return
    this.told = inside
    void callNative('Touch', 'back', { inside }).catch(() => {
      this.told = null
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(begin: () => ShellHeldBack | null): () => void {
    let held: { back: ShellHeldBack; off: () => void } | null = null
    const end = (go: boolean): void => {
      const ended = held
      held = null
      ended?.off()
      ended?.back.end(go)
    }
    window.__appBackMove = (what, progress) => {
      if (what === 'move') return held?.back.move(progress)
      end(false)
      const back = what === 'start' && !navigationLayers.isAny ? begin() : null
      if (back) held = { back, off: navigationLayers.add(() => end(true)) }
    }
    const unfollow = navigationLayers.changes.subscribe(this.tell)
    this.tell()
    return () => {
      end(false)
      unfollow()
      delete window.__appBackMove
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const shellSystemBack = new ShellSystemBack()
