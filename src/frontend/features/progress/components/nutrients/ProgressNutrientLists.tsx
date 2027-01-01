import type { ReactElement } from 'react'
import { UiFold, UiRow, UiSection, UiPanel } from '@/frontend/components/ui'
import { UI_COLUMN_LOOKS } from '@/frontend/config/ui/uiPageLooks'
import type { DriCode } from '@/shared/enums/nutrients'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressDaysCard } from './ProgressDaysCard'
import type { ProgressNutrientGroups } from '@/frontend/features/progress/utils/nutrients/progressNutrientGroups'
import { ProgressNutrientList } from './ProgressNutrientList'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientListsProps {
  groups: ProgressNutrientGroups
  hasMissingFacts: boolean
  isWide: boolean
  onPick: (code: DriCode) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientLists({
  groups,
  hasMissingFacts,
  isWide,
  onPick,
}: ProgressNutrientListsProps): ReactElement {
  const { t } = useApp()
  const { low, high, between, good, no_excess_seen: under, collecting, unknown } = groups
  const canJudge = [low, high, between, good, under].some((items) => items.length > 0)

  const [first] = collecting.toSorted((a, b) => a.judged.needed - b.judged.needed)
  const isWaiting = !canJudge && !unknown.length && !!first
  const list = { isWide, onPick }
  const folds = [
    { word: 'progress.nutr.good' as const, items: good, isOpen: !low.length && canJudge },
    { word: 'progress.nutr.under' as const, items: under, isOpen: false },
    {
      word: canJudge ? ('progress.nutr.unknown' as const) : ('progress.nutr.needs' as const),
      items: [...collecting, ...unknown],
      isOpen: !canJudge,
    },
  ]
  return (
    <div className={isWide ? UI_COLUMN_LOOKS.plain : undefined}>
      {isWaiting && <ProgressDaysCard judged={first.judged} />}
      {(['low', 'high', 'between'] as const).map(
        (group) =>
          groups[group].length > 0 && (
            <UiSection key={group} look="listed" title={t(`progress.nutr.${group}`)}>
              <ProgressNutrientList items={groups[group]} hasFoods={group === 'low'} {...list} />
            </UiSection>
          ),
      )}
      <div className={isWide ? 'grid gap-16' : 'grid gap-10'}>
        {folds.map(
          ({ word, items, isOpen }) =>
            items.length > 0 && (
              <UiFold key={word} title={t(word)} value={items.length} isOpenAtFirst={isOpen}>
                <ProgressNutrientList items={items} {...list} />
              </UiFold>
            ),
        )}
        {hasMissingFacts && (
          <UiPanel>
            <UiRow title={t('progress.facts')} href="/settings/body" hasChevron />
          </UiPanel>
        )}
      </div>
    </div>
  )
}
