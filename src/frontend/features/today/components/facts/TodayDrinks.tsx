import { useSuspenseQueries } from '@tanstack/react-query'
import { type ReactElement, useState } from 'react'
import { FoodDrinkSheet } from '@/frontend/components/foods/drinks/FoodDrinkSheet'
import { UiBar, UiMenu } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useTodayWater } from '@/frontend/features/today/hooks/useTodayWater'
import type { TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { TodayDrinksSheet } from './TodayDrinksSheet'
import { TodayFactRow } from './TodayFactRow'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayDrinksProps {
  date: string
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayDrinks({ date, onOpen }: TodayDrinksProps): ReactElement {
  const { t, fmt } = useApp()
  const [day, plan] = useSuspenseQueries({ queries: [diaryQueries.day(date), energyQueries.targets(date)] })
  const { ml, entries } = day.data.drinks
  const goal = plan.data.current?.water
  const [sheet, setSheet] = useState<'add' | 'list' | null>(null)
  const pour = useTodayWater(date)
  const close = (): void => setSheet(null)
  const glasses = fmt.glasses.map((size) => ({
    icon: 'glass',
    label: t('today.drinks.glass', { ml: fmt.volume(size) }),
    onClick: () => pour(size),
  }))
  const other = { icon: 'cup', label: t('today.drinks.other'), onClick: () => setSheet('add') }
  return (
    <section>
      <TodayFactRow
        picture="water"
        title={t('today.drinks')}
        value={goal ? t('today.vOf', { v: fmt.litres(ml), goal: fmt.litres(goal) }) : fmt.litres(ml)}
        onOpen={entries.length ? () => setSheet('list') : null}
        action={<UiMenu look="plus" icon="plus" label={t('today.drinks.other')} items={[...glasses, other]} />}
      >
        {!!goal && <UiBar as={<div className="-mt-4 basis-full" />} value={ml} max={goal} label={t('today.drinks')} />}
      </TodayFactRow>
      <FoodDrinkSheet isOpen={sheet === 'add'} onClose={close} date={date} />
      <TodayDrinksSheet
        isOpen={sheet === 'list' && entries.length > 0}
        onClose={close}
        entries={entries}
        onOpen={onOpen}
      />
    </section>
  )
}
