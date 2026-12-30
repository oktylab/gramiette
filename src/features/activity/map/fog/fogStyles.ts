import type { FogStyle } from '@/page/map/choices'

interface FogForm {
  /** px of the largest heads of cloud, about, and of the bank from its edge to its full height */
  cloud: number
  edge: number
  /** how far waves push that edge about, as a share of it */
  waves: number
  /** how much the heads of each size count, the largest first */
  sizes: readonly [number, number, number, number]
  /** px of its sheet for one px of the map: a soft one needs few */
  fine: number
}

export const FOG_FORMS: Record<FogStyle, FogForm> = {
  clouds: { cloud: 125, edge: 150, waves: 1.3, sizes: [0.55, 0.28, 0.12, 0.05], fine: 1 },
  paint: { cloud: 145, edge: 160, waves: 1.3, sizes: [0.64, 0.27, 0.09, 0], fine: 2 },
  paper: { cloud: 130, edge: 210, waves: 0.7, sizes: [1, 0, 0, 0], fine: 2 },
  mist: { cloud: 135, edge: 125, waves: 1.2, sizes: [0.62, 0.25, 0.09, 0.04], fine: 1 },
}
