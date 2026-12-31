import { energyConfig, type EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { kcalPerKg } from '@/shared/calculations/body/composition'
import { type ModelDay, type ModelResult, runModel } from '@/backend/utils/energy/model'
import { random } from '../plugins/builders/people'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Variants = Record<string, Partial<EnergyConfig>>

const N = Number(process.argv[2] ?? 100)

const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())

const doubt = (guess: number, cfg: EnergyConfig): number => guess * Math.hypot(cfg.guessError, cfg.logHabit)

const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nth<T>(list: readonly T[], i: number): T {
  const found = list.at(i)
  if (found === undefined) throw new Error(`nothing at ${i} of ${list.length}`)
  return found
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface World {
  name: string
  plan: (i: number) => number
  follow?: [number, number]
  water?: number
  other?: (i: number) => number
  guessOff?: number
  logged?: number
  weighs?: number
  partial?: number
  fiveTwo?: number
  step?: { day: number; kcal: number }
  waist?: boolean
  under?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Simulated {
  days: ModelDay[]
  burn: number[]
  tissue: number[]
  guess: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function person(w: World, seed: number, length = 120): Simulated {
  const r = random(seed * 7919 + 1)
  const days: ModelDay[] = []
  const burn: number[] = []
  const tissue: number[] = []
  const [atOnce, slowly] = w.follow ?? [0.1, 0.14]
  const gPerKcal = Math.max(0, (w.water ?? 1.6) * (1 + 0.5 * gauss(r)))
  const base = 2500 + 250 * gauss(r)
  const guess = base * (1 + 0.1 * gauss(r)) + (w.guessOff ?? 0)
  let fat = nth([10, 20, 32], seed % 3)
  let kg = 80
  let drift = 0
  let saved = 0
  let glyco = 0
  let fast = gauss(r)
  let slow = gauss(r)
  for (let i = 0; i < length; i++) {
    drift += gauss(r) * 8
    const five = i % 7 === 1 || i % 7 === 4 ? w.fiveTwo : undefined
    const eat = five ? five + 80 * gauss(r) : base + w.plan(i) + 250 * gauss(r)
    const over = eat - base
    const b = base + drift - 18 * (80 - kg) + atOnce * over + saved + (w.step && i >= w.step.day ? w.step.kcal : 0)
    burn.push(b - (w.under ?? 0) * (five ?? base + w.plan(i)))
    tissue.push(kg)
    fast = 0.5 * fast + Math.sqrt(1 - 0.25) * gauss(r)
    slow = 0.9 * slow + Math.sqrt(1 - 0.81) * gauss(r)
    const d: ModelDay = { date: String(i) }
    if (r() < (w.logged ?? 0.9)) d.intake = eat * (1 - (w.under ?? 0)) * (r() < (w.partial ?? 0) ? 0.5 + 0.25 * r() : 1)
    if (r() < (w.weighs ?? 0.9)) d.weightKg = kg + glyco + (w.other?.(i) ?? 0) + 0.33 * (fast + slow) + 0.1 * gauss(r)
    if (w.waist && i % 7 === 0) d.waistCm = 90 + 0.85 * (kg - 80) + 1.3 * gauss(r)
    days.push(d)
    saved += (slowly * over - saved) / 14
    glyco += ((over * gPerKcal) / 1000 - glyco) / 5
    const change = (eat - b) / kcalPerKg(fat, eat > b, energyConfig())
    fat = Math.max(2, fat + (change * fat) / (fat + 10.4))
    kg += change
  }
  return { days, burn, tissue, guess }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const cut = (): number => -550

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const WORLDS: World[] = [
  { name: 'cut from day 0', plan: cut },
  { name: 'cut after 2 steady weeks', plan: (i) => (i < 14 ? 0 : -550) },
  { name: 'cut from 0, with waist', plan: cut, waist: true },
  { name: 'cut from 0, no water leaves', plan: cut, water: 0 },
  { name: 'cut from 0, much water', plan: cut, water: 2.6 },
  { name: 'cut from 0, burn does not follow', plan: cut, follow: [0, 0] },
  { name: 'cut, no water and no follow', plan: cut, water: 0, follow: [0, 0] },
  { name: 'cut, digestion only', plan: cut, follow: [0.1, 0] },
  { name: 'cut, water hides loss 4 weeks', plan: cut, other: (i) => 1.5 * Math.min(1, i / 28) },
  { name: 'cut, then maintenance at 60', plan: (i) => (i < 60 ? -550 : -100) },
  { name: 'break week at day 60', plan: (i) => (i >= 60 && i < 67 ? -150 : -550) },
  { name: 'holding', plan: () => 0 },
  { name: 'gain +300', plan: () => 300 },
  { name: 'guess 400 high, cut', plan: cut, guessOff: 400 },
  { name: 'guess 400 low, cut', plan: cut, guessOff: -400 },
  { name: 'guess 400 high, holding', plan: () => 0, guessOff: 400 },
  { name: 'guess 400 low, holding', plan: () => 0, guessOff: -400 },
  { name: 'monthly cycle 1 kg, cut', plan: cut, other: (i) => Math.sin((2 * Math.PI * i) / 28) },
  { name: '60 % logged, 2 weigh-ins', plan: cut, logged: 0.6, weighs: 0.28 },
  { name: 'burn falls 300 on day 60', plan: cut, step: { day: 60, kcal: -300 } },
  { name: '15 % half-logged days', plan: cut, partial: 0.15 },
  { name: 'logs 25 % too little, cut', plan: cut, under: 0.25 },
  { name: 'logs 25 % too little, small cut', plan: () => -250, under: 0.25 },
  { name: 'logs 25 % too little, holding', plan: () => 0, under: 0.25 },
  { name: 'logs 40 % too little, small cut', plan: () => -250, under: 0.4 },
  { name: 'logs 40 % too little, 400 high', plan: () => -250, under: 0.4, guessOff: 400 },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const OLD: Partial<EnergyConfig> = { burnPerKg: 22, intakeFollow: 0, startWater: 0, waistError: 1.3, logHabit: 0 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const VARIANTS: Variants = {
  old: OLD,
  'follow only': { startWater: 0 },
  'water only': { burnPerKg: 22, intakeFollow: 0 },
  new: {},
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pointsOf({ days, guess }: Pick<Simulated, 'days' | 'guess'>, cfg: EnergyConfig): ModelResult['points'] {
  return runModel({ days, guess: { kcal: guess, sd: doubt(guess, cfg) }, fatShare: 0.25, cfg }).points
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function compare(variants: Variants, worlds: World[], at = [14, 28, 45, 75, 119]): void {
  const total: Record<string, number[]> = {}
  console.log(`error of the burn in kcal (bias) on days ${at.join(', ')} | mean | share inside 2 sd; ${N} people each`)
  for (const w of worlds) {
    console.log('\n' + w.name)
    const people = Array.from({ length: N }, (_, s) => person(w, s))
    for (const [name, v] of Object.entries(variants)) {
      const cfg = { ...energyConfig(), smoothPast: false, ...v }
      const known = people.map((p) => ({ burn: p.burn, points: pointsOf(p, cfg) }))
      const days = at.map((t) => {
        const seen = known.map(({ burn, points }) => ({
          off: nth(points, t).burn - nth(burn, t),
          sd: nth(points, t).burnSd,
        }))
        return {
          error: mean(seen.map(({ off }) => Math.abs(off))),
          bias: mean(seen.map(({ off }) => off)),
          inside: seen.filter(({ off, sd }) => Math.abs(off) < 2 * sd).length,
        }
      })
      const error = mean(days.map((day) => day.error))
      const inside = days.reduce((sum, day) => sum + day.inside, 0) / (N * at.length)
      ;(total[name] ??= []).push(error)
      const cells = days.map((day) => `${day.error.toFixed(0)} (${day.bias > 0 ? '+' : ''}${day.bias.toFixed(0)})`)
      console.log(
        `  ${name.padEnd(14)}${cells.map((cell) => cell.padEnd(13)).join('')}| ${error.toFixed(0).padEnd(5)}| ${(100 * inside).toFixed(0)} %`,
      )
    }
  }
  console.log(
    '\nmean over all: ' +
      Object.entries(total)
        .map(([k, v]) => `${k} ${mean(v).toFixed(1)}`)
        .join(', '),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function marks(): void {
  const cfg = { ...energyConfig(), smoothPast: false }
  const errors = (w: World, at: number[], mark: (d: ModelDay, i: number, all: ModelDay[]) => ModelDay): number =>
    mean(
      Array.from({ length: N }, (_, s) => {
        const p = person(w, s)
        const points = pointsOf({ days: p.days.map(mark), guess: p.guess }, cfg)
        return mean(at.map((t) => Math.abs(nth(points, t).burn - nth(p.burn, t))))
      }),
    )
  const plain = (d: ModelDay): ModelDay => d
  const median = (all: ModelDay[], i: number): number => {
    const v = all
      .slice(Math.max(0, i - 14), i)
      .flatMap((d) => (d.intake === undefined ? [] : [d.intake]))
      .sort((a, b) => a - b)
    return v.length < 5 ? 0 : nth(v, Math.floor(v.length / 2))
  }
  const low = (d: ModelDay, i: number, all: ModelDay[]): ModelDay =>
    d.intake !== undefined && d.intake < 0.7 * median(all, i) ? { ...d, low: true } : d
  const say = (name: string, off: number, on: number): void =>
    console.log(`  ${name.padEnd(46)}${off.toFixed(0).padEnd(6)}${on.toFixed(0)}`)
  console.log('\nerror of the burn, kcal: untold, told')
  for (const kcal of [-400, -300, -150, 0, 150, 300]) {
    const w = { name: '', plan: cut, step: { day: 60, kcal } }
    const at = [63, 67, 74, 81, 88]
    say(
      `life changed on day 60, burn ${kcal}`,
      errors(w, at, plain),
      errors(w, at, (d, i) => (i === 60 ? { ...d, lifeChange: true } : d)),
    )
  }
  const half: World[] = [
    { name: '15 % of days half logged', plan: cut, partial: 0.15 },
    { name: 'true 5:2 eating', plan: cut, fiveTwo: 900 },
    { name: 'all days logged', plan: cut },
  ]
  for (const w of half)
    say(`low days doubted: ${w.name}`, errors(w, [28, 45, 60, 90], plain), errors(w, [28, 45, 60, 90], low))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function past(): void {
  console.log('\nchart, days 14 to 105 of 120: tissue kg, burn kcal | as known then, seen again')
  const say = (name: string, { tissue, burn }: Record<'tissue' | 'burn', number[]>): void =>
    console.log(`  ${name.padEnd(34)}${fixed(tissue, 2)}   ${fixed(burn, 0)}`)
  const rows = WORLDS.map((w) => {
    const people = Array.from({ length: N }, (_, s) => person(w, s))
    const seen = [false, true].map((smoothPast) => people.flatMap((p) => errorsInPast(p, smoothPast)))
    const row = {
      tissue: seen.map((errors) => mean(errors.map(({ tissue }) => tissue))),
      burn: seen.map((errors) => mean(errors.map(({ burn }) => burn))),
    }
    say(w.name, row)
    return row
  })
  const meanOf = (of: 'tissue' | 'burn'): number[] => [0, 1].map((k) => mean(rows.map((row) => nth(row[of], k))))
  say('mean', { tissue: meanOf('tissue'), burn: meanOf('burn') })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function errorsInPast(p: Simulated, smoothPast: boolean): { tissue: number; burn: number }[] {
  return pointsOf(p, { ...energyConfig(), smoothPast })
    .slice(14, 106)
    .flatMap(({ tissueKg, burn }, i) =>
      tissueKg === null
        ? []
        : [{ tissue: Math.abs(tissueKg - nth(p.tissue, i + 14)), burn: Math.abs(burn - nth(p.burn, i + 14)) }],
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fixed(numbers: number[], digits: number): string {
  return numbers.map((x) => x.toFixed(digits)).join(' ')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const what = process.argv[3] ?? 'rules'

if (what === 'rules') compare(VARIANTS, WORLDS)

if (what === 'marks') marks()

if (what === 'past') past()
