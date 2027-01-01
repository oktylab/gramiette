////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const CALC_SEXES = ['male', 'female'] as const

export type CalcSex = (typeof CALC_SEXES)[number]

export const SEXES = [...CALC_SEXES, 'other'] as const

export type Sex = (typeof SEXES)[number]

export const EVERYDAY = ['lying', 'sitting', 'mixed', 'active', 'heavy'] as const

export type Everyday = (typeof EVERYDAY)[number]

export const LIFE_STAGES = ['none', 'pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2'] as const

export type LifeStage = (typeof LIFE_STAGES)[number]
