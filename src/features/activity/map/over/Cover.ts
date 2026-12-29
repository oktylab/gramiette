import type { Map as Canvas } from 'maplibre-gl'

// The longest that a picture stands in for the map, and how long it takes to go.
const MOST_MS = 6000
const GOES_MS = 420

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// While the map is put together in another way, a picture of the old one lies over it. A finger takes it away.
export class Cover {
  private readonly map: Canvas
  private lift: (() => void) | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas) {
    this.map = map
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Before the map changes; `isDone` says when the new one can be seen.
  hold(isDone: () => boolean): void {
    this.lift?.()
    const { map } = this
    const picture = this.pictureNow()
    const look = (): void => {
      if (isDone()) lift()
    }
    const lift = (): void => {
      this.lift = null
      clearTimeout(most)
      map.off('render', look)
      map.off('move', lift)
      picture.classList.add('is-gone')
      setTimeout(() => picture.remove(), GOES_MS)
    }
    const most = setTimeout(lift, MOST_MS)
    map.on('render', look)
    map.on('move', lift)
    this.lift = lift
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the chip has drawn can only be read right after it.
  private pictureNow(): HTMLElement {
    this.map.redraw()
    const canvas = this.map.getCanvas()
    const picture = document.createElement('canvas')
    picture.className = 'act-cover'
    picture.width = canvas.width
    picture.height = canvas.height
    picture.getContext('2d')?.drawImage(canvas, 0, 0)
    canvas.after(picture)
    return picture
  }
}
