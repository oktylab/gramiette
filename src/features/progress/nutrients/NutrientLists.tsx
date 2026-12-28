'use client'
import type { ReactElement } from 'react'
import { Fold, Row, Section } from '@/components/ui'
import type { NutrientItem } from '@/contracts/nutrients'
import type { DriCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import type { NutrientGroups } from './nutrientGroups'
import { NutrientRow } from './NutrientRow'

interface NutrientListsProps {
  groups: NutrientGroups
  /** facts are missing that would make the references their own */
  asksFacts: boolean
  isWide: boolean
  onPick: (code: DriCode) => void
}

export function NutrientLists({ groups, asksFacts, isWide, onPick }: NutrientListsProps): ReactElement {
  const { t } = useApp()
  const { low, high, between, good, no_excess_seen: under, collecting, unknown } = groups
  const canJudge = [low, high, between, good, under].some((items) => items.length > 0)

  const rows = (items: NutrientItem[]): ReactElement => (
    <div className="nlist">
      {items.map((item) => (
        <NutrientRow key={item.code} item={item} onPick={isWide ? () => onPick(item.code) : undefined} />
      ))}
    </div>
  )
  const section = (title: string, items: NutrientItem[]): ReactElement | false =>
    items.length > 0 && <Section title={title}>{rows(items)}</Section>
  const fold = (title: string, items: NutrientItem[], isOpen = false): ReactElement | false =>
    items.length > 0 && (
      <Fold title={title} value={items.length} open={isOpen}>
        {rows(items)}
      </Fold>
    )
  return (
    <div className={isWide ? 'col' : undefined}>
      {section(t('progress.nutr.low'), low)}
      {section(t('progress.nutr.high'), high)}
      {section(t('progress.nutr.between'), between)}
      <div className={isWide ? 'grid gap-4' : 'grid gap-2.5'}>
        {fold(t('progress.nutr.good'), good, !low.length && canJudge)}
        {fold(t('progress.nutr.under'), under)}
        {fold(t('progress.nutr.collecting'), collecting, !canJudge)}
        {fold(t('progress.nutr.unknown'), unknown)}
        {asksFacts && (
          <div className="sect-b">
            <Row title={t('progress.facts')} href="/settings/body" chevron />
          </div>
        )}
      </div>
    </div>
  )
}
