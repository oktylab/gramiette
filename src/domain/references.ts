// EFSA for Europe, DRI for the US and Canada.
export const REFERENCE_SYSTEMS = ['efsa', 'dri'] as const
export type ReferenceSystem = (typeof REFERENCE_SYSTEMS)[number]

// RDA and PRI cover nearly everyone and have an average requirement under them; an AI is only what healthy people eat.
export const REFERENCE_BASES = ['RDA', 'PRI', 'AI', 'SAFE_ADEQUATE', 'CDRR'] as const
export type ReferenceBasis = (typeof REFERENCE_BASES)[number]

// What counts towards an upper limit: everything, supplements only, or one form of the vitamin from supplements.
export const LIMIT_SCOPES = ['total', 'supplements', 'folic_acid', 'retinol'] as const
export type LimitScope = (typeof LIMIT_SCOPES)[number]

// A safe level stands where no upper limit could be set: the most that is known to do no harm.
export const LIMIT_KINDS = ['UL', 'safe_level'] as const
export type LimitKind = (typeof LIMIT_KINDS)[number]

export const NIACIN_FORMS = ['nicotinamide', 'nicotinic_acid'] as const
export type NiacinForm = (typeof NIACIN_FORMS)[number]

// What can be said about an average. Collecting: fewer finished days than this nutrient needs. Low: below the average
// requirement, margin of error included. Between: under the target, not proven short. Unknown: too few foods state it.
// No excess seen: a ceiling, and what is known stays under it, but missing data can hide more.
export const INTAKE_VERDICTS = ['collecting', 'high', 'good', 'low', 'between', 'unknown', 'no_excess_seen'] as const
export type IntakeVerdict = (typeof INTAKE_VERDICTS)[number]

// The five states the screens know.
export const INTAKE_STATUSES = ['low', 'close', 'good', 'high', 'unknown'] as const
export type IntakeStatus = (typeof INTAKE_STATUSES)[number]
