////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const REFERENCE_SYSTEMS = ['efsa', 'dri'] as const

export type ReferenceSystem = (typeof REFERENCE_SYSTEMS)[number]

export const REFERENCE_BASES = ['RDA', 'PRI', 'AI', 'SAFE_ADEQUATE', 'CDRR'] as const

export type ReferenceBasis = (typeof REFERENCE_BASES)[number]

export const LIMIT_KINDS = ['UL', 'safe_level'] as const

export type LimitKind = (typeof LIMIT_KINDS)[number]

export const INTAKE_VERDICTS = ['collecting', 'high', 'good', 'low', 'between', 'unknown', 'no_excess_seen'] as const

export type IntakeVerdict = (typeof INTAKE_VERDICTS)[number]

export const INTAKE_STATUSES = ['low', 'close', 'good', 'high', 'unknown'] as const

export type IntakeStatus = (typeof INTAKE_STATUSES)[number]
