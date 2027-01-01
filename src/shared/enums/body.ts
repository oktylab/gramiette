////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const READING_SOURCES = ['typed', 'health'] as const

export type ReadingSource = (typeof READING_SOURCES)[number]

export const MEASURE_KINDS = ['waist', 'hips', 'chest', 'neck', 'arm', 'thigh', 'bodyFat'] as const

export type MeasureKind = (typeof MEASURE_KINDS)[number]

export const BODY_KINDS = ['weight', ...MEASURE_KINDS] as const

export type BodyKind = (typeof BODY_KINDS)[number]

export const SCALE_KINDS = ['weight', 'bodyFat'] as const satisfies readonly BodyKind[]

export type ScaleKind = (typeof SCALE_KINDS)[number]
