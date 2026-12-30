import { type Body, bySex } from '@/rules/body/composition'

const ELEVATION = 100

const KCAL_PER_MJ = 239

const DAYS_KNOWN = 28

const SURE_WITHIN = 200

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function believableBurn(body: Body): { usual: number; low: number; high: number } {
  const elevation = Math.log(ELEVATION)
  const { age, heightCm, weightKg } = body
  const mj = bySex(body, (sex) => {
    const side = sex === 'male' ? -1 : 1
    return Math.exp(
      -0.2172 +
        0.4167 * Math.log(weightKg) +
        0.006565 * heightCm -
        0.02054 * age +
        0.0003308 * age ** 2 -
        0.000001852 * age ** 3 +
        0.09126 * elevation -
        0.04092 * side -
        0.0006759 * heightCm * elevation +
        0.002018 * age * elevation -
        0.00002262 * age ** 2 * elevation -
        0.006947 * side * elevation,
    )
  })
  return {
    usual: Math.round(mj * KCAL_PER_MJ),
    low: Math.round((0.7466 * mj - 1.5405) * KCAL_PER_MJ),
    high: Math.round((1.3395 * mj + 2.7668) * KCAL_PER_MJ),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function logLooksShort(body: Body, burn: number, burnSd: number, days: number): boolean {
  if (body.age < 18 || (body.lifeStage && body.lifeStage !== 'none')) return false
  return days >= DAYS_KNOWN && burnSd < SURE_WITHIN && burn < believableBurn(body).low
}
