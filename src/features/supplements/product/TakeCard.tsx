'use client'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import type { SupplementWarning } from '@/contracts/supplementGuide'
import type { Supplement } from '@/contracts/supplements'
import { doseText } from '@/features/supplements/doseText'
import { Warnings } from '@/features/supplements/guide/Warnings'
import { useApp } from '@/page/app/useApp'

interface TakeCardProps {
  supplement: Supplement
  /** its line in the list of the person, when it is there */
  item: StackItem | null
  servings: number
  warnings: SupplementWarning[] | undefined
  onTake: () => void
  onAdd: () => void
}

export function TakeCard({ supplement, item, servings, warnings, onTake, onAdd }: TakeCardProps): ReactElement {
  const { t, fmt } = useApp()
  const doses = item?.today.doses ?? []
  const taken = doses.filter((dose) => dose.taken).length
  const isDone = doses.length > 0 && taken === doses.length
  return (
    <section className="card supp-now">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="fig">{doseText(supplement, servings, t, fmt)}</span>
        {doses.length > 0 && (
          <span className="small muted">{t('supplements.takenOf', { n: taken, of: doses.length })}</span>
        )}
      </div>
      <Warnings items={warnings} />
      {item ? (
        <button type="button" className={isDone ? 'btn' : 'btn primary'} onClick={onTake}>
          <Icon name="check" />
          {t(isDone ? 'supplements.takeMore' : 'supplements.take')}
        </button>
      ) : (
        <div className="flex gap-2">
          <button type="button" className="btn" onClick={onTake}>
            {t('supplements.take')}
          </button>
          <button type="button" className="btn primary" onClick={onAdd}>
            {t('supplements.add')}
          </button>
        </div>
      )}
    </section>
  )
}
