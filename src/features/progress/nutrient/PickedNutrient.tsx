'use client'
import type { ReactElement } from 'react'
import type { DriCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { NutrientDetail } from './NutrientDetail'

interface PickedNutrientProps {
  code: DriCode
  hasHeading: boolean
}

export function PickedNutrient({ code, hasHeading }: PickedNutrientProps): ReactElement {
  const { t } = useApp()
  const name = t(`nutrient.${code}`)
  if (!hasHeading) return <NutrientDetail key={code} code={code} name={name} />
  return (
    <section className="sect">
      <h2 className="sect-t">{name}</h2>
      <NutrientDetail key={code} code={code} />
    </section>
  )
}
