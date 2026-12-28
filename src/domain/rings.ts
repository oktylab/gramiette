// What a day can be measured by in the calendar and in the week strip.
export const RING_METRICS = ['energy', 'protein', 'carbohydrate', 'fat', 'fibre', 'water', 'supplements'] as const
export type RingMetric = (typeof RING_METRICS)[number]
