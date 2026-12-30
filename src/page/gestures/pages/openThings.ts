import { Listeners } from '@/core/Listeners'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class OpenThings {
  readonly changes = new Listeners()
  readonly opened = new Listeners()
  private readonly closers: (() => void)[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get isAny(): boolean {
    return this.closers.length > 0
  }

  readonly add = (close: () => void): (() => void) => {
    this.closers.push(close)
    this.changes.tell()
    this.opened.tell()
    return () => {
      const at = this.closers.lastIndexOf(close)
      if (at >= 0) this.closers.splice(at, 1)
      this.changes.tell()
    }
  }

  readonly closeNewest = (): boolean => {
    const close = this.closers.at(-1)
    close?.()
    return close !== undefined
  }
}

export const openThings = new OpenThings()

if (typeof window !== 'undefined') window.__appBack = openThings.closeNewest
