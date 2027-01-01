import type { MacroTargets } from '@/shared/schemas/energy/targets'
import type { ReactElement } from 'react'
import { UiEmpty, UiRow, UiSection } from '@/frontend/components/ui'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { YouPastCheckins } from '@/frontend/features/you/components/plan/YouPastCheckins'
import { useYouTargetsToday } from '@/frontend/features/you/hooks/useYouTargetsToday'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouHistoryPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouHistoryPage(_props: YouHistoryPageProps): ReactElement {
  const { t, fmt } = useApp()
  const { history } = useYouTargetsToday()
  const macrosOf = (targets: MacroTargets): string =>
    MACRO_CODES.flatMap((macro) => {
      const grams = targets[macro]
      return grams === undefined ? [] : [`${t(`nutrient.${macro}`)} ${fmt.num(grams, 0)} g`]
    }).join(', ')
  return (
    <>
      {history.length === 0 && <UiEmpty icon="history" title={t('you.history.empty')} />}
      {history.length > 0 && (
        <UiSection>
          {[...history].reverse().map(({ effectiveFrom, targets }) => (
            <UiRow
              key={effectiveFrom}
              title={fmt.date(effectiveFrom, { day: 'numeric', month: 'long', year: 'numeric' })}
              subtitle={macrosOf(targets)}
              value={
                targets.energy === undefined ? undefined : (
                  <span className="tabular-nums">{fmt.energy(targets.energy)}</span>
                )
              }
            />
          ))}
        </UiSection>
      )}
      <YouPastCheckins />
    </>
  )
}
