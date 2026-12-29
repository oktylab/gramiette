import { offlineMaps } from '@/page/map/offline/OfflineMaps'

const wholeOnes = (): string =>
  offlineMaps
    .now()
    .maps.flatMap(({ id, isWhole }) => (isWhole ? [id] : []))
    .join()

// Tells when a whole map has come or gone, and not for each step of a download.
export function onMapsChange(told: () => void): () => void {
  let before = wholeOnes()
  return offlineMaps.subscribe(() => {
    const now = wholeOnes()
    if (now === before) return
    before = now
    told()
  })
}
