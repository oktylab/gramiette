'use client'
import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import type { DriCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { DaysToGo } from './DaysToGo'
import { FoldedNutrients } from './FoldedNutrients'
import type { NutrientGroups } from './nutrientGroups'
import { NutrientList } from './NutrientList'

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

  // Too few days for any of them: the one that needs the fewest says once how many there are.
  const [first] = collecting.toSorted((a, b) => a.judged.needed - b.judged.needed)
  const isWaiting = !canJudge && !unknown.length && !!first
  const list = { isWide, onPick }
  return (
    <div className={isWide ? 'col' : undefined}>
      {isWaiting && <DaysToGo judged={first.judged} />}
      {low.length > 0 && (
        <Section title={t('progress.nutr.low')}>
          <NutrientList items={low} withFoods {...list} />
        </Section>
      )}
      {high.length > 0 && (
        <Section title={t('progress.nutr.high')}>
          <NutrientList items={high} {...list} />
        </Section>
      )}
      {between.length > 0 && (
        <Section title={t('progress.nutr.between')}>
          <NutrientList items={between} {...list} />
        </Section>
      )}
      <div className={isWide ? 'grid gap-4' : 'grid gap-2.5'}>
        <FoldedNutrients title={t('progress.nutr.good')} items={good} isOpen={!low.length && canJudge} {...list} />
        <FoldedNutrients title={t('progress.nutr.under')} items={under} {...list} />
        <FoldedNutrients
          title={t(canJudge ? 'progress.nutr.unknown' : 'progress.nutr.needs')}
          items={[...collecting, ...unknown]}
          isOpen={!canJudge}
          {...list}
        />
        {asksFacts && (
          <div className="sect-b">
            <Row title={t('progress.facts')} href="/settings/body" chevron />
          </div>
        )}
      </div>
    </div>
  )
}
