export const SUPPLEMENT_CATEGORIES = [
  'creatine',
  'protein',
  'preworkout',
  'electrolyte',
  'vitamin',
  'mineral',
  'multivitamin',
  'omega3',
  'other',
] as const
export type SupplementCategory = (typeof SUPPLEMENT_CATEGORIES)[number]
