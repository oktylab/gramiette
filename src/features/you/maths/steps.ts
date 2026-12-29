import type { WikiSlug } from '@/components/wiki/slugs.gen'
import type { EnergySettings } from '@/config/settings/energy'
import type { RestingFormula } from '@/domain/energy'

export const BURN_STEPS = ['resting', 'activity', 'training', 'learned'] as const
export const EAT_STEPS = ['follow', 'pace'] as const
export const FOOD_STEPS = ['protein', 'fat', 'carbohydrate', 'fibre', 'water'] as const

// `held` is there only while the target is not the plan yet.
export type StepId = (typeof BURN_STEPS | typeof EAT_STEPS | typeof FOOD_STEPS)[number] | 'held'

interface Step {
  wiki: WikiSlug
  /** the studies it rests on, by their key in the wiki */
  papers: string[]
  /** a number in it is our own choice, no study gives it */
  isOurs: boolean
  /** what a person may change in it */
  settings: (keyof EnergySettings)[]
}

export const STEPS: Record<StepId, Step> = {
  resting: { wiki: 'resting-energy', papers: ['oneill2023', 'macena2022'], isOurs: false, settings: ['resting'] },
  activity: { wiki: 'daily-burn', papers: ['westerterp2013', 'drienergy2023'], isOurs: true, settings: [] },
  training: { wiki: 'daily-burn', papers: ['drenowatz2015', 'careau2021'], isOurs: true, settings: [] },
  learned: { wiki: 'how-burn-is-estimated', papers: ['sanghvi2015', 'hallchow2011'], isOurs: true, settings: [] },
  follow: { wiki: 'adaptation-and-plateaus', papers: ['hall2011', 'polidori2016'], isOurs: false, settings: [] },
  pace: { wiki: 'energy-balance', papers: ['hall2008', 'hall2011'], isOurs: false, settings: [] },
  held: { wiki: 'how-burn-is-estimated', papers: [], isOurs: true, settings: [] },
  protein: {
    wiki: 'protein',
    papers: ['helms2014', 'morton2018', 'refalo2025'],
    isOurs: true,
    settings: ['proteinBasis', 'proteinPerKg'],
  },
  fat: { wiki: 'dietary-fat', papers: ['iraki2019', 'efsa2010fats'], isOurs: true, settings: ['fatPerKg'] },
  carbohydrate: { wiki: 'carbohydrates', papers: [], isOurs: false, settings: [] },
  fibre: { wiki: 'fibre-and-sugar', papers: ['efsa2010fibre', 'who2023carbs'], isOurs: false, settings: [] },
  water: { wiki: 'water', papers: ['efsa2010water'], isOurs: true, settings: [] },
}

// The study each equation is from, or the one that tested it best.
export const EQUATION_PAPER: Record<RestingFormula, string> = {
  mifflin: 'mifflin1990',
  tenhaaf: 'tenhaaf2014',
  harris: 'macena2022',
  cunningham: 'tenhaaf2014',
  katch: 'cunningham1991',
}

export function papersOf(id: StepId, formula: RestingFormula | 'measured'): string[] {
  if (id !== 'resting') return STEPS[id].papers
  return formula === 'measured' ? [] : [...new Set([EQUATION_PAPER[formula], ...STEPS.resting.papers])]
}
