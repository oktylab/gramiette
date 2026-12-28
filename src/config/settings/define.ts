import { z } from 'zod'

interface Common {
  /** the wiki page that explains it */
  wiki?: string
}
export interface NumberSpec extends Common {
  kind: 'number'
  default: number
  min: number
  max: number
  step: number
  unit?: string
  /** shown times this (0.13 as 13 %) */
  show?: number
  digits?: number
  /** no decimals are stored */
  whole?: boolean
}
// A number the app picks by itself until the person sets one: null = automatic.
export interface AutoSpec extends Omit<NumberSpec, 'kind' | 'default'> {
  kind: 'auto'
  default: null
}
export interface ChoiceSpec extends Common {
  kind: 'choice'
  options: readonly string[]
  default: string
}
export interface ToggleSpec extends Common {
  kind: 'toggle'
  default: boolean
}
// Anything else: a list, a time window, an order of cards.
export interface OwnSpec<T = unknown> extends Common {
  kind: 'own'
  default: T
  check: z.ZodType
  /** a stored value that fails the check, without its broken parts; left out: the default */
  repair?: (stored: unknown) => T
}
export type Spec = NumberSpec | AutoSpec | ChoiceSpec | ToggleSpec | OwnSpec
export type Specs = Record<string, Spec>

export type ValueOf<S extends Spec> = S extends { kind: 'number' }
  ? number
  : S extends { kind: 'auto' }
    ? number | null
    : S extends { kind: 'toggle' }
      ? boolean
      : S extends OwnSpec<infer T>
        ? T
        : S extends { options: readonly (infer O)[] }
          ? O
          : never
export type Values<T extends Specs> = { [K in keyof T]: ValueOf<T[K]> }

// Stored settings hold only what was changed, so a better default later reaches everyone who left it.
export interface Settings<T extends Specs> {
  specs: T
  keys: (keyof T & string)[]
  /** the check of each one */
  checks: Record<string, z.ZodType>
  defaults: Values<T>
  /** for what a screen sends: unknown keys and values out of range are refused */
  schema: z.ZodType<Partial<Values<T>>>
  /** for what an answer has: every setting */
  whole: z.ZodType<Values<T>, Values<T>>
  /** stored values over the defaults; anything unknown or out of range (an older or newer version, an edited file) falls back */
  resolve: (stored?: unknown) => Values<T>
  /** the same, with the names of what fell back to its default */
  read: (stored?: unknown) => { values: Values<T>; dropped: string[] }
  /** what is worth storing: only what differs from the default */
  changed: (values: Partial<Values<T>>) => Partial<Values<T>>
}

export const own = <T>(spec: Omit<OwnSpec<T>, 'kind'>): OwnSpec<T> => ({ kind: 'own', ...spec })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkOf(spec: Spec): z.ZodType {
  switch (spec.kind) {
    case 'own':
      return spec.check
    case 'toggle':
      return z.boolean()
    case 'choice':
      return z.enum(spec.options)
    case 'auto':
      return z.number().min(spec.min).max(spec.max).nullable()
    case 'number':
      return (spec.whole ? z.number().int() : z.number()).min(spec.min).max(spec.max)
  }
}

// Plain data, so two values that read the same are the same.
const same = (a: unknown, b: unknown): boolean =>
  a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function defineSettings<const T extends Specs>(specs: T): Settings<T> {
  const table = Object.entries<Spec>(specs).map(([key, spec]) => ({ key, spec, check: checkOf(spec) }))
  const checks = Object.fromEntries(table.map(({ key, check }) => [key, check]))
  const defaults: Record<string, unknown> = Object.fromEntries(table.map(({ key, spec }) => [key, spec.default]))
  // a wrong table fails at the first import, in every test, and never on a phone
  for (const { key, spec, check } of table)
    if (!check.safeParse(spec.default).success) throw new Error(`setting ${key}: the default is outside its own limits`)

  function readFrom(stored: unknown): { values: Record<string, unknown>; dropped: string[] } {
    const given: Record<string, unknown> = stored && typeof stored === 'object' ? { ...stored } : {}
    const values = { ...defaults }
    const dropped = Object.keys(given).filter((key) => !Object.hasOwn(specs, key))
    for (const { key, spec, check } of table) {
      if (given[key] === undefined) continue
      const checked = check.safeParse(given[key])
      if (checked.success) values[key] = checked.data
      else if (spec.kind === 'own' && spec.repair) values[key] = spec.repair(given[key])
      else dropped.push(key)
    }
    return { values, dropped }
  }

  const changedIn = (values: object): object =>
    Object.fromEntries(
      Object.entries(values).filter(
        ([key, value]) => Object.hasOwn(specs, key) && value !== undefined && !same(value, defaults[key]),
      ),
    )

  const settings = {
    specs,
    keys: Object.keys(specs),
    checks,
    defaults,
    schema: z.object(checks).partial().strict(),
    whole: z.object(checks),
    resolve: (stored?: unknown) => readFrom(stored).values,
    read: readFrom,
    changed: changedIn,
  }
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- each value passed the check that its type is read from
  return settings as unknown as Settings<T>
}
