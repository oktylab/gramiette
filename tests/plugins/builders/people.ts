// Simulated people for the energy model: they eat, burn and hold water by known rules, so the
// model's answer can be compared with the truth. The rules are deliberately not the model's own:
// the energy in a kg, the fatness and the drift differ from what it assumes.
import type { ModelDay } from '@/rules/energy/model'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// mulberry32: the same person for the same seed.
export function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())

export interface Life {
  days?: number
  kg?: number
  fatKg?: number
  burn?: number
  /** eats this much under (+) or over (-) the burn at the start */
  deficit?: number
  /** kg of water on day i */
  water?: (day: number) => number
  /** chance that a day is logged, and that the scale is used */
  logs?: number
  weighs?: number
  waist?: boolean
}

// A day as the model is told it, and what it cannot know.
export type LivedDay = ModelDay & { trueBurn: number; trueKg: number }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function live(
  seed: number,
  {
    days = 120,
    kg = 80,
    fatKg = 20,
    burn = 2500,
    deficit = 500,
    water = () => 0,
    logs = 0.9,
    weighs = 1,
    waist = false,
  }: Life = {},
): LivedDay[] {
  const r = random(seed)
  const out: LivedDay[] = []
  let tissue = kg
  let fat = fatKg
  let drift = 0
  for (let i = 0; i < days; i++) {
    drift += gauss(r) * 10
    const now = burn + drift - 22 * (kg - tissue)
    const eat = burn - deficit + gauss(r) * 250
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
    const d: LivedDay = { date, trueBurn: now, trueKg: tissue }
    if (r() < logs) d.intake = eat
    if (r() < weighs) d.weightKg = tissue + water(i) + gauss(r) * 0.6
    if (waist && i % 7 === 0) d.waistCm = 90 + 0.9 * (tissue - kg) + gauss(r) * 1.2
    out.push(d)
    const share = fat / (fat + 10.4)
    const change = (eat - now) / (9440 * share + 1820 * (1 - share) + (eat > now ? 200 : 0))
    fat = Math.max(2, fat + change * share)
    tissue += change
  }
  return out
}
