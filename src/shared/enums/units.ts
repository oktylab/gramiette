////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MEASURED_UNITS = ['g', 'ml'] as const

export type MeasuredUnit = (typeof MEASURED_UNITS)[number]

export const BASIS_UNITS = [...MEASURED_UNITS, 'serving'] as const

export type BasisUnit = (typeof BASIS_UNITS)[number]

export const UNIT_SYSTEMS = ['metric', 'imperial'] as const

export type UnitSystem = (typeof UNIT_SYSTEMS)[number]

export const ENERGY_UNITS = ['kcal', 'kj'] as const

export type EnergyUnit = (typeof ENERGY_UNITS)[number]
