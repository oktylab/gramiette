export const READING_SOURCES = ['typed', 'health'] as const

export type ReadingSource = (typeof READING_SOURCES)[number]

export const MEASURE_KINDS = ['waist', 'hips', 'chest', 'neck', 'arm', 'thigh', 'bodyFat'] as const

export type MeasureKind = (typeof MEASURE_KINDS)[number]

export const BODY_KINDS = ['weight', ...MEASURE_KINDS] as const

export type BodyKind = (typeof BODY_KINDS)[number]

export type ReadingKind = 'weight' | 'bodyFat'

export const isOffScale = (kind: BodyKind): kind is ReadingKind => kind === 'weight' || kind === 'bodyFat'

export interface Origin {
  source: ReadingSource
  sourceApp: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function originOf(source: ReadingSource, app: string | null | undefined): Origin {
  return { source, sourceApp: source === 'health' ? (app ?? null) : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function skipKey(kind: ReadingKind, date: string): string {
  return `${kind}:${date}`
}
