import { callNative, hasPlugin } from './native'

// A finger cannot tell two of them apart that come closer than this.
const APART_MS = 40

// passed, unpassed: a swipe is far enough to act, or no longer. step: a held plus counts on. held: a long press took hold.
export type Feel = 'done' | 'failed' | 'on' | 'off' | 'passed' | 'unpassed' | 'step' | 'held'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class Haptics {
  private last = 0

  readonly feel = (kind: Feel = 'done'): void => {
    const now = Date.now()
    if (now - this.last < APART_MS || !hasPlugin('Touch')) return
    this.last = now
    void callNative('Touch', 'feel', { kind }).catch(() => null)
  }
}

// For what a finger just did, never for opening pages, sheets or tabs. Android's own ticks, so they follow its setting.
export const haptic = new Haptics().feel
