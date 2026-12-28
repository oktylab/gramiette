export const SEXES = ['male', 'female', 'other'] as const

export const EVERYDAY = ['lying', 'sitting', 'mixed', 'active', 'heavy'] as const

export const LIFE_STAGES = ['none', 'pregnant1', 'pregnant2', 'pregnant3', 'lactating1', 'lactating2'] as const

export type Sex = (typeof SEXES)[number]

export type Everyday = (typeof EVERYDAY)[number]

export type LifeStage = (typeof LIFE_STAGES)[number]
