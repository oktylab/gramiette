// The heights of the panel on a phone of 844 px, by what stands in it. The bar and the main button are part of them.
export const HEIGHTS = {
  /** the kinds and the button say themselves how much they need */
  ready: { low: 0, high: 640 },
  going: { low: 298, high: 566 },
  /** down, only its name and its number are left, and the map has the screen */
  saved: { low: 0, high: 500 },
} as const
export type PanelSize = keyof typeof HEIGHTS

// The picture never goes away.
const LEAST_PICTURE = 200
// The corners of the panel lie over the picture.
export const OVERLAP = 30

export function heightsIn(screen: number, size: PanelSize, needed = 0): { low: number; high: number } {
  const most = Math.max(0, screen - LEAST_PICTURE)
  const { low, high } = HEIGHTS[size]
  const least = Math.min(Math.max(low, needed), most)
  return { low: least, high: Math.max(least, Math.min(high, most)) }
}
