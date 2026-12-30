'use client'
import type { ReactElement } from 'react'
import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import type { Open } from '@/features/today/day/opened'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'
import { Overview } from './Overview'

interface DayOverviewProps {
  date: string
  onOpen: Open
}

export function DayOverview({ date, onOpen }: DayOverviewProps): ReactElement {
  const { totals } = useData(diary.day, { params: { date } })
  const { current, delta } = useData(targets.get, { query: { date } })
  return (
    <Overview
      eaten={totals}
      targets={current}
      isOver={date < localISO()}
      delta={delta}
      onOpen={() => onOpen({ is: 'details' })}
    />
  )
}
