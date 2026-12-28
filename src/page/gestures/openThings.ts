import { Listeners } from '@/page/Listeners'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What Back closes before it leaves the page: sheets, menus and dialogs, the newest first.
class OpenThings {
  readonly changes = new Listeners()
  readonly opened = new Listeners()
  private readonly closers: (() => void)[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get isAny(): boolean {
    return this.closers.length > 0
  }

  // Returns the way to take it off again.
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

  // False when nothing was open, and Back is still to be used.
  readonly closeNewest = (): boolean => {
    const close = this.closers.at(-1)
    close?.()
    return close !== undefined
  }
}

export const openThings = new OpenThings()

// Called by MainActivity.java.
if (typeof window !== 'undefined') window.__appBack = openThings.closeNewest
