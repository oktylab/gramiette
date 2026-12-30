export const RING_METRICS = ['energy', 'protein', 'carbohydrate', 'fat', 'fibre', 'water'] as const

export type RingMetric = (typeof RING_METRICS)[number]
