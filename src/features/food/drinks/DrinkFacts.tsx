'use client'
import type { ReactElement } from 'react'
import type { DrinkKind } from '@/config/drinks'
import { useApp } from '@/page/app/useApp'
import { factsOf } from './factsOf'

const TENTHS_BELOW = 10

interface DrinkFactsProps {
  kind: DrinkKind
  ml: number
}

// One quiet line: the energy, then what else is worth knowing.
export function DrinkFacts({ kind, ml }: DrinkFactsProps): ReactElement | null {
  const { t, fmt } = useApp()
  const units = { sugars: 'g', caffeine: 'mg', alcohol: 'g' }
  const facts = factsOf(kind, ml).map(({ code, value }) => {
    if (code === 'energy') return fmt.energy(value)
    const amount = `${fmt.num(value, value < TENTHS_BELOW ? 1 : 0)}\u00a0${units[code]}`
    return `${t(`nutrient.${code}`).toLowerCase()} ${amount}`
  })
  return facts.length ? <p className="muted text-center">~{facts.join(', ')}</p> : null
}
