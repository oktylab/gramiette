import type { NutrientItem } from '@/shared/schemas/nutrients/nutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientItem(more: Partial<NutrientItem> = {}): NutrientItem {
  const avg = more.avg ?? 10
  return {
    code: 'iron',
    unit: 'mg',
    avg,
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
    ulKind: 'UL',
    system: 'dri',
    judged: { from: '2026-10-01', days: 14, needed: 14, assumed: false, avg, coverage: 1 },
    neverLow: false,
    ...more,
  }
}
