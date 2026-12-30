import { type Fmt, makeFormat, type Prefs } from '@/page/format/makeFormat'

export const formatOf = (over: Partial<Prefs> = {}): Fmt =>
  makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric', ...over })
