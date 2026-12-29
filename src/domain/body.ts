// Typed by the person, or read from Health Connect, which never replaces a typed one.
export const READING_SOURCES = ['typed', 'health'] as const
export type ReadingSource = (typeof READING_SOURCES)[number]

export const MEASURE_KINDS = ['waist', 'hips', 'chest', 'neck', 'arm', 'thigh', 'bodyFat'] as const
export type MeasureKind = (typeof MEASURE_KINDS)[number]

export const BODY_KINDS = ['weight', ...MEASURE_KINDS] as const
export type BodyKind = (typeof BODY_KINDS)[number]

// What a connected scale can say.
export type ReadingKind = 'weight' | 'bodyFat'
export const isOffScale = (kind: BodyKind): kind is ReadingKind => kind === 'weight' || kind === 'bodyFat'

export interface Origin {
  source: ReadingSource
  /** the app that put it into Health Connect, by its name */
  sourceApp: string | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A typed value has no app, whatever was sent with it.
export function originOf(source: ReadingSource, app: string | null | undefined): Origin {
  return { source, sourceApp: source === 'health' ? (app ?? null) : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How the settings name a reading the person deleted.
export function skipKey(kind: ReadingKind, date: string): string {
  return `${kind}:${date}`
}
