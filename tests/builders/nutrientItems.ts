import type { NutrientItem } from '@/contracts/nutrients'

// Iron at the reference, stated by all of the food.
export function nutrientItem(more: Partial<NutrientItem> = {}): NutrientItem {
  const avg = more.avg ?? 10
  return {
    code: 'iron',
    unit: 'mg',
    avg,
    avgFood: avg,
    avgSupp: 0,
    reference: 10,
    standard: 10,
    own: false,
    ul: null,
    limit: false,
    pct: avg * 10,
    coverage: 1,
    status: 'good',
    sources: [],
    verdict: 'good',
    basis: 'RDA',
    ar: null,
    ulScope: 'total',
    ulKind: 'UL',
    system: 'dri',
    judged: { from: '2026-10-01', days: 14, needed: 14, assumed: false, avg, coverage: 1, towardsUl: null },
    neverLow: false,
    ...more,
  }
}
