import type { Fixed } from '@/shared/core/fixed'
import type { WikiSlug } from '@/frontend/config/wikiSlugs.gen'
import type { EnergySettings } from '@/shared/config/settings/energy'
import type { RestingFormula } from '@/shared/enums/energy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type YouSteps = typeof YOU_STEPS

export type YouStep = YouSteps['burn' | 'eat' | 'food'][number] | 'held'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouStepAbout {
  wiki: WikiSlug
  papers: string[]
  isOurs?: boolean
  settings?: (keyof EnergySettings)[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YOU_STEPS = {
  burn: ['resting', 'activity', 'training', 'learned'],
  eat: ['follow', 'pace'],
  food: ['protein', 'fat', 'carbohydrate', 'fibre', 'water'],
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YOU_STEP_ABOUT: Fixed<Record<YouStep, YouStepAbout>> = {
  resting: { wiki: 'resting-energy', papers: ['oneill2023', 'macena2022'], settings: ['resting'] },
  activity: { wiki: 'daily-burn', papers: ['westerterp2013', 'drienergy2023'], isOurs: true },
  training: { wiki: 'daily-burn', papers: ['drenowatz2015', 'careau2021'], isOurs: true },
  learned: { wiki: 'how-burn-is-estimated', papers: ['sanghvi2015', 'hallchow2011'], isOurs: true },
  follow: { wiki: 'adaptation-and-plateaus', papers: ['hall2011', 'polidori2016'] },
  pace: { wiki: 'energy-balance', papers: ['hall2008', 'hall2011'] },
  held: { wiki: 'how-burn-is-estimated', papers: [], isOurs: true },
  protein: {
    wiki: 'protein',
    papers: ['helms2014', 'morton2018', 'refalo2025'],
    isOurs: true,
    settings: ['proteinBasis', 'proteinPerKg'],
  },
  fat: { wiki: 'dietary-fat', papers: ['iraki2019', 'efsa2010fats'], isOurs: true, settings: ['fatPerKg'] },
  carbohydrate: { wiki: 'carbohydrates', papers: [] },
  fibre: { wiki: 'fibre-and-sugar', papers: ['efsa2010fibre', 'who2023carbs'] },
  water: { wiki: 'water', papers: ['efsa2010water'], isOurs: true },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YOU_STEP_EQUATIONS: Fixed<Record<RestingFormula, string>> = {
  mifflin: 'mifflin1990',
  tenhaaf: 'tenhaaf2014',
  harris: 'macena2022',
  cunningham: 'tenhaaf2014',
  katch: 'cunningham1991',
}
