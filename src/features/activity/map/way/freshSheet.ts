import type { Map as Canvas } from 'maplibre-gl'

// The sheet over the map, as large as it and empty.
export function freshSheet(map: Canvas, sheet: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const { width, height, clientWidth } = map.getCanvas()
  if (sheet.width !== width) sheet.width = width
  if (sheet.height !== height) sheet.height = height
  const pen = sheet.getContext('2d')
  const ratio = clientWidth ? width / clientWidth : 1
  pen?.setTransform(ratio, 0, 0, ratio, 0, 0)
  pen?.clearRect(0, 0, width, height)
  return pen
}
