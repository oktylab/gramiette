import type { ReactElement } from 'react'
import { Empty, Row, Section, Skeleton } from '@/components/ui'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { PastCheckins } from '@/features/progress'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useTargetsToday } from '@/features/you/useTargetsToday'
import { useApp } from '@/page/app/useApp'

// Every set of targets and the day it began, the newest first.
export function HistoryPage(): ReactElement {
  const { t, fmt } = useApp()
  const { data } = useTargetsToday()
  const macrosOf = (targets: MacroTargets): string =>
    MACRO_CODES.flatMap((macro) => {
      const grams = targets[macro]
      return grams === undefined ? [] : [`${t(`nutrient.${macro}`)} ${fmt.num(grams, 0)} g`]
    }).join(', ')
  return (
    <SettingsPage id="history">
      {!data && <Skeleton height={220} />}
      {data?.history.length === 0 && <Empty icon="history" title={t('you.history.empty')} />}
      {!!data?.history.length && (
        <Section>
          {[...data.history].reverse().map(({ effectiveFrom, targets }) => (
            <Row
              key={effectiveFrom}
              title={fmt.date(effectiveFrom, { day: 'numeric', month: 'long', year: 'numeric' })}
              subtitle={macrosOf(targets)}
              value={
                targets.energy === undefined ? undefined : <span className="num">{fmt.energy(targets.energy)}</span>
              }
            />
          ))}
        </Section>
      )}
      <PastCheckins />
    </SettingsPage>
  )
}
