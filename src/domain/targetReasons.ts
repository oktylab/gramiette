// `room`: the calories left too little for what the rule asks for.
export const PROTEIN_RULES = ['rate', 'least', 'room'] as const
export const FAT_RULES = ['rate', 'least', 'most', 'room'] as const
export const FIBRE_RULES = ['energy', 'least', 'most'] as const
export const WATER_RULES = ['weight', 'least'] as const
export const PROTEIN_BASES = ['lean', 'weight'] as const

// Which rule made each number of the targets, with the figures it was made from.
export interface TargetReasons {
  /** what the person weighs; `kg` below is what a rule counts of it */
  weightKg: number
  protein: {
    by: (typeof PROTEIN_RULES)[number]
    perKg: number
    kg: number
    basis: (typeof PROTEIN_BASES)[number]
    /** the rate is higher because of the trainings */
    trains: boolean
    /** g on top for pregnancy and breastfeeding */
    extra: number
  }
  fat: { by: (typeof FAT_RULES)[number]; perKg: number; kg: number }
  fibre: { by: (typeof FIBRE_RULES)[number] }
  /** ml on top for the trainings, and for pregnancy and breastfeeding */
  water: { by: (typeof WATER_RULES)[number]; perKg: number; kg: number; training: number; extra: number }
}
