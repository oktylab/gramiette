'use client'
import { type ReactElement, useState } from 'react'
import { DetailHead } from '@/components/ui'
import type { StackItem } from '@/contracts/stack'
import type { Supplement } from '@/contracts/supplements'
import { useGuide } from '@/features/supplements/guide/useGuide'
import { useIntakeActions } from '@/features/supplements/intakes/useIntakeActions'
import { LIST } from '@/features/supplements/listAddress'
import { ScheduleSheet } from '@/features/supplements/schedule/ScheduleSheet'
import { useStackActions } from '@/features/supplements/useStackActions'
import { useApp } from '@/page/app/useApp'
import { localISO, relDay } from '@/page/format/days'
import { DoseSheet } from './DoseSheet'
import { PlanRows } from './PlanRows'
import { ProductFacts } from './ProductFacts'
import { TakeCard } from './TakeCard'
import { useProductMenu } from './useProductMenu'

interface ProductViewProps {
  supplement: Supplement
  stack: StackItem[]
  date: string
  isPane: boolean
  onGone: () => void
}

export function ProductView({ supplement, stack, date, isPane, onGone }: ProductViewProps): ReactElement {
  const { t, fmt } = useApp()
  const { take } = useIntakeActions()
  const lines = useStackActions()
  const [sheet, setSheet] = useState<'schedule' | 'dose' | null>(null)
  const item = stack.find((line) => line.supplementId === supplement.id) ?? null
  const servings = item?.schedule?.servings ?? 1
  const guide = useGuide(supplement.id, date, servings)
  const menu = useProductMenu({ supplement, item, onOtherDose: () => setSheet('dose'), onGone })
  const otherDay = date === localISO() ? null : relDay(date, t, fmt.date)
  const close = (): void => setSheet(null)
  return (
    <>
      <DetailHead
        title={supplement.name}
        sub={[supplement.brand, otherDay].filter(Boolean).join(', ') || undefined}
        back={LIST}
        pane={isPane}
        menu={menu}
      />
      <div className={isPane ? 'grid gap-[var(--gap)]' : 'lib-detail'}>
        <div className="grid min-w-0 content-start gap-[var(--gap)]">
          <TakeCard
            supplement={supplement}
            item={item}
            servings={servings}
            warnings={guide?.warnings}
            onTake={() => void take({ supplementId: supplement.id, name: supplement.name, item, date, servings })}
            onAdd={() => setSheet('schedule')}
          />
          {item && <PlanRows key={item.id} item={item} onSchedule={() => setSheet('schedule')} />}
        </div>
        <ProductFacts supplement={supplement} servings={servings} guide={guide} stack={stack} date={date} />
      </div>
      <ScheduleSheet
        open={sheet === 'schedule'}
        onClose={close}
        supplement={supplement}
        schedule={item?.schedule ?? null}
        saveLabel={t(item ? 'common.save' : 'supplements.add')}
        onSave={(schedule) => (item ? lines.change(item, { schedule }) : lines.add(supplement.id, schedule))}
      />
      <DoseSheet
        open={sheet === 'dose'}
        onClose={close}
        supplement={supplement}
        usual={servings}
        date={date}
        onTake={(dose) =>
          take({ ...dose, supplementId: supplement.id, name: supplement.name, item: dose.date === date ? item : null })
        }
      />
    </>
  )
}
