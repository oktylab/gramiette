import { type Fmt, makeFormat, type Prefs } from '@/page/format/format'

// How somebody who reads English, kcal and metric units sees a number, but for what `over` says.
export const formatOf = (over: Partial<Prefs> = {}): Fmt =>
  makeFormat({ locale: 'en', energyUnit: 'kcal', unitSystem: 'metric', ...over })
