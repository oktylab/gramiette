'use client'
import type { ReactElement } from 'react'
import type { StackItem } from '@/contracts/stack'
import type { SupplementAdvice } from '@/contracts/supplementGuide'
import type { Supplement } from '@/contracts/supplements'
import { GuideFolds } from '@/features/supplements/guide/GuideFolds'
import { IntakeHistory } from '@/features/supplements/intakes/IntakeHistory'
import { LabelFacts } from './LabelFacts'
import { SourceLine } from './SourceLine'

interface ProductFactsProps {
  supplement: Supplement
  servings: number
  guide: SupplementAdvice | undefined
  stack: StackItem[]
  date: string
}

// What it gives, what is known of it, when it was taken, and who says so.
export function ProductFacts({ supplement, servings, guide, stack, date }: ProductFactsProps): ReactElement {
  return (
    <div className="grid min-w-0 content-start gap-[var(--gap-sec)]">
      <LabelFacts lines={supplement.ingredients} servings={servings} date={date} />
      {!!guide?.items.length && <GuideFolds entries={guide.items} />}
      <IntakeHistory supplementId={supplement.id} to={date} stack={stack} />
      <SourceLine supplement={supplement} />
    </div>
  )
}
