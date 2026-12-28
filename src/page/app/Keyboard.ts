export interface Seen {
  width: number
  height: number
}

// What a keyboard takes at least. Bars of the browser that come and go take less.
const LEAST_PX = 120

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Nothing tells a page about the keyboard, only that less of it is seen. So the most that was seen at this width counts as
// the page without one.
export class Keyboard {
  private width = 0
  private tallest = 0
  private isOpen = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // True at the moment it has closed.
  hasClosed({ width, height }: Seen): boolean {
    // a phone that was turned starts anew
    if (width !== this.width) {
      this.width = width
      this.tallest = height
      this.isOpen = false
      return false
    }
    this.tallest = Math.max(this.tallest, height)
    const wasOpen = this.isOpen
    this.isOpen = this.tallest - height > LEAST_PX
    return wasOpen && !this.isOpen
  }
}
