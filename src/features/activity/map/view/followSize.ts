import type { Map as Canvas } from 'maplibre-gl'

// The map is as large as its box. The library would also follow the box of a page that is hidden, down to nothing and up
// again, and each time the whole app waits for the graphics chip, up to seconds.
export function followSize(map: Canvas): void {
  const box = map.getContainer()
  let last = `${box.clientWidth}x${box.clientHeight}`
  const observer = new ResizeObserver(() => {
    const size = `${box.clientWidth}x${box.clientHeight}`
    if (!box.clientWidth || !box.clientHeight || size === last) return
    last = size
    map.resize()
    map.redraw()
  })
  observer.observe(box)
  map.once('remove', () => observer.disconnect())
}
